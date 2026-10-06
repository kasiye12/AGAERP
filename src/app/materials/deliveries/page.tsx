import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { DeliveriesClientView } from "./DeliveriesClientView";
import { getDeliveryStats } from "./actions";

export const dynamic = "force-dynamic";

export default async function DailyDeliveriesPage() {
  const [stats, initialDeliveries, distinctCategories, distinctProjects] = await Promise.all([
    getDeliveryStats(),
    prisma.dailyDeliveryLog.findMany({
      take: 500, // Load initial set for responsive client-side searching
      orderBy: [{ deliveryDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.dailyDeliveryLog.groupBy({
      by: ["category"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.dailyDeliveryLog.groupBy({
      by: ["projectName"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
  ]);

  const serializedDeliveries = initialDeliveries.map((item) => ({
    ...item,
    quantity: Number(item.quantity || 0),
    damagedQty: Number(item.damagedQty || 0),
    shortageQty: Number(item.shortageQty || 0),
    deliveryDate: item.deliveryDate ? item.deliveryDate.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));

  const availableCategories = distinctCategories.map((c) => c.category);
  const availableProjects = distinctProjects.map((p) => p.projectName);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 gap-1.5">
        <Link href="/" className="hover:text-blue-600 transition-colors">
          ERP Central
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/materials" className="hover:text-blue-600 transition-colors">
          Materials Management (MMS)
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/materials/inventory" className="hover:text-blue-600 transition-colors">
          Warehouse Inventory Hub
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Daily Delivery Register (OF/TNT/SUP/033)
        </span>
      </div>

      <DeliveriesClientView
        initialItems={serializedDeliveries}
        totalItems={stats.totalCount}
        stats={stats}
        availableCategories={availableCategories}
        availableProjects={availableProjects}
      />
    </div>
  );
}
