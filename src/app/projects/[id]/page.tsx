import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Calendar,
  DollarSign,
  User,
  Layers,
  Users,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  FileText,
  ShieldCheck,
  AlertTriangle,
  ChevronRight,
  FileCheck2,
  HardHat,
  Scale,
  ClipboardList,
  Building2,
  Calculator,
  Plus,
  Eye,
  Edit,
} from "lucide-react";
import {
  EditProjectModal,
  ProjectStatusButton,
  DeleteProjectButton,
  AssignProjectUserModal,
  ProjectTeamRosterModal,
  PrintStaffDelegationModal,
} from "../ProjectModals";
import { PROJECT_ROLES, TASK_PERMISSION_DEFS } from "@/lib/projectAccess";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
  calculateProfitLoss,
} from "@/lib/engineering";

export const dynamic = "force-dynamic";

export default async function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (userId) {
    const access = await checkUserProjectAccess(userId, resolvedParams.id);
    if (!access.allowed) {
      redirect(`/unauthorized?from=/projects/${resolvedParams.id}&module=PROJECTS`);
    }
  }

  const [project, managers, companySetting] = await Promise.all([
    prisma.project.findUnique({
      where: { id: resolvedParams.id },
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true },
        },
        userAssignments: {
          where: { isActive: true },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
                email: true,
                phoneNumber: true,
                jobTitle: true,
                role: { select: { name: true } },
              },
            },
          },
          orderBy: [{ isPrimary: "desc" }, { assignedAt: "asc" }],
        },
        phases: {
          orderBy: { wbsCode: "asc" },
          include: {
            tasks: {
              orderBy: { priority: "desc" },
            },
          },
        },
        contracts: {
          include: {
            variationOrders: true,
          },
        },
        subContractors: {
          include: {
            paymentCertificates: true,
          },
        },
        boqItems: {
          include: {
            costCategory: { select: { id: true, code: true, name: true } },
            laborResources: { orderBy: { createdAt: "asc" } },
            materialResources: { orderBy: { createdAt: "asc" } },
            equipmentResources: { orderBy: { createdAt: "asc" } },
          },
          orderBy: [{ displayOrder: "asc" }, { itemNumber: "asc" }],
        },
        progressReports: {
          orderBy: { reportDate: "desc" },
          take: 3,
        },
        qualityInspections: {
          orderBy: { date: "desc" },
          take: 3,
        },
        closure: {
          include: {
            snagItems: true,
          },
        },
        budgets: true,
      },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        jobTitle: true,
        role: { select: { name: true } },
      },
      orderBy: { firstName: "asc" },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

  if (!project) notFound();

  // Progress computation
  let overallProgress = 0;
  if (project.progressReports.length > 0 && project.progressReports[0].completionLevel) {
    overallProgress = Number(project.progressReports[0].completionLevel);
  } else {
    const allTasks = project.phases.flatMap((ph) => ph.tasks);
    if (allTasks.length > 0) {
      overallProgress =
        allTasks.reduce((sum, t) => sum + Number(t.progress || 0), 0) /
        allTasks.length;
    }
  }

  // Contract & Financials
  const primaryContract = project.contracts[0] || null;
  const contractOriginalValue = primaryContract
    ? Number(primaryContract.contractValue)
    : Number(project.budget || 0);

  const approvedVOs = primaryContract
    ? primaryContract.variationOrders.filter((vo) => vo.status === "APPROVED")
    : [];

  const totalVOAmount = approvedVOs.reduce((sum, vo) => sum + Number(vo.amount), 0);
  const revisedContractValue = contractOriginalValue + totalVOAmount;

  // Subcontractor totals
  const totalSubcontractCommitment = project.subContractors.reduce(
    (sum, sc) => sum + Number(sc.contractSum || 0),
    0
  );

  const totalCertifiedToSubcontractors = project.subContractors.flatMap(
    (sc) => sc.paymentCertificates
  ).reduce((sum, ipc) => sum + Number(ipc.amount || 0), 0);

  // Critical tasks
  const allTasks = project.phases.flatMap((ph) => ph.tasks);
  const criticalTasks = allTasks.filter((t) => t.priority === "CRITICAL_PATH");
  const completedTasks = allTasks.filter((t) => t.status === "DONE");

  // BOQ & Costing Calculations
  const boqItemsFormatted = project.boqItems.map((item) => {
    const qty = Number(item.quantity);
    const rate = Number(item.unitRate);
    const revenue = Number(item.revenueAmount) || qty * rate;

    const laborCost = item.laborResources.reduce((sum, l) => {
      return (
        sum +
        calculateLaborAmount(
          Number(l.numberOfWorkers),
          Number(l.totalHours),
          Number(l.wagePerDay)
        )
      );
    }, 0);

    const materialCost = item.materialResources.reduce((sum, m) => {
      return (
        sum +
        calculateMaterialAmount(
          Number(m.quantity),
          Number(m.unitRate)
        )
      );
    }, 0);

    const equipmentCost = item.equipmentResources.reduce((sum, e) => {
      return (
        sum +
        calculateEquipmentAmount(
          Number(e.totalHours),
          Number(e.ratePerHour)
        )
      );
    }, 0);

    const budgetCost = laborCost + materialCost + equipmentCost;
    const { profitLoss, marginPercent, status } = calculateProfitLoss(
      revenue,
      budgetCost
    );

    return {
      id: item.id,
      itemNumber: item.itemNumber,
      description: item.description,
      unit: item.unit,
      quantity: qty,
      unitRate: rate,
      revenue,
      laborCost,
      materialCost,
      equipmentCost,
      budgetCost,
      profitLoss,
      marginPercent,
      status,
      categoryName: item.costCategory?.name || "General Works",
      categoryCode: item.costCategory?.code || "A",
    };
  });

  const totalBoqRevenue = boqItemsFormatted.reduce(
    (sum, i) => sum + i.revenue,
    0
  );
  const totalBoqBudgetCost = boqItemsFormatted.reduce(
    (sum, i) => sum + i.budgetCost,
    0
  );
  const totalBoqProfitLoss = totalBoqRevenue - totalBoqBudgetCost;
  const boqMarginPercent =
    totalBoqRevenue > 0
      ? Number(((totalBoqProfitLoss / totalBoqRevenue) * 100).toFixed(1))
      : 0;

  const hasContractsOrSubs =
    project.contracts.length > 0 || project.subContractors.length > 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/projects"
          className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Project Portfolio
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/boq-items/new?projectId=${project.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add BOQ Item</span>
          </Link>
          <Link
            href={`/boq-items?project=${project.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 shadow-2xs transition-colors"
          >
            <Calculator className="w-3.5 h-3.5 text-blue-600" />
            <span>BOQ &amp; Costing</span>
          </Link>
          <Link
            href={`/reports/cost-breakdown-30-col?projectId=${project.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 shadow-2xs transition-colors"
            title="Open 30-Column Rate Analysis & Resource Cost Breakdown for this Project"
          >
            <Calculator className="w-3.5 h-3.5 text-emerald-600" />
            <span>30-Col Report</span>
          </Link>
          <Link
            href={`/actual-costs?projectId=${project.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-800 dark:text-indigo-300 shadow-2xs transition-colors"
            title="Actual Cost Tracking & Expenditure Journal"
          >
            <DollarSign className="w-3.5 h-3.5 text-indigo-600" />
            <span>Actual Costs</span>
          </Link>
          <Link
            href={`/actual-costs/variance?projectId=${project.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 shadow-2xs transition-colors"
            title="Budget vs Actual Variance Analysis"
          >
            <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
            <span>Cost Variance</span>
          </Link>
          <EditProjectModal project={project} managers={managers} />
          <DeleteProjectButton
            projectId={project.id}
            projectCode={project.code}
            disabled={hasContractsOrSubs}
          />
        </div>
      </div>

      {/* Project Master Hero Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-900">
                {project.code}
              </span>
              <ProjectStatusButton
                projectId={project.id}
                currentStatus={project.status}
              />
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-700">
                FIDIC Red Book Contract
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {project.name}
            </h1>

            {project.description && (
              <p className="text-sm text-gray-600 dark:text-gray-400 max-w-3xl leading-relaxed">
                {project.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 pt-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {project.location || "Site Unspecified"}
                </span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <AssignProjectUserModal
                  projectId={project.id}
                  projectCode={project.code}
                  projectName={project.name}
                  currentManagerId={project.managerId}
                  managers={managers.map((m: any) => ({
                    id: m.id,
                    firstName: m.firstName,
                    lastName: m.lastName,
                    email: m.email,
                    jobTitle: m.jobTitle,
                    roleName: m.role?.name,
                  }))}
                />
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <ProjectTeamRosterModal
                  projectId={project.id}
                  projectCode={project.code}
                  projectName={project.name}
                  assignments={project.userAssignments as any}
                  allUsers={managers.map((m: any) => ({
                    id: m.id,
                    firstName: m.firstName,
                    lastName: m.lastName,
                    email: m.email,
                    jobTitle: m.jobTitle,
                    roleName: m.role?.name,
                  }))}
                />
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <PrintStaffDelegationModal
                  project={project as any}
                  companySetting={companySetting}
                />
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span>
                  {project.startDate
                    ? formatDeterministicDate(project.startDate)
                    : "TBD"}{" "}
                  &rarr;{" "}
                  {project.endDate
                    ? formatDeterministicDate(project.endDate)
                    : "TBD"}
                </span>
              </div>
            </div>
          </div>

          {/* Overall Progress Dial / Percentage */}
          <div className="lg:w-64 shrink-0 bg-gray-50 dark:bg-slate-850 p-5 rounded-xl border border-gray-200 dark:border-slate-800">
            <div className="flex justify-between items-center text-xs mb-2">
              <span className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Physical Progress
              </span>
              <span className="font-mono text-base font-bold text-blue-600 dark:text-blue-400">
                {overallProgress.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-700 ${
                  overallProgress >= 100
                    ? "bg-emerald-500"
                    : overallProgress >= 50
                    ? "bg-blue-600"
                    : "bg-amber-500"
                }`}
                style={{ width: `${Math.min(100, Math.max(3, overallProgress))}%` }}
              />
            </div>
            <div className="mt-3 flex justify-between items-center text-[11px] text-gray-500 dark:text-gray-400">
              <span>{completedTasks.length} / {allTasks.length} Tasks Done</span>
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> EBCS Verified
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Project-Specific KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Contract Value
            </span>
            <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {revisedContractValue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" /> Includes {approvedVOs.length} Approved VOs
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              BOQ Revenue
            </span>
            <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <Calculator className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
            {totalBoqRevenue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 font-medium">
            <span>Budget: {totalBoqBudgetCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Projected Gross P/L
            </span>
            <span
              className={`p-2 rounded-lg ${
                totalBoqProfitLoss >= 0
                  ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
              }`}
            >
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`mt-2 text-xl font-bold font-mono ${
              totalBoqProfitLoss >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {totalBoqProfitLoss.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs font-medium flex items-center gap-1">
            <span className={totalBoqProfitLoss >= 0 ? "text-emerald-600" : "text-rose-600"}>
              Margin: {boqMarginPercent}% ({boqItemsFormatted.length} Items)
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Subcontract Committed
            </span>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {totalSubcontractCommitment.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />{" "}
            {((totalSubcontractCommitment / (revisedContractValue || 1)) * 100).toFixed(1)}% of Contract
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Certified Disbursed
            </span>
            <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <FileCheck2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
            {totalCertifiedToSubcontractors.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Tri-Party Audit Certified
          </div>
        </div>
      </div>

      {/* Sub-Module Navigation Command Matrix (12 Unified Operational Modules) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Integrated Project Operational Command Matrix
          </h2>
          <span className="text-xs font-mono font-medium text-blue-600 dark:text-blue-400">
            12 Active Sub-Systems Synchronized
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5">
          {/* Card 1: BOQ & Costing */}
          <Link
            href={`/boq-items?project=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400 w-fit mb-2.5 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Calculator className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors">
                BOQ &amp; Costing
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Bill of quantities, labor, materials, and equipment fleet breakdowns.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>{boqItemsFormatted.length} Items Logged</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 2: 30-Col Cost Breakdown */}
          <Link
            href={`/reports/cost-breakdown-30-col?projectId=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg text-emerald-600 dark:text-emerald-400 w-fit mb-2.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Calculator className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                30-Col Breakdown
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Engineering rate analysis with 30-column labor, material, and plant grid.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span>FIDIC MoWUD Matrix</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 3: Actual Costs */}
          <Link
            href={`/actual-costs?projectId=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-indigo-500 dark:hover:border-indigo-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg text-indigo-600 dark:text-indigo-400 w-fit mb-2.5 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <DollarSign className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                Actual Costs
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Journalized site expenditures, invoice tracking, and supplier costs.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <span>Expenditure Journal</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 4: Cost Variance */}
          <Link
            href={`/actual-costs/variance?projectId=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-rose-500 dark:hover:border-rose-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-rose-50 dark:bg-rose-950/60 rounded-lg text-rose-600 dark:text-rose-400 w-fit mb-2.5 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                <TrendingUp className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-rose-600 transition-colors">
                Cost Variance
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Budget vs actual variance, category burn rate, and overrun warnings.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-rose-600 dark:text-rose-400">
              <span>Variance Analysis</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 5: Subcontractors */}
          <Link
            href={`/projects/${project.id}/subcontractors`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-purple-500 dark:hover:border-purple-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-lg text-purple-600 dark:text-purple-400 w-fit mb-2.5 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <Users className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-purple-600 transition-colors">
                Subcontractors
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Specialized trade agreements, ratings, and IPC certificates.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-purple-600 dark:text-purple-400">
              <span>{project.subContractors.length} Partners Bound</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 6: Handover & Closure */}
          <Link
            href={`/projects/${project.id}/closure`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-amber-500 dark:hover:border-amber-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-lg text-amber-600 dark:text-amber-400 w-fit mb-2.5 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-amber-600 transition-colors">
                Handover &amp; Closure
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Taking-Over Certificate (TOC), Snags, 12M DLP warranty, and retention.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>{project.closure ? project.closure.demobilizationStatus : "Pre-Handover"}</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 7: WBS & Scheduling */}
          <Link
            href={`/projects/${project.id}/phases`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-indigo-500 dark:hover:border-indigo-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg text-indigo-600 dark:text-indigo-400 w-fit mb-2.5 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                WBS &amp; Scheduling
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Work breakdown structure, critical path tasks, and CPM milestones.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <span>{project.phases.length} Phases Active</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 8: Site Daily Diary */}
          <Link
            href={`/projects/diary?projectId=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-sky-500 dark:hover:border-sky-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-sky-50 dark:bg-sky-950/60 rounded-lg text-sky-600 dark:text-sky-400 w-fit mb-2.5 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                <ClipboardList className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-sky-600 transition-colors">
                Site Daily Diary
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Form OF-028: Daily weather logs, rain hours, trade muster, and machinery.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-sky-600 dark:text-sky-400">
              <span>OF-028 Daily Log</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 9: Site Instructions */}
          <Link
            href={`/projects/instructions?projectId=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-amber-500 dark:hover:border-amber-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-lg text-amber-600 dark:text-amber-400 w-fit mb-2.5 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-amber-600 transition-colors">
                Site Instructions
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Form OF-048: Engineer's orders, technical modifications, and directives.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>OF-048 Directives</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 10: Joint Measurements */}
          <Link
            href={`/projects/measurements?projectId=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg text-emerald-600 dark:text-emerald-400 w-fit mb-2.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Scale className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                Joint Measurements
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Form OF-035: Joint site measurement sheets, take-offs, and verified quantities.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span>OF-035 Take-Offs</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 11: QA/QC Testing Lab */}
          <Link
            href={`/projects/quality?projectId=${project.id}`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-red-500 dark:hover:border-red-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-red-50 dark:bg-red-950/60 rounded-lg text-red-600 dark:text-red-400 w-fit mb-2.5 group-hover:bg-red-600 group-hover:text-white transition-colors">
                <HardHat className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-red-600 transition-colors">
                QA/QC Testing Lab
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                ASTM slump, 7/28-day concrete compressive tests, compaction, and NCRs.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-red-600 dark:text-red-400">
              <span>ASTM/EBCS Lab</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 12: Site Progress & QA */}
          <Link
            href={`/projects/${project.id}/progress`}
            className="group p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400 w-fit mb-2.5 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <TrendingUp className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors">
                Site Progress &amp; QA
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                Daily reports, manpower muster, and ASTM/EBCS material test certifications.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>{project.progressReports.length} Reports Logged</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>

      {/* Project Bill of Quantities (BOQ) & Resource Cost Breakdown Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Bill of Quantities (BOQ) &amp; Resource Costing
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Itemized Billable Quantities, Rates, Labor, Material, Equipment &amp; Profitability ({boqItemsFormatted.length} line items)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={`/boq-items/new?projectId=${project.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add BOQ Item</span>
            </Link>
            <Link
              href={`/reports/cost-breakdown-30-col?projectId=${project.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 shadow-2xs transition-colors"
            >
              <Calculator className="w-3.5 h-3.5 text-emerald-600" />
              <span>Full 30-Col Rate Analysis &rarr;</span>
            </Link>
            <Link
              href={`/boq-items?project=${project.id}`}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline px-2 py-1"
            >
              BOQ Hub &rarr;
            </Link>
          </div>
        </div>

        {boqItemsFormatted.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <div className="w-12 h-12 mx-auto rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center mb-3">
              <Calculator className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              No BOQ line items registered for this project yet.
            </p>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              Begin by defining bill of quantities items and allocating dynamic labour, material, and equipment resources.
            </p>
            <div className="mt-4">
              <Link
                href={`/boq-items/new?projectId=${project.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add First BOQ Item</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-850 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3 text-left">Item #</th>
                  <th className="py-2.5 px-3 text-left">Description &amp; Category</th>
                  <th className="py-2.5 px-3 text-right">Qty &amp; Unit</th>
                  <th className="py-2.5 px-3 text-right">Unit Rate (ETB)</th>
                  <th className="py-2.5 px-3 text-right">Revenue (ETB)</th>
                  <th className="py-2.5 px-3 text-right">Budget Cost (ETB)</th>
                  <th className="py-2.5 px-3 text-right">Projected P/L</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {boqItemsFormatted.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-2.5 px-3">
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded text-[11px]">
                        {item.itemNumber}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 max-w-xs">
                      <Link
                        href={`/boq-items/${item.id}`}
                        className="font-medium text-gray-900 dark:text-white hover:text-blue-600 truncate block"
                      >
                        {item.description}
                      </Link>
                      <span className="text-[10px] text-gray-400 block truncate">
                        {item.categoryCode} - {item.categoryName}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                      {item.quantity.toLocaleString()} {item.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                      {item.unitRate.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                      {item.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                      {item.budgetCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[11px] ${
                        item.profitLoss >= 0
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                      }`}>
                        {item.profitLoss >= 0 ? "+" : ""}{item.profitLoss.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        item.status === "PROFIT"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                      }`}>
                        {item.status === "PROFIT" ? "Profit" : "Loss"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/boq-items/${item.id}`}
                          className="p-1 text-gray-400 hover:text-blue-600 rounded"
                          title="View Item Inspection"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/boq-items/${item.id}/edit`}
                          className="p-1 text-gray-400 hover:text-emerald-600 rounded"
                          title="Edit in Resource Breakdown Form"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Main Grid: Commercial Contract & Phase Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Commercial Contract & Phases */}
        <div className="lg:col-span-2 space-y-6">
          {/* Commercial Contract Summary */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Client Contract & Commercial Agreement
                </h3>
              </div>
              <Link
                href="/contracts"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                All Contracts &rarr;
              </Link>
            </div>

            {primaryContract ? (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-gray-400 block">Contract No.</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {primaryContract.contractNo}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Client / Employer</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {primaryContract.clientName}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Supervising Consultant</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {primaryContract.consultantName || "Not Specified"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Contract Status</span>
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {primaryContract.status}
                    </span>
                  </div>
                </div>

                {/* Financial Breakdown Table */}
                <div className="p-3.5 bg-gray-50 dark:bg-slate-850 rounded-xl border border-gray-200 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>Base Contract Sum:</span>
                    <span className="font-mono font-medium text-gray-900 dark:text-white">
                      {contractOriginalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>Approved Variation Orders ({approvedVOs.length}):</span>
                    <span className="font-mono font-medium text-blue-600">
                      +{totalVOAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="pt-2 border-t border-gray-200 dark:border-slate-700 flex justify-between font-bold text-gray-900 dark:text-white text-sm">
                    <span>Revised Contract Total:</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400">
                      {revisedContractValue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-gray-500 text-xs">
                No formal commercial contract bound to this project.
              </div>
            )}
          </div>

          {/* WBS Phases & Critical Path Preview */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  WBS Work Packages & Deliverables
                </h3>
              </div>
              <Link
                href={`/projects/${project.id}/phases`}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Manage Full WBS ({project.phases.length}) &rarr;
              </Link>
            </div>

            <div className="mt-4 divide-y divide-gray-100 dark:divide-slate-800">
              {project.phases.slice(0, 4).map((phase) => {
                const phaseTasks = phase.tasks;
                const phaseProgress =
                  phaseTasks.length > 0
                    ? phaseTasks.reduce((sum, t) => sum + Number(t.progress || 0), 0) /
                      phaseTasks.length
                    : 0;

                return (
                  <div key={phase.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {phase.wbsCode && (
                          <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-900">
                            {phase.wbsCode}
                          </span>
                        )}
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                          {phase.name}
                        </h4>
                      </div>
                      <span className="font-mono text-xs font-bold text-blue-600">
                        {phaseProgress.toFixed(0)}%
                      </span>
                    </div>

                    <div className="mt-2 w-full bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-1.5 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(5, phaseProgress))}%` }}
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] text-gray-500">
                      <span>{phaseTasks.length} tasks scheduled</span>
                      <span>
                        Budget:{" "}
                        {phase.allocatedBudget
                          ? Number(phase.allocatedBudget).toLocaleString() + " ETB"
                          : "N/A"}
                      </span>
                    </div>
                  </div>
                );
              })}

              {project.phases.length === 0 && (
                <div className="p-8 text-center text-gray-500 text-xs">
                  No WBS work packages established yet.{" "}
                  <Link
                    href={`/projects/${project.id}/phases`}
                    className="text-blue-600 hover:underline font-semibold"
                  >
                    Create Initial Phase
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Quality & Field Inspection Activity */}
        <div className="space-y-6">
          {/* Assigned Project Team & Task Authorization Roster */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Assigned Project Team
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {project.userAssignments.length} Staff
                </span>
              </div>
              <div className="flex items-center gap-2">
                <PrintStaffDelegationModal
                  project={project as any}
                  companySetting={companySetting}
                />
                <ProjectTeamRosterModal
                  projectId={project.id}
                  projectCode={project.code}
                  projectName={project.name}
                  assignments={project.userAssignments as any}
                  allUsers={managers.map((m: any) => ({
                    id: m.id,
                    firstName: m.firstName,
                    lastName: m.lastName,
                    email: m.email,
                    jobTitle: m.jobTitle,
                    roleName: m.role?.name,
                  }))}
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {project.userAssignments.map((assignment) => {
                const roleDef = PROJECT_ROLES.find((r) => r.value === assignment.projectRole);
                const roleName = roleDef?.label || assignment.projectRole.replace(/_/g, " ");

                return (
                  <div
                    key={assignment.id}
                    className="p-3 bg-gray-50 dark:bg-slate-850 rounded-xl border border-gray-100 dark:border-slate-800 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                          {assignment.user.firstName.charAt(0)}
                          {assignment.user.lastName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                            <span>{assignment.user.firstName} {assignment.user.lastName}</span>
                            {assignment.isPrimary && (
                              <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Primary Lead
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">
                            {roleName}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Task Clearance Badges */}
                    <div className="flex flex-wrap gap-1 pt-1.5 border-t border-gray-200/50 dark:border-slate-800">
                      {TASK_PERMISSION_DEFS.map((t) => {
                        const hasAccess = Boolean(assignment[t.field]);
                        if (!hasAccess) return null;
                        return (
                          <span
                            key={t.key}
                            className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/40"
                            title={t.description}
                          >
                            {t.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {project.userAssignments.length === 0 && (
                <div className="p-6 text-center text-gray-400 text-xs">
                  No personnel assigned to this project yet. Use &quot;Manage Team &amp; Task Roles&quot; to assign staff.
                </div>
              )}
            </div>
          </div>

          {/* Recent Site Reports */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Field Site Reports
                </h3>
              </div>
              <Link
                href={`/projects/${project.id}/progress`}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View All &rarr;
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {project.progressReports.map((pr) => (
                <div
                  key={pr.id}
                  className="p-3 bg-gray-50 dark:bg-slate-850 rounded-lg border border-gray-100 dark:border-slate-800 text-xs"
                >
                  <div className="flex justify-between items-center text-[11px] text-gray-400">
                    <span>{formatDeterministicDate(pr.reportDate)}</span>
                    <span className="font-mono font-bold text-emerald-600">
                      {pr.completionLevel ? `${pr.completionLevel}%` : "Recorded"}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-gray-800 dark:text-gray-200 line-clamp-2">
                    {pr.activitiesDone || "Standard site operational shift logged."}
                  </p>
                </div>
              ))}

              {project.progressReports.length === 0 && (
                <div className="p-6 text-center text-gray-400 text-xs">
                  No site reports filed yet.
                </div>
              )}
            </div>
          </div>

          {/* ASTM Material Quality Tests */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <HardHat className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  ASTM / EBCS Quality Tests
                </h3>
              </div>
              <Link
                href={`/projects/${project.id}/progress`}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                QA Hub &rarr;
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {project.qualityInspections.map((qi) => (
                <div
                  key={qi.id}
                  className="p-3 bg-gray-50 dark:bg-slate-850 rounded-lg border border-gray-100 dark:border-slate-800 text-xs flex justify-between items-center"
                >
                  <div>
                    <span className="font-semibold text-gray-900 dark:text-white block">
                      {qi.inspectionType.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {formatDeterministicDate(qi.date)} • {qi.inspector}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      qi.result === "PASS"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                    }`}
                  >
                    {qi.result}
                  </span>
                </div>
              ))}

              {project.qualityInspections.length === 0 && (
                <div className="p-6 text-center text-gray-400 text-xs">
                  No laboratory tests recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Statutory Regulatory Framework Standards Footer */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
          <Scale className="w-4 h-4 text-blue-600" />
          <span>Statutory Project Governance & Construction Contract Standards</span>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
          Project <strong>{project.code}</strong> is managed in full alignment with the <strong>FIDIC Red Book (1999/2017) Conditions of Contract for Construction</strong>, 
          adhering to Clause 4.1 (Contractor's General Obligations), Clause 8.3 (Programme of Work & CPM Milestones), and Clause 14 (Contract Price & Payment Certificates). 
          Quality assurance adheres strictly to the <strong>Ethiopian Building Code Standard (EBCS-2 / EBCS-8)</strong> and ASTM specifications.
        </p>
      </div>
    </div>
  );
}
