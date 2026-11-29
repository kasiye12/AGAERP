"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Clock,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  CheckCircle2,
  Calendar,
  Building2,
  FileText,
  FileSpreadsheet,
  DollarSign,
  Scale,
  ShieldAlert,
  Percent,
  XCircle,
  MoreVertical,
  ChevronRight,
  TrendingDown,
  Info,
  Eye,
  Trash2,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewDelayPenaltyModal,
  GrantEotModal,
  DeductPenaltyFromIpcModal,
  WaivePenaltyModal,
  OfficialDelayNoticePrintModal,
  ViewPenaltyModal,
  DeletePenaltyModal,
  PENALTY_STATUS_META,
} from "./PenaltyModals";
import { cancelDelayPenalty } from "./actions";

export function PenaltyClientView({
  penalties,
  projects,
  subcontractors,
}: {
  penalties: any[];
  projects: any[];
  subcontractors: any[];
}) {
  const [activeTab, setActiveTab] = useState<
    "all" | "deductions" | "eot" | "legal"
  >("all");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals state
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEotOpen, setIsEotOpen] = useState(false);
  const [isDeductOpen, setIsDeductOpen] = useState(false);
  const [isWaiveOpen, setIsWaiveOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [selectedPenalty, setSelectedPenalty] = useState<any>(penalties[0] || null);

  // Inline loading
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Filtered penalties
  const filteredPenalties = penalties.filter((p) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      p.penaltyRef.toLowerCase().includes(query) ||
      p.milestoneTitle.toLowerCase().includes(query) ||
      (p.milestoneCode && p.milestoneCode.toLowerCase().includes(query)) ||
      p.subContractor?.name?.toLowerCase().includes(query) ||
      p.project?.name?.toLowerCase().includes(query);

    const matchesProject = projectFilter === "ALL" || p.projectId === projectFilter;
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;

    return matchesSearch && matchesProject && matchesStatus;
  });

  // KPI Computations
  const totalDelaysNotified = penalties.length;
  const totalAssessedLd = penalties
    .filter((p) => p.status !== "CANCELLED" && p.status !== "WAIVED_WITH_EOT")
    .reduce((sum, p) => sum + Number(p.assessedLdAmount || 0), 0);

  const totalDeductedIpc = penalties
    .filter((p) => p.status === "DEDUCTED_FROM_IPC")
    .reduce((sum, p) => sum + Number(p.assessedLdAmount || 0), 0);

  const totalEotDaysGranted = penalties.reduce(
    (sum, p) => sum + (p.extensionOfTimeDays || 0),
    0
  );

  async function handleCancel(penalty: any) {
    if (
      !confirm(
        `Are you sure you want to cancel delay penalty notice '${penalty.penaltyRef}'?`
      )
    ) {
      return;
    }
    setActionLoading(penalty.id);
    await cancelDelayPenalty(penalty.id);
    setActionLoading(null);
  }

  // Export CSV
  function exportCSV() {
    const headers = [
      "Penalty Ref",
      "Subcontractor",
      "Project",
      "Milestone Title",
      "Milestone Code",
      "Scheduled Date",
      "Actual Date",
      "EoT Days",
      "Net Delay Days",
      "Subcontract Sum (ETB)",
      "Daily Rate (%)",
      "Assessed LD (ETB)",
      "Status",
      "Deducted IPC",
      "Justification",
    ];

    const rows = filteredPenalties.map((p) => [
      `"${p.penaltyRef}"`,
      `"${p.subContractor?.name || ""}"`,
      `"${p.project?.name || ""}"`,
      `"${p.milestoneTitle}"`,
      `"${p.milestoneCode || ""}"`,
      `"${formatDeterministicDate(p.scheduledDate)}"`,
      `"${formatDeterministicDate(p.actualDate)}"`,
      p.extensionOfTimeDays,
      p.netDelayDays,
      Number(p.subcontractSum),
      Number(p.dailyRatePercent),
      Number(p.assessedLdAmount),
      `"${p.status}"`,
      `"${p.deductedIpcRef || ""}"`,
      `"${p.delayJustification?.replace(/"/g, '""') || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_ERP_Liquidated_Damages_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* ========================================================
          1. EXECUTIVE BANNER & KPIS
      ======================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 text-white p-6 sm:p-8 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-400/30">
                FIDIC SUBCONTRACT 2011 • CLAUSE 8.7
              </span>
              <span className="text-xs text-slate-400">
                Statutory 10% Liquidated Damages Cap
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              Milestone Delays &amp; Liquidated Damages
              <span className="text-xs font-mono font-normal text-rose-400 px-2 py-0.5 rounded-md bg-rose-950/60 border border-rose-800/60">
                OF-058
              </span>
            </h1>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Contractual milestone tracking, extension of time (EoT) relief adjustments, daily delay damages assessment (0.1%/day), and IPC payment offsets.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <Link
              href="/contracts/penalties/reports/of-058"
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700/80 hover:bg-rose-600 text-white text-xs font-bold border border-rose-600 transition-all shadow-sm"
              title="Official OF-058 Liquidated Damages Dossier & Styled Excel Register"
            >
              <FileSpreadsheet className="w-4 h-4 text-white" />
              <span>OF-058 Dossier &amp; Excel</span>
            </Link>
            <button
              onClick={exportCSV}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-all shadow-sm"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>Export Register</span>
            </button>
            <button
              onClick={() => setIsNewOpen(true)}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 hover:from-rose-700 hover:via-red-700 hover:to-amber-700 text-white text-xs font-black shadow-lg shadow-rose-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Issue Delay Notice</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Delays Notified</span>
              <Clock className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-1">
              {totalDelaysNotified}
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              Active milestone delay notices
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Assessed Penalties</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
              ETB {(totalAssessedLd / 1000).toFixed(1)}k
            </div>
            <div className="text-[11px] text-amber-300 mt-1">
              Total culpable delay damages
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Deducted from IPCs</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
              ETB {(totalDeductedIpc / 1000).toFixed(1)}k
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Certified valuations offset
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>EoT Relief Granted</span>
              <Calendar className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-1">
              {totalEotDaysGranted} Days
            </div>
            <div className="text-[11px] text-purple-300 mt-1">
              Approved excusable time relief
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. TAB NAVIGATION & FILTERS
      ======================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
              activeTab === "all"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            All Delays &amp; Penalties ({penalties.length})
          </button>
          <button
            onClick={() => setActiveTab("deductions")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
              activeTab === "deductions"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            IPC Deductions Focus
          </button>
          <button
            onClick={() => setActiveTab("eot")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
              activeTab === "eot"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Extension of Time (EoT) Desk
          </button>
          <button
            onClick={() => setActiveTab("legal")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
              activeTab === "legal"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            FIDIC Clause 8.7 Legal Radar
          </button>
        </div>

        {/* Filter controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by notice ref, milestone, subcontractor..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
            />
          </div>

          <div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
            >
              <option value="ALL">All Construction Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
            >
              <option value="ALL">All Notice Statuses</option>
              {Object.entries(PENALTY_STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ========================================================
          3. TAB CONTENT
      ======================================================== */}

      {/* TAB 1: ALL DELAYS & PENALTIES */}
      {activeTab === "all" && (
        <div className="overflow-hidden bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          {filteredPenalties.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No milestone delays match your filters
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Try selecting a different project or status filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Notice Ref</th>
                    <th className="py-3.5 px-4">Subcontractor / Project</th>
                    <th className="py-3.5 px-4">Milestone Description</th>
                    <th className="py-3.5 px-4">Scheduled vs Actual</th>
                    <th className="py-3.5 px-4">Net Delay</th>
                    <th className="py-3.5 px-4">Assessed LD (ETB)</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredPenalties.map((p) => {
                    const statusMeta =
                      PENALTY_STATUS_META[p.status] || PENALTY_STATUS_META.NOTIFIED;
                    const StatusIcon = statusMeta.icon;

                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Notice Ref */}
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                          <div>{p.penaltyRef}</div>
                          <span className="text-[10px] text-slate-400 font-normal">
                            OF-058
                          </span>
                        </td>

                        {/* Subcontractor & Project */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {p.subContractor?.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {p.project?.name}
                          </div>
                        </td>

                        {/* Milestone Description */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {p.milestoneTitle}
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">
                            {p.milestoneCode || "WBS Milestone"}
                          </span>
                        </td>

                        {/* Scheduled vs Actual */}
                        <td className="py-3.5 px-4 font-mono text-[11px]">
                          <div>Due: {formatDeterministicDate(p.scheduledDate)}</div>
                          <div className="text-slate-400">
                            Done: {formatDeterministicDate(p.actualDate)}
                          </div>
                        </td>

                        {/* Net Delay */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-rose-600 font-mono text-sm">
                            {p.netDelayDays} days
                          </div>
                          {p.extensionOfTimeDays > 0 && (
                            <span className="text-[10px] text-purple-600 font-medium">
                              +{p.extensionOfTimeDays}d EoT relief
                            </span>
                          )}
                        </td>

                        {/* Assessed LD */}
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-black text-rose-700 dark:text-rose-400 text-sm">
                            ETB {Number(p.assessedLdAmount).toLocaleString()}
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">
                            @ {Number(p.dailyRatePercent)}%/day
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusMeta.badge}`}
                          >
                            <StatusIcon className="w-3 h-3" />
                            <span>{statusMeta.label}</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setSelectedPenalty(p);
                                setIsViewOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                              title="View Delay Notice Dossier"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => {
                                setSelectedPenalty(p);
                                setIsPrintOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                              title="Print Form OF-058 Notice Sheet"
                            >
                              <Printer className="w-4 h-4" />
                            </button>

                            {p.status !== "DEDUCTED_FROM_IPC" && (
                              <button
                                onClick={() => {
                                  setSelectedPenalty(p);
                                  setIsEotOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-slate-800 transition-colors"
                                title="Grant Extension of Time (EoT)"
                              >
                                <Calendar className="w-4 h-4" />
                              </button>
                            )}

                            {p.status !== "DEDUCTED_FROM_IPC" &&
                              p.status !== "WAIVED_WITH_EOT" &&
                              p.status !== "CANCELLED" && (
                                <button
                                  onClick={() => {
                                    setSelectedPenalty(p);
                                    setIsDeductOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                                  title="Deduct from Payment Certificate (IPC)"
                                >
                                  <DollarSign className="w-4 h-4" />
                                </button>
                              )}

                            {p.status !== "WAIVED_WITH_EOT" &&
                              p.status !== "DEDUCTED_FROM_IPC" &&
                              p.status !== "CANCELLED" && (
                                <button
                                  onClick={() => {
                                    setSelectedPenalty(p);
                                    setIsWaiveOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
                                  title="Waive Delay Penalty"
                                >
                                  <Scale className="w-4 h-4" />
                                </button>
                              )}

                            {p.status !== "DEDUCTED_FROM_IPC" &&
                              p.status !== "CANCELLED" && (
                                <button
                                  onClick={() => handleCancel(p)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                  title="Cancel Notice"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              )}

                            <button
                              onClick={() => {
                                setSelectedPenalty(p);
                                setIsDeleteOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                              title="Delete Delay Notice"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: IPC DEDUCTIONS FOCUS */}
      {activeTab === "deductions" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {penalties
              .filter(
                (p) =>
                  p.status === "DEDUCTED_FROM_IPC" ||
                  p.status === "ASSESSED" ||
                  p.status === "NOTIFIED"
              )
              .map((p) => (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-rose-600">
                        {p.penaltyRef}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                        {p.milestoneTitle}
                      </h4>
                      <p className="text-xs text-slate-400">{p.subContractor?.name}</p>
                    </div>

                    <span
                      className={`px-2 py-0.5 text-[9px] font-bold rounded-full uppercase ${
                        p.status === "DEDUCTED_FROM_IPC"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {p.status === "DEDUCTED_FROM_IPC"
                        ? "DEDUCTED"
                        : "READY FOR DEDUCTION"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs font-mono">
                    <div>
                      <span className="text-slate-400 text-[10px] block">
                        Net Delay
                      </span>
                      <span className="font-bold text-rose-600">
                        {p.netDelayDays} days
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">
                        Deduction Value
                      </span>
                      <span className="font-black text-rose-700 dark:text-rose-400 text-sm">
                        ETB {Number(p.assessedLdAmount).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">
                        IPC Certificate
                      </span>
                      <span className="font-bold text-emerald-600">
                        {p.deductedIpcRef || "Pending IPC"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs">
                    <button
                      onClick={() => {
                        setSelectedPenalty(p);
                        setIsPrintOpen(true);
                      }}
                      className="text-xs text-rose-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Form OF-058</span>
                    </button>

                    {p.status !== "DEDUCTED_FROM_IPC" && (
                      <button
                        onClick={() => {
                          setSelectedPenalty(p);
                          setIsDeductOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
                      >
                        Offset on IPC
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 3: EXTENSION OF TIME (EoT) DESK */}
      {activeTab === "eot" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {penalties
              .filter((p) => p.extensionOfTimeDays > 0 || p.status === "WAIVED_WITH_EOT")
              .map((p) => (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-purple-600">
                        {p.penaltyRef} • EoT Relief
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                        {p.milestoneTitle}
                      </h4>
                      <p className="text-xs text-slate-400">{p.subContractor?.name}</p>
                    </div>

                    <span className="px-2.5 py-1 text-xs font-mono font-black rounded-xl bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                      +{p.extensionOfTimeDays} Days Granted
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-400 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block text-[11px] mb-1">
                      Waiver &amp; Mitigation Notes:
                    </span>
                    <p className="italic">
                      {p.waivedReason || p.delayJustification}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      Remaining Net Delay: {p.netDelayDays} days
                    </span>
                    <button
                      onClick={() => {
                        setSelectedPenalty(p);
                        setIsPrintOpen(true);
                      }}
                      className="text-xs text-purple-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Certificate</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 4: LEGAL BENCHMARK RADAR */}
      {activeTab === "legal" && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 text-xs text-slate-600 dark:text-slate-300">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              FIDIC Conditions of Subcontract (2011) &amp; Delay Damages Doctrine
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Summary of contractual mechanisms, time extensions, and liquidated damages ceilings.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                <Clock className="w-4 h-4 text-rose-500" />
                <span>Clause 8.7 — Delay Damages</span>
              </div>
              <p>
                If the Subcontractor fails to complete the Subcontract Works or milestone sections within the Intended Completion Date, the Main Contractor is entitled to liquidated damages calculated on a daily calendar basis.
              </p>
              <div className="font-mono text-[11px] font-bold text-rose-600">
                Daily Rate: 0.10% per day (ETB 1,000 per ETB 1M)
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                <Scale className="w-4 h-4 text-amber-500" />
                <span>Statutory 10% Cap</span>
              </div>
              <p>
                Under Ethiopian construction jurisprudence and PPPA / MoWUD guidelines, cumulative liquidated damages are capped at a maximum ceiling of 10% of the total Subcontract Sum.
              </p>
              <div className="font-mono text-[11px] font-bold text-amber-600">
                Maximum Limit: 10.00% of Contract Sum
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                <Calendar className="w-4 h-4 text-purple-500" />
                <span>Clause 8.4 — Extension of Time</span>
              </div>
              <p>
                Subcontractors are entitled to an Extension of Time (EoT) for employer-caused delays, municipal utility obstacles, or severe weather certified under Site Daily Diary logs (Form OF-028).
              </p>
              <div className="font-mono text-[11px] font-bold text-purple-600">
                Relief: Net Delay = Elapsed - EoT Days
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          4. MODALS
      ======================================================== */}
      <NewDelayPenaltyModal
        isOpen={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        projects={projects}
        subcontractors={subcontractors}
      />

      <GrantEotModal
        penalty={selectedPenalty}
        isOpen={isEotOpen}
        onClose={() => setIsEotOpen(false)}
      />

      <DeductPenaltyFromIpcModal
        penalty={selectedPenalty}
        isOpen={isDeductOpen}
        onClose={() => setIsDeductOpen(false)}
      />

      <WaivePenaltyModal
        penalty={selectedPenalty}
        isOpen={isWaiveOpen}
        onClose={() => setIsWaiveOpen(false)}
      />

      <OfficialDelayNoticePrintModal
        penalty={selectedPenalty}
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
      />

      <ViewPenaltyModal
        penalty={selectedPenalty}
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        onPrint={() => {
          setIsViewOpen(false);
          setIsPrintOpen(true);
        }}
      />

      <DeletePenaltyModal
        penalty={selectedPenalty}
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
      />
    </div>
  );
}
