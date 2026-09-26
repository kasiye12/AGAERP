import { prisma } from "@/lib/prisma";
import { PurchaseOrdersClientView } from "./PurchaseOrdersClientView";

export default async function PurchaseOrdersPage() {
  const [purchaseOrders, suppliers, projects, materials] = await Promise.all([
    prisma.purchaseOrder.findMany({
      include: {
        supplier: true,
        project: true,
        lines: {
          include: { material: true },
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
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
    prisma.materialItem.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, uom: true, category: true },
    }),
  ]);

  // Clean serialization for client component boundary
  const serializedOrders = purchaseOrders.map((po) => ({
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate.toISOString(),
    status: po.status,
    totalAmount: Number(po.totalAmount),
    supplierId: po.supplierId,
    supplierName: po.supplier.name,
    supplierCode: po.supplier.supplierCode,
    tinNumber: po.supplier.tinNumber,
    projectId: po.projectId,
    projectName: po.project ? po.project.name : "Central Warehouse / General Stock",
    projectCode: po.project ? po.project.code : null,
    lines: po.lines.map((line) => ({
      id: line.id,
      materialId: line.materialId,
      materialName: line.material.name,
      materialCode: line.material.code,
      uom: line.material.uom,
      quantity: Number(line.quantity),
      unitPrice: Number(line.unitPrice),
      totalPrice: Number(line.totalPrice),
    })),
  }));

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
  }));

  return (
    <PurchaseOrdersClientView
      purchaseOrders={serializedOrders}
      suppliers={serializedSuppliers}
      projects={serializedProjects}
      materials={serializedMaterials}
    />
  );
}
