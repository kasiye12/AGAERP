import { prisma } from "@/lib/prisma";
import { ProjectBudgetChart, EquipmentStatusChart } from "@/components/dashboard/Charts";
import Link from "next/link";
import {
  Briefcase,
  Package,
  FileCheck2,
  Users,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Clock,
  Radio,
  Truck,
  FileText,
  DollarSign,
  Layers,
  ChevronRight,
  Activity,
  HardHat,
  ShieldCheck,
  Building2,
  Calendar,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const [
    projectCount,
    activeProjectsCount,
    projectsWithBudget,
    equipmentCount,
    equipmentGrouped,
    activeEmployeesCount,
    pendingMaterialRequests,
    pendingLeaves,
    pendingCertificates,
    criticalAlerts,
    recentAuditLogs,
    recentRequests,
  ] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: "ACTIVE" } }),
    prisma.project.findMany({
      where: { status: "ACTIVE" },
      select: { name: true, budget: true },
      take: 6,
    }),
    prisma.equipment.count(),
    prisma.equipment.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.employee.count({ where: { status: "ACTIVE" } }),
    prisma.materialRequest.count({ where: { status: "PENDING" } }),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
    prisma.paymentCertificate.count({ where: { status: "PENDING" } }),
    prisma.systemAlert.findMany({
      where: { isRead: false },
      orderBy: { createdAt: "desc" },
      take: 2,
    }),
    prisma.auditLog.findMany({
      orderBy: { timestamp: "desc" },
      take: 5,
      include: {
        user: {
          select: { firstName: true, lastName: true },
        },
      },
    }),
    prisma.materialRequest.findMany({
      take: 5,
      orderBy: { requestDate: "desc" },
      include: {
        requestor: { select: { firstName: true, lastName: true } },
        project: { select: { name: true, code: true } },
      },
    }),
  ]);

  const totalPendingApprovals =
    pendingMaterialRequests + pendingLeaves + pendingCertificates;

  // Chart data
  const budgetChartData = projectsWithBudget.map((p) => ({
    name: p.name.length > 18 ? `${p.name.substring(0, 16)}...` : p.name,
    budget: p.budget ? Number(p.budget) : 0,
  }));

  const equipmentChartData = equipmentGrouped.map((s) => ({
    name: s.status,
    value: s._count.id,
  }));

  const totalPortfolioBudget = projectsWithBudget.reduce(
    (acc, p) => acc + Number(p.budget || 0),
    0
  );

  const deployedCount =
    equipmentGrouped.find((e) => e.status === "DEPLOYED")?._count.id || 0;
  const fleetUtilizationRate =
    equipmentCount > 0 ? Math.round((deployedCount / equipmentCount) * 100) : 0;

  return (
    <div className="space-y-8 pb-16">
      {/* Executive Welcome & Live Status Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              GC-1 Enterprise Platform
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Radio className="w-3 h-3 mr-1 text-emerald-600 animate-pulse" />
              All Systems Operational
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 tracking-tight">
            TNT Construction & Trading • Executive Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time operational monitoring across civil projects, supply chain depots, heavy equipment telemetry, and workforce compliance.
          </p>
        </div>

        {/* Quick Module Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/approvals"
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all"
          >
            <FileCheck2 className="w-3.5 h-3.5 mr-1.5" />
            Approvals ({totalPendingApprovals})
          </Link>
          <Link
            href="/materials/requests/new"
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all"
          >
            <Package className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
            New Requisition
          </Link>
          <Link
            href="/equipment/deployment"
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all"
          >
            <Truck className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            Fleet Dispatch
          </Link>
          <Link
            href="/notifications"
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all"
          >
            <Activity className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
            Alerts Hub
          </Link>
        </div>
      </div>

      {/* Critical Early Warning Bulletin (if any active alerts) */}
      {criticalAlerts.length > 0 && (
        <div className="bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-xs uppercase text-amber-800 dark:text-amber-200 tracking-wider">
                Operational Early Warning Bulletin
              </span>
              <p className="text-xs text-amber-900 dark:text-amber-300 font-medium">
                {criticalAlerts[0].title}: {criticalAlerts[0].description}
              </p>
            </div>
          </div>
          <Link
            href="/notifications"
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-200 hover:underline shrink-0"
          >
            View Alert Stream &rarr;
          </Link>
        </div>
      )}

      {/* 4 Executive Enterprise KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Civil Projects */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Civil Works Portfolio
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {activeProjectsCount}
            </span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
              {projectCount} Registered
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Active Contract Value:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              ETB {(totalPortfolioBudget / 1000000).toFixed(1)}M
            </span>
          </div>
        </div>

        {/* KPI 2: Heavy Plant & Fleet Utilization */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Heavy Plant & Fleet
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {equipmentCount}
            </span>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-900">
              {fleetUtilizationRate}% Deployed
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>On Site / In Depot:</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {deployedCount} On Site • {equipmentCount - deployedCount} Yard
            </span>
          </div>
        </div>

        {/* KPI 3: Pending Executive Approvals */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pending Approvals
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {totalPendingApprovals}
            </span>
            <span className="text-xs font-medium text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
              Awaiting Sign-off
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>MRs / Leaves / IPCs:</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {pendingMaterialRequests} MR • {pendingLeaves} Lv • {pendingCertificates} IPC
            </span>
          </div>
        </div>

        {/* KPI 4: Active Workforce Headcount */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Personnel
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {activeEmployeesCount}
            </span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
              100% Compliant
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Payroll Status:</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              POEPA 18% Remitted
            </span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 shadow-xs rounded-xl p-6 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-blue-600" />
                Active Project Budget Allocations (ETB)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Contractual budget ceilings for top active civil construction works.
              </p>
            </div>
            <Link
              href="/finance/budget"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
            >
              Details <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <ProjectBudgetChart data={budgetChartData} />
        </div>

        <div className="bg-white dark:bg-slate-900 shadow-xs rounded-xl p-6 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-indigo-600" />
                Machinery Fleet Operational Distribution
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Heavy plant assets partitioned by deployment and maintenance states.
              </p>
            </div>
            <Link
              href="/equipment"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
            >
              Fleet Master <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <EquipmentStatusChart data={equipmentChartData} />
        </div>
      </div>

      {/* Bottom Operational Stream Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Material Requests */}
        <div className="bg-white dark:bg-slate-900 shadow-xs rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-600" />
              Recent Material Requests
            </h2>
            <Link
              href="/materials/requests"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center"
            >
              View All <ArrowRight className="ml-1 w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left divide-y divide-slate-100 dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="px-5 py-3">Voucher No</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Requestor</th>
                  <th className="px-5 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentRequests.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-slate-500 italic">
                      No active material requisitions
                    </td>
                  </tr>
                ) : (
                  recentRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-900 dark:text-white">
                        {req.requestNo}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {req.project?.name || "Central Yard"}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {req.requestor.firstName} {req.requestor.lastName}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            req.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : req.status === "REJECTED"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Transactional Audit Trail */}
        <div className="bg-white dark:bg-slate-900 shadow-xs rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              Live System Audit Trail
            </h2>
            <Link
              href="/settings/audit-logs"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center"
            >
              Full Security Ledger <ArrowRight className="ml-1 w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentAuditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 italic">
                No recent transactional audit entries
              </div>
            ) : (
              recentAuditLogs.map((log) => (
                <div key={log.id} className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white font-mono">
                        {log.entity}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                          log.action.includes("CREATE")
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : log.action.includes("DELETE")
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        }`}
                      >
                        {log.action}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Actor: {log.user ? `${log.user.firstName} ${log.user.lastName}` : "System Automated"}
                    </p>
                  </div>

                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
