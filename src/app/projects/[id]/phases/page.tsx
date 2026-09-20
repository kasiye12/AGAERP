import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Layers,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  DollarSign,
  Briefcase,
  Award,
  Activity,
  Flag,
} from "lucide-react";
import { TaskList } from "./TaskList";
import {
  NewPhaseModal,
  EditPhaseModal,
  DeletePhaseButton,
} from "./PhaseModals";

export default async function PhasesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      phases: {
        include: {
          tasks: {
            orderBy: [{ priority: "asc" }, { name: "asc" }],
          },
        },
        orderBy: [{ wbsCode: "asc" }, { startDate: "asc" }],
      },
    },
  });

  if (!project) notFound();

  // Aggregate Metrics
  const totalPhases = project.phases.length;
  const completedPhases = project.phases.filter(
    (p) => p.status === "COMPLETED"
  ).length;

  const allTasks = project.phases.flatMap((p) => p.tasks);
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === "DONE").length;
  const criticalPathTasks = allTasks.filter(
    (t) => t.priority === "CRITICAL_PATH" && t.status !== "DONE"
  ).length;

  // Weighted progress calculation
  let weightedProgress = 0;
  let totalWeightage = 0;

  project.phases.forEach((phase) => {
    const w = phase.weightage ? Number(phase.weightage) : 10;
    totalWeightage += w;

    if (phase.tasks.length > 0) {
      const avgTaskProgress =
        phase.tasks.reduce((acc, t) => acc + t.progress, 0) / phase.tasks.length;
      weightedProgress += (avgTaskProgress * w);
    } else if (phase.status === "COMPLETED") {
      weightedProgress += (100 * w);
    }
  });

  const overallScheduleProgress =
    totalWeightage > 0
      ? (weightedProgress / totalWeightage).toFixed(1)
      : totalTasks > 0
      ? ((completedTasks / totalTasks) * 100).toFixed(1)
      : "0.0";

  const totalAllocatedPhaseBudget = project.phases.reduce(
    (acc, p) => acc + (p.allocatedBudget ? Number(p.allocatedBudget) : 0),
    0
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Breadcrumb Navigation & Header */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Link
            href={`/projects/${project.id}`}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {project.name}
          </Link>
          <span className="text-gray-400 dark:text-slate-600 text-xs">/</span>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Work Breakdown Structure & Scheduling
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  WBS Phases & Deliverable Execution (PPM-WBS)
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Project: <span className="font-semibold text-gray-800 dark:text-gray-200">{project.name}</span> ({project.code}) | Work Programme & Critical Path Method
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={`/projects/${project.id}/progress`}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
            >
              <Activity className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
              Site Progress QA
            </Link>
            <NewPhaseModal projectId={project.id} />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              WBS Deliverables
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-gray-900 dark:text-white font-mono">
              {totalPhases} Phases
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {completedPhases} of {totalPhases} completed ({totalTasks} total sub-tasks)
            </p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Weighted Progress
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
              {overallScheduleProgress}%
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {completedTasks} of {totalTasks} work tasks executed
            </p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Critical Path Tasks
            </span>
            <div className="p-2 bg-red-50 dark:bg-red-950/60 rounded-lg text-red-600 dark:text-red-400">
              <Flag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-red-600 dark:text-red-400 font-mono">
              {criticalPathTasks}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Zero-float milestone deliverables requiring strict oversight
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Phase Budget Allocated
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-lg text-purple-600 dark:text-purple-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 font-mono">
              {totalAllocatedPhaseBudget > 0
                ? `${totalAllocatedPhaseBudget.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`
                : "Not Capped"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Total committed across structured WBS work packages
            </p>
          </div>
        </div>
      </div>

      {/* Master Phases Schedule List */}
      <div className="space-y-6">
        {project.phases.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xs">
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              No Work Breakdown Structure (WBS) Defined
            </h3>
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              Structure project execution into major construction phases (e.g. Substructure, Superstructure, MEP Installation, Finishes) and schedule critical path tasks.
            </p>
            <div className="mt-5">
              <NewPhaseModal projectId={project.id} />
            </div>
          </div>
        ) : (
          project.phases.map((phase) => {
            const phaseTotalTasks = phase.tasks.length;
            const phaseCompletedTasks = phase.tasks.filter(
              (t) => t.status === "DONE"
            ).length;
            const phaseAvgProgress =
              phaseTotalTasks > 0
                ? Math.round(
                    phase.tasks.reduce((acc, t) => acc + t.progress, 0) /
                      phaseTotalTasks
                  )
                : phase.status === "COMPLETED"
                ? 100
                : 0;

            const isDone = phaseAvgProgress === 100 || phase.status === "COMPLETED";

            return (
              <div
                key={phase.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all duration-150 hover:border-gray-300 dark:hover:border-slate-700"
              >
                {/* Phase Header Strip */}
                <div className="px-5 py-4 bg-gray-50/80 dark:bg-slate-950/80 border-b border-gray-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="p-1.5 bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 rounded-lg">
                        <Layers className="w-4 h-4" />
                      </span>
                      {phase.wbsCode && (
                        <span className="px-2 py-0.5 font-mono text-xs font-bold rounded-md bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {phase.wbsCode}
                        </span>
                      )}
                      <h3 className="text-base font-bold text-gray-900 dark:text-white">
                        {phase.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                          isDone
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            : phase.status === "IN_PROGRESS"
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                            : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                        }`}
                      >
                        {isDone ? "COMPLETED" : phase.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 pt-1">
                      {phase.startDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          Start: {new Date(phase.startDate).toLocaleDateString()}
                        </span>
                      )}

                      {phase.endDate && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          Target: {new Date(phase.endDate).toLocaleDateString()}
                        </span>
                      )}

                      {phase.allocatedBudget && (
                        <span className="inline-flex items-center gap-1 font-mono text-gray-700 dark:text-gray-300">
                          <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                          Budget: {Number(phase.allocatedBudget).toLocaleString()} ETB
                        </span>
                      )}

                      {phase.weightage && (
                        <span className="inline-flex items-center gap-1 font-mono text-indigo-600 dark:text-indigo-400">
                          Weight: {Number(phase.weightage).toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions & Completion Counter */}
                  <div className="flex items-center gap-3 self-start md:self-center">
                    <div className="text-right">
                      <span className="text-xs font-bold font-mono text-gray-900 dark:text-white">
                        {phaseAvgProgress}% Done
                      </span>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400">
                        {phaseCompletedTasks}/{phaseTotalTasks} tasks completed
                      </p>
                    </div>

                    <EditPhaseModal phase={phase} projectId={project.id} />
                    <DeletePhaseButton
                      phaseId={phase.id}
                      projectId={project.id}
                      name={phase.name}
                    />
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isDone
                        ? "bg-emerald-500"
                        : phaseAvgProgress > 0
                        ? "bg-blue-600"
                        : "bg-gray-300 dark:bg-slate-700"
                    }`}
                    style={{ width: `${phaseAvgProgress}%` }}
                  />
                </div>

                {/* Sub-Tasks List */}
                <div className="p-5">
                  <TaskList
                    phaseId={phase.id}
                    projectId={project.id}
                    phaseName={phase.name}
                    tasks={phase.tasks}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Statutory & FIDIC Work Programme Standards Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              FIDIC Red Book Clause 8.3 & Work Programme Schedule Standards
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Contractual program of works, Critical Path Method (CPM), and delay float evaluation
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              1. 28-Day Baseline Programme (Clause 8.3)
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Main contractor TNT submits a detailed time-scaled work programme within 28 days of commencement, demonstrating critical sequence of operations and plant deployment.
            </p>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              2. Critical Path Float & EOT Claims (Clause 8.4)
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Delays to Critical Path deliverables directly affect contractual Time for Completion, entitling the contractor to Extension of Time (EOT) under employer-risk events.
            </p>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              3. Earned Value Schedule Performance (SPI)
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Physical progress is tracked against weighted WBS deliverables, calculating the Schedule Performance Index (SPI = Earned Value / Planned Value) for board audits.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
