import { prisma } from "@/lib/prisma";
import { MaterialsCatalogClient } from "./MaterialsCatalogClient";
import { Package, ChevronRight, Truck, Printer } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function MaterialsPage() {
  const [materials, stores] = await Promise.all([
    prisma.materialItem.findMany({
      include: {
        inventory: {
          include: { store: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.store.findMany({
      select: { id: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Cleanly serialize Decimals for Client Components
  const serializedMaterials = materials.map((m) => ({
    ...m,
    unitCost: Number(m.unitCost || 0),
    inventory: m.inventory.map((inv) => ({
      ...inv,
      quantityOnHand: Number(inv.quantityOnHand || 0),
      reorderLevel: Number(inv.reorderLevel || 0),
    })),
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header and Breadcrumbs */}
      <div>
        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 gap-1.5 mb-2">
          <Link href="/" className="hover:text-blue-600 transition-colors">
            ERP Central
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Materials Management (MMS)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <Package className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Materials Master Catalog & Commodities Hub (MMS)
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Central catalog for construction commodities, standard unit valuations in ETB, multi-depot stock buffers, and ESA/ERA quality standards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/materials/deliveries"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-xs transition-all hover:scale-102"
            >
              <Truck className="w-4 h-4" />
              <span>Daily Deliveries (OF-033)</span>
            </Link>
            <Link
              href="/materials/inventory/reports/daily-delivery"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition-all hover:scale-102"
            >
              <Printer className="w-4 h-4" />
              <span>OF-033 Report 🖨️</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Client Catalog Hub */}
      <MaterialsCatalogClient materials={serializedMaterials} stores={stores} />
    </div>
  );
}
