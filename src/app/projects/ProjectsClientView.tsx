"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Search,
  Filter,
  MapPin,
  Calendar,
  DollarSign,
  User,
  Layers,
  Users,
  ChevronRight,
  TrendingUp,
  LayoutGrid,
  List,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  AlertCircle,
  FileCheck2,
  Download,
  Printer,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Truck,
  TrendingDown,
  ExternalLink,
  ChevronDown,
  Hammer,
  HelpCircle,
  FileSpreadsheet,
  Calculator,
} from "lucide-react";
import {
  NewProjectModal,
  ProjectStatusButton,
  AssignProjectUserModal,
  ViewProjectModal,
  EditProjectModal,
  DeleteProjectButton,
} from "./ProjectModals";
import { StatusBadge } from "@/components/common/StatusBadge";

export interface ManagerData {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  jobTitle?: string | null;
  roleName?: string | null;
}

export interface ContractData {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  contractType: string;
  contractValue: number;
  revisedValue: number | null;
  advancePayment: number | null;
  retentionPercent: number;
  status: string;
  startDate: string | null;
  completionDate: string | null;
  variationCount: number;
  variationTotal: number;
}

export interface PhaseTaskData {
  id: string;
  name: string;
  priority: string;
  status: string;
  progress: number;
  assignedTo: string | null;
  startDate: string | null;
  endDate: string | null;
}

export interface PhaseData {
  id: string;
  name: string;
  wbsCode: string | null;
  allocatedBudget: number;
  weightage: number;
  status: string;
  tasks: PhaseTaskData[];
}

export interface ProjectCardData {
  id: string;
  code: string;
  name: string;
  description: string | null;
  location: string | null;
  region: string;
  status: string;
  budget: number;
  startDate: string | null;
  endDate: string | null;
  managerId: string | null;
  manager: ManagerData | null;
  phases: PhaseData[];
  phasesCount: number;
  tasksCount: number;
  criticalTasksCount: number;
  subContractorsCount: number;
  contractsCount: number;
  deploymentsCount: number;
  progressPercent: number;
  plannedProgressPercent: number;
  scheduleVariance: number;
  primeContract: ContractData | null;
  totalCommittedSpend: number;
  spentBudget: number;
  retentionHeld: number;
  closureStage: string | null;
  boqItemsCount: number;
  boqRevenue: number;
  boqBudgetCost: number;
  boqProfitLoss: number;
  boqMarginPercent: number;
  assignedTeamCount?: number;
}

interface ProjectsClientViewProps {
  projects: ProjectCardData[];
  managers: ManagerData[];
  totalPortfolioValue: number;
  activePortfolioValue: number;
  activeProjectsCount: number;
  avgProgressPercent: number;
  totalCriticalTasks: number;
  totalDeployments: number;
  totalSubcontractors: number;
  totalPortfolioBOQRevenue?: number;
  totalPortfolioBOQBudget?: number;
  totalPortfolioBOQProfit?: number;
}

export function ProjectsClientView({
  projects,
  managers,
  totalPortfolioValue,
  activePortfolioValue,
  activeProjectsCount,
  avgProgressPercent,
  totalCriticalTasks,
  totalDeployments,
  totalSubcontractors,
  totalPortfolioBOQRevenue = 0,
  totalPortfolioBOQBudget = 0,
  totalPortfolioBOQProfit = 0,
}: ProjectsClientViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedRegion, setSelectedRegion] = useState("ALL");
  const [selectedBudgetTier, setSelectedBudgetTier] = useState("ALL");
  const [selectedManager, setSelectedManager] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [activeTab, setActiveTab] = useState<
    "portfolio" | "critical_path" | "financials" | "governance"
  >("portfolio");

  // Extract distinct regions
  const regions = Array.from(
    new Set(projects.map((p) => p.region).filter(Boolean))
  ).sort();

  // Filter projects
  const filteredProjects = projects.filter((p) => {
    // Status filter
    if (selectedStatus !== "ALL" && p.status !== selectedStatus) {
      return false;
    }

    // Region filter
    if (selectedRegion !== "ALL" && p.region !== selectedRegion) {
      return false;
    }

    // Manager filter
    if (selectedManager !== "ALL" && p.managerId !== selectedManager) {
      return false;
    }

    // Budget Tier filter
    if (selectedBudgetTier === "MEGA" && p.budget < 250000000) {
      return false;
    }
    if (
      selectedBudgetTier === "MAJOR" &&
      (p.budget < 100000000 || p.budget >= 250000000)
    ) {
      return false;
    }
    if (selectedBudgetTier === "MEDIUM" && p.budget >= 100000000) {
      return false;
    }

    // Text search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchCode = p.code.toLowerCase().includes(q);
      const matchName = p.name.toLowerCase().includes(q);
      const matchLocation = p.location && p.location.toLowerCase().includes(q);
      const matchClient =
        p.primeContract &&
        p.primeContract.clientName.toLowerCase().includes(q);
      const matchManager =
        p.manager &&
        `${p.manager.firstName} ${p.manager.lastName}`
          .toLowerCase()
          .includes(q);
      if (
        !matchCode &&
        !matchName &&
        !matchLocation &&
        !matchClient &&
        !matchManager
      ) {
        return false;
      }
    }

    return true;
  });

  // Calculate critical path items across filtered
  const criticalPathItems = filteredProjects.flatMap((p) =>
    p.phases.flatMap((ph) =>
      ph.tasks
        .filter((t) => t.priority === "CRITICAL_PATH")
        .map((t) => ({
          projectId: p.id,
          projectCode: p.code,
          projectName: p.name,
          phaseName: ph.name,
          taskName: t.name,
          progress: t.progress,
          status: t.status,
          assignedTo: t.assignedTo || "Civil Works Site Team",
          variance: p.scheduleVariance,
          manager: p.manager
            ? `${p.manager.firstName} ${p.manager.lastName}`
            : "Eng. Operations",
        }))
    )
  );

  // Export CSV Function
  const handleExportCSV = () => {
    const headers = [
      "Project Code",
      "Project Name",
      "Site Location",
      "Region",
      "Status",
      "Client / Employer",
      "Contract Number",
      "Prime Budget (ETB)",
      "Revised Contract Value (ETB)",
      "Project Manager",
      "Physical Progress %",
      "Planned Progress %",
      "Schedule Variance %",
      "WBS Phases Count",
      "WBS Tasks Count",
      "Critical Path Tasks",
      "Subcontractors Count",
      "Equipment Deployed",
      "Retention Held 5% (ETB)",
      "BOQ Items Count",
      "BOQ Revenue (ETB)",
      "BOQ Budget Cost (ETB)",
      "BOQ Profit/Loss (ETB)",
      "BOQ Gross Margin %",
    ];

    const rows = filteredProjects.map((p) => [
      `"${p.code}"`,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${(p.location || "N/A").replace(/"/g, '""')}"`,
      `"${p.region}"`,
      `"${p.status}"`,
      `"${(p.primeContract?.clientName || "Direct / Internal").replace(/"/g, '""')}"`,
      `"${p.primeContract?.contractNo || "N/A"}"`,
      p.budget.toFixed(2),
      (p.primeContract?.revisedValue || p.budget).toFixed(2),
      `"${p.manager ? `${p.manager.firstName} ${p.manager.lastName}` : "Unassigned"}"`,
      p.progressPercent.toFixed(1),
      p.plannedProgressPercent.toFixed(1),
      p.scheduleVariance.toFixed(1),
      p.phasesCount,
      p.tasksCount,
      p.criticalTasksCount,
      p.subContractorsCount,
      p.deploymentsCount,
      p.retentionHeld.toFixed(2),
      p.boqItemsCount,
      p.boqRevenue.toFixed(2),
      p.boqBudgetCost.toFixed(2),
      p.boqProfitLoss.toFixed(2),
      p.boqMarginPercent.toFixed(1),
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_PROJECT_PORTFOLIO_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* 1. Executive Top Header & Actions Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
              Project Portfolio Executive Directory (PA-PPM)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              MoUI Grade 1 Certified
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800">
              FIDIC Red Book Compliant
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            Enterprise multi-site civil engineering oversight, WBS phase deliverables, critical path scheduling, and contract financial governance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-2xs"
            title="Download full project portfolio CSV export"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-slate-700 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors shadow-2xs"
            title="Print or Save PDF report"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>

          <NewProjectModal managers={managers} />
        </div>
      </div>

      {/* 2. Five Executive Portfolio KPIs with BOQ Integration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Projects */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Projects
            </span>
            <div className="mt-1 text-2xl font-black text-gray-900 dark:text-white font-mono">
              {projects.length}
            </div>
            <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
              {(totalPortfolioValue / 1e6).toFixed(1)}M ETB Contract
            </span>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        {/* BOQ Revenue & Gross Margin */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              BOQ Revenue & P/L
            </span>
            <div className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
              {(totalPortfolioBOQRevenue / 1e6).toFixed(1)}M
            </div>
            <span
              className={`text-[11px] font-medium ${
                totalPortfolioBOQProfit >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {totalPortfolioBOQProfit >= 0 ? "+" : ""}
              {(totalPortfolioBOQProfit / 1e6).toFixed(1)}M (
              {totalPortfolioBOQRevenue > 0
                ? (
                    (totalPortfolioBOQProfit / totalPortfolioBOQRevenue) *
                    100
                  ).toFixed(1)
                : 0}
              %)
            </span>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Calculator className="w-5 h-5" />
          </div>
        </div>

        {/* On Track */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              On Track
            </span>
            <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {projects.filter((p) => p.status === "ACTIVE" || p.status === "COMPLETED").length}
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              FIDIC Trajectory
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* At Risk */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              At Risk
            </span>
            <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
              {projects.filter((p) => p.scheduleVariance < -5 && p.status !== "DELAYED").length}
            </div>
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              Variance &lt; -5%
            </span>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Delayed */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Delayed
            </span>
            <div className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
              {projects.filter((p) => p.status === "DELAYED").length}
            </div>
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              Pending EOT / Recovery
            </span>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab("portfolio")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "portfolio"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Project Portfolio Master ({filteredProjects.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("critical_path")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "critical_path"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span>Critical Path & Delay Risks ({criticalPathItems.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("financials")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "financials"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-500" />
          <span>Contract Commitments & Margin Ledger</span>
        </button>

        <button
          onClick={() => setActiveTab("governance")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "governance"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-indigo-500" />
          <span>FIDIC & MoUI Governance Standards</span>
        </button>
      </div>

      {/* 4. Multi-Criteria Search & Filter Controls (Visible on Portfolio & Financials) */}
      {(activeTab === "portfolio" || activeTab === "financials") && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col gap-3.5 print:hidden">
          {/* Top row: Search input + View mode toggle */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search project code, name, client, site location, manager..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-colors"
              />
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-1 self-end md:self-auto bg-gray-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs font-bold"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
                title="Cards Grid View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs font-bold"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
                title="Detailed Executive Table View"
              >
                <List className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
            </div>
          </div>

          {/* Filter Pills & Dropdowns Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-slate-800/80">
            {/* Status Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "ALL", label: "All Projects", count: projects.length },
                {
                  id: "ACTIVE",
                  label: "Active Civil Works",
                  count: projects.filter((p) => p.status === "ACTIVE").length,
                },
                {
                  id: "PLANNING",
                  label: "Planning / Mobilization",
                  count: projects.filter((p) => p.status === "PLANNING").length,
                },
                {
                  id: "ON_HOLD",
                  label: "Suspended / On Hold",
                  count: projects.filter((p) => p.status === "ON_HOLD").length,
                },
                {
                  id: "COMPLETED",
                  label: "Closed / Handed Over",
                  count: projects.filter((p) => p.status === "COMPLETED").length,
                },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStatus(s.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                    selectedStatus === s.id
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>{s.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      selectedStatus === s.id
                        ? "bg-blue-700 text-white"
                        : "bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {s.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Region Filter */}
              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">Region:</span>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                >
                  <option value="ALL">All Regions</option>
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {/* Budget Tier Filter */}
              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">Budget:</span>
                <select
                  value={selectedBudgetTier}
                  onChange={(e) => setSelectedBudgetTier(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                >
                  <option value="ALL">All Budgets</option>
                  <option value="MEGA">Mega (&gt; 250M ETB)</option>
                  <option value="MAJOR">Major (100M - 250M ETB)</option>
                  <option value="MEDIUM">Medium (&lt; 100M ETB)</option>
                </select>
              </div>

              {/* Project Manager Filter */}
              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">PM:</span>
                <select
                  value={selectedManager}
                  onChange={(e) => setSelectedManager(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                >
                  <option value="ALL">All Managers</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.firstName} {m.lastName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: ACTIVE PROJECT PORTFOLIO MASTER */}
      {/* ========================================================================= */}
      {activeTab === "portfolio" && (
        <>
          {viewMode === "grid" ? (
            /* Cards View */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredProjects.map((p) => {
                const isOverBudget =
                  p.primeContract &&
                  p.primeContract.revisedValue &&
                  p.primeContract.revisedValue > p.budget;

                return (
                  <div
                    key={p.id}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow p-5 flex flex-col justify-between"
                  >
                    <div>
                      {/* Card Header: Code, Title, Status */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                              {p.code}
                            </span>
                            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                              {p.region}
                            </span>
                            {p.criticalTasksCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                {p.criticalTasksCount} Critical Path
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1.5 hover:text-blue-600 transition-colors">
                            <Link href={`/projects/${p.id}`}>{p.name}</Link>
                          </h3>
                        </div>
                        <ProjectStatusButton
                          projectId={p.id}
                          currentStatus={p.status}
                        />
                      </div>

                      {/* Description / Scope */}
                      {p.description && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 line-clamp-2 leading-relaxed">
                          {p.description}
                        </p>
                      )}

                      {/* Meta Details: Location, Client, Manager */}
                      <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">{p.location || "Site Unspecified"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                          <AssignProjectUserModal
                            projectId={p.id}
                            projectCode={p.code}
                            projectName={p.name}
                            currentManagerId={p.managerId}
                            managers={managers}
                            size="sm"
                          />
                          {Boolean(p.assignedTeamCount && p.assignedTeamCount > 1) && (
                            <span
                              title={`${p.assignedTeamCount} total personnel assigned to project`}
                              className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900 shrink-0"
                            >
                              +{p.assignedTeamCount! - 1}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400 col-span-2">
                          <Building2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">
                            <strong className="text-gray-700 dark:text-gray-300">Client:</strong>{" "}
                            {p.primeContract?.clientName || "Direct Works / Internal Allocation"}
                            {p.primeContract?.contractNo && (
                              <span className="ml-1 text-[11px] font-mono text-gray-400">
                                ({p.primeContract.contractNo})
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Physical Progress Bar */}
                      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
                        <div className="flex justify-between items-center text-xs mb-1.5">
                          <span className="text-gray-500 dark:text-gray-400 font-medium flex items-center gap-1">
                            Physical Progress
                            {p.scheduleVariance >= 0 ? (
                              <span className="text-[10px] font-semibold text-emerald-600 flex items-center">
                                (+{p.scheduleVariance.toFixed(1)}% on target)
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-amber-600 flex items-center">
                                ({p.scheduleVariance.toFixed(1)}% behind)
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {p.progressPercent.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-2 rounded-full transition-all duration-500 ${
                              p.progressPercent >= 100
                                ? "bg-emerald-500"
                                : p.progressPercent >= 50
                                ? "bg-blue-600"
                                : "bg-amber-500"
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(2, p.progressPercent))}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Financial & Resource Metrics Summary Box */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 p-2.5 bg-gray-50 dark:bg-slate-850 rounded-lg text-center text-xs">
                        <div>
                          <span className="text-gray-400 text-[10px] block uppercase font-semibold">
                            Contract Budget
                          </span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">
                            {(p.budget / 1e6).toFixed(1)}M ETB
                          </span>
                          {isOverBudget && (
                            <span className="text-[10px] text-amber-600 block">
                              Rev: {(p.primeContract!.revisedValue! / 1e6).toFixed(1)}M
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="text-gray-400 text-[10px] block uppercase font-semibold">
                            BOQ & Costing
                          </span>
                          {p.boqItemsCount > 0 ? (
                            <>
                              <span className="font-mono font-bold text-gray-900 dark:text-white">
                                {(p.boqRevenue / 1e6).toFixed(1)}M ETB
                              </span>
                              <span
                                className={`text-[10px] block font-bold ${
                                  p.boqProfitLoss >= 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400"
                                }`}
                              >
                                {p.boqProfitLoss >= 0 ? "+" : ""}
                                {p.boqMarginPercent}% ({p.boqItemsCount} Items)
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] text-gray-400 block mt-1">
                              0 BOQ Items
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="text-gray-400 text-[10px] block uppercase font-semibold">
                            WBS Deliverables
                          </span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">
                            {p.phasesCount} Phases ({p.tasksCount} Tasks)
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 text-[10px] block uppercase font-semibold">
                            Site Plant & Trades
                          </span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">
                            {p.deploymentsCount} Mach • {p.subContractorsCount} Sub
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Sub-module Action Links */}
                    <div className="mt-5 pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-gray-500">
                        <Link
                          href={`/boq-items?project=${p.id}`}
                          className="hover:text-blue-600 hover:underline text-indigo-600 dark:text-indigo-400 font-bold"
                          title="Bill of Quantities & Resource Breakdown"
                        >
                          BOQ ({p.boqItemsCount})
                        </Link>
                        <span>•</span>
                        <Link
                          href={`/reports/cost-breakdown-30-col?projectId=${p.id}`}
                          className="hover:text-emerald-700 hover:underline text-emerald-600 dark:text-emerald-400 font-bold"
                          title="Standard 30-Column Cost Breakdown Schedule"
                        >
                          30-Col Report
                        </Link>
                        <span>•</span>
                        <Link
                          href={`/actual-costs?projectId=${p.id}`}
                          className="hover:text-indigo-700 hover:underline text-indigo-600 dark:text-indigo-400 font-bold"
                          title="Track Actual Expenditures & Invoices"
                        >
                          Actuals
                        </Link>
                        <span>•</span>
                        <Link
                          href={`/actual-costs/variance?projectId=${p.id}`}
                          className="hover:text-rose-700 hover:underline text-rose-600 dark:text-rose-400 font-bold"
                          title="Budget vs Actual Variance Analysis"
                        >
                          Variance
                        </Link>
                        <span>•</span>
                        <Link
                          href={`/projects/${p.id}/phases`}
                          className="hover:text-blue-600 hover:underline"
                          title="Work Breakdown Structure & Critical Path"
                        >
                          WBS ({p.phasesCount})
                        </Link>
                        <span>•</span>
                        <Link
                          href={`/projects/${p.id}/subcontractors`}
                          className="hover:text-blue-600 hover:underline"
                          title="Subcontractor Agreements & IPCs"
                        >
                          Subcontracts ({p.subContractorsCount})
                        </Link>
                        <span>•</span>
                        <Link
                          href={`/projects/${p.id}/progress`}
                          className="hover:text-blue-600 hover:underline"
                          title="QA/QC & Site Progress Reports"
                        >
                          Reports
                        </Link>
                        <span>•</span>
                        <Link
                          href={`/projects/${p.id}/closure`}
                          className="hover:text-blue-600 hover:underline"
                          title="TOC Handover & Snag Lists"
                        >
                          Closure
                        </Link>
                      </div>

                      <div className="flex items-center gap-1">
                        <ViewProjectModal project={p} variant="icon" />
                        <EditProjectModal project={p} managers={managers} variant="icon" />
                        <DeleteProjectButton
                          projectId={p.id}
                          projectCode={p.code}
                          disabled={p.contractsCount > 0 || p.subContractorsCount > 0}
                          variant="icon"
                        />
                        <Link
                          href={`/projects/${p.id}`}
                          className="inline-flex items-center font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 gap-0.5 ml-1"
                        >
                          360° Control Hub <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredProjects.length === 0 && (
                <div className="col-span-2 p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800">
                  <Briefcase className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                  <p className="font-semibold text-sm">No construction projects match the search criteria.</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Try adjusting your filters or use the New Project button above to register a new contract.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Executive Table View */
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4 text-left font-bold">Project & Code</th>
                      <th className="py-3 px-4 text-left font-bold">Client / Contract</th>
                      <th className="py-3 px-4 text-left font-bold">Region & Site</th>
                      <th className="py-3 px-4 text-left font-bold">Project Manager</th>
                      <th className="py-3 px-4 text-left font-bold">Status</th>
                      <th className="py-3 px-4 text-right font-bold">Allocated Budget</th>
                      <th className="py-3 px-4 text-right font-bold">BOQ Revenue & P/L</th>
                      <th className="py-3 px-4 text-center font-bold">Physical Progress</th>
                      <th className="py-3 px-4 text-center font-bold">WBS / Plant</th>
                      <th className="py-3 px-4 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredProjects.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                              {p.code}
                            </span>
                            <div>
                              <Link
                                href={`/projects/${p.id}`}
                                className="font-bold text-gray-900 dark:text-white hover:text-blue-600 block"
                              >
                                {p.name}
                              </Link>
                              {p.criticalTasksCount > 0 && (
                                <span className="text-[10px] text-rose-600 font-semibold flex items-center gap-1">
                                  <AlertCircle className="w-2.5 h-2.5" />
                                  {p.criticalTasksCount} Critical Path Task(s)
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                          <span className="font-medium text-gray-800 dark:text-gray-200 block">
                            {p.primeContract?.clientName || "Direct Works"}
                          </span>
                          <span className="font-mono text-[10px] text-gray-400">
                            {p.primeContract?.contractNo || "No Contract #"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                          <span className="font-semibold text-gray-700 dark:text-gray-300 block">
                            {p.region}
                          </span>
                          <span className="text-[11px] text-gray-500 truncate max-w-[140px] block">
                            {p.location || "-"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <AssignProjectUserModal
                              projectId={p.id}
                              projectCode={p.code}
                              projectName={p.name}
                              currentManagerId={p.managerId}
                              managers={managers}
                            />
                            {Boolean(p.assignedTeamCount && p.assignedTeamCount > 1) && (
                              <span
                                title={`${p.assignedTeamCount} total personnel assigned to project`}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900 shrink-0"
                              >
                                +{p.assignedTeamCount! - 1}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <StatusBadge
                              status={
                                p.status === "ACTIVE"
                                  ? "On Track"
                                  : p.status === "DELAYED"
                                  ? "Delayed"
                                  : p.status === "COMPLETED"
                                  ? "Completed"
                                  : "At Risk"
                              }
                            />
                            <ProjectStatusButton
                              projectId={p.id}
                              currentStatus={p.status}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {(p.budget / 1e6).toFixed(2)}M ETB
                          {p.primeContract?.revisedValue && (
                            <span className="text-[10px] font-normal text-gray-400 block">
                              Rev: {(p.primeContract.revisedValue / 1e6).toFixed(2)}M
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          {p.boqItemsCount > 0 ? (
                            <div>
                              <span className="font-bold text-gray-900 dark:text-white block">
                                {(p.boqRevenue / 1e6).toFixed(2)}M ETB
                              </span>
                              <div className="flex items-center justify-end gap-1 text-[10px]">
                                <span
                                  className={`font-semibold ${
                                    p.boqProfitLoss >= 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                  }`}
                                >
                                  {p.boqProfitLoss >= 0 ? "+" : ""}
                                  {p.boqMarginPercent}% P/L
                                </span>
                                <span className="text-gray-400 font-sans">
                                  ({p.boqItemsCount})
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-[11px]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-2">
                            <div className="w-16 bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-1.5 rounded-full ${
                                  p.progressPercent >= 100
                                    ? "bg-emerald-500"
                                    : p.progressPercent >= 50
                                    ? "bg-blue-600"
                                    : "bg-amber-500"
                                }`}
                                style={{
                                  width: `${Math.min(100, Math.max(5, p.progressPercent))}%`,
                                }}
                              />
                            </div>
                            <span className="font-mono font-bold text-blue-600">
                              {p.progressPercent.toFixed(0)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center text-gray-600 dark:text-gray-400">
                          <span className="font-bold text-gray-800 dark:text-gray-200">
                            {p.phasesCount}
                          </span>{" "}
                          Phases •{" "}
                          <span className="font-bold text-gray-800 dark:text-gray-200">
                            {p.deploymentsCount}
                          </span>{" "}
                          Plant
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <ViewProjectModal project={p} variant="icon" />
                            <EditProjectModal project={p} managers={managers} variant="icon" />
                            <DeleteProjectButton
                              projectId={p.id}
                              projectCode={p.code}
                              disabled={p.contractsCount > 0 || p.subContractorsCount > 0}
                              variant="icon"
                            />
                            <Link
                              href={`/boq-items?project=${p.id}`}
                              className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded font-semibold text-[11px] transition-colors"
                              title="Open Project BOQ & Cost Breakdown"
                            >
                              BOQ
                            </Link>
                            <Link
                              href={`/reports/cost-breakdown-30-col?projectId=${p.id}`}
                              className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded font-semibold text-[11px] transition-colors"
                              title="Standard 30-Column Cost Breakdown Schedule"
                            >
                              30-Col
                            </Link>
                            <Link
                              href={`/actual-costs?projectId=${p.id}`}
                              className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded font-semibold text-[11px] transition-colors"
                              title="Track Actual Expenditures & Invoices"
                            >
                              Actuals
                            </Link>
                            <Link
                              href={`/actual-costs/variance?projectId=${p.id}`}
                              className="px-2 py-1 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded font-semibold text-[11px] transition-colors"
                              title="Budget vs Actual Variance Analysis"
                            >
                              Variance
                            </Link>
                            <Link
                              href={`/projects/${p.id}`}
                              className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-700 rounded-lg font-bold text-xs shadow-2xs transition-all inline-flex items-center gap-0.5"
                            >
                              <span>360°</span>
                              <ChevronRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Screen 2 Standard Pagination Bar */}
              <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Showing 1 to {filteredProjects.length} of {filteredProjects.length} projects
                </span>
                <div className="flex items-center gap-1">
                  <button className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    &lt;
                  </button>
                  <button className="px-3 py-1 rounded bg-blue-600 text-white font-bold shadow-2xs">
                    1
                  </button>
                  <button className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    2
                  </button>
                  <button className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    3
                  </button>
                  <button className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    &gt;
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: CRITICAL PATH & DELAY RISKS ESCALATION MATRIX */}
      {/* ========================================================================= */}
      {activeTab === "critical_path" && (
        <div className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h4 className="font-bold text-amber-900 dark:text-amber-200">
                Critical Path Programme Monitoring (FIDIC Red Book Clause 8.3 & ERA Chapter 1100)
              </h4>
              <p className="text-amber-700 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                Critical path tasks possess zero total float. Any delay on these activities directly translates to day-for-day slippage in the project Taking-Over Certificate (TOC) date, exposing the Main Contractor to liquidated damages under FIDIC Clause 8.7 unless covered by a formal Extension of Time (EOT) claim under Clause 8.4.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                  Active Critical Path Work Packages Across Portfolio ({criticalPathItems.length})
                </h3>
              </div>
              <span className="text-xs text-gray-500 font-mono">
                {criticalPathItems.filter((i) => i.status === "DONE").length} Completed /{" "}
                {criticalPathItems.filter((i) => i.status !== "DONE").length} Pending
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">Project</th>
                    <th className="py-3 px-4 text-left font-bold">WBS Phase</th>
                    <th className="py-3 px-4 text-left font-bold">Critical Path Task</th>
                    <th className="py-3 px-4 text-center font-bold">Status</th>
                    <th className="py-3 px-4 text-center font-bold">Task Progress</th>
                    <th className="py-3 px-4 text-left font-bold">Site In-Charge</th>
                    <th className="py-3 px-4 text-left font-bold">FIDIC Risk Impact</th>
                    <th className="py-3 px-4 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {criticalPathItems.map((item, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900 mr-1.5">
                          {item.projectCode}
                        </span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {item.projectName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400 font-medium">
                        {item.phaseName}
                      </td>
                      <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                        {item.taskName}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === "DONE"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                              : item.status === "IN_PROGRESS"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5 font-mono font-bold">
                          <div className="w-12 bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-blue-600 h-1.5 rounded-full"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                          <span>{item.progress}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {item.manager}
                      </td>
                      <td className="py-3 px-4">
                        {item.status === "DONE" ? (
                          <span className="text-emerald-600 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Float Preserved
                          </span>
                        ) : item.variance < 0 ? (
                          <span className="text-rose-600 font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> Critical Delay Risk ({item.variance.toFixed(1)}%)
                          </span>
                        ) : (
                          <span className="text-blue-600 font-medium flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Under Execution
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/projects/${item.projectId}/phases`}
                          className="text-blue-600 dark:text-blue-400 hover:underline font-bold text-xs"
                        >
                          Open WBS &rarr;
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: FINANCIAL COMMITMENTS & CONTRACT MARGIN LEDGER */}
      {/* ========================================================================= */}
      {activeTab === "financials" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                  Enterprise Contract Commitments & Retention Ledger (FIDIC Clause 14.9)
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Comparison of Original Prime Contract Value, Approved Variations (FIDIC 13), Revised Ceilings, and 5% Retention held.
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-500 font-semibold block uppercase">
                  Total Committed
                </span>
                <span className="font-mono font-black text-sm text-blue-600">
                  {totalPortfolioValue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  ETB
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">Project & Code</th>
                    <th className="py-3 px-4 text-left font-bold">Employer / Client</th>
                    <th className="py-3 px-4 text-right font-bold">Base Contract Value</th>
                    <th className="py-3 px-4 text-right font-bold">Approved Variations</th>
                    <th className="py-3 px-4 text-right font-bold">Revised Total Value</th>
                    <th className="py-3 px-4 text-right font-bold">BOQ Revenue</th>
                    <th className="py-3 px-4 text-right font-bold">BOQ Profit/Loss</th>
                    <th className="py-3 px-4 text-right font-bold">Retention Held (5%)</th>
                    <th className="py-3 px-4 text-center font-bold">Financial Status</th>
                    <th className="py-3 px-4 text-right font-bold">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredProjects.map((p) => {
                    const c = p.primeContract;
                    const baseVal = c ? c.contractValue : p.budget;
                    const revisedVal = c?.revisedValue || baseVal;
                    const variationAmount = revisedVal - baseVal;
                    const retention = p.retentionHeld;

                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-600 mr-2">
                            {p.code}
                          </span>
                          <span className="font-bold text-gray-900 dark:text-white">
                            {p.name}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                          {c?.clientName || "Direct Operations"}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-gray-800 dark:text-gray-200">
                          {baseVal.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          {variationAmount > 0 ? (
                            <span className="text-emerald-600 font-bold">
                              +{variationAmount.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                              })}{" "}
                              ETB
                            </span>
                          ) : (
                            <span className="text-gray-400">0.00 ETB</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {revisedVal.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {p.boqItemsCount > 0 ? (
                            <span>
                              {p.boqRevenue.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                              })}{" "}
                              ETB
                            </span>
                          ) : (
                            <span className="text-gray-400 font-normal">0.00 ETB</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold">
                          {p.boqItemsCount > 0 ? (
                            <span
                              className={
                                p.boqProfitLoss >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              }
                            >
                              {p.boqProfitLoss >= 0 ? "+" : ""}
                              {p.boqProfitLoss.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                              })}{" "}
                              ETB ({p.boqMarginPercent}%)
                            </span>
                          ) : (
                            <span className="text-gray-400 font-normal">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                          {retention.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : p.status === "COMPLETED"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/boq-items?project=${p.id}`}
                              className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold text-xs"
                            >
                              BOQ
                            </Link>
                            <span>•</span>
                            <Link
                              href={`/projects/${p.id}/subcontractors`}
                              className="text-blue-600 dark:text-blue-400 hover:underline font-bold text-xs"
                            >
                              IPCs &rarr;
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-gray-50 dark:bg-slate-950 font-bold text-gray-900 dark:text-white border-t-2 border-gray-200 dark:border-slate-800">
                  <tr>
                    <td colSpan={2} className="py-3 px-4 uppercase text-[11px]">
                      Portfolio Totals ({filteredProjects.length} Projects)
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {filteredProjects
                        .reduce((s, p) => s + (p.primeContract ? p.primeContract.contractValue : p.budget), 0)
                        .toLocaleString(undefined, { minimumFractionDigits: 2 })}{" "}
                      ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-600">
                      {filteredProjects
                        .reduce((s, p) => {
                          const c = p.primeContract;
                          const base = c ? c.contractValue : p.budget;
                          const rev = c?.revisedValue || base;
                          return s + Math.max(0, rev - base);
                        }, 0)
                        .toLocaleString(undefined, { minimumFractionDigits: 2 })}{" "}
                      ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-blue-600">
                      {filteredProjects
                        .reduce((s, p) => s + (p.primeContract?.revisedValue || p.budget), 0)
                        .toLocaleString(undefined, { minimumFractionDigits: 2 })}{" "}
                      ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-indigo-600 dark:text-indigo-400">
                      {filteredProjects
                        .reduce((s, p) => s + p.boqRevenue, 0)
                        .toLocaleString(undefined, { minimumFractionDigits: 2 })}{" "}
                      ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {(() => {
                        const totRev = filteredProjects.reduce((s, p) => s + p.boqRevenue, 0);
                        const totProf = filteredProjects.reduce((s, p) => s + p.boqProfitLoss, 0);
                        const pct = totRev > 0 ? ((totProf / totRev) * 100).toFixed(1) : "0.0";
                        return (
                          <span className={totProf >= 0 ? "text-emerald-600" : "text-rose-600"}>
                            {totProf >= 0 ? "+" : ""}
                            {totProf.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB ({pct}%)
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-amber-600">
                      {filteredProjects
                        .reduce((s, p) => s + p.retentionHeld, 0)
                        .toLocaleString(undefined, { minimumFractionDigits: 2 })}{" "}
                      ETB
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: ETHIOPIAN INFRASTRUCTURE & FIDIC GOVERNANCE STANDARDS */}
      {/* ========================================================================= */}
      {activeTab === "governance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Box 1: Ministry of Urban & Infrastructure */}
            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <Building2 className="w-5 h-5 text-blue-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  Ministry of Urban & Infrastructure (MoUI) Grade 1 Mandate
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>Statutory Registration:</strong> Operating as an accredited Grade 1 General Contractor (GC-1) licensed to undertake complex highway, bridge, and high-rise structural contracts nationwide without financial ceiling restrictions.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>PPPA Directive No. 433/2021:</strong> Governs public procurement procedures, 2% bid security CPOs, 10% performance guarantees, and transparent 30% advance payment mobilization against unconditional bank guarantees.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>MoREV Tax Withholding:</strong> Mandatory deduction of 3% Withholding Tax on all verified trade subcontractor payment certificates and 15% Value Added Tax (VAT) remittances.
                  </span>
                </li>
              </ul>
            </div>

            {/* Box 2: FIDIC Red Book 1999/2017 */}
            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  FIDIC Conditions of Contract (Red Book Edition)
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-indigo-600 font-bold">•</span>
                  <span>
                    <strong>Clause 4 (Contractor's General Obligations):</strong> Mandates site superintendent appointment, quality assurance manual compliance, and HSE protective gear enforcement under Labour Proclamation No. 1156/2019.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-indigo-600 font-bold">•</span>
                  <span>
                    <strong>Clause 8.3 (Programme) & Clause 8.4 (EOT):</strong> Updated monthly CPM programme submissions showing critical paths, weather delays, and formal claims for Extension of Time.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-indigo-600 font-bold">•</span>
                  <span>
                    <strong>Clause 14.9 (Retention Money):</strong> 5% withheld from each interim payment certificate. 50% released upon Taking-Over Certificate (TOC) issuance and the remaining 50% upon Final Defects Liability Certificate (DLC).
                  </span>
                </li>
              </ul>
            </div>

            {/* Box 3: ERA Standard Technical Specifications */}
            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <Hammer className="w-5 h-5 text-amber-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  Ethiopian Roads Administration (ERA) Technical Specifications
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>
                    <strong>Division 2000 (Earthworks & Drainage):</strong> 95% Modified AASHTO compaction for subgrade and 98% for capping layers. Geotextile separation membranes for expansive black cotton soil zones.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>
                    <strong>Division 4000 (Bituminous Layers):</strong> Superpave mix design, 60/70 penetration grade bitumen, Marshall stability tests, and core extraction thickness verification before final acceptance.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>
                    <strong>Division 5000 (Structures & Concrete):</strong> C25/C30/C40 concrete cube compressive strength test at 7, 14, and 28 days following ES EN 206 standards.
                  </span>
                </li>
              </ul>
            </div>

            {/* Box 4: Quality & Environmental Governance */}
            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  Environmental & Social Impact (EPA Proclamation No. 299/2002)
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Quarry & Borrow Pit Rehabilitation:</strong> Mandatory regrading, topsoil reinstatement, and tree re-planting prior to final demobilization sign-off.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Dust & Runoff Mitigation:</strong> Continuous water bowser spraying along active detours and settling ponds for sediment containment near river crossings.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Occupational Safety:</strong> Zero-tolerance PPE policy, toolbox talks, and certified medical first-aid stations established on all remote site camps.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 5. Statutory Regulatory Framework Standards Footer */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
          <Briefcase className="w-4 h-4 text-blue-600" />
          <span>Statutory Project Management & Supervision Mandate</span>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
          The Enterprise executes all civil and infrastructural projects under the{" "}
          <strong>Ethiopian Ministry of Urban and Infrastructure (MoUI) Construction Industry Reform Proclamation</strong>,
          adhering to{" "}
          <strong>FIDIC Red Book (1999/2017) Conditions of Contract for Construction</strong>{" "}
          (Clause 4 General Obligations & Clause 8 Work Programme). All phase schedules, critical path milestones, and subcontracting commitments are monitored with real-time audit trail provenance.
        </p>
      </div>
    </div>
  );
}
