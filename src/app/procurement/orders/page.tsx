import { prisma } from "@/lib/prisma";
import { PurchaseOrdersClientView } from "./PurchaseOrdersClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ quotationId?: string }>;
}

export default async function PurchaseOrdersPage({ searchParams }: PageProps) {
  const { quotationId } = await searchParams;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const [purchaseOrders, suppliers, projects, materials, winningQuotations, taxConfigs] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: accessibleProjectIds !== null
        ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
        : undefined,
      include: {
        supplier: true,
        project: true,
        pr: true,
        quotation: true,
        taxConfig: true,
        lines: {
          include: { material: true },
        },
        paymentVouchers: {
          orderBy: { voucherDate: "desc" },
        },
      },
      orderBy: { orderDate: "desc" },
    }),
    prisma.supplier.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, supplierCode: true, tinNumber: true },
    }),
    prisma.project.findMany({
      where: accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined,
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
    prisma.materialItem.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, uom: true, category: true, unitCost: true },
    }),
    prisma.quotation.findMany({
      where: {
        isWinningBid: true,
        ...(accessibleProjectIds !== null
          ? {
              purchaseRequisition: { projectId: { in: accessibleProjectIds } },
            }
          : {}),
      },
      include: {
        supplier: true,
        purchaseRequisition: { include: { project: true } },
        taxConfig: true,
        items: true,
      },
      orderBy: { quotationDate: "desc" },
    }),
    prisma.taxConfig.findMany({
      where: { isActive: true },
      orderBy: { rate: "asc" },
      select: { id: true, code: true, name: true, rate: true, taxType: true },
    }),
  ]);

  const serializedOrders = purchaseOrders.map((po) => {
    const totalOrdered = po.lines.reduce((s, l) => s + Number(l.quantity), 0);
    const totalReceived = po.lines.reduce((s, l) => s + Number(l.receivedQuantity || 0), 0);
    const fulfillmentPercent = totalOrdered > 0 ? Math.min(100, Math.round((totalReceived / totalOrdered) * 100)) : 0;

    return {
      id: po.id,
      poNumber: po.poNumber,
      orderDate: po.orderDate.toISOString(),
      status: po.status,
      subtotal: Number(po.subtotal || po.totalAmount),
      taxConfigId: po.taxConfigId,
      taxName: po.taxConfig?.name || `VAT (${Number(po.taxRate)}%)`,
      taxRate: Number(po.taxRate),
      taxAmount: Number(po.taxAmount),
      whtRate: Number(po.whtRate),
      whtAmount: Number(po.whtAmount),
      totalAmount: Number(po.totalAmount),
      netPayable: po.netPayable ? Number(po.netPayable) : null,
      deliveryTerms: po.deliveryTerms,
      deliveryDueDate: po.deliveryDueDate ? po.deliveryDueDate.toISOString() : null,
      prId: po.prId,
      prNumber: po.pr?.prNumber || null,
      quotationId: po.quotationId,
      quotationNo: po.quotation?.quotationNo || null,
      supplierId: po.supplierId,
      supplierName: po.supplier.name,
      supplierCode: po.supplier.supplierCode,
      tinNumber: po.supplier.tinNumber,
      supplierAddress: po.supplier.address,
      supplierPhone: po.supplier.phone,
      projectId: po.projectId,
      projectName: po.project ? po.project.name : "Central Warehouse / General Stock",
      projectCode: po.project ? po.project.code : null,
      fulfillmentPercent,
      receivedTotal: totalReceived,
      orderedTotal: totalOrdered,
      paymentVoucherCount: po.paymentVouchers.length,
      latestVoucherNo: po.paymentVouchers[0]?.voucherNo || null,
      lines: po.lines.map((line) => ({
        id: line.id,
        materialId: line.materialId,
        materialName: line.material.name,
        materialCode: line.material.code,
        uom: line.material.uom,
        quantity: Number(line.quantity),
        receivedQuantity: Number(line.receivedQuantity || 0),
        unitPrice: Number(line.unitPrice),
        totalPrice: Number(line.totalPrice),
      })),
    };
  });

  const serializedSuppliers = suppliers.map((s) => ({
    id: s.id,
    name: s.name,
    supplierCode: s.supplierCode,
    tinNumber: s.tinNumber,
  }));

  const serializedProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  const serializedMaterials = materials.map((m) => ({
    id: m.id,
    name: m.name,
    code: m.code,
    uom: m.uom,
    category: m.category,
    unitCost: m.unitCost ? Number(m.unitCost) : null,
  }));

  const serializedWinningQuotations = winningQuotations.map((q) => ({
    id: q.id,
    quotationNo: q.quotationNo,
    supplierId: q.supplierId,
    supplierName: q.supplier.name,
    prId: q.prId,
    prNumber: q.purchaseRequisition.prNumber,
    projectId: q.purchaseRequisition.projectId,
    taxConfigId: q.taxConfigId,
    taxRate: Number(q.taxRate),
    deliveryTerms: q.paymentTerms ? `${q.deliveryTimeDays || 7} days delivery | ${q.paymentTerms.replace(/_/g, " ")}` : null,
    items: q.items.map((it) => ({
      materialId: it.materialId,
      quantity: Number(it.quantity),
      unitPrice: Number(it.unitPrice),
    })),
  }));

  const serializedTaxConfigs = taxConfigs.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    rate: Number(t.rate),
    taxType: t.taxType,
  }));

  return (
    <PurchaseOrdersClientView
      purchaseOrders={serializedOrders}
      suppliers={serializedSuppliers}
      projects={serializedProjects}
      materials={serializedMaterials}
      winningQuotations={serializedWinningQuotations}
      taxConfigs={serializedTaxConfigs}
      preselectedQuotationId={quotationId || null}
    />
  );
}
