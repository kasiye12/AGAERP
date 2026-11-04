import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import Link from "next/link";
import {
  ArrowLeft,
  Edit,
  HardHat,
  Package,
  Wrench,
  Calculator,
  Clock,
  Layers,
  TrendingUp,
  Building2,
} from "lucide-react";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
  calculateProfitLoss,
} from "@/lib/engineering";

export const dynamic = "force-dynamic";

export default async function BoqItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const itemInclude = {
    project: { select: { id: true, name: true, code: true } },
    costCategory: { select: { id: true, code: true, name: true } },
    laborResources: { orderBy: { createdAt: "asc" as const } },
    materialResources: { orderBy: { createdAt: "asc" as const } },
    equipmentResources: { orderBy: { createdAt: "asc" as const } },
    actualCosts: { orderBy: { costDate: "desc" as const } },
  };

  const boqItem =
    (await prisma.boqItem.findUnique({
      where: { id: resolvedParams.id },
      include: itemInclude,
    })) ||
    (await prisma.boqItem.findFirst({
      where: { itemNumber: resolvedParams.id },
      include: itemInclude,
    }));

  if (!boqItem) {
    notFound();
  }

  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  if (userId && boqItem.projectId) {
    const access = await checkUserProjectAccess(userId, boqItem.projectId, "VIEW_FINANCIALS");
    if (!access.allowed) {
      redirect("/unauthorized");
    }
  }

  const quantity = Number(boqItem.quantity);
  const unitRate = Number(boqItem.unitRate);
  const revenue = quantity * unitRate;

  const totalLabor = boqItem.laborResources.reduce((acc, l) => {
    return (
      acc +
      calculateLaborAmount(
        Number(l.numberOfWorkers),
        Number(l.totalHours),
        Number(l.wagePerDay)
      )
    );
  }, 0);

  const totalMaterial = boqItem.materialResources.reduce((acc, m) => {
    return (
      acc +
      calculateMaterialAmount(
        Number(m.quantity),
        Number(m.unitRate)
      )
    );
  }, 0);

  const totalEquipment = boqItem.equipmentResources.reduce((acc, e) => {
    return (
      acc +
      calculateEquipmentAmount(
        Number(e.totalHours),
        Number(e.ratePerHour)
      )
    );
  }, 0);

  const totalBudget = totalLabor + totalMaterial + totalEquipment;
  const { profitLoss, marginPercent } = calculateProfitLoss(revenue, totalBudget);
  const profitMargin = marginPercent;

  const formatETB = (val: number) =>
    new Intl.NumberFormat("en-ET", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/boq-items"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 transition-colors shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                Item #{boqItem.itemNumber}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wider ${
                  boqItem.status === "completed"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : boqItem.status === "in_progress"
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {boqItem.status.replace("_", " ")}
              </span>
              {boqItem.isParent && (
                <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                  Parent Item
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {boqItem.description}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/boq-items/${boqItem.id}/edit`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm shadow-sm transition-colors"
          >
            <Edit className="w-4 h-4" />
            Edit BOQ Item
          </Link>
        </div>
      </div>

      {/* Project & Category Context Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">
                Project
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {boqItem.project.name}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                {boqItem.project.code}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">
                Cost Category
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {boqItem.costCategory?.name || "Uncategorized"}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                {boqItem.costCategory?.code || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">
                Volume / Scope
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {quantity.toLocaleString()} {boqItem.unit}
              </p>
              <p className="text-xs text-slate-500">
                Rate: {formatETB(unitRate)} ETB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">
                Scheduled Days
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {boqItem.durationDays || 0} Days
              </p>
              <p className="text-xs text-slate-500">
                Status: {boqItem.status}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Revenue
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {formatETB(revenue)}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {quantity} {boqItem.unit} &times; {formatETB(unitRate)} ETB
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Planned Budget Cost
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {formatETB(totalBudget)}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Labor + Material + Equipment
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Projected Profit / Loss
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span
              className={`text-2xl font-bold font-mono ${
                profitLoss >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatETB(profitLoss)}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Margin:{" "}
            <span
              className={`font-semibold ${
                profitMargin >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {profitMargin.toFixed(1)}%
            </span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Cost Distribution
          </p>
          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <HardHat className="w-3.5 h-3.5 text-amber-500" /> Labor:
              </span>
              <span className="font-mono font-medium">{formatETB(totalLabor)} ETB</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-blue-500" /> Material:
              </span>
              <span className="font-mono font-medium">{formatETB(totalMaterial)} ETB</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-purple-500" /> Equipment:
              </span>
              <span className="font-mono font-medium">{formatETB(totalEquipment)} ETB</span>
            </div>
          </div>
        </div>
      </div>

      {/* Resource Breakdown Sections */}
      <div className="space-y-6">
        {/* Labor Resources Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
            <div className="flex items-center gap-2">
              <HardHat className="w-5 h-5 text-amber-500" />
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Labor Resources ({boqItem.laborResources.length})
              </h2>
            </div>
            <span className="text-sm font-semibold font-mono text-slate-900 dark:text-white">
              Total: {formatETB(totalLabor)} ETB
            </span>
          </div>
          {boqItem.laborResources.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 italic text-center">
              No labor resources allocated to this item.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3">Trade Name</th>
                    <th className="px-6 py-3 text-right">Workers</th>
                    <th className="px-6 py-3 text-right">Total Hours</th>
                    <th className="px-6 py-3 text-right">Wage / Day (ETB)</th>
                    <th className="px-6 py-3 text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {boqItem.laborResources.map((item) => {
                    const amt = calculateLaborAmount(
                      Number(item.numberOfWorkers),
                      Number(item.totalHours),
                      Number(item.wagePerDay)
                    );
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-3 font-medium text-slate-900 dark:text-white">
                          {item.tradeName}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {Number(item.numberOfWorkers)}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {Number(item.totalHours)}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {formatETB(Number(item.wagePerDay))}
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {formatETB(amt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Material Resources Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-500" />
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Material Resources ({boqItem.materialResources.length})
              </h2>
            </div>
            <span className="text-sm font-semibold font-mono text-slate-900 dark:text-white">
              Total: {formatETB(totalMaterial)} ETB
            </span>
          </div>
          {boqItem.materialResources.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 italic text-center">
              No material resources allocated to this item.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3">Material Description</th>
                    <th className="px-6 py-3 text-center">Unit</th>
                    <th className="px-6 py-3 text-right">Quantity</th>
                    <th className="px-6 py-3 text-right">Unit Rate (ETB)</th>
                    <th className="px-6 py-3 text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {boqItem.materialResources.map((item) => {
                    const amt = calculateMaterialAmount(
                      Number(item.quantity),
                      Number(item.unitRate)
                    );
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-3 font-medium text-slate-900 dark:text-white">
                          {item.description}
                        </td>
                        <td className="px-6 py-3 text-center">
                          <span className="px-2 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-800 font-mono">
                            {item.unit}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {Number(item.quantity).toLocaleString()}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {formatETB(Number(item.unitRate))}
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {formatETB(amt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Equipment Resources Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-purple-500" />
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Equipment Resources ({boqItem.equipmentResources.length})
              </h2>
            </div>
            <span className="text-sm font-semibold font-mono text-slate-900 dark:text-white">
              Total: {formatETB(totalEquipment)} ETB
            </span>
          </div>
          {boqItem.equipmentResources.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 italic text-center">
              No equipment resources allocated to this item.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3">Equipment Description</th>
                    <th className="px-6 py-3 text-right">Duration (Days)</th>
                    <th className="px-6 py-3 text-right">Units</th>
                    <th className="px-6 py-3 text-right">Total Hours</th>
                    <th className="px-6 py-3 text-right">Rate / Hr (ETB)</th>
                    <th className="px-6 py-3 text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {boqItem.equipmentResources.map((item) => {
                    const amt = calculateEquipmentAmount(
                      Number(item.totalHours),
                      Number(item.ratePerHour)
                    );
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-3 font-medium text-slate-900 dark:text-white">
                          {item.description}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {Number(item.durationDays)}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {Number(item.numberOfUnits)}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {Number(item.totalHours)}
                        </td>
                        <td className="px-6 py-3 text-right font-mono">
                          {formatETB(Number(item.ratePerHour))}
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {formatETB(amt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
