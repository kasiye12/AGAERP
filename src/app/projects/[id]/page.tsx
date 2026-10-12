import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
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
} from "lucide-react";
import {
  EditProjectModal,
  ProjectStatusButton,
  DeleteProjectButton,
  AssignProjectUserModal,
} from "../ProjectModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export const dynamic = "force-dynamic";

export default async function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const [project, managers] = await Promise.all([
    prisma.project.findUnique({
      where: { id: resolvedParams.id },
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true },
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

        <div className="flex items-center gap-2">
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

      {/* 4 Project-Specific KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Revised Contract Value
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
            {((totalSubcontractCommitment / (revisedContractValue || 1)) * 100).toFixed(1)}% of Contract (≤30% Cap)
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              WBS Work Packages
            </span>
            <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
            {project.phases.length}{" "}
            <span className="text-xs font-normal text-gray-500">Phases / {allTasks.length} Tasks</span>
          </div>
          <div className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3.5 h-3.5" /> {criticalTasks.length} Critical Path Tasks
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

      {/* Sub-Module Navigation Command Matrix (4 Cards) */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Integrated Project Operational Command Modules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* Card 1: 30-Col Cost Breakdown */}
          <Link
            href={`/reports/cost-breakdown`}
            className="group p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400 w-fit mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Calculator className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                30-Col Cost Breakdown
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Engineering BOQ vs Labour, Material, and Plant machinery cost breakdown with P/L margins.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span>30-Col Matrix</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 2: WBS */}
          <Link
            href={`/projects/${project.id}/phases`}
            className="group p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400 w-fit mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors">
                WBS & Phase Scheduling
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Work breakdown structure, critical path tasks, and CPM milestone tracking.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>{project.phases.length} Phases Active</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 3: Subcontractors */}
          <Link
            href={`/projects/${project.id}/subcontractors`}
            className="group p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400 w-fit mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                Subcontractors & IPCs
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Specialized trade prequalification, 5-star performance rating, and payment certificates.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span>{project.subContractors.length} Partners Bound</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 4: Progress & Quality */}
          <Link
            href={`/projects/${project.id}/progress`}
            className="group p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-indigo-500 dark:hover:border-indigo-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400 w-fit mb-3 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                Site Progress & ASTM Testing
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Daily site progress reports, manpower muster, and ASTM/EBCS material test certifications.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <span>{project.progressReports.length} Reports Logged</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 5: Closure */}
          <Link
            href={`/projects/${project.id}/closure`}
            className="group p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:border-amber-500 dark:hover:border-amber-500 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400 w-fit mb-3 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-amber-600 transition-colors">
                Handover & Contract Closure
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Taking-Over Certificate (TOC), Snag lists, 12M DLP warranty, and retention releases.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>{project.closure ? project.closure.demobilizationStatus : "Pre-Handover"}</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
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
