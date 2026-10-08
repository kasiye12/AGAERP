import { prisma } from "@/lib/prisma";
import { ProjectBudgetChart, EquipmentStatusChart } from "@/components/dashboard/Charts";
import { formatDeterministicTime } from "@/lib/dateUtils";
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

      {/* Quick Guided Walkthrough & System Orientation Navigator */}
      <details className="group bg-gradient-to-r from-blue-50/80 via-slate-50 to-indigo-50/80 dark:from-slate-900 dark:via-slate-900/90 dark:to-blue-950/30 border border-blue-200/70 dark:border-blue-900/50 rounded-2xl p-4.5 shadow-xs transition-all">
        <summary className="flex items-center justify-between cursor-pointer list-none select-none">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
                  Simple System Orientation & User Guide
                </h3>
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-100/70 dark:bg-blue-950 px-2 py-0.5 rounded-md">
                  የስርዓቱ ፈጣን መመሪያ
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Instant search, role-based modules, approvals workflow, and official cryptographic verification. Click to expand.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <SystemTourModal />
            <div className="flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 group-open:rotate-180 transition-transform">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </summary>

        <div className="mt-4 pt-4 border-t border-blue-200/60 dark:border-blue-900/40 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="p-3.5 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 shadow-2xs">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <Search className="w-3.5 h-3.5 text-blue-600" />
              <span>Instant Sidebar Search</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
              Find any screen in &lt;1 second. Type form codes (<code className="font-mono text-blue-600 font-bold">OF-028</code>, <code className="font-mono text-blue-600 font-bold">DAB-01</code>, <code className="font-mono text-blue-600 font-bold">M-19</code>, <code className="font-mono text-blue-600 font-bold">IPC</code>) or keywords in the sidebar filter.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 shadow-2xs">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Role-Based Access (RBAC)</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
              No clutter. The system automatically restricts navigation menus and operational forms to match your exact authorized job role.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 shadow-2xs">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <FileCheck2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Approvals Central Hub</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
              Consolidated sign-offs. Requisitions, leave slips, and payment certificates route to <Link href="/approvals" className="font-bold text-indigo-600 hover:underline">Approvals Hub</Link> for rapid multi-tier sign-off.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 shadow-2xs">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>Universal QR Verification</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
              Every official document carries a tamper-proof digital seal with a QR code verifiable publicly at <Link href="/verify" className="font-bold text-amber-600 hover:underline">/verify</Link>.
            </p>
          </div>
        </div>
      </details>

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
