"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  PieChart,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowLeft,
  DollarSign,
  TrendingUp,
  Building,
  Briefcase,
  Layers,
  ArrowRightLeft,
  BadgeCheck,
  ShieldAlert,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  LayoutGrid,
  Table as TableIcon,
  Check,
  Calendar,
  Activity,
  Award,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Building2,
  FileCheck,
  Eye,
  Trash2,
  Edit3,
} from "lucide-react";
import {
  NewBudgetAllocationModal,
  RecordExpenseModal,
  ReviseBudgetModal,
  TransferFundsModal,
  ViewBudgetAllocationModal,
  EditBudgetAllocationModal,
  DeleteBudgetAllocationModal,
} from "./BudgetModals";
import { BudgetReportModal } from "@/components/common/BudgetReportModal";

export interface SerializedBudget {
  id: string;
  budgetCode: string;
  fiscalYear: string;
  department: string | null;
  totalAmount: number;
  allocatedAmount: number;
  utilizedAmount: number;
  status: string;
  projectId: string | null;
  targetName: string;
  projectName?: string | null;
  projectCode?: string | null;
}

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface BudgetClientViewProps {
  budgets: SerializedBudget[];
  projects: ProjectOption[];
}

export function BudgetClientView({ budgets, projects }: BudgetClientViewProps) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    "envelopes" | "virement" | "burn" | "statutory"
  >("envelopes");

  // View mode
  const [viewMode, setViewMode] = useState<"table" | "cards">("cards");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [fiscalYearFilter, setFiscalYearFilter] = useState("ALL");
  const [classificationFilter, setClassificationFilter] = useState("ALL");
  const [burnSeverityFilter, setBurnSeverityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Modal target states
  const [viewBudgetTarget, setViewBudgetTarget] = useState<SerializedBudget | null>(null);
  const [editBudgetTarget, setEditBudgetTarget] = useState<SerializedBudget | null>(null);
  const [deleteBudgetTarget, setDeleteBudgetTarget] = useState<SerializedBudget | null>(null);

  // Unique fiscal years for filter
  const fiscalYears = useMemo(() => {
    const set = new Set<string>();
    budgets.forEach((b) => set.add(b.fiscalYear));
    return Array.from(set).sort().reverse();
  }, [budgets]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalCeiling = budgets.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalUtilized = budgets.reduce((sum, b) => sum + b.utilizedAmount, 0);
    const totalRemaining = totalCeiling - totalUtilized;
    const overallBurnRate =
      totalCeiling > 0 ? (totalUtilized / totalCeiling) * 100 : 0;

    const criticalBudgets = budgets.filter((b) => {
      const total = b.totalAmount;
      const utilized = b.utilizedAmount;
      return total > 0 && utilized / total >= 0.75;
    }).length;

    const freezeBudgets = budgets.filter((b) => {
      const total = b.totalAmount;
      const utilized = b.utilizedAmount;
      return total > 0 && utilized / total >= 0.9;
    }).length;

    return {
      totalCeiling,
      totalUtilized,
      totalRemaining,
      overallBurnRate,
      criticalBudgets,
      freezeBudgets,
      totalEnvelopes: budgets.length,
    };
  }, [budgets]);

  // Filtered Budgets
  const filteredBudgets = useMemo(() => {
    return budgets.filter((b) => {
      if (fiscalYearFilter !== "ALL" && b.fiscalYear !== fiscalYearFilter)
        return false;
      if (
        classificationFilter === "PROJECT_SPECIFIC" &&
        !b.projectId
      )
        return false;
      if (
        classificationFilter === "CORPORATE_DEPARTMENT" &&
        b.projectId
      )
        return false;
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;

      const burn = b.totalAmount > 0 ? (b.utilizedAmount / b.totalAmount) * 100 : 0;
      if (burnSeverityFilter === "CRITICAL" && burn < 90) return false;
      if (burnSeverityFilter === "HIGH" && (burn < 75 || burn >= 90)) return false;
      if (burnSeverityFilter === "NORMAL" && burn >= 75) return false;

      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inCode = b.budgetCode.toLowerCase().includes(q);
        const inTarget = b.targetName.toLowerCase().includes(q);
        const inYear = b.fiscalYear.toLowerCase().includes(q);
        return inCode || inTarget || inYear;
      }
      return true;
    });
  }, [
    budgets,
    fiscalYearFilter,
    classificationFilter,
    burnSeverityFilter,
    statusFilter,
    searchTerm,
  ]);

  // All budgets formatted for TransferFundsModal
  const allBudgetsForTransfer = useMemo(
    () =>
      budgets.map((b) => ({
        id: b.id,
        budgetCode: b.budgetCode,
        targetName: b.targetName,
        allocatedAmount: b.allocatedAmount,
        utilizedAmount: b.utilizedAmount,
      })),
    [budgets]
  );

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Budget Code",
      "Cost Center / Target",
      "Classification",
      "Fiscal Year",
      "Approved Ceiling (ETB)",
      "Disbursed / Utilized (ETB)",
      "Remaining Headroom (ETB)",
      "Burn Rate (%)",
      "Approval Status",
    ];

    const rows = budgets.map((b) => {
      const remaining = b.totalAmount - b.utilizedAmount;
      const burn = b.totalAmount > 0 ? (b.utilizedAmount / b.totalAmount) * 100 : 0;
      return [
        b.budgetCode,
        `"${b.targetName.replace(/"/g, '""')}"`,
        b.projectId ? "Project-Specific" : "Corporate Department",
        b.fiscalYear,
        String(b.totalAmount),
        String(b.utilizedAmount),
        String(remaining),
        burn.toFixed(1),
        b.status,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("download", `AGA_CORPORATE_BUDGETS_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <Link
            href="/finance"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Finance Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              BF-BC • Budgetary Control Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Budget Control, Financial Ceilings & Virement
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enforce corporate fiscal discipline, track project burn rates, authorize fund virements, and prevent over-expenditure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/finance/budget/reports/of-007"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 rounded-lg shadow-xs transition-colors"
            title="Open Full Budget Control Dossier (Form OF/AGA/FIN/007)"
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Official Dossier (OF-007)</span>
          </Link>
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
            title="Preview & Print Official Budget Performance Report (Model BPR-01)"
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Preview Report (BPR-01)</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Export Budgets CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500" />
            Print Ledger
          </button>
          <TransferFundsModal allBudgets={allBudgetsForTransfer} />
          <NewBudgetAllocationModal projects={projects} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Approved Budget Ceiling */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Approved Ceiling
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white font-mono">
            {(metrics.totalCeiling / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Envelopes: <strong>{metrics.totalEnvelopes} Accounts</strong></span>
            <span>Total: <strong>{metrics.totalCeiling.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        {/* KPI 2: Disbursed & Utilized */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Disbursed & Utilized
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
            {(metrics.totalUtilized / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Overall Burn: <strong>{metrics.overallBurnRate.toFixed(1)}%</strong></span>
            <span>Actuals: <strong>{metrics.totalUtilized.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        {/* KPI 3: Remaining Headroom */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Remaining Headroom
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <PieChart className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {(metrics.totalRemaining / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Buffer: <strong>{(100 - metrics.overallBurnRate).toFixed(1)}%</strong></span>
            <span>Uncommitted Cash</span>
          </div>
        </div>

        {/* KPI 4: Burn Alerts */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Burn Alerts (&ge;75%)
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
            {metrics.criticalBudgets}{" "}
            <span className="text-xs font-normal text-gray-500">Envelopes</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>{metrics.freezeBudgets} at &ge;90% freeze</span>
            <span className="text-rose-600 font-bold">Virement Required</span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-slate-800 gap-4 pb-2">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("envelopes")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "envelopes"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <PieChart className="w-3.5 h-3.5" />
              Budget Envelopes ({budgets.length})
            </button>
            <button
              onClick={() => setActiveTab("virement")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "virement"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Fund Virement Matrix
            </button>
            <button
              onClick={() => setActiveTab("burn")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "burn"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Burn Velocity & Overrun Early Warning
            </button>
            <button
              onClick={() => setActiveTab("statutory")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "statutory"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              MoFED & IFRS Standards
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        {activeTab === "envelopes" && (
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search budget code, project name, division, or fiscal year..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Fiscal Year Filter */}
              <select
                value={fiscalYearFilter}
                onChange={(e) => setFiscalYearFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Fiscal Years</option>
                {fiscalYears.map((fy) => (
                  <option key={fy} value={fy}>
                    {fy}
                  </option>
                ))}
              </select>

              {/* Classification Filter */}
              <select
                value={classificationFilter}
                onChange={(e) => setClassificationFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Classifications</option>
                <option value="PROJECT_SPECIFIC">Project-Specific</option>
                <option value="CORPORATE_DEPARTMENT">Corporate Department</option>
              </select>

              {/* Burn Severity Filter */}
              <select
                value={burnSeverityFilter}
                onChange={(e) => setBurnSeverityFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Burn Levels</option>
                <option value="CRITICAL">Critical (&ge;90%)</option>
                <option value="HIGH">High (&ge;75%)</option>
                <option value="NORMAL">Normal (&lt;75%)</option>
              </select>

              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200 dark:border-slate-700">
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Table View"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode("cards")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "cards"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Cards View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: BUDGET ENVELOPES */}
      {/* ========================================================= */}
      {activeTab === "envelopes" && (
        <div className="space-y-6">
          {filteredBudgets.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <PieChart className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No Budget Envelopes Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No envelopes matched your filter criteria. Adjust your search or create a new budget allocation above.
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Budget Code</th>
                      <th className="py-3 px-4">Target / Division</th>
                      <th className="py-3 px-4">Fiscal Year</th>
                      <th className="py-3 px-4 text-right">Approved Ceiling</th>
                      <th className="py-3 px-4 text-right">Utilized</th>
                      <th className="py-3 px-4 text-right">Headroom</th>
                      <th className="py-3 px-4">Burn Progress</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                    {filteredBudgets.map((b) => {
                      const total = b.totalAmount;
                      const utilized = b.utilizedAmount;
                      const remaining = total - utilized;
                      const percentage = total > 0 ? (utilized / total) * 100 : 0;
                      const isHighBurn = percentage >= 75;
                      const isCriticalBurn = percentage >= 90;

                      return (
                        <tr
                          key={b.id}
                          className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                            {b.budgetCode}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-semibold text-gray-900 dark:text-white block">
                              {b.targetName}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {b.projectId ? "Project-Specific" : "Corporate Department"}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono">
                            {b.fiscalYear}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                            {total.toLocaleString()} ETB
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                            {utilized.toLocaleString()} ETB
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {remaining.toLocaleString()} ETB
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    isCriticalBurn
                                      ? "bg-rose-500"
                                      : isHighBurn
                                      ? "bg-amber-500"
                                      : "bg-blue-600"
                                  }`}
                                  style={{ width: `${Math.min(100, percentage)}%` }}
                                />
                              </div>
                              <span
                                className={`font-mono text-xs font-bold ${
                                  isCriticalBurn
                                    ? "text-rose-600 dark:text-rose-400"
                                    : isHighBurn
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-gray-700 dark:text-gray-300"
                                }`}
                              >
                                {percentage.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewBudgetTarget(b)}
                                className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition"
                                title="View Envelope Dossier"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditBudgetTarget(b)}
                                className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                                title="Edit Budget Envelope"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <RecordExpenseModal
                                budget={{
                                  id: b.id,
                                  budgetCode: b.budgetCode,
                                  fiscalYear: b.fiscalYear,
                                  totalAmount: b.totalAmount,
                                  allocatedAmount: b.allocatedAmount,
                                  utilizedAmount: b.utilizedAmount,
                                  targetName: b.targetName,
                                }}
                              />
                              <ReviseBudgetModal
                                budget={{
                                  id: b.id,
                                  budgetCode: b.budgetCode,
                                  totalAmount: b.totalAmount,
                                  allocatedAmount: b.allocatedAmount,
                                  targetName: b.targetName,
                                }}
                              />
                              <button
                                onClick={() => setDeleteBudgetTarget(b)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition"
                                title="Delete Budget Envelope"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredBudgets.map((b) => {
                const total = b.totalAmount;
                const utilized = b.utilizedAmount;
                const remaining = total - utilized;
                const percentage = total > 0 ? (utilized / total) * 100 : 0;
                const isHighBurn = percentage >= 75;
                const isCriticalBurn = percentage >= 90;

                return (
                  <div
                    key={b.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                          {b.projectId ? (
                            <Briefcase className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          ) : (
                            <Building className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                          )}
                          {b.budgetCode}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300">
                            FY {b.fiscalYear}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              b.status === "APPROVED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                      </div>

                      {/* Title */}
                      <h3 className="text-base font-bold text-gray-900 dark:text-white mt-2 leading-snug">
                        {b.targetName}
                      </h3>

                      {/* Financial Metrics */}
                      <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-slate-800 text-xs">
                        <div>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400 block font-medium">
                            Approved Ceiling:
                          </span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white text-sm">
                            {total.toLocaleString()} ETB
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400 block font-medium">
                            Utilized Spend:
                          </span>
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                            {utilized.toLocaleString()} ETB
                          </span>
                        </div>
                      </div>

                      {/* Burn Bar */}
                      <div className="mt-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-gray-600 dark:text-gray-300">
                            Burn Rate:
                          </span>
                          <span
                            className={`font-mono font-bold ${
                              isCriticalBurn
                                ? "text-rose-600 dark:text-rose-400"
                                : isHighBurn
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-blue-600 dark:text-blue-400"
                            }`}
                          >
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isCriticalBurn
                                ? "bg-rose-500"
                                : isHighBurn
                                ? "bg-amber-500"
                                : "bg-blue-600"
                            }`}
                            style={{ width: `${Math.min(100, percentage)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 pt-0.5">
                          <span>
                            Headroom:{" "}
                            <strong className="text-emerald-600 dark:text-emerald-400 font-mono">
                              {remaining.toLocaleString()} ETB
                            </strong>
                          </span>
                          {isHighBurn && (
                            <span className="text-amber-600 font-bold flex items-center gap-0.5">
                              <AlertTriangle className="w-3 h-3" /> Near Ceiling
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setViewBudgetTarget(b)}
                          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition"
                          title="View Envelope Dossier"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditBudgetTarget(b)}
                          className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                          title="Edit Budget Envelope"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteBudgetTarget(b)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition"
                          title="Delete Budget Envelope"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <ReviseBudgetModal
                          budget={{
                            id: b.id,
                            budgetCode: b.budgetCode,
                            totalAmount: b.totalAmount,
                            allocatedAmount: b.allocatedAmount,
                            targetName: b.targetName,
                          }}
                        />
                        <RecordExpenseModal
                          budget={{
                            id: b.id,
                            budgetCode: b.budgetCode,
                            fiscalYear: b.fiscalYear,
                            totalAmount: b.totalAmount,
                            allocatedAmount: b.allocatedAmount,
                            utilizedAmount: b.utilizedAmount,
                            targetName: b.targetName,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: VIREMENT & INTER-ACCOUNT FUND REALLOCATION */}
      {/* ========================================================= */}
      {activeTab === "virement" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                <ArrowRightLeft className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Corporate Budget Virement & Fund Transfer Protocols
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Inter-cost-center reallocation controls preventing unauthorized departmental budget shifts
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600 dark:text-gray-400">
              <div className="space-y-2 border-l-2 border-blue-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  1. Project-to-Project Virement Constraints
                </h4>
                <p>
                  Funds allocated to public infrastructure contracts (FIDIC Red Book) cannot be vired into corporate operational accounts without formal employer variation orders.
                </p>
                <p className="text-gray-500">
                  Transfers between project WBS work packages require Project Director and Lead Supervising Engineer sign-off.
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-purple-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  2. Executive Threshold & Authorization Limits
                </h4>
                <p>
                  Virement amounts below 500,000 ETB may be approved by the Chief Financial Officer (CFO).
                </p>
                <p className="text-gray-500">
                  Reallocations exceeding 1,000,000 ETB or affecting capital plant budgets require Board of Directors resolution and recorded PostgreSQL audit logs.
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-emerald-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  3. Automated PO Freeze & Overrun Safeguards
                </h4>
                <p>
                  When an envelope reaches 95% utilization, the system enforces an automated PO freeze. No new purchase requisitions can be raised until a fund virement is executed.
                </p>
                <p className="text-gray-500">
                  Guarantees that cash burn never exceeds the board-authorized fiscal envelope.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100 dark:border-slate-800 flex justify-end">
              <TransferFundsModal allBudgets={allBudgetsForTransfer} />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: BURN VELOCITY & OVERRUN EARLY WARNING */}
      {/* ========================================================= */}
      {activeTab === "burn" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
              Cost Center Burn Velocity & Risk Matrix
            </h3>

            <div className="space-y-4">
              {budgets.map((b) => {
                const total = b.totalAmount;
                const utilized = b.utilizedAmount;
                const remaining = total - utilized;
                const percentage = total > 0 ? (utilized / total) * 100 : 0;
                const isCritical = percentage >= 90;
                const isHigh = percentage >= 75 && percentage < 90;

                return (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                          {b.budgetCode}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white text-xs">
                          {b.targetName}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 font-mono">
                        Ceiling: {total.toLocaleString()} ETB | Spent: {utilized.toLocaleString()} ETB | Buffer: {remaining.toLocaleString()} ETB
                      </p>
                    </div>

                    <div className="flex items-center gap-4 self-end md:self-center">
                      <div className="w-36 bg-gray-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            isCritical
                              ? "bg-rose-500"
                              : isHigh
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(100, percentage)}%` }}
                        />
                      </div>
                      <span
                        className={`font-mono text-xs font-bold w-12 text-right ${
                          isCritical
                            ? "text-rose-600 dark:text-rose-400"
                            : isHigh
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {percentage.toFixed(1)}%
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          isCritical
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                            : isHigh
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        }`}
                      >
                        {isCritical ? "Freeze Alert" : isHigh ? "Caution" : "Nominal"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: STATUTORY STANDARDS & MOFED */}
      {/* ========================================================= */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  MoFED Financial Directives & IFRS Construction Standards
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Statutory guidelines for capital expenditure, project cost recognition, and fiscal reporting
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-gray-600 dark:text-gray-400">
              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="p-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded font-mono font-bold text-[10px]">
                    MoFED PROCL.
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    Federal Government Financial Administration Proclamation
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Budget allocations must follow approved program budgeting classifications. Transfers between capital budget codes and operational budget codes are strictly regulated and require prior treasury authorization.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="p-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-300 rounded font-mono font-bold text-[10px]">
                    IFRS 15
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    Revenue & Expenditure from Construction Contracts
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Contract costs must be recognized as expenses in the accounting period in which the work to which they relate is performed. Percentage of completion determines whether costs can be capitalized against certified billings.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Budget Performance Report Modal (Model BPR-01) */}
      <BudgetReportModal
        budgets={budgets}
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        fiscalYear={fiscalYearFilter !== "ALL" ? fiscalYearFilter : "2024"}
      />

      {/* View Budget Allocation Dossier Modal */}
      <ViewBudgetAllocationModal
        isOpen={!!viewBudgetTarget}
        onClose={() => setViewBudgetTarget(null)}
        budget={viewBudgetTarget}
        onEdit={() => setEditBudgetTarget(viewBudgetTarget)}
      />

      {/* Edit Budget Allocation Modal */}
      <EditBudgetAllocationModal
        isOpen={!!editBudgetTarget}
        onClose={() => setEditBudgetTarget(null)}
        budget={editBudgetTarget}
        projects={projects}
      />

      {/* Delete Budget Allocation Modal */}
      <DeleteBudgetAllocationModal
        isOpen={!!deleteBudgetTarget}
        onClose={() => setDeleteBudgetTarget(null)}
        budget={deleteBudgetTarget}
      />
    </div>
  );
}
