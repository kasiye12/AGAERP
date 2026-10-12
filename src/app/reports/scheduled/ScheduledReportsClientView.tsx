"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  PlusCircle,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Download,
  Mail,
  Shield,
  Search,
  Filter,
  MoreVertical,
  X,
  ChevronRight,
  ExternalLink,
  Layers,
  Sparkles,
  Zap,
  LayoutGrid,
  BarChart3,
  SlidersHorizontal,
  Send,
  Eye,
  Trash2,
  Power,
  Calculator,
} from "lucide-react";
import {
  ScheduledJobDef,
  ScheduleRunLog,
  createScheduledJob,
  toggleScheduleStatus,
  triggerRunNow,
  deleteScheduledJob,
} from "./actions";

interface ScheduledReportsClientViewProps {
  initialJobs: ScheduledJobDef[];
  initialHistory: ScheduleRunLog[];
}

export function ScheduledReportsClientView({
  initialJobs,
  initialHistory,
}: ScheduledReportsClientViewProps) {
  // State
  const [jobs, setJobs] = useState<ScheduledJobDef[]>(initialJobs);
  const [historyLogs, setHistoryLogs] = useState<ScheduleRunLog[]>(initialHistory);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterFrequency, setFilterFrequency] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // Modals & Drawers
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedJobForHistory, setSelectedJobForHistory] = useState<ScheduledJobDef | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [runningJobId, setRunningJobId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // KPIs
  const kpis = useMemo(() => {
    const total = jobs.length;
    const daily = jobs.filter((j) => j.frequency === "DAILY").length;
    const weekly = jobs.filter((j) => j.frequency === "WEEKLY").length;
    const monthly = jobs.filter((j) => j.frequency === "MONTHLY").length;
    const active = jobs.filter((j) => j.isActive).length;
    return { total, daily, weekly, monthly, active };
  }, [jobs]);

  // Filtered Jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          job.name.toLowerCase().includes(q) ||
          job.reportType.toLowerCase().includes(q) ||
          job.recipients.some((r) => r.toLowerCase().includes(q));
        if (!matches) return false;
      }
      if (filterFrequency !== "ALL" && job.frequency !== filterFrequency) {
        return false;
      }
      if (filterStatus === "ACTIVE" && !job.isActive) return false;
      if (filterStatus === "PAUSED" && job.isActive) return false;
      return true;
    });
  }, [jobs, searchQuery, filterFrequency, filterStatus]);

  // Handlers
  const handleToggleStatus = async (job: ScheduledJobDef) => {
    const updated = !job.isActive;
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, isActive: updated } : j))
    );
    const res = await toggleScheduleStatus(job.id, updated);
    showToast(res.message);
  };

  const handleRunNow = async (job: ScheduledJobDef) => {
    setRunningJobId(job.id);
    const res = await triggerRunNow(
      job.id,
      job.name,
      job.reportType,
      job.format,
      job.recipients
    );
    setRunningJobId(null);
    if (res.success && res.runLog) {
      setHistoryLogs((prev) => [res.runLog!, ...prev]);
      setJobs((prev) =>
        prev.map((j) =>
          j.id === job.id
            ? {
                ...j,
                lastRunAt: res.runLog!.runAt,
                lastRunStatus: "SUCCESS",
              }
            : j
        )
      );
      showToast(res.message);
    } else {
      showToast(res.message);
    }
  };

  const handleDelete = async (jobId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete scheduled report "${name}"?`)) return;
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
    const res = await deleteScheduledJob(jobId);
    showToast(res.message);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* TOAST ALERT */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HEADER BREADCRUMB & TITLE */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Link href="/reports" className="hover:text-slate-800 dark:hover:text-slate-200">
            Reports
          </Link>
          <span>&gt;</span>
          <span className="text-indigo-600 dark:text-indigo-400">Scheduled Reports</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Scheduled Reports & Automated Dispatches
              </h1>
              <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
                Manage automated recurring report schedules, delivery frequencies, recipient distribution lists, and execution logs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs shadow-md shadow-indigo-500/20 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>New Schedule</span>
            </button>
          </div>
        </div>
      </div>

      {/* TOP NAVIGATION TABS (REPORTS SUITE) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl px-3 py-1.5 shadow-2xs overflow-x-auto">
        <nav className="flex space-x-2 text-xs font-semibold">
          <Link
            href="/reports"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BarChart3 className="w-3.5 h-3.5 text-slate-400" />
            <span>Reports Hub</span>
          </Link>
          <Link
            href="/reports/smart-list"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
            <span>Smart List Reports</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              Axolon
            </span>
          </Link>
          <Link
            href="/reports/cost-breakdown"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Calculator className="w-3.5 h-3.5 text-emerald-600" />
            <span>30-Col Cost Breakdown</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              BOQ
            </span>
          </Link>
          <Link
            href="/reports/scheduled"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 shadow-2xs"
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Scheduled Reports</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-200 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
              {kpis.total}
            </span>
          </Link>
        </nav>
      </div>

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Jobs */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Clock className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Scheduled Jobs
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {kpis.total}
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
              <span>{kpis.active} active</span>
              <span className="text-slate-400 font-normal">· {kpis.total - kpis.active} paused</span>
            </div>
          </div>
        </div>

        {/* Card 2: Daily Jobs */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Calendar className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Daily Dispatches
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {kpis.daily}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Every morning at 08:00 AM
            </div>
          </div>
        </div>

        {/* Card 3: Weekly Jobs */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Layers className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Weekly Dispatches
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {kpis.weekly}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Every Monday morning
            </div>
          </div>
        </div>

        {/* Card 4: Monthly Jobs */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Monthly Dispatches
            </div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {kpis.monthly}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              1st of each calendar month
            </div>
          </div>
        </div>
      </div>

      {/* MASTER SCHEDULES TABLE CONTAINER */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* TOOLBAR */}
        <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search schedule name, recipients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* Frequency Filter */}
            <select
              value={filterFrequency}
              onChange={(e) => setFilterFrequency(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All Frequencies</option>
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
            </select>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active Only</option>
              <option value="PAUSED">Paused Only</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">
              Showing <span className="font-semibold text-slate-700 dark:text-slate-300">{filteredJobs.length}</span> schedules
            </span>
          </div>
        </div>

        {/* DATA TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3 w-8 text-center">#</th>
                <th className="p-3 min-w-[220px]">Schedule Name & Report</th>
                <th className="p-3 min-w-[120px]">Frequency & Time</th>
                <th className="p-3 min-w-[100px]">Format</th>
                <th className="p-3 min-w-[200px]">Recipients & Channels</th>
                <th className="p-3 min-w-[130px]">Next Scheduled Run</th>
                <th className="p-3 min-w-[110px]">Last Run Status</th>
                <th className="p-3 w-20 text-center">Status</th>
                <th className="p-3 w-28 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium text-slate-700 dark:text-slate-300">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No scheduled report jobs match the criteria.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job, idx) => {
                  const isRunning = runningJobId === job.id;

                  return (
                    <tr
                      key={job.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-3 text-center text-slate-400 text-[11px]">
                        {idx + 1}
                      </td>

                      {/* Name & Report */}
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {job.name}
                            </div>
                            <div className="text-[11px] text-slate-400 font-normal">
                              {job.reportType} · {job.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Frequency */}
                      <td className="p-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                            job.frequency === "DAILY"
                              ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400"
                              : job.frequency === "WEEKLY"
                              ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                          }`}
                        >
                          {job.frequency} ({job.timeOfDay})
                        </span>
                      </td>

                      {/* Format */}
                      <td className="p-3">
                        <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          {job.format}
                        </span>
                      </td>

                      {/* Recipients */}
                      <td className="p-3">
                        <div className="space-y-1">
                          <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate max-w-xs">
                            {job.recipients.join(", ")}
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400">
                            <Mail className="w-3 h-3 text-indigo-500" />
                            <span>{job.recipients.length} recipients</span>
                            <span>·</span>
                            <span>{job.channels.join(", ")}</span>
                          </div>
                        </div>
                      </td>

                      {/* Next Run */}
                      <td className="p-3 text-slate-500 font-mono text-[11px]">
                        {new Date(job.nextRunAt).toLocaleDateString()} {job.timeOfDay}
                      </td>

                      {/* Last Run Status */}
                      <td className="p-3">
                        {job.lastRunStatus === "SUCCESS" ? (
                          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Success</span>
                          </div>
                        ) : job.lastRunStatus === "FAILED" ? (
                          <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 text-[11px] font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Failed</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Pending</span>
                        )}
                      </td>

                      {/* Status Toggle */}
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleToggleStatus(job)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-all ${
                            job.isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                              : "bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {job.isActive ? "Active" : "Paused"}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {/* Run Now Button */}
                          <button
                            disabled={isRunning}
                            onClick={() => handleRunNow(job)}
                            title="Run immediately"
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            <Play className={`w-3.5 h-3.5 ${isRunning ? "animate-spin" : ""}`} />
                          </button>

                          {/* View Execution Logs */}
                          <button
                            onClick={() => setSelectedJobForHistory(job)}
                            title="View Execution History"
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(job.id, job.name)}
                            title="Delete Schedule"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SLIDE-OVER EXECUTION HISTORY DRAWER */}
      {selectedJobForHistory && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800">
            {/* Drawer Header */}
            <div className="p-6 bg-slate-900 text-white flex items-start justify-between border-b border-slate-800 shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                    {selectedJobForHistory.id}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {selectedJobForHistory.frequency}
                  </span>
                </div>
                <h2 className="text-lg font-bold">{selectedJobForHistory.name}</h2>
                <p className="text-xs text-slate-400">
                  Historical automated dispatches and delivery acknowledgments
                </p>
              </div>
              <button
                onClick={() => setSelectedJobForHistory(null)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body: Execution Logs */}
            <div className="p-6 flex-1 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Execution Run Ledger
                </h3>
                <button
                  onClick={() => handleRunNow(selectedJobForHistory)}
                  className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5 shadow-sm"
                >
                  <Play className="w-3 h-3" />
                  <span>Execute Now</span>
                </button>
              </div>

              <div className="space-y-3">
                {historyLogs
                  .filter((h) => h.scheduleId === selectedJobForHistory.id)
                  .map((log) => (
                    <div
                      key={log.id}
                      className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span className="font-bold text-xs text-slate-900 dark:text-white font-mono">
                            {log.id}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {log.status} ({log.executionTimeMs}ms)
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Run Timestamp</span>
                          <span className="font-mono">{new Date(log.runAt).toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Trigger Type</span>
                          <span className="font-semibold">{log.triggerType}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Compiled Rows</span>
                          <span className="font-bold">{log.recordsCount} records</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Generated Artifact</span>
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">
                            {log.fileFormat} ({log.fileSize})
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                        <div className="text-slate-400 text-[10px]">
                          Dispatched to {log.recipientsNotified.length} emails
                        </div>
                        <button
                          onClick={() =>
                            showToast(`Downloading archived report ${log.id}.${log.fileFormat.toLowerCase()}...`)
                          }
                          className="px-2.5 py-1 text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download Archive</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex justify-end">
              <button
                onClick={() => setSelectedJobForHistory(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW SCHEDULE MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Create New Scheduled Report</span>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Schedule Title
                </label>
                <input
                  type="text"
                  id="new-sched-name"
                  placeholder="e.g. Weekly PMO Progress & Critical WBS Path"
                  defaultValue="Weekly PMO Progress & Critical WBS Path"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Target Report Template
                </label>
                <select
                  id="new-sched-report"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                >
                  <option>Monthly Project Summary</option>
                  <option>Purchase Order Report</option>
                  <option>Inventory Stock Report</option>
                  <option>Payroll Summary</option>
                  <option>Financial Statement</option>
                  <option>Civil Works Concrete & Rebar Reconciliation</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Frequency
                  </label>
                  <select
                    id="new-sched-freq"
                    className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY" selected>
                      Weekly
                    </option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Export Format
                  </label>
                  <select
                    id="new-sched-format"
                    className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="PDF">PDF Document</option>
                    <option value="EXCEL">Excel Spreadsheet</option>
                    <option value="CSV">CSV Raw Data</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Time of Day
                </label>
                <input
                  type="text"
                  id="new-sched-time"
                  defaultValue="08:00 AM"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Recipient Email Addresses (comma separated)
                </label>
                <input
                  type="text"
                  id="new-sched-recipients"
                  defaultValue="pmo@tnt-construction.et, finance@tnt-construction.et"
                  className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setCreateModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const name =
                    (document.getElementById("new-sched-name") as HTMLInputElement)
                      ?.value || "Scheduled Report";
                  const reportType =
                    (document.getElementById("new-sched-report") as HTMLSelectElement)
                      ?.value || "Monthly Project Summary";
                  const freq =
                    (
                      document.getElementById("new-sched-freq") as HTMLSelectElement
                    )?.value as "DAILY" | "WEEKLY" | "MONTHLY";
                  const format =
                    (
                      document.getElementById("new-sched-format") as HTMLSelectElement
                    )?.value as "PDF" | "EXCEL" | "CSV";
                  const time =
                    (document.getElementById("new-sched-time") as HTMLInputElement)
                      ?.value || "08:00 AM";
                  const recipients =
                    (
                      document.getElementById(
                        "new-sched-recipients"
                      ) as HTMLInputElement
                    )?.value.split(",") || ["pmo@tnt.et"];

                  const res = await createScheduledJob({
                    name,
                    reportType,
                    frequency: freq,
                    timeOfDay: time,
                    format,
                    recipients: recipients.map((r) => r.trim()),
                    channels: ["EMAIL", "VAULT"],
                  });

                  if (res.success && res.job) {
                    setJobs((prev) => [res.job!, ...prev]);
                    setCreateModalOpen(false);
                    showToast(res.message);
                  }
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 shadow-md"
              >
                Create Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
