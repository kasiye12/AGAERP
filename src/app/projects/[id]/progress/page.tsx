import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  TrendingUp,
  FileText,
  ArrowLeft,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Activity,
  User,
  Clock
} from "lucide-react";
import ProgressIntakeModals from "./ProgressIntakeModals";

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      progressReports: {
        orderBy: { reportDate: "desc" },
      },
      qualityInspections: {
        orderBy: { date: "desc" },
      },
      phases: {
        include: { tasks: true },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const reports = project.progressReports;
  const inspections = project.qualityInspections;

  // Latest completion percentage
  const latestCompletion =
    reports.length > 0 ? Number(reports[0].completionLevel) : 0;

  // QA pass rate calculation
  const totalInspections = inspections.length;
  const passCount = inspections.filter((i) => i.result === "PASS").length;
  const qaPassRate =
    totalInspections > 0 ? Math.round((passCount / totalInspections) * 100) : 100;

  // Breakdown of report frequencies
  const dailyCount = reports.filter((r) => r.reportType === "DAILY").length;
  const weeklyCount = reports.filter((r) => r.reportType === "WEEKLY").length;
  const monthlyCount = reports.filter((r) => r.reportType === "MONTHLY").length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Navigation & Header */}
      <div>
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center text-xs sm:text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Project Charter
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
              <TrendingUp className="w-7 h-7 text-blue-600" />
              Project Progress & Quality Control (PA-PFC & QA/QC)
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Project: <span className="font-semibold text-gray-800 dark:text-gray-200">{project.name}</span> ({project.code})
            </p>
          </div>

          <ProgressIntakeModals
            projectId={project.id}
            latestCompletion={latestCompletion}
          />
        </div>
      </div>

      {/* Progress & Quality KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cumulative Physical Progress */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 mb-1">
              <span>Cumulative Physical Progress</span>
              <span className="font-bold text-blue-600">{latestCompletion}%</span>
            </div>
            <p className="text-2xl font-extrabold text-gray-900 dark:text-white">
              {latestCompletion.toFixed(1)}%
            </p>
            <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2.5 mt-3 overflow-hidden">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(latestCompletion, 100)}%` }}
              />
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            Target: {project.status === "COMPLETED" ? "100%" : "On Schedule"}
          </p>
        </div>

        {/* Site Progress Reports */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Progress Reports</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{reports.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded font-medium">
              {dailyCount} Daily
            </span>
            <span className="bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded font-medium">
              {weeklyCount} Weekly
            </span>
            <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded font-medium">
              {monthlyCount} Monthly
            </span>
          </div>
        </div>

        {/* QA/QC Pass Rate */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 rounded-lg">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">QA Test Pass Rate</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{qaPassRate}%</p>
            </div>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-3 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {passCount} passed of {totalInspections} sample tests
          </p>
        </div>

        {/* Scheduled Phases */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Execution Phases</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
                {project.phases.length}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-3">
            {project.phases.reduce((acc, p) => acc + p.tasks.length, 0)} scheduled site work packages
          </p>
        </div>
      </div>

      {/* Two Column Section: Progress Reports Timeline & Quality Testing Register */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Chronological Progress Reports Stream */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              Site Progress Log & Field Observations
            </h2>
            <span className="text-xs text-gray-400">
              {reports.length} entries
            </span>
          </div>

          {reports.length === 0 ? (
            <div className="p-10 text-center text-gray-400 dark:text-gray-500 text-xs">
              No progress reports logged yet. Click "+ Log Progress Report" above to start tracking physical progress.
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => {
                let badgeClass = "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
                if (report.reportType === "WEEKLY") {
                  badgeClass = "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300";
                } else if (report.reportType === "MONTHLY") {
                  badgeClass = "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
                }

                return (
                  <div
                    key={report.id}
                    className="p-4 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 hover:shadow-xs transition-shadow"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md tracking-wider ${badgeClass}`}>
                          {report.reportType}
                        </span>
                        <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {new Date(report.reportDate).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-800">
                        <span>Physical Completion:</span>
                        <span>{Number(report.completionLevel).toFixed(1)}%</span>
                      </div>
                    </div>

                    <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed mt-2 whitespace-pre-line">
                      {report.activitiesDone}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Quality Assurance & Testing Register */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                QA/QC Inspection & Testing Register
              </h2>
              <span className="text-xs text-gray-400">
                {inspections.length} tests
              </span>
            </div>

            {inspections.length === 0 ? (
              <div className="p-10 text-center text-gray-400 dark:text-gray-500 text-xs">
                No quality inspections logged. Record concrete cube tests, pre-pour checks, or soil density tests.
              </div>
            ) : (
              <div className="space-y-3">
                {inspections.map((insp) => {
                  const isPass = insp.result === "PASS";
                  const isFail = insp.result === "FAIL";

                  let resultBadge = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300";
                  if (isFail) resultBadge = "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300";
                  else if (!isPass) resultBadge = "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300";

                  const typeLabels: Record<string, string> = {
                    CONCRETE_CUBE: "Concrete Cube Test",
                    PRE_CONCRETE: "Pre-Pour Inspection",
                    MATERIAL_INSPECTION: "Material Aggregates",
                    SOIL_COMPACTION: "Soil Compaction",
                    ASPHALT_CORE: "Asphalt Core Test",
                  };

                  return (
                    <div
                      key={insp.id}
                      className="p-3.5 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30"
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div>
                          <span className="text-xs font-bold text-gray-900 dark:text-white">
                            {typeLabels[insp.inspectionType] || insp.inspectionType}
                          </span>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-0.5">
                            <span>{new Date(insp.date).toLocaleDateString("en-GB")}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3 text-gray-400" />
                              {insp.inspector}
                            </span>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md tracking-wider shrink-0 ${resultBadge}`}>
                          {insp.result}
                        </span>
                      </div>

                      {insp.remarks && (
                        <p className="text-[11px] text-gray-600 dark:text-gray-400 italic bg-white dark:bg-slate-900 p-2 rounded-lg border border-gray-100 dark:border-slate-800 mt-2">
                          "{insp.remarks}"
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>ASTM / Ethiopian Building Code Standards</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Quality Verified</span>
          </div>
        </div>
      </div>
    </div>
  );
}
