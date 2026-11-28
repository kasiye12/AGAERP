import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { OF015ClientView, SerializedOF015PO } from "./OF015ClientView";

export const dynamic = "force-dynamic";

interface OF015PageProps {
  searchParams: Promise<{ id?: string; project?: string; status?: string; supplier?: string }>;
}

export default async function OF015PurchaseOrderReportPage({ searchParams }: OF015PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const whereClause: any = {};
  if (params.id) {
    whereClause.id = params.id;
  }
  if (params.project && params.project !== "ALL") {
    whereClause.projectId = params.project;
  }
  if (params.status && params.status !== "ALL") {
    whereClause.status = params.status;
  }
  if (params.supplier && params.supplier !== "ALL") {
    whereClause.supplierId = params.supplier;
  }
  if (accessibleProjectIds !== null) {
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const [rawPOs, projects, suppliers] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: whereClause,
      orderBy: { orderDate: "desc" },
      include: {
        supplier: true,
        project: true,
        pr: {
          include: {
            materialRequest: true,
          },
        },
        quotation: true,
        taxConfig: true,
        lines: {
          include: {
            material: true,
          },
        },
        inventoryTransactions: {
          orderBy: { date: "desc" },
          take: 5,
        },
        paymentVouchers: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
    prisma.supplier.findMany({
      select: { id: true, supplierCode: true, name: true, category: true, prequalificationTier: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedPOs: SerializedOF015PO[] = rawPOs.map((po) => {
    let orderedQtySum = 0;
    let receivedQtySum = 0;

    const lines = po.lines.map((l, index) => {
      const q = Number(l.quantity) || 0;
      const r = Number(l.receivedQuantity) || 0;
      const rem = Math.max(0, q - r);
      const up = Number(l.unitPrice) || 0;
      const tp = Number(l.totalPrice) || 0;

      orderedQtySum += q;
      receivedQtySum += r;

      const fulfillmentStatus =
        r >= q && q > 0
          ? "FULLY_RECEIVED"
          : r > 0
          ? "PARTIALLY_RECEIVED"
          : "PENDING_DISPATCH";

      return {
        id: l.id,
        itemNumber: index + 1,
        materialId: l.materialId,
        materialCode: l.material.code,
        materialName: l.material.name,
        category: (l.material as any).category || "GENERAL",
        uom: l.material.uom,
        quantity: q,
        receivedQuantity: r,
        remainingQuantity: rem,
        unitPrice: up,
        totalPrice: tp,
        fulfillmentStatus,
      };
    });

    const fulfillmentPercent =
      orderedQtySum > 0 ? Math.min(100, (receivedQtySum / orderedQtySum) * 100) : 0;

    const subtotal = Number(po.subtotal) || 0;
    const taxRate = Number(po.taxRate) || 15;
    const taxAmount = Number(po.taxAmount) || (subtotal * taxRate) / 100;
    const whtRate = Number(po.whtRate) || (subtotal >= 10000 ? 2 : 0);
    const whtAmount = Number(po.whtAmount) || (subtotal >= 10000 ? (subtotal * whtRate) / 100 : 0);
    const totalAmount = Number(po.totalAmount) || subtotal + taxAmount;
    const netPayable = Number(po.netPayable) || totalAmount - whtAmount;

    return {
      id: po.id,
      poNumber: po.poNumber,
      orderDate: formatDeterministicDate(po.orderDate),
      status: po.status,
      supplierId: po.supplierId,
      supplierCode: po.supplier.supplierCode,
      supplierName: po.supplier.name,
      tinNumber: po.supplier.tinNumber || "N/A",
      supplierAddress: po.supplier.address || "Addis Ababa, Ethiopia",
      supplierPhone: po.supplier.phone || "N/A",
      supplierEmail: po.supplier.email || "N/A",
      supplierCategory: po.supplier.category || "GENERAL_SUPPLIES",
      prequalificationTier: po.supplier.prequalificationTier || "APPROVED",
      supplierRating: Number(po.supplier.rating) || 4.2,
      taxClearanceExpiry: po.supplier.taxClearanceExpiry
        ? formatDeterministicDate(po.supplier.taxClearanceExpiry)
        : null,
      projectId: po.projectId,
      projectName: po.project?.name || "General Enterprise Inventory / Head Office",
      projectCode: po.project?.code || "HO-00",
      projectLocation: po.project?.location || "Addis Ababa",
      prId: po.prId,
      prNumber: po.pr?.prNumber || null,
      mrNumber: po.pr?.materialRequest?.requestNo || null,
      mrPurpose: po.pr?.materialRequest?.purposeDescription || null,
      quotationId: po.quotationId,
      quotationNo: po.quotation?.quotationNo || null,
      deliveryTerms: po.deliveryTerms || "FOR Project Site (Free On Rail / Jobsite Delivery)",
      deliveryDueDate: po.deliveryDueDate
        ? formatDeterministicDate(po.deliveryDueDate)
        : null,
      subtotal,
      taxRate,
      taxAmount,
      whtRate,
      whtAmount,
      totalAmount,
      netPayable,
      lineCount: lines.length,
      totalOrderedQty: orderedQtySum,
      totalReceivedQty: receivedQtySum,
      fulfillmentPercent,
      lines,
      inventoryTransactions: po.inventoryTransactions.map((tx) => ({
        id: tx.id,
        grnNumber: tx.voucherNo,
        transactionType: tx.voucherType,
        quantity: Number(tx.quantity) || 0,
        createdAt: formatDeterministicDate(tx.date),
      })),
      paymentVouchers: po.paymentVouchers.map((pv) => ({
        id: pv.id,
        pvNumber: (pv as any).pvNumber || (pv as any).voucherNumber || `PV-${pv.id.substring(0, 8)}`,
        amount: Number(pv.netPayable) || 0,
        status: pv.status,
        paymentDate: formatDeterministicDate(pv.createdAt),
      })),
    };
  });

  return (
    <OF015ClientView
      company={{
        name: company.companyNameEn || "TNT Construction & Trading",
        address: company.address || "Bole Sub-City, Kebele 03/05, Addis Ababa, Ethiopia",
        tin: company.tinNumber || "0002345678",
        vat: company.vatNumber || "1234567890",
        phone: company.phone || "+251-116-63-45-78",
        email: company.email || "info@tntconstruction.et",
        website: "www.tntconstruction.et",
      }}
      initialData={serializedPOs}
      projects={projects}
      suppliers={suppliers}
      selectedPoId={params.id || null}
    />
  );
}
