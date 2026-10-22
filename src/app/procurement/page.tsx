import { prisma } from "@/lib/prisma";
import {
  ProcurementClientView,
  SupplierData,
  PurchaseOrderData,
  MaterialOption,
  ProjectOption,
  TaxConfigOption,
} from "./ProcurementClientView";

export const dynamic = "force-dynamic";

export default async function ProcurementPage() {
  const [rawSuppliers, rawPOs, rawMaterials, rawProjects, rawTaxConfigs] = await Promise.all([
    prisma.supplier.findMany({
      include: {
        purchaseOrders: true,
        evaluations: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.purchaseOrder.findMany({
      include: {
        supplier: true,
        project: true,
        pr: true,
        quotation: true,
        taxConfig: true,
        lines: {
          include: {
            material: true,
          },
        },
      },
      orderBy: { orderDate: "desc" },
    }),
    prisma.materialItem.findMany({
      select: { id: true, name: true, code: true, uom: true, category: true, unitCost: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.taxConfig.findMany({
      where: { isActive: true },
      orderBy: { rate: "asc" },
      select: { id: true, code: true, name: true, rate: true, taxType: true },
    }),
  ]);

  // Clean serialization for Client Component boundary
  const suppliers: SupplierData[] = rawSuppliers.map((s) => {
    const totalSpend = s.purchaseOrders.reduce(
      (sum, po) => sum + Number(po.totalAmount || 0),
      0
    );
    const avgRating =
      s.evaluations.length > 0
        ? s.evaluations.reduce((acc, ev) => acc + Number(ev.overallScore), 0) /
          s.evaluations.length
        : s.rating
        ? Number(s.rating)
        : null;

    return {
      id: s.id,
      name: s.name,
      supplierCode: s.supplierCode,
      tinNumber: s.tinNumber,
      category: s.category,
      prequalificationTier: s.prequalificationTier,
      rating: avgRating,
      status: s.status,
      orderCount: s.purchaseOrders.length,
      totalSpend,
    };
  });

  const purchaseOrders: PurchaseOrderData[] = rawPOs.map((po) => ({
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate.toISOString(),
    supplierId: po.supplierId,
    supplierName: po.supplier.name,
    supplierCode: po.supplier.supplierCode,
    supplierTin: po.supplier.tinNumber,
    supplierAddress: po.supplier.address,
    supplierPhone: po.supplier.phone,
    projectId: po.projectId,
    projectCode: po.project?.code || null,
    projectName: po.project?.name || null,
    status: po.status,
    subtotal: Number(po.subtotal || po.totalAmount),
    taxConfigId: po.taxConfigId,
    taxName: po.taxConfig?.name || null,
    taxRate: Number(po.taxRate || 15),
    taxAmount: Number(po.taxAmount || 0),
    whtRate: Number(po.whtRate || 0),
    whtAmount: Number(po.whtAmount || 0),
    totalAmount: Number(po.totalAmount || 0),
    netPayable: po.netPayable ? Number(po.netPayable) : null,
    deliveryTerms: po.deliveryTerms,
    deliveryDueDate: po.deliveryDueDate ? po.deliveryDueDate.toISOString() : null,
    prNumber: po.pr?.prNumber || null,
    quotationNo: po.quotation?.quotationNo || null,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialId: l.materialId,
      materialName: l.material.name,
      materialCode: l.material.code,
      quantity: Number(l.quantity || 0),
      receivedQuantity: Number(l.receivedQuantity || 0),
      unitPrice: Number(l.unitPrice || 0),
      uom: l.material.uom,
    })),
  }));

  const materials: MaterialOption[] = rawMaterials.map((m) => ({
    id: m.id,
    name: m.name,
    code: m.code,
    uom: m.uom,
    category: m.category,
    unitCost: m.unitCost ? Number(m.unitCost) : null,
  }));

  const projects: ProjectOption[] = rawProjects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  const taxConfigs: TaxConfigOption[] = rawTaxConfigs.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    rate: Number(t.rate),
    taxType: t.taxType,
  }));

  const totalSpend = purchaseOrders.reduce(
    (sum, po) => sum + po.totalAmount,
    0
  );

  const activeOrdersCount = purchaseOrders.filter(
    (po) => po.status === "APPROVED" || po.status === "RFQ"
  ).length;

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <ProcurementClientView
        suppliers={suppliers}
        purchaseOrders={purchaseOrders}
        materials={materials}
        projects={projects}
        taxConfigs={taxConfigs}
        totalSpend={totalSpend}
        activeOrdersCount={activeOrdersCount}
      />
    </div>
  );
}
