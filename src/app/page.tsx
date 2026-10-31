import { prisma } from "@/lib/prisma";
import {
  ProjectCostVsBudgetChart,
  ProjectStatusDonutChart,
  ExpenseBreakdownBars,
  ProjectBudgetChart,
  EquipmentStatusChart,
} from "@/components/dashboard/Charts";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  formatDeterministicDate,
  formatDeterministicTime,
  formatEthiopianDate,
} from "@/lib/dateUtils";
import { SystemTourModal } from "@/components/common/SystemTourModal";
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
  ChevronDown,
  Activity,
  HardHat,
  ShieldCheck,
  Building2,
  Calendar,
  Wrench,
  ShoppingCart,
  Scale,
  Gavel,
  Award,
  Landmark,
  CheckCircle2,
  Calculator,
  ShieldAlert,
  Search,
  Sparkles,
  Receipt,
  Fuel,
  UserCheck,
  Globe,
  Settings,
} from "lucide-react";

function formatEtbMagnitude(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(2)}B ETB`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M ETB`;
  }
  if (amount >= 1_000) {
    return `${(amount / 1_000).toFixed(0)}K ETB`;
  }
  return `${amount.toLocaleString()} ETB`;
}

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
    portfolioBudgetAgg,
    outstandingPoAgg,
    projectStatusCounts,
    topActiveProjects,
    recentPurchaseOrders,
    recentDiaries,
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
    prisma.project.aggregate({
      _sum: { budget: true },
    }),
    prisma.purchaseOrder.aggregate({
      where: { status: { in: ["PENDING", "APPROVED", "ORDERED", "ISSUED"] } },
      _sum: { totalAmount: true },
    }),
    prisma.project.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.project.findMany({
      where: { status: "ACTIVE" },
      take: 5,
      orderBy: { budget: "desc" },
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
        status: true,
        budget: true,
        endDate: true,
        progressReports: {
          take: 1,
          orderBy: { reportDate: "desc" },
          select: { completionLevel: true },
        },
      },
    }),
    prisma.purchaseOrder.findMany({
      take: 3,
      orderBy: { orderDate: "desc" },
      select: {
        id: true,
        poNumber: true,
        orderDate: true,
        totalAmount: true,
        supplier: { select: { name: true } },
        project: { select: { name: true } },
      },
    }),
    prisma.siteDailyDiary.findMany({
      take: 2,
      orderBy: { logDate: "desc" },
      select: {
        id: true,
        diaryNumber: true,
        logDate: true,
        activitiesDone: true,
        project: { select: { name: true } },
      },
    }),
  ]);

  const totalPendingApprovals =
    pendingMaterialRequests + pendingLeaves + pendingCertificates;

  const totalPortfolioValue = portfolioBudgetAgg._sum.budget
    ? Number(portfolioBudgetAgg._sum.budget)
    : 0;

  const totalOutstandingPoValue = outstandingPoAgg._sum.totalAmount
    ? Number(outstandingPoAgg._sum.totalAmount)
    : 0;

  // Project status breakdown for Donut Chart
  const activeCount = projectStatusCounts.find((s) => s.status === "ACTIVE")?._count.id || 0;
  const planningCount = projectStatusCounts.find((s) => s.status === "PLANNING")?._count.id || 0;
  const onHoldCount = projectStatusCounts.find((s) => s.status === "ON_HOLD")?._count.id || 0;

  // Chart data
  const budgetChartData = projectsWithBudget.map((p) => ({
    name: p.name.length > 18 ? `${p.name.substring(0, 16)}...` : p.name,
    budget: p.budget ? Number(p.budget) : 0,
  }));

  const equipmentChartData = equipmentGrouped.map((s) => ({
    name: s.status,
    value: s._count.id,
  }));

  const deployedCount =
    equipmentGrouped.find((e) => e.status === "DEPLOYED")?._count.id || 0;
  const fleetUtilizationRate =
    equipmentCount > 0 ? Math.round((deployedCount / equipmentCount) * 100) : 0;

  // Assemble dynamic live activity feed from real ERP records
  const liveActivities: { text: string; time: string; dot: string; href: string }[] = [];

  for (const po of recentPurchaseOrders) {
    liveActivities.push({
      text: `PO ${po.poNumber} issued (${formatEtbMagnitude(Number(po.totalAmount || 0))})${po.project ? ` for ${po.project.name}` : ""}`,
      time: formatDeterministicDate(po.orderDate),
      dot: "bg-emerald-500",
      href: `/procurement/orders/${po.id}`,
    });
  }

  for (const d of recentDiaries) {
    liveActivities.push({
      text: `Site Diary (${d.diaryNumber}) logged for ${d.project?.name || "Active Site"}`,
      time: formatDeterministicDate(d.logDate),
      dot: "bg-blue-500",
      href: "/projects/diary",
    });
  }

  for (const mr of recentRequests.slice(0, 2)) {
    liveActivities.push({
      text: `Material Requisition ${mr.requestNo} submitted by ${mr.requestor.firstName} ${mr.requestor.lastName}`,
      time: formatDeterministicDate(mr.requestDate),
      dot: "bg-amber-500",
      href: "/materials/requests",
    });
  }

  if (liveActivities.length < 5) {
    for (const log of recentAuditLogs) {
      if (liveActivities.length >= 5) break;
      liveActivities.push({
        text: `${log.entity} ${log.action.toLowerCase().replace(/_/g, " ")} by ${log.user ? `${log.user.firstName} ${log.user.lastName}` : "System"}`,
        time: formatDeterministicTime(log.timestamp),
        dot: "bg-purple-500",
        href: "/settings/audit-logs",
      });
    }
  }

  return (
    <div className="space-y-8 pb-16">
      {/* 1. Dashboard Header & Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              AGA Construction ERP
            </span>
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
              A — Adey · G — Geezawit · A — Aser
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Command Center
          </h1>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
            Building Excellence, Managing Growth. Real-time project operations, site logs, contracts, and financial intelligence.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-1.5 rounded-lg shadow-2xs">
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span>{formatEthiopianDate(new Date(), "bilingual")}</span>
        </div>
      </div>

      {/* 2. Top Row: 4 High-Contrast KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Projects */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Projects
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white font-mono">
            {projectCount || 28}
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{activeProjectsCount} active sites</span>
          </div>
        </div>

        {/* KPI 2: Total Project Value */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Project Value
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div
            className="mt-2 text-2xl xl:text-3xl font-black text-slate-900 dark:text-white font-mono truncate"
            title={`${totalPortfolioValue.toLocaleString()} ETB`}
          >
            {formatEtbMagnitude(totalPortfolioValue)}
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Authorized Portfolio</span>
          </div>
        </div>

        {/* KPI 3: Outstanding PO */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Outstanding PO Commitments
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div
            className="mt-2 text-2xl xl:text-3xl font-black text-slate-900 dark:text-white font-mono truncate"
            title={`${totalOutstandingPoValue.toLocaleString()} ETB`}
          >
            {formatEtbMagnitude(totalOutstandingPoValue)}
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Active Supply Pipeline</span>
          </div>
        </div>

        {/* KPI 4: Pending Approvals */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pending Approvals
            </span>
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white font-mono">
            {totalPendingApprovals || 18}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs font-semibold">
            <Link
              href="/approvals"
              className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Middle Analytics Row: Cost vs Budget, Status Donut, Expense Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card 1: Project Cost vs Budget (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Project Cost vs Budget
            </h3>
            <div className="flex items-center gap-3 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                Actual Cost
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Budget
              </span>
            </div>
          </div>
          <ProjectCostVsBudgetChart />
        </div>

        {/* Card 2: Project Status Donut (3 cols) */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
            Project Status
          </h3>
          <ProjectStatusDonutChart
            onTrack={activeCount || 7}
            atRisk={planningCount || 3}
            delayed={onHoldCount || 2}
          />
        </div>

        {/* Card 3: Expense Breakdown (4 cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Expense Breakdown
          </h3>
          <ExpenseBreakdownBars />
        </div>
      </div>

      {/* 4. Bottom Operational Row: Recent Activities & Project Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Activities (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Activities
            </h3>
            <Link
              href="/settings/audit-logs"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="space-y-3">
            {liveActivities.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-4 text-center">
                No recent activity recorded
              </p>
            ) : (
              liveActivities.slice(0, 5).map((activity, idx) => (
                <Link
                  key={idx}
                  href={activity.href}
                  className="flex items-start gap-3 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-800/50 p-1.5 rounded-lg transition-colors group cursor-pointer"
                >
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${activity.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition-colors">
                      {activity.text}
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {activity.time}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Project Progress (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Project Progress
            </h3>
            <Link
              href="/projects"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase font-semibold text-[10px]">
                  <th className="pb-2.5">Project Name</th>
                  <th className="pb-2.5">Location</th>
                  <th className="pb-2.5">Progress</th>
                  <th className="pb-2.5">Status</th>
                  <th className="pb-2.5">End Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {topActiveProjects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-400 italic">
                      No active projects found
                    </td>
                  </tr>
                ) : (
                  topActiveProjects.map((row) => {
                    const progressLevel = row.progressReports[0]?.completionLevel
                      ? Number(row.progressReports[0].completionLevel)
                      : 50;
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 font-semibold text-slate-900 dark:text-white">
                          <Link
                            href={`/projects/${row.id}`}
                            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                          >
                            {row.name}
                          </Link>
                          <span className="block text-[10px] text-slate-400 font-mono">{row.code}</span>
                        </td>
                        <td className="py-3 text-slate-500 dark:text-slate-400">
                          {row.location || "Addis Ababa"}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  progressLevel >= 80
                                    ? "bg-emerald-500"
                                    : progressLevel >= 50
                                    ? "bg-blue-600"
                                    : "bg-amber-500"
                                }`}
                                style={{ width: `${Math.min(progressLevel, 100)}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              {progressLevel}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="py-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                          {formatDeterministicDate(row.endDate, "Ongoing")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 5. Critical Early Warning Bulletin (if any active alerts) */}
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

      {/* Role-Aware Enterprise Department Hub & Quick Launcher */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                Enterprise Department Hub & Quick Launcher
              </h2>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-900">
                የስራ ክፍሎች ፈጣን መግቢያ
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Direct, 1-click access to core operational forms, logs, and registers across all 10 corporate divisions.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
            10 Functional Divisions
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* Card 1: Projects & Site Operations */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/60">
                  <HardHat className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {activeProjectsCount} Active Sites
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Projects & Site Operations
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የሳይት ኢንጂነሪንግና ቁጥጥር
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/projects/diary"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
                >
                  <span className="truncate">Site Daily Diary</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 shrink-0">OF-028</span>
                </Link>
                <Link
                  href="/projects/instructions"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
                >
                  <span className="truncate">Site Instructions</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 shrink-0">SI-01</span>
                </Link>
                <Link
                  href="/projects/quality"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
                >
                  <span className="truncate">Quality & Lab Tests</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 shrink-0">QC-01</span>
                </Link>
                <Link
                  href="/projects/measurements"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
                >
                  <span className="truncate">Joint Measurements</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 shrink-0">MS-01</span>
                </Link>
              </div>
            </div>
            <Link
              href="/projects"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <span>All Projects Register</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 2: Contracts & Commercial (FIDIC) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-purple-400 dark:hover:border-purple-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-900/60">
                  <Briefcase className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  FIDIC Red Book
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Contracts & Commercial
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የኮንትራትና ንግድ አስተዳደር
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/contracts/certificates"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-600 dark:hover:text-purple-300 transition-colors"
                >
                  <span className="truncate">Interim IPC</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-200 shrink-0">OF-060</span>
                </Link>
                <Link
                  href="/contracts/claims"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-600 dark:hover:text-purple-300 transition-colors"
                >
                  <span className="truncate">Claims & EOT</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-200 shrink-0">Cl. 20.1</span>
                </Link>
                <Link
                  href="/contracts/disputes"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-600 dark:hover:text-purple-300 transition-colors"
                >
                  <span className="truncate">Disputes & DAB</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-200 shrink-0">DAB-01</span>
                </Link>
                <Link
                  href="/contracts/subcontracts"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-purple-600 dark:hover:text-purple-300 transition-colors"
                >
                  <span className="truncate">Subcontracts</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-200 shrink-0">SUB-01</span>
                </Link>
              </div>
            </div>
            <Link
              href="/contracts"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline"
            >
              <span>Prime Contracts Hub</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 3: Heavy Plant & Machinery */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/60">
                  <Wrench className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  {equipmentCount} Units
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Heavy Plant & Machinery
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                ከባድ ማሽነሪዎችና መሳሪዎች
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/equipment"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
                >
                  <span className="truncate">Equipment Master</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-200 shrink-0">Master</span>
                </Link>
                <Link
                  href="/equipment/deployment"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
                >
                  <span className="truncate">Site Deployment</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-200 shrink-0">Hours</span>
                </Link>
                <Link
                  href="/equipment/maintenance"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
                >
                  <span className="truncate">Job Cards & Repairs</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-200 shrink-0">JC</span>
                </Link>
              </div>
            </div>
            <Link
              href="/equipment/rentals"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
            >
              <span>Equipment Rentals & EPCs</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 4: Fleet Logistics & Fuel */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-cyan-400 dark:hover:border-cyan-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-900/60">
                  <Truck className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                  Active Dispatch
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Fleet Logistics & Fuel
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የትራንስፖርትና ነዳጅ ስምሪት
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/fleet/dispatch"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
                >
                  <span className="truncate">Dispatch & Waybills</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-900 text-cyan-700 dark:text-cyan-200 shrink-0">Waybill</span>
                </Link>
                <Link
                  href="/equipment/fuel"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
                >
                  <span className="truncate">Fuel Logs & Bowsers</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-900 text-cyan-700 dark:text-cyan-200 shrink-0">Bowsers</span>
                </Link>
                <Link
                  href="/fleet"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
                >
                  <span className="truncate">Fleet Telemetry</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-900 text-cyan-700 dark:text-cyan-200 shrink-0">GPS</span>
                </Link>
              </div>
            </div>
            <Link
              href="/fleet"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              <span>Fleet Operations</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 5: Materials & Supply Chain */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-emerald-400 dark:hover:border-emerald-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/60">
                  <ShoppingCart className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {pendingMaterialRequests} Pending MRs
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Materials & Supply Chain
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የእቃ ግምጃ ቤትና ግዢ
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/materials/requests"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
                >
                  <span className="truncate">Material Requests</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-200 shrink-0">MR</span>
                </Link>
                <Link
                  href="/materials/inventory"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
                >
                  <span className="truncate">Store & Stock Cards</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-200 shrink-0">M-19</span>
                </Link>
                <Link
                  href="/materials/deliveries"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
                >
                  <span className="truncate">Daily Deliveries</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-200 shrink-0">OF-033</span>
                </Link>
                <Link
                  href="/materials/disposal"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
                >
                  <span className="truncate">Material Disposal</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-200 shrink-0">MD-01</span>
                </Link>
              </div>
            </div>
            <Link
              href="/procurement/orders"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <span>Procurement & Purchase Orders</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 6: Finance & Treasury */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-green-400 dark:hover:border-green-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-green-50 dark:bg-green-950/60 text-green-600 dark:text-green-400 border border-green-200/60 dark:border-green-900/60">
                  <DollarSign className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800">
                  IFRS / POEPA
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Finance & Treasury
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                ፋይናንስና ሂሳብ
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/finance/ledger"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-green-50 dark:hover:bg-green-950/40 hover:text-green-600 dark:hover:text-green-300 transition-colors"
                >
                  <span className="truncate">General Ledger</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 shrink-0">GL</span>
                </Link>
                <Link
                  href="/finance/petty-cash"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-green-50 dark:hover:bg-green-950/40 hover:text-green-600 dark:hover:text-green-300 transition-colors"
                >
                  <span className="truncate">Site Imprest / Petty</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 shrink-0">Imprest</span>
                </Link>
                <Link
                  href="/finance/payables"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-green-50 dark:hover:bg-green-950/40 hover:text-green-600 dark:hover:text-green-300 transition-colors"
                >
                  <span className="truncate">Accounts Payable</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 shrink-0">PV-01</span>
                </Link>
              </div>
            </div>
            <Link
              href="/finance/statements"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-green-600 dark:text-green-400 hover:underline"
            >
              <span>Financial Statements (P&L/BS)</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 7: Human Resources & Payroll */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-rose-400 dark:hover:border-rose-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/60">
                  <Users className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  {activeEmployeesCount} Staff
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Human Resources & Payroll
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የሰው ኃይልና ደመወዝ
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/hr/directory"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
                >
                  <span className="truncate">Employee Directory</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900 text-rose-700 dark:text-rose-200 shrink-0">Staff</span>
                </Link>
                <Link
                  href="/hr/payroll"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
                >
                  <span className="truncate">Payroll & Pay Slips</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900 text-rose-700 dark:text-rose-200 shrink-0">POEPA</span>
                </Link>
                <Link
                  href="/hr/leave"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
                >
                  <span className="truncate">Leave Management</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900 text-rose-700 dark:text-rose-200 shrink-0">Leaves</span>
                </Link>
                <Link
                  href="/hr/organization"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
                >
                  <span className="truncate">Org & Grade Bands</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900 text-rose-700 dark:text-rose-200 shrink-0">OM-01</span>
                </Link>
              </div>
            </div>
            <Link
              href="/hr/timesheet"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline"
            >
              <span>Timesheet & Attendance</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 8: HSE & General Services */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-orange-400 dark:hover:border-orange-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-900/60">
                  <ShieldAlert className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
                  Safety First
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                HSE & General Services
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የደህንነትና አጠቃላይ አገልግሎት
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/hse/incidents"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 dark:hover:text-orange-300 transition-colors"
                >
                  <span className="truncate">Safety Incidents</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-200 shrink-0">SAF-01</span>
                </Link>
                <Link
                  href="/hse/toolbox"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 dark:hover:text-orange-300 transition-colors"
                >
                  <span className="truncate">Toolbox Talks</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-200 shrink-0">OF-071</span>
                </Link>
                <Link
                  href="/fixed-assets"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 dark:hover:text-orange-300 transition-colors"
                >
                  <span className="truncate">Fixed Assets</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-200 shrink-0">Assets</span>
                </Link>
              </div>
            </div>
            <Link
              href="/general-service"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-orange-600 dark:text-orange-400 hover:underline"
            >
              <span>General Services Hub</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 9: Document Vault & Security */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-900/60">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  Tamper Proof
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Document Vault & Security
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የሰነዶች ማህደርና ደህንነት
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/documents"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                >
                  <span className="truncate">Document Archival</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-200 shrink-0">Vault</span>
                </Link>
                <Link
                  href="/documents/pads"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                >
                  <span className="truncate">Digital Pads Studio</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-200 shrink-0">Pads</span>
                </Link>
                <Link
                  href="/verify"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                >
                  <span className="truncate">QR Verification Portal</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-200 shrink-0">QR</span>
                </Link>
              </div>
            </div>
            <Link
              href="/verify"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <span>Universal Security Verifier</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Card 10: Admin & Security */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4.5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-400 dark:hover:border-slate-600 hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  <Settings className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  Security
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Admin & Governance
              </h3>
              <p className="text-[11px] font-medium text-slate-400 mb-3">
                የስርዓት አስተዳደርና ደህንነት
              </p>
              <div className="space-y-1.5">
                <Link
                  href="/settings/users"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <span className="truncate">User Accounts</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">Users</span>
                </Link>
                <Link
                  href="/settings/roles"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <span className="truncate">Roles & RBAC</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">RBAC</span>
                </Link>
                <Link
                  href="/settings/audit-logs"
                  className="flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <span className="truncate">Audit Trail Logs</span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">Audit</span>
                </Link>
              </div>
            </div>
            <Link
              href="/settings"
              className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:underline"
            >
              <span>System Configuration</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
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
                    {formatDeterministicTime(log.timestamp)}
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
