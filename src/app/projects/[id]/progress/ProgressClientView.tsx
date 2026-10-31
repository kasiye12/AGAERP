"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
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
  Clock,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  LayoutGrid,
  List,
  AlertCircle,
  Award,
  Check,
  Sparkles,
  BarChart3,
  Building2,
  HardHat,
  XCircle,
  HelpCircle,
  FileCheck,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import ProgressIntakeModals, {
  ViewProgressReportModal,
  EditProgressReportModal,
  DeleteProgressReportButton,
  DeleteQualityInspectionButton,
} from "./ProgressIntakeModals";

export interface SerializedProgressReport {
  id: string;
  reportType: string; // DAILY, WEEKLY, MONTHLY
  reportDate: string;
  completionLevel: number;
  activitiesDone: string;
  projectId: string;
}

export interface SerializedQualityInspection {
  id: string;
  inspectionType: string;
  date: string;
  inspector: string;
  result: string; // PASS, FAIL, REWORK
  remarks: string | null;
  projectId: string;
}

export interface SerializedTask {
  id: string;
  name: string;
  status: string; // PENDING, IN_PROGRESS, COMPLETED
}

export interface SerializedPhase {
  id: string;
  name: string;
  wbsCode: string | null;
  startDate: string | null;
  endDate: string | null;
  weightage: number | null;
  status: string;
  tasks: SerializedTask[];
}

export interface SerializedProject {
  id: string;
  name: string;
  code: string;
  status: string;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
}

interface Props {
  project: SerializedProject;
  reports: SerializedProgressReport[];
  inspections: SerializedQualityInspection[];
  phases: SerializedPhase[];
}

export default function ProgressClientView({
  project,
  reports,
  inspections,
  phases,
}: Props) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"progress" | "qaqc" | "wbs" | "compliance">("progress");

  // Filtering & search state
  const [searchQuery, setSearchQuery] = useState("");
  const [reportTypeFilter, setReportTypeFilter] = useState<"ALL" | "DAILY" | "WEEKLY" | "MONTHLY">("ALL");
  const [inspectionTypeFilter, setInspectionTypeFilter] = useState<string>("ALL");
  const [qaResultFilter, setQaResultFilter] = useState<"ALL" | "PASS" | "FAIL" | "REWORK">("ALL");
  const [viewMode, setViewMode] = useState<"stream" | "table">("stream");

  // Derived KPIs
  const latestCompletion = reports.length > 0 ? Number(reports[0].completionLevel) : 0;
  const totalInspections = inspections.length;
  const passCount = inspections.filter((i) => i.result === "PASS").length;
  const failCount = inspections.filter((i) => i.result === "FAIL").length;
  const reworkCount = inspections.filter((i) => i.result === "REWORK").length;
  const qaPassRate = totalInspections > 0 ? Math.round((passCount / totalInspections) * 100) : 100;

  const dailyCount = reports.filter((r) => r.reportType === "DAILY").length;
  const weeklyCount = reports.filter((r) => r.reportType === "WEEKLY").length;
  const monthlyCount = reports.filter((r) => r.reportType === "MONTHLY").length;

  const totalTasks = phases.reduce((acc, p) => acc + p.tasks.length, 0);
  const completedTasks = phases.reduce((acc, p) => acc + p.tasks.filter((t) => t.status === "COMPLETED").length, 0);
  const inProgressTasks = phases.reduce((acc, p) => acc + p.tasks.filter((t) => t.status === "IN_PROGRESS").length, 0);

  // Type labels for QA tests
  const typeLabels: Record<string, string> = {
    CONCRETE_CUBE: "Concrete Cube Test (7/28 Day)",
    PRE_CONCRETE: "Pre-Pour Rebar & Formwork Check",
    MATERIAL_INSPECTION: "Aggregate & Cement Gradation",
    SOIL_COMPACTION: "Soil Proctor / Compaction Density",
    ASPHALT_CORE: "Asphalt Marshall & Core Test",
  };

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (reportTypeFilter !== "ALL" && r.reportType !== reportTypeFilter) return false;
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchesDesc = r.activitiesDone.toLowerCase().includes(q);
        const matchesDate = formatDeterministicDate(r.reportDate).toLowerCase().includes(q);
        const matchesType = r.reportType.toLowerCase().includes(q);
        if (!matchesDesc && !matchesDate && !matchesType) return false;
      }
      return true;
    });
  }, [reports, reportTypeFilter, searchQuery]);

  // Filtered inspections
  const filteredInspections = useMemo(() => {
    return inspections.filter((insp) => {
      if (inspectionTypeFilter !== "ALL" && insp.inspectionType !== inspectionTypeFilter) return false;
      if (qaResultFilter !== "ALL" && insp.result !== qaResultFilter) return false;
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchesType = (typeLabels[insp.inspectionType] || insp.inspectionType).toLowerCase().includes(q);
        const matchesInspector = insp.inspector.toLowerCase().includes(q);
        const matchesRemarks = insp.remarks ? insp.remarks.toLowerCase().includes(q) : false;
        if (!matchesType && !matchesInspector && !matchesRemarks) return false;
      }
      return true;
    });
  }, [inspections, inspectionTypeFilter, qaResultFilter, searchQuery]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Record Type",
      "Identifier / Date",
      "Classification",
      "Key Metric / Progress Level",
      "Inspector / Responsible",
      "Result / Outcome",
      "Observations / Technical Remarks",
    ];

    const reportRows = filteredReports.map((r) => [
      "PROGRESS_REPORT",
      `"${new Date(r.reportDate).toISOString().slice(0, 10)}"`,
      `"${r.reportType}"`,
      `"${r.completionLevel}%"`,
      `"Site Engineer"`,
      `"LOGGED"`,
      `"${r.activitiesDone.replace(/"/g, '""')}"`,
    ]);

    const inspectionRows = filteredInspections.map((i) => [
      "QAQC_INSPECTION",
      `"${new Date(i.date).toISOString().slice(0, 10)}"`,
      `"${typeLabels[i.inspectionType] || i.inspectionType}"`,
      `"-"`,
      `"${i.inspector}"`,
      `"${i.result}"`,
      `"${(i.remarks || "").replace(/"/g, '""')}"`,
    ]);

    const allRows = [...reportRows, ...inspectionRows];
    const csvContent = [headers.join(","), ...allRows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("href", url);
    link.setAttribute("download", `AGA_PROGRESS_QAQC_${project.code}_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Navigation & Header */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Link
            href={`/projects/${project.id}`}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Project Charter
          </Link>
          <span className="text-gray-400 dark:text-slate-600 text-xs">/</span>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Physical Progress & Quality Assurance
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md shadow-blue-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                Project Physical Progress & Quality Control (QA/QC)
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Project: <span className="font-semibold text-gray-800 dark:text-gray-200">{project.name}</span> ({project.code}) • Site Diaries, Laboratory Testing & WBS Milestones
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold shadow-xs transition-colors"
              title="Export Progress & QA/QC to CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              Export CSV
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold shadow-xs transition-colors"
              title="Print Progress & Quality Dossier"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              Print
            </button>
            <ProgressIntakeModals
              projectId={project.id}
              latestCompletion={latestCompletion}
            />
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Physical Completion */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Cumulative Progress
              </span>
              <span className="font-bold text-xs text-blue-600 font-mono">
                {latestCompletion.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <h3 className="text-2xl font-black text-gray-900 dark:text-white font-mono">
                {latestCompletion.toFixed(1)}%
              </h3>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                {project.status === "COMPLETED" ? "100% Done" : "Active Site"}
              </span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2 mt-3 overflow-hidden">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(latestCompletion, 100)}%` }}
              />
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            Target: Baseline Milestone Alignment
          </p>
        </div>

        {/* KPI 2: Site Diaries / Reports */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Site Progress Reports
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-black text-gray-900 dark:text-white font-mono">
              {reports.length}
            </h3>
            <div className="flex items-center gap-1.5 mt-2 text-[10px] font-semibold">
              <span className="bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">
                {dailyCount} Daily
              </span>
              <span className="bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded">
                {weeklyCount} Weekly
              </span>
              <span className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">
                {monthlyCount} Monthly
              </span>
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            Continuous field diary documentation
          </p>
        </div>

        {/* KPI 3: QA Test Pass Rate */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              QA/QC Test Pass Rate
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {qaPassRate}%
              </h3>
              <span className="text-xs text-gray-500 font-medium">Compliance</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{passCount} passed of {totalInspections} sample tests</span>
            </p>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            Ethiopian Building Code (EBCS) & ASTM
          </p>
        </div>

        {/* KPI 4: Work Packages & Phases */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              WBS Execution Phases
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-black text-gray-900 dark:text-white font-mono">
                {phases.length}
              </h3>
              <span className="text-xs text-gray-500 font-medium">Phases</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {totalTasks} packages ({completedTasks} completed, {inProgressTasks} active)
            </p>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            Contractual delivery schedule
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-gray-200 dark:border-slate-800">
        <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto pb-1" aria-label="Tabs">
          <button
            onClick={() => setActiveTab("progress")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "progress"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Site Progress Timeline & Diaries</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              {filteredReports.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("qaqc")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "qaqc"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>QA/QC Testing Register</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              {filteredInspections.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("wbs")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "wbs"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Layers className="w-4 h-4 text-amber-500" />
            <span>Work Breakdown Structure (WBS)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {phases.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("compliance")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "compliance"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Award className="w-4 h-4 text-indigo-500" />
            <span>EBCS & FIDIC Quality Protocols</span>
          </button>
        </nav>
      </div>

      {/* Search & Filtering Bar */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Free Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by activities, inspector, remarks, test type, or date..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/60 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Frequency Filter (for Reports) */}
          {activeTab === "progress" && (
            <div className="flex items-center gap-1.5 shrink-0 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl">
              <button
                onClick={() => setReportTypeFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  reportTypeFilter === "ALL"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                All ({reports.length})
              </button>
              <button
                onClick={() => setReportTypeFilter("DAILY")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  reportTypeFilter === "DAILY"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Daily ({dailyCount})
              </button>
              <button
                onClick={() => setReportTypeFilter("WEEKLY")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  reportTypeFilter === "WEEKLY"
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Weekly ({weeklyCount})
              </button>
              <button
                onClick={() => setReportTypeFilter("MONTHLY")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  reportTypeFilter === "MONTHLY"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Monthly ({monthlyCount})
              </button>
            </div>
          )}

          {/* Quick QA Result Filter (for QA tab) */}
          {activeTab === "qaqc" && (
            <div className="flex items-center gap-1.5 shrink-0 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl">
              <button
                onClick={() => setQaResultFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  qaResultFilter === "ALL"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                All ({inspections.length})
              </button>
              <button
                onClick={() => setQaResultFilter("PASS")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  qaResultFilter === "PASS"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Pass ({passCount})
              </button>
              <button
                onClick={() => setQaResultFilter("FAIL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  qaResultFilter === "FAIL"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Fail ({failCount})
              </button>
            </div>
          )}

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 shrink-0 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setViewMode("stream")}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === "stream"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
              }`}
              title="Stream View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Secondary QA Test Filter if on QA tab */}
        {activeTab === "qaqc" && (
          <div className="pt-2 border-t border-gray-100 dark:border-slate-800 text-xs flex items-center gap-3">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
              Filter by Test Classification:
            </span>
            <select
              value={inspectionTypeFilter}
              onChange={(e) => setInspectionTypeFilter(e.target.value)}
              className="rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Test Classifications</option>
              <option value="CONCRETE_CUBE">Concrete Cube Compressive Strength</option>
              <option value="PRE_CONCRETE">Pre-Pour Rebar & Formwork Check</option>
              <option value="SOIL_COMPACTION">Soil Proctor Density / Compaction</option>
              <option value="ASPHALT_CORE">Asphalt Marshall & Density Core</option>
              <option value="MATERIAL_INSPECTION">Aggregate & Cement Material Test</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: SITE PROGRESS TIMELINE & DIARIES */}
      {activeTab === "progress" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Chronological Site Diaries & Physical Progress Reports
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing {filteredReports.length} of {reports.length} verified site entries
              </p>
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xs">
              <Activity className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <h4 className="font-bold text-gray-900 dark:text-white">No Progress Reports Found</h4>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                No entries match your search criteria. Click "+ Log Progress Report" above to record a new site diary.
              </p>
            </div>
          ) : viewMode === "stream" ? (
            <div className="space-y-4">
              {filteredReports.map((report) => {
                let badgeClass = "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
                if (report.reportType === "WEEKLY") {
                  badgeClass = "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300";
                } else if (report.reportType === "MONTHLY") {
                  badgeClass = "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
                }

                return (
                  <div
                    key={report.id}
                    className="p-5 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:border-gray-300 dark:hover:border-slate-700 transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-md tracking-wider ${badgeClass}`}>
                          {report.reportType}
                        </span>
                        <span className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {formatDeterministicDate(report.reportDate)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-xl border border-blue-200 dark:border-blue-900">
                          <span>Physical Completion:</span>
                          <span className="text-sm font-black">{Number(report.completionLevel).toFixed(1)}%</span>
                        </div>
                        <div className="flex items-center gap-1 pl-1 border-l border-gray-100 dark:border-slate-800">
                          <ViewProgressReportModal report={report} />
                          <EditProgressReportModal report={report} projectId={project.id} />
                          <DeleteProgressReportButton reportId={report.id} projectId={project.id} reportDate={formatDeterministicDate(report.reportDate)} />
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed mt-3 whitespace-pre-line">
                      {report.activitiesDone}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Table View */
            <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3.5 text-left">Report Date</th>
                      <th className="px-4 py-3.5 text-left">Frequency</th>
                      <th className="px-4 py-3.5 text-left">Activities & Field Observations</th>
                      <th className="px-4 py-3.5 text-right">Physical Completion</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                    {filteredReports.map((report) => (
                      <tr key={report.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap font-medium text-gray-900 dark:text-white">
                          {formatDeterministicDate(report.reportDate)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                            {report.reportType}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 max-w-lg">
                          <p className="line-clamp-2">{report.activitiesDone}</p>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                          {Number(report.completionLevel).toFixed(1)}%
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <ViewProgressReportModal report={report} />
                            <EditProgressReportModal report={report} projectId={project.id} />
                            <DeleteProgressReportButton reportId={report.id} projectId={project.id} reportDate={formatDeterministicDate(report.reportDate)} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QA/QC INSPECTION REGISTER */}
      {activeTab === "qaqc" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Laboratory & Field Quality Inspection Register
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Testing protocols conforming to ASTM, AASHTO, and Ethiopian Building Code Standards (EBCS-2)
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3.5 text-left">Inspection Date</th>
                    <th className="px-4 py-3.5 text-left">Test Classification</th>
                    <th className="px-4 py-3.5 text-left">Inspector / Supervising Engineer</th>
                    <th className="px-4 py-3.5 text-left">Technical Remarks & Lab Results</th>
                    <th className="px-4 py-3.5 text-center">Outcome</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                  {filteredInspections.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                        No quality inspections recorded matching the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredInspections.map((insp) => {
                      const isPass = insp.result === "PASS";
                      const isFail = insp.result === "FAIL";

                      let badgeClass = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
                      if (isFail) badgeClass = "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300";
                      else if (!isPass) badgeClass = "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";

                      return (
                        <tr key={insp.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-3.5 whitespace-nowrap font-medium text-gray-900 dark:text-white">
                            {formatDeterministicDate(insp.date)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap font-bold text-gray-900 dark:text-white">
                            {typeLabels[insp.inspectionType] || insp.inspectionType}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                              <User className="w-3.5 h-3.5 text-gray-400" />
                              {insp.inspector}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 max-w-md">
                            {insp.remarks ? (
                              <p className="text-gray-600 dark:text-gray-300 line-clamp-2">
                                {insp.remarks}
                              </p>
                            ) : (
                              <span className="text-gray-400 italic">No remarks recorded</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}>
                              {insp.result}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <DeleteQualityInspectionButton
                              inspectionId={insp.id}
                              projectId={project.id}
                              testType={typeLabels[insp.inspectionType] || insp.inspectionType}
                            />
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
      )}

      {/* TAB 3: WORK BREAKDOWN STRUCTURE (WBS) */}
      {activeTab === "wbs" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Project Work Breakdown Structure (WBS) & Scheduled Phases
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Execution phases and site work packages across the contract lifecycle
                  </p>
                </div>
              </div>
              <Link
                href={`/projects/${project.id}/phases`}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Manage Phases & Tasks &rarr;
              </Link>
            </div>

            {phases.length === 0 ? (
              <div className="p-10 text-center text-gray-400 dark:text-gray-500 text-xs">
                No scheduled phases recorded yet for this project.
              </div>
            ) : (
              <div className="space-y-5">
                {phases.map((phase, idx) => {
                  const tasksCount = phase.tasks.length;
                  const phaseCompleted = phase.tasks.filter((t) => t.status === "COMPLETED").length;
                  const phasePct = tasksCount > 0 ? Math.round((phaseCompleted / tasksCount) * 100) : 0;

                  return (
                    <div
                      key={phase.id}
                      className="p-5 rounded-2xl bg-gray-50/70 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/80 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center font-mono">
                              {phase.wbsCode || idx + 1}
                            </span>
                            <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                              {phase.name}
                            </h4>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1 pl-8">
                            {phase.startDate && (
                              <span>Start: {formatDeterministicDate(phase.startDate)}</span>
                            )}
                            {phase.endDate && (
                              <span>Target End: {formatDeterministicDate(phase.endDate)}</span>
                            )}
                            {phase.weightage && (
                              <span className="text-blue-600 dark:text-blue-400 font-semibold">
                                Weight: {Number(phase.weightage)}%
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 pl-8 sm:pl-0">
                          <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                            {phasePct}% Complete ({phaseCompleted}/{tasksCount} Tasks)
                          </span>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${phasePct}%` }}
                        />
                      </div>

                      {/* Tasks chip list */}
                      {tasksCount > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {phase.tasks.map((task) => {
                            const isDone = task.status === "COMPLETED";
                            const isIP = task.status === "IN_PROGRESS";

                            return (
                              <span
                                key={task.id}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                                  isDone
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                                    : isIP
                                    ? "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                                    : "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700"
                                }`}
                              >
                                {isDone ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : isIP ? (
                                  <Activity className="w-3 h-3 text-blue-600 animate-pulse" />
                                ) : (
                                  <Clock className="w-3 h-3 text-gray-400" />
                                )}
                                <span>{task.name}</span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: EBCS & FIDIC QUALITY PROTOCOLS */}
      {activeTab === "compliance" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Ethiopian Building Code (EBCS) & FIDIC Quality Assurance Mandates
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Standard Technical Specifications for Roads and Bridges & Structural Quality Protocols
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Protocol 1: EBCS-2 Concrete */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-blue-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    1. EBCS-2 / ES EN 206: Concrete Quality Control
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Mandatory sampling of 3 test specimens per 50m³ poured or per batch. Specimens must undergo standard 20°C water bath curing with testing at 7 days (&ge;70% strength) and 28 days (&ge;100% characteristic strength).
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Structural Class C-25:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">Min 25.0 MPa at 28 Days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Bridge Diaphragms C-35:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">Min 35.0 MPa at 28 Days</span>
                  </div>
                </div>
              </div>

              {/* Protocol 2: ERA Division 4000 Bituminous */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-amber-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    2. ERA Standard Specifications Division 4000: Asphalt Pavements
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Asphalt concrete mix design requires Marshall stability verification &ge; 9.0 kN and field compaction density &ge; 97% of laboratory Marshall density with core extraction verification every 200 linear meters.
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Min Laydown Temp:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">&ge; 140°C</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Air Voids Range:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">3.5% – 5.0%</span>
                  </div>
                </div>
              </div>

              {/* Protocol 3: FIDIC Clause 7 */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    3. FIDIC Red Book Clause 7.4: Testing & Inspection
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  The Engineer is entitled to examine, inspect, and test materials and plant at all times during manufacture, fabrication, and site placement with 24 hours advance notice of pour inspections.
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Notice to Pour:</span>
                    <span className="font-bold text-purple-600 dark:text-purple-400">24h Advance Notice</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Notice to Correct (Cl. 15.1):</span>
                    <span className="font-bold text-rose-600 dark:text-rose-400">Remedy within 14 Days</span>
                  </div>
                </div>
              </div>

              {/* Protocol 4: Daily Site Diary SOP */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <HardHat className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    4. Daily Site Diary SOP (AGA-ENG-QA-003)
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  The Site Agent and Resident Engineer must co-sign the daily site diary recording skilled and unskilled workforce, plant operating hours, rainfall precipitation delays, and delivery of construction materials.
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Co-Sign Off:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Daily by 17:30 EAT</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Weather Delays:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">FIDIC Cl. 8.4 Grounding</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
