import { prisma } from "@/lib/prisma";
import { InventoryClientView } from "./InventoryClientView";

export const dynamic = "force-dynamic";

export default async function InventoryDashboardPage() {
  const [materials, stores, projects, transactions] = await Promise.all([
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
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.inventoryTransaction.findMany({
      orderBy: { date: "desc" },
      take: 30,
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
  ]);

  // Compute total stock valuation across all materials and stores
  const totalStockValuation = materials.reduce((sum, m) => {
    const totalQty = m.inventory.reduce(
      (acc, inv) => acc + Number(inv.quantityOnHand),
      0
    );
    const unitCost = Number(m.unitCost || 0);
    return sum + totalQty * unitCost;
  }, 0);

  // Low stock alerts: total quantity on hand <= 20 or <= reorderLevel
  const lowStockCount = materials.filter((m) => {
    const totalQty = m.inventory.reduce(
      (acc, inv) => acc + Number(inv.quantityOnHand),
      0
    );
    return totalQty <= 20;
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
      />
    </div>
  );
}
