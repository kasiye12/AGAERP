import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  BarChart3,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  Activity,
  Briefcase,
  Layers,
  Truck,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  FileText,
  AlertCircle,
  Clock,
  ArrowRight,
} from "lucide-react";

export default async function AnalyticsPage() {
  const alerts = await prisma.systemAlert.findMany({
    include: { project: true },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  const auditFindings = await prisma.auditFinding.findMany({
    where: { isResolved: false },
    include: { auditPlan: true },
    orderBy: { findingCode: "desc" },
    take: 6,
  });

  const projects = await prisma.project.findMany({
    include: {
      budgets: true,
      transactions: true,
      contracts: true,
      progressReports: {
        orderBy: { reportDate: "desc" },
        take: 1,
      },
      subContractors: {
        include: { paymentCertificates: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const equipmentList = await prisma.equipment.findMany();
  const purchaseOrders = await prisma.purchaseOrder.findMany();

  // Financial aggregates
  const totalPortfolioValue = projects.reduce((acc, p) => {
    const cVal =
      p.contracts && p.contracts.length > 0
        ? Number(p.contracts[0].revisedValue || p.contracts[0].contractValue || 0)
        : p.budget
        ? Number(p.budget)
        : 0;
    return acc + cVal;
  }, 0);

  const totalBudgetAllocated = projects.reduce(
    (acc, p) =>
      acc +
      p.budgets.reduce(
        (bAcc, b) => bAcc + Number(b.totalAmount || b.allocatedAmount || 0),
        0
      ),
    0
  );

  const totalBudgetSpent = projects.reduce(
    (acc, p) =>
      acc +
      p.budgets.reduce((bAcc, b) => bAcc + Number(b.utilizedAmount || 0), 0),
    0
  );

  const overallBurnRate =
    totalBudgetAllocated > 0
      ? ((totalBudgetSpent / totalBudgetAllocated) * 100).toFixed(1)
      : "0.0";

  // Equipment fleet breakdown
  const totalEquipment = equipmentList.length;
  const deployedEquipment = equipmentList.filter(
    (e) => e.status === "DEPLOYED"
  ).length;
  const maintenanceEquipment = equipmentList.filter(
    (e) => e.status === "MAINTENANCE"
  ).length;
  const availableEquipment = equipmentList.filter(
    (e) => e.status === "AVAILABLE"
  ).length;

  // Subcontract & Procurement Totals
  const totalSubcontractCertified = projects.reduce(
    (acc, p) =>
      acc +
      p.subContractors.reduce(
        (scAcc, sc) =>
          scAcc +
          sc.paymentCertificates.reduce(
            (pcAcc, pc) => pcAcc + Number(pc.amount),
            0
          ),
        0
      ),
    0
  );

  const totalProcurementSpend = purchaseOrders.reduce(
    (acc, po) => acc + Number(po.totalAmount || 0),
    0
  );

  const criticalAlertsCount =
    alerts.filter((a) => a.severity === "CRITICAL").length +
    auditFindings.filter((f) => f.severity === "CRITICAL").length;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Executive Business Intelligence (BI-BA)
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Real-time portfolio performance, Earned Value metrics, cash burn variance, and risk radar
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/reports?domain=projects"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
            Export Tabular Reports
          </Link>
          <Link
            href="/approvals"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-2xs"
          >
            <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
            Approvals Inbox
          </Link>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Portfolio Contract Value
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-gray-900 dark:text-white font-mono">
              {totalPortfolioValue > 0
                ? `${totalPortfolioValue.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`
                : "0 ETB"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Across <strong className="text-gray-800 dark:text-gray-200">{projects.length}</strong> infrastructure projects
            </p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Budget Burn vs Ceiling
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg text-indigo-600 dark:text-indigo-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">
              {totalBudgetSpent.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Of <span className="font-mono font-semibold">{totalBudgetAllocated.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB</span> allocated ({overallBurnRate}% burn)
            </p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Fleet Mobilization Rate
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg text-emerald-600 dark:text-emerald-400">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
              {totalEquipment > 0
                ? `${Math.round((deployedEquipment / totalEquipment) * 100)}%`
                : "0%"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {deployedEquipment} of {totalEquipment} heavy units active on sites
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Critical Risk Radar
            </span>
            <div className="p-2 bg-red-50 dark:bg-red-950/60 rounded-lg text-red-600 dark:text-red-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-red-600 dark:text-red-400 font-mono">
              {criticalAlertsCount}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Critical alerts and open technical audit findings
            </p>
          </div>
        </div>
      </div>

      {/* Analytical Charts & Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project Variance & Earned Value Card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Project Budget Variance & Physical Progress
              </h3>
            </div>
            <Link
              href="/finance/budget"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Budget Center
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-2.5 px-3 text-left">Project Name</th>
                  <th className="py-2.5 px-3 text-right">Budget Ceiling</th>
                  <th className="py-2.5 px-3 text-right">Actual Spent</th>
                  <th className="py-2.5 px-3 text-right">Burn Rate (%)</th>
                  <th className="py-2.5 px-3 text-right">Site Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {projects.map((p) => {
                  const budget = p.budgets.reduce(
                    (acc, b) =>
                      acc + Number(b.totalAmount || b.allocatedAmount || 0),
                    0
                  );
                  const spent = p.budgets.reduce(
                    (acc, b) => acc + Number(b.utilizedAmount || 0),
                    0
                  );
                  const burn = budget > 0 ? (spent / budget) * 100 : 0;
                  const latestProgress =
                    p.progressReports.length > 0
                      ? Number(p.progressReports[0].completionLevel)
                      : 0;

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <Link
                          href={`/projects/${p.id}`}
                          className="font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          {p.name}
                        </Link>
                        <span className="block text-[10px] font-mono text-gray-400">
                          {p.code}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                        {budget > 0 ? `${budget.toLocaleString()} ETB` : "Not Set"}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {spent.toLocaleString()} ETB
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-gray-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                burn >= 90
                                  ? "bg-red-500"
                                  : burn >= 75
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                              }`}
                              style={{ width: `${Math.min(burn, 100)}%` }}
                            />
                          </div>
                          <span
                            className={`font-mono font-bold text-[11px] ${
                              burn >= 90
                                ? "text-red-600"
                                : burn >= 75
                                ? "text-amber-600"
                                : "text-emerald-600"
                            }`}
                          >
                            {burn.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                        {latestProgress.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Fleet & Resource Allocation Distribution */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Equipment & Plant Allocation
              </h3>
            </div>
            <Link
              href="/equipment/deployment"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Deployments
            </Link>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600 dark:text-gray-300 font-medium">
                  Deployed on Active Sites
                </span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {deployedEquipment} units ({totalEquipment > 0 ? Math.round((deployedEquipment / totalEquipment) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full"
                  style={{
                    width: `${totalEquipment > 0 ? (deployedEquipment / totalEquipment) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600 dark:text-gray-300 font-medium">
                  Available in Base Depot
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {availableEquipment} units ({totalEquipment > 0 ? Math.round((availableEquipment / totalEquipment) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full"
                  style={{
                    width: `${totalEquipment > 0 ? (availableEquipment / totalEquipment) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600 dark:text-gray-300 font-medium">
                  Under Preventive Maintenance / Repair
                </span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {maintenanceEquipment} units ({totalEquipment > 0 ? Math.round((maintenanceEquipment / totalEquipment) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full"
                  style={{
                    width: `${totalEquipment > 0 ? (maintenanceEquipment / totalEquipment) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
              Commercial Commitments
            </h4>
            <div className="flex items-center justify-between text-xs py-1">
              <span className="text-gray-500">Certified Subcontracts:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">
                {totalSubcontractCertified.toLocaleString()} ETB
              </span>
            </div>
            <div className="flex items-center justify-between text-xs py-1">
              <span className="text-gray-500">Purchase Orders Issued:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">
                {totalProcurementSpend.toLocaleString()} ETB
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Early Warning Radar & Audit Findings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Alerts */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Early Warning System & Telemetry
              </h3>
            </div>
            <span className="text-xs text-gray-400">Automated Thresholds</span>
          </div>

          <div className="space-y-3">
            {alerts.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-4 text-center">
                Zero active system warnings. All parameters within safe limits.
              </p>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                    alert.severity === "CRITICAL"
                      ? "bg-red-50/60 border-red-200 dark:bg-red-950/20 dark:border-red-900/60"
                      : alert.severity === "WARNING"
                      ? "bg-amber-50/60 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/60"
                      : "bg-blue-50/60 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/60"
                  }`}
                >
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      alert.severity === "CRITICAL"
                        ? "text-red-600"
                        : alert.severity === "WARNING"
                        ? "text-amber-600"
                        : "text-blue-600"
                    }`}
                  />
                  <div className="space-y-0.5 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-900 dark:text-white">
                        {alert.title}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded bg-white/70 dark:bg-slate-800 text-gray-600 dark:text-gray-300">
                        {alert.category}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300">
                      {alert.description}
                    </p>
                    {alert.project && (
                      <span className="text-[10px] text-gray-500 font-semibold block pt-0.5">
                        Site: {alert.project.name}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Technical Audit Findings */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Open Technical Audit & Oversight Findings
              </h3>
            </div>
            <Link
              href="/audit"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Audit Hub
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {auditFindings.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-4 text-center">
                No unresolved audit findings logged.
              </p>
            ) : (
              auditFindings.map((finding) => (
                <div
                  key={finding.id}
                  className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/40 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          finding.severity === "CRITICAL"
                            ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                            : finding.severity === "HIGH"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        }`}
                      >
                        {finding.severity}
                      </span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {finding.findingCode}
                      </span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300 text-[11px]">
                      {finding.description}
                    </p>
                    <span className="text-[10px] text-gray-400 block">
                      Plan: {finding.auditPlan.title}
                    </span>
                  </div>

                  <Link
                    href="/audit"
                    className="shrink-0 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Resolve →
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
