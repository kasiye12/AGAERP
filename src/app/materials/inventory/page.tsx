import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { InventoryClientView, MaterialItemData, StoreData, ProjectData, TransactionData } from "./InventoryClientView";

export const dynamic = "force-dynamic";

export default async function InventoryDashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const [rawMaterials, rawStores, rawProjects, rawTransactions, rawPurchaseOrders] = await Promise.all([
    prisma.materialItem.findMany({
      orderBy: { code: "asc" },
      include: {
        inventory: {
          include: {
            store: true,
          },
        },
      },
    }),
    prisma.store.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      where: accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined,
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.inventoryTransaction.findMany({
      where: accessibleProjectIds !== null
        ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
        : undefined,
      orderBy: { date: "desc" },
      take: 50,
      include: {
        material: {
          select: { name: true, code: true, uom: true },
        },
        store: {
          select: { name: true },
        },
        project: {
          select: { code: true, name: true },
        },
      },
    }),
    prisma.purchaseOrder.findMany({
      where: {
        status: { in: ["APPROVED", "PARTIALLY_RECEIVED"] },
        ...(accessibleProjectIds !== null
          ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
          : {}),
      },
      include: {
        supplier: true,
        project: true,
        lines: {
          include: { material: true },
        },
      },
      orderBy: { orderDate: "desc" },
    }),
  ]);

  // Serialize materials with clean numbers for Client Components
  const materials: MaterialItemData[] = rawMaterials.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    category: m.category,
    uom: m.uom,
    unitCost: Number(m.unitCost || 0),
    inventory: m.inventory.map((inv) => ({
      id: inv.id,
      quantityOnHand: Number(inv.quantityOnHand || 0),
      reorderLevel: Number(inv.reorderLevel || 0),
      store: {
        id: inv.store.id,
        name: inv.store.name,
        location: inv.store.location,
      },
    })),
  }));

  const stores: StoreData[] = rawStores.map((s) => ({
    id: s.id,
    name: s.name,
    location: s.location,
  }));

  const projects: ProjectData[] = rawProjects.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  const transactions: TransactionData[] = rawTransactions.map((tx) => ({
    id: tx.id,
    voucherType: tx.voucherType,
    voucherNo: tx.voucherNo,
    date: tx.date.toISOString(),
    quantity: Number(tx.quantity || 0),
    unitPrice: Number(tx.unitPrice || 0),
    remarks: tx.remarks,
    status: tx.status,
    material: {
      name: tx.material.name,
      code: tx.material.code,
      uom: tx.material.uom,
    },
    store: tx.store ? { name: tx.store.name } : null,
    destinationStoreId: tx.destinationStoreId || null,
    project: tx.project ? { code: tx.project.code, name: tx.project.name } : null,
  }));

  const approvedPurchaseOrders = rawPurchaseOrders.map((po) => ({
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate.toISOString(),
    supplierName: po.supplier.name,
    supplierCode: po.supplier.supplierCode,
    supplierTin: po.supplier.tinNumber,
    projectName: po.project ? po.project.name : "Central Depot / General Stock",
    projectId: po.projectId,
    status: po.status,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialId: l.materialId,
      materialName: l.material.name,
      materialCode: l.material.code,
      uom: l.material.uom,
      quantity: Number(l.quantity),
      receivedQuantity: Number(l.receivedQuantity || 0),
      unitPrice: Number(l.unitPrice),
    })),
  }));

  // Compute total stock valuation across all materials and stores
  const totalStockValuation = materials.reduce((sum, m) => {
    const totalQty = m.inventory.reduce(
      (acc, inv) => acc + inv.quantityOnHand,
      0
    );
    return sum + totalQty * m.unitCost;
  }, 0);

  // Low stock alerts: total quantity on hand <= cumulative reorderLevel or <= 20
  const lowStockCount = materials.filter((m) => {
    const totalQty = m.inventory.reduce(
      (acc, inv) => acc + inv.quantityOnHand,
      0
    );
    const reorder = m.inventory.reduce(
      (acc, inv) => acc + inv.reorderLevel,
      0
    ) || 20;
    return totalQty <= reorder;
  }).length;

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <InventoryClientView
        materials={materials}
        stores={stores}
        projects={projects}
        transactions={transactions}
        totalStockValuation={totalStockValuation}
        lowStockCount={lowStockCount}
        approvedPurchaseOrders={approvedPurchaseOrders}
      />
    </div>
  );
}
