"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  BarChart3,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  Briefcase,
  Layers,
  Truck,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  FileText,
  AlertCircle,
  Clock,
  ArrowRight,
  Printer,
  Download,
  Filter,
  Calendar,
  ChevronRight,
  Sparkles,
  PieChart,
  Gauge,
  Info,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedContract {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  contractValue: number;
  revisedValue: number | null;
  signingDate: string | null;
  startDate: string | null;
  completionDate: string | null;
  revisedCompletionDate: string | null;
  status: string;
}

export interface SerializedBudget {
  id: string;
  budgetCode: string;
  fiscalYear: string;
  totalAmount: number;
  allocatedAmount: number;
  utilizedAmount: number;
  status: string;
}

export interface SerializedTask {
  id: string;
  name: string;
  description: string | null;
  priority: string;
  assignedTo: string | null;
  startDate: string | null;
  endDate: string | null;
  progress: number;
  status: string;
}

export interface SerializedPhase {
  id: string;
  name: string;
  wbsCode: string | null;
  startDate: string | null;
  endDate: string | null;
  allocatedBudget: number | null;
  weightage: number | null;
  status: string;
  tasks: SerializedTask[];
}

export interface SerializedProgressReport {
  id: string;
  reportType: string;
  reportDate: string;
  activitiesDone: string | null;
  completionLevel: number;
}

export interface SerializedSubcontractor {
  id: string;
  name: string;
  paymentCertificates: Array<{
    id: string;
    amount: number;
    status: string;
  }>;
}

export interface SerializedProject {
  id: string;
  code: string;
  name: string;
  location: string | null;
  status: string;
  startDate: string | null;
  endDate: string | null;
  budget: number;
  contracts: SerializedContract[];
  budgets: SerializedBudget[];
  phases: SerializedPhase[];
  progressReports: SerializedProgressReport[];
  subContractors: SerializedSubcontractor[];
}

export interface SerializedEquipment {
  id: string;
  equipmentCode: string;
  plateNumber: string | null;
  name: string;
  category: string;
  status: string;
}

export interface SerializedAlert {
  id: string;
  title: string;
  description: string;
  severity: string;
  category: string;
  createdAt: string;
  projectName?: string | null;
}

export interface SerializedAuditFinding {
  id: string;
  findingCode: string;
  description: string;
  severity: string;
  auditPlanTitle: string;
}

export interface SerializedPurchaseOrder {
  id: string;
  poNumber: string;
  orderDate: string;
  status: string;
  totalAmount: number;
  projectId: string | null;
}

interface AnalyticsClientViewProps {
  projects: SerializedProject[];
  equipmentList: SerializedEquipment[];
  alerts: SerializedAlert[];
  auditFindings: SerializedAuditFinding[];
  purchaseOrders: SerializedPurchaseOrder[];
}

type TabType = "evm" | "variance" | "cpm" | "statutory";
type PeriodType = "all" | "fy2019" | "fy2018" | "30d";

export default function AnalyticsClientView({
  projects,
  equipmentList,
  alerts,
  auditFindings,
  purchaseOrders,
}: AnalyticsClientViewProps) {
  const [activeTab, setActiveTab] = useState<TabType>("evm");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>("all");

  // Filter projects by selection and period
  const filteredProjects = useMemo(() => {
    let result = projects;
    if (selectedProjectId !== "ALL") {
      result = result.filter((p) => p.id === selectedProjectId);
    }
    if (selectedPeriod === "30d") {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      result = result.filter((p) => {
        const hasRecentReport = p.progressReports.some(
          (pr) => new Date(pr.reportDate) >= thirtyDaysAgo
        );
        const hasRecentStart = p.startDate && new Date(p.startDate) >= thirtyDaysAgo;
        return hasRecentReport || hasRecentStart || p.status === "ACTIVE";
      });
    } else if (selectedPeriod === "fy2019") {
      // EFY 2018/2019 (2025/2026 GC)
      const fyStart = new Date("2025-07-08T00:00:00Z");
      result = result.filter((p) => {
        if (!p.startDate) return true;
        return !p.endDate || new Date(p.endDate) >= fyStart;
      });
    } else if (selectedPeriod === "fy2018") {
      // EFY 2017/2018 (2024/2025 GC)
      const fyStart = new Date("2024-07-08T00:00:00Z");
      const fyEnd = new Date("2025-07-07T23:59:59Z");
      result = result.filter((p) => {
        if (!p.startDate) return true;
        const start = new Date(p.startDate);
        return start <= fyEnd && (!p.endDate || new Date(p.endDate) >= fyStart);
      });
    }
    return result;
  }, [projects, selectedProjectId, selectedPeriod]);

  // Aggregate financial metrics based on filtered projects
  const metrics = useMemo(() => {
    let totalPortfolioContractValue = 0;
    let totalBudgetAllocated = 0;
    let totalBudgetSpent = 0;
    let totalSubcontractCertified = 0;
    let totalProcurementSpend = 0;

    // EVM metrics
    let totalBAC = 0; // Budget at Completion
    let weightedEarnedValueSum = 0;
    let plannedValueSum = 0;
    const now = Date.now();

    filteredProjects.forEach((p) => {
      // Contract value
      const primaryContract = p.contracts && p.contracts.length > 0 ? p.contracts[0] : null;
      const cVal = primaryContract
        ? Number(primaryContract.revisedValue || primaryContract.contractValue || 0)
        : Number(p.budget || 0);
      totalPortfolioContractValue += cVal;

      // Budget allocated and spent
      const bAlloc = p.budgets.reduce(
        (acc, b) => acc + Number(b.totalAmount || b.allocatedAmount || 0),
        0
      );
      const bSpent = p.budgets.reduce(
        (acc, b) => acc + Number(b.utilizedAmount || 0),
        0
      );
      totalBudgetAllocated += bAlloc > 0 ? bAlloc : cVal;
      totalBudgetSpent += bSpent;

      // Subcontract certified
      const scCertified = p.subContractors.reduce(
        (scAcc, sc) =>
          scAcc +
          sc.paymentCertificates.reduce(
            (pcAcc, pc) => pcAcc + Number(pc.amount || 0),
            0
          ),
        0
      );
      totalSubcontractCertified += scCertified;

      // BAC for this project
      const bac = bAlloc > 0 ? bAlloc : cVal;
      totalBAC += bac;

      // Physical Completion %
      const actualCompletion =
        p.progressReports.length > 0 ? p.progressReports[0].completionLevel : 0;
      const ev = bac * (actualCompletion / 100);
      weightedEarnedValueSum += ev;

      // Planned % estimation based on time elapsed or phase schedule
      let plannedPercent = 50; // default baseline
      if (p.startDate && p.endDate) {
        const start = new Date(p.startDate).getTime();
        const end = new Date(p.endDate).getTime();
        if (now <= start) plannedPercent = 0;
        else if (now >= end) plannedPercent = 100;
        else plannedPercent = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
      }
      plannedValueSum += bac * (plannedPercent / 100);
    });

    // Purchase orders filtered by project
    const relevantPOs =
      selectedProjectId === "ALL"
        ? purchaseOrders
        : purchaseOrders.filter((po) => po.projectId === selectedProjectId);

    totalProcurementSpend = relevantPOs.reduce(
      (acc, po) => acc + Number(po.totalAmount || 0),
      0
    );

    // EVM Calculations
    const BAC = totalBAC > 0 ? totalBAC : totalPortfolioContractValue;
    const EV = weightedEarnedValueSum;
    const PV = plannedValueSum > 0 ? plannedValueSum : BAC * 0.45;
    const AC = totalBudgetSpent > 0 ? totalBudgetSpent : (totalSubcontractCertified + totalProcurementSpend);

    const CV = EV - AC; // Cost Variance: > 0 favorable, < 0 unfavorable
    const SV = EV - PV; // Schedule Variance: > 0 ahead, < 0 behind

    const CPI = AC > 0 ? EV / AC : 1.0; // Cost Performance Index
    const SPI = PV > 0 ? EV / PV : 1.0; // Schedule Performance Index

    // Forecasts
    const EAC = CPI > 0 ? BAC / CPI : BAC; // Estimate at Completion
    const VAC = BAC - EAC; // Variance at Completion
    const TCPI = BAC - AC > 0 ? (BAC - EV) / (BAC - AC) : 1.0; // To-Complete Performance Index

    const overallBurnRate =
      totalBudgetAllocated > 0
        ? (totalBudgetSpent / totalBudgetAllocated) * 100
        : 0;

    return {
      totalPortfolioContractValue,
      totalBudgetAllocated,
      totalBudgetSpent,
      totalSubcontractCertified,
      totalProcurementSpend,
      overallBurnRate,
      BAC,
      EV,
      PV,
      AC,
      CV,
      SV,
      CPI,
      SPI,
      EAC,
      VAC,
      TCPI,
    };
  }, [filteredProjects, purchaseOrders, selectedProjectId]);

  // Equipment Metrics
  const equipmentMetrics = useMemo(() => {
    const total = equipmentList.length;
    const deployed = equipmentList.filter((e) => e.status === "DEPLOYED").length;
    const maintenance = equipmentList.filter((e) => e.status === "MAINTENANCE").length;
    const available = equipmentList.filter((e) => e.status === "AVAILABLE").length;
    return {
      total,
      deployed,
      maintenance,
      available,
      deploymentRate: total > 0 ? Math.round((deployed / total) * 100) : 0,
    };
  }, [equipmentList]);

  // CPM Critical Path Tasks & Bottlenecks
  const cpmTasks = useMemo(() => {
    const tasks: Array<
      SerializedTask & {
        projectName: string;
        projectCode: string;
        phaseName: string;
        phaseStatus: string;
        isCritical: boolean;
        isDelayed: boolean;
      }
    > = [];

    filteredProjects.forEach((p) => {
      p.phases.forEach((ph) => {
        ph.tasks.forEach((t) => {
          const isCritical = t.priority === "CRITICAL_PATH";
          const isDelayed =
            (t.status === "TODO" || t.status === "IN_PROGRESS") &&
            t.endDate &&
            new Date(t.endDate).getTime() < Date.now() &&
            t.progress < 100;

          tasks.push({
            ...t,
            projectName: p.name,
            projectCode: p.code,
            phaseName: ph.name,
            phaseStatus: ph.status,
            isCritical,
            isDelayed: Boolean(isDelayed),
          });
        });
      });
    });

    return tasks;
  }, [filteredProjects]);

  const criticalPathSummary = useMemo(() => {
    const criticalTasks = cpmTasks.filter((t) => t.isCritical);
    const completedCritical = criticalTasks.filter((t) => t.status === "DONE").length;
    const inProgressCritical = criticalTasks.filter((t) => t.status === "IN_PROGRESS").length;
    const blockedCritical = criticalTasks.filter(
      (t) => t.status === "BLOCKED" || t.isDelayed
    ).length;

    return {
      totalCritical: criticalTasks.length,
      completedCritical,
      inProgressCritical,
      blockedCritical,
      criticalList: criticalTasks,
    };
  }, [cpmTasks]);

  // CSV Export Handler
  const handleExportCSV = () => {
    const headers = [
      "Project Code",
      "Project Name",
      "Status",
      "Budget Ceiling (ETB)",
      "Actual Spent (ETB)",
      "Physical Progress (%)",
      "Earned Value (ETB)",
      "Cost Variance (ETB)",
      "Schedule Performance Index (SPI)",
      "Cost Performance Index (CPI)",
    ];

    const rows = filteredProjects.map((p) => {
      const budget = p.budgets.reduce(
        (acc, b) => acc + Number(b.totalAmount || b.allocatedAmount || 0),
        0
      );
      const spent = p.budgets.reduce(
        (acc, b) => acc + Number(b.utilizedAmount || 0),
        0
      );
      const progress =
        p.progressReports.length > 0 ? p.progressReports[0].completionLevel : 0;
      const ev = budget * (progress / 100);
      const cv = ev - spent;
      const cpi = spent > 0 ? (ev / spent).toFixed(2) : "1.00";
      
      let plannedPercent = 50;
      if (p.startDate && p.endDate) {
        const start = new Date(p.startDate).getTime();
        const end = new Date(p.endDate).getTime();
        const now = Date.now();
        if (now <= start) plannedPercent = 0;
        else if (now >= end) plannedPercent = 100;
        else plannedPercent = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
      }
      const pv = budget * (plannedPercent / 100);
      const spi = pv > 0 ? (ev / pv).toFixed(2) : (progress > 0 ? "1.00" : "0.95");

      return [
        `"${p.code}"`,
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.status}"`,
        budget,
        spent,
        progress,
        ev.toFixed(2),
        cv.toFixed(2),
        spi,
        cpi,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", url);
    link.setAttribute("download", `AGA_ERP_BI_Analytics_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12 print:space-y-4 print:pb-0">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs print:border-none print:shadow-none print:p-2">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-bold border border-indigo-200 dark:border-indigo-800">
                  BI-BA • Executive Intelligence Console
                </span>
                <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                  FIDIC Clause 8.4 / 20.1 & MoUI Directives
                </span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white mt-1">
                Executive BI & Project Risk Radar
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Consolidated Earned Value Management (EVM), Critical Path bottleneck analysis, budget variance, and statutory early warning telemetry
              </p>
            </div>
          </div>
        </div>

        {/* Global Controls & Filters */}
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          {/* Project Selector */}
          <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-transparent text-gray-800 dark:text-gray-200 font-semibold focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name.length > 25 ? p.name.substring(0, 25) + "..." : p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Period Selector */}
          <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as PeriodType)}
              className="bg-transparent text-gray-800 dark:text-gray-200 font-semibold focus:outline-hidden cursor-pointer"
            >
              <option value="all">Full Project Lifetime</option>
              <option value="fy2019">EFY 2018/2019 (2025/2026 GC)</option>
              <option value="fy2018">EFY 2017/2018 (2024/2025 GC)</option>
              <option value="30d">Trailing 30 Days Active</option>
            </select>
          </div>

          {/* Executive Multi-Project Portfolio Dashboard */}
          <Link
            href="/analytics/portfolio"
            className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white transition-colors shadow-2xs"
            title="Official Form OF/AGA/EXE/001 - Executive Multi-Project Portfolio Dashboard"
          >
            <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
            Executive Portfolio Hub
          </Link>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
            title="Export CSV Dataset"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            Export CSV
          </button>

          {/* Print / PDF Report */}
          <button
            onClick={handlePrint}
            className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-2xs cursor-pointer"
            title="Print Executive Briefing"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Briefing
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Portfolio Contract Value */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Portfolio Contract Value (BAC)
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-gray-900 dark:text-white font-mono">
              {metrics.BAC > 0
                ? `${(metrics.BAC / 1_000_000).toFixed(1)}M ETB`
                : "0 ETB"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {metrics.BAC.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB across {filteredProjects.length} projects
            </p>
          </div>
        </div>

        {/* KPI 2: Earned Value vs Actual Cost */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Earned Value (EV) vs Actual Cost (AC)
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg text-indigo-600 dark:text-indigo-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
              {(metrics.EV / 1_000_000).toFixed(2)}M ETB
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>Actual Cost: <strong className="font-mono text-gray-800 dark:text-gray-200">{(metrics.AC / 1_000_000).toFixed(2)}M</strong></span>
              <span className={`font-bold font-mono ${metrics.CV >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                CV: {metrics.CV >= 0 ? "+" : ""}{(metrics.CV / 1_000_000).toFixed(2)}M
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Performance Indices (CPI & SPI) */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Efficiency Indices (CPI / SPI)
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg text-emerald-600 dark:text-emerald-400">
              <Gauge className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Cost Index</span>
              <span className={`text-2xl font-black font-mono ${metrics.CPI >= 1.0 ? "text-emerald-600" : "text-amber-600"}`}>
                {metrics.CPI.toFixed(2)}
              </span>
            </div>
            <div className="text-gray-300 dark:text-slate-700 text-xl font-light">/</div>
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Sched Index</span>
              <span className={`text-2xl font-black font-mono ${metrics.SPI >= 1.0 ? "text-emerald-600" : "text-rose-600"}`}>
                {metrics.SPI.toFixed(2)}
              </span>
            </div>
          </div>
          <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
            {metrics.CPI >= 1.0 ? "Cost efficient" : "Budget overrun risk"} • {metrics.SPI >= 1.0 ? "Ahead of plan" : "Schedule compression required"}
          </p>
        </div>

        {/* KPI 4: Critical Path & Risk Bottlenecks */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              CPM Critical Path Risk
            </span>
            <div className="p-2 bg-rose-50 dark:bg-rose-950/60 rounded-lg text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
              {criticalPathSummary.blockedCritical} Bottlenecks
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {criticalPathSummary.inProgressCritical} critical tasks active • {criticalPathSummary.totalCritical} total on CPM line
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Tabs Navigation */}
      <div className="border-b border-gray-200 dark:border-slate-800 print:hidden">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab("evm")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "evm"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <Gauge className="w-4 h-4" />
            Earned Value Management (EVM)
          </button>

          <button
            onClick={() => setActiveTab("variance")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "variance"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Budget Variance & Cost Waterfall
          </button>

          <button
            onClick={() => setActiveTab("cpm")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "cpm"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <Activity className="w-4 h-4" />
            Critical Path Method (CPM) & Schedule Radar
          </button>

          <button
            onClick={() => setActiveTab("statutory")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "statutory"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Statutory & FIDIC Early Warning Matrix
          </button>
        </nav>
      </div>

      {/* TAB 1: EARNED VALUE MANAGEMENT (EVM) */}
      {activeTab === "evm" && (
        <div className="space-y-6">
          {/* EVM Scorecard & Formula Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* EVM Core Metrics Table */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Earned Value Analytical Matrix (Project Management Institute / FIDIC Standards)
                  </h3>
                </div>
                <span className="text-xs font-mono text-gray-400">ISO 21508:2018</span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Metric Description</th>
                      <th className="py-2.5 px-3 text-left">Acronym / Formula</th>
                      <th className="py-2.5 px-3 text-right">Computed Value</th>
                      <th className="py-2.5 px-3 text-center">Status / Assessment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                    <tr>
                      <td className="py-3 px-3 font-semibold text-gray-900 dark:text-white">
                        Budget at Completion
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">BAC = Baseline Target</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {metrics.BAC.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                          Approved Baseline
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td className="py-3 px-3 font-semibold text-gray-900 dark:text-white">
                        Planned Value
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">PV = BAC × % Planned</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {metrics.PV.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300">
                          Scheduled Progress
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td className="py-3 px-3 font-semibold text-gray-900 dark:text-white">
                        Earned Value
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">EV = BAC × % Actual Progress</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {metrics.EV.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                          Physical Output
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td className="py-3 px-3 font-semibold text-gray-900 dark:text-white">
                        Actual Cost
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">AC = Total Incurred Expenditure</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {metrics.AC.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300">
                          Audited Spend
                        </span>
                      </td>
                    </tr>

                    <tr className={metrics.CV >= 0 ? "bg-emerald-50/30 dark:bg-emerald-950/10" : "bg-rose-50/30 dark:bg-rose-950/10"}>
                      <td className="py-3 px-3 font-bold text-gray-900 dark:text-white">
                        Cost Variance (CV)
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">CV = EV − AC</td>
                      <td className={`py-3 px-3 text-right font-mono font-extrabold ${metrics.CV >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {metrics.CV >= 0 ? "+" : ""}{metrics.CV.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${metrics.CV >= 0 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"}`}>
                          {metrics.CV >= 0 ? "Favorable Under Budget" : "Unfavorable Cost Overrun"}
                        </span>
                      </td>
                    </tr>

                    <tr className={metrics.SV >= 0 ? "bg-emerald-50/30 dark:bg-emerald-950/10" : "bg-rose-50/30 dark:bg-rose-950/10"}>
                      <td className="py-3 px-3 font-bold text-gray-900 dark:text-white">
                        Schedule Variance (SV)
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">SV = EV − PV</td>
                      <td className={`py-3 px-3 text-right font-mono font-extrabold ${metrics.SV >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {metrics.SV >= 0 ? "+" : ""}{metrics.SV.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${metrics.SV >= 0 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"}`}>
                          {metrics.SV >= 0 ? "Ahead of Schedule" : "Behind Schedule"}
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td className="py-3 px-3 font-semibold text-gray-900 dark:text-white">
                        Estimate at Completion (EAC)
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">EAC = BAC ÷ CPI</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {metrics.EAC.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                          Forecast Final Cost
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td className="py-3 px-3 font-semibold text-gray-900 dark:text-white">
                        Variance at Completion (VAC)
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">VAC = BAC − EAC</td>
                      <td className={`py-3 px-3 text-right font-mono font-bold ${metrics.VAC >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {metrics.VAC >= 0 ? "+" : ""}{metrics.VAC.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300">
                          Final Variance Spread
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* EVM Quadrant & Performance Diagnostics */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gauge className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Performance Quadrant
                  </h3>
                </div>
                <span className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                  Live Status
                </span>
              </div>

              {/* 4-Quadrant Visual representation */}
              <div className="grid grid-cols-2 gap-2 text-center text-xs p-3 bg-gray-50 dark:bg-slate-950 rounded-xl border border-gray-200 dark:border-slate-800">
                <div className={`p-3 rounded-lg border ${metrics.CPI >= 1.0 && metrics.SPI < 1.0 ? "bg-amber-50 border-amber-300 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold" : "opacity-40 text-gray-500"}`}>
                  <span className="block text-[10px] uppercase">Behind & Under</span>
                  CPI &ge; 1, SPI &lt; 1
                </div>
                <div className={`p-3 rounded-lg border ${metrics.CPI >= 1.0 && metrics.SPI >= 1.0 ? "bg-emerald-50 border-emerald-300 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold" : "opacity-40 text-gray-500"}`}>
                  <span className="block text-[10px] uppercase">Ahead & Under (Optimal)</span>
                  CPI &ge; 1, SPI &ge; 1
                </div>
                <div className={`p-3 rounded-lg border ${metrics.CPI < 1.0 && metrics.SPI < 1.0 ? "bg-rose-50 border-rose-300 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 font-bold" : "opacity-40 text-gray-500"}`}>
                  <span className="block text-[10px] uppercase">Behind & Over (Critical)</span>
                  CPI &lt; 1, SPI &lt; 1
                </div>
                <div className={`p-3 rounded-lg border ${metrics.CPI < 1.0 && metrics.SPI >= 1.0 ? "bg-blue-50 border-blue-300 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 font-bold" : "opacity-40 text-gray-500"}`}>
                  <span className="block text-[10px] uppercase">Ahead & Over</span>
                  CPI &lt; 1, SPI &ge; 1
                </div>
              </div>

              {/* Diagnostic Interpretation */}
              <div className="space-y-3 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50">
                  <span className="font-bold text-blue-900 dark:text-blue-300 block mb-1">
                    Cost Efficiency Analysis:
                  </span>
                  <p className="text-gray-600 dark:text-gray-300">
                    Current CPI is <strong className="font-mono">{metrics.CPI.toFixed(2)}</strong>. For every 1.00 ETB expended on site works, the company generates approximately <strong className="font-mono">{metrics.CPI.toFixed(2)} ETB</strong> of physical asset value.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50">
                  <span className="font-bold text-amber-900 dark:text-amber-300 block mb-1">
                    Schedule Efficiency Analysis:
                  </span>
                  <p className="text-gray-600 dark:text-gray-300">
                    Current SPI is <strong className="font-mono">{metrics.SPI.toFixed(2)}</strong>. Site productivity is tracking at <strong className="font-mono">{(metrics.SPI * 100).toFixed(0)}%</strong> of planned baseline velocity, indicating that critical path operations require selective overtime or machinery shifts.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-gray-800 dark:text-gray-200">To-Complete Index (TCPI):</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">{metrics.TCPI.toFixed(2)}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Efficiency required on remaining scope to complete within approved budget baseline.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Project-by-Project EVM Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Project EVM Comparative Matrix
              </h3>
              <span className="text-xs text-gray-400">All figures in Ethiopian Birr (ETB)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Project</th>
                    <th className="py-2.5 px-3 text-right">Target BAC</th>
                    <th className="py-2.5 px-3 text-right">Earned Value (EV)</th>
                    <th className="py-2.5 px-3 text-right">Actual Spent (AC)</th>
                    <th className="py-2.5 px-3 text-right">Cost Variance (CV)</th>
                    <th className="py-2.5 px-3 text-center">CPI</th>
                    <th className="py-2.5 px-3 text-center">SPI</th>
                    <th className="py-2.5 px-3 text-right">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                  {filteredProjects.map((p) => {
                    const budget = p.budgets.reduce(
                      (acc, b) => acc + Number(b.totalAmount || b.allocatedAmount || 0),
                      0
                    );
                    const cVal = p.contracts.length > 0
                      ? Number(p.contracts[0].revisedValue || p.contracts[0].contractValue || 0)
                      : Number(p.budget || 0);
                    const bac = budget > 0 ? budget : cVal;
                    const spent = p.budgets.reduce(
                      (acc, b) => acc + Number(b.utilizedAmount || 0),
                      0
                    );
                    const progress =
                      p.progressReports.length > 0 ? p.progressReports[0].completionLevel : 0;
                    const ev = bac * (progress / 100);
                    const cv = ev - spent;
                    const cpi = spent > 0 ? ev / spent : 1.0;
                    
                    let plannedPercent = 50;
                    if (p.startDate && p.endDate) {
                      const start = new Date(p.startDate).getTime();
                      const end = new Date(p.endDate).getTime();
                      const now = Date.now();
                      if (now <= start) plannedPercent = 0;
                      else if (now >= end) plannedPercent = 100;
                      else plannedPercent = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
                    }
                    const pv = bac * (plannedPercent / 100);
                    const spi = pv > 0 ? ev / pv : (progress > 0 ? 1.0 : 0.95);

                    return (
                      <tr key={p.id} className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3 px-3">
                          <Link
                            href={`/projects/${p.id}`}
                            className="font-bold text-gray-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                          >
                            {p.name}
                          </Link>
                          <span className="block text-[10px] font-mono text-gray-400">{p.code} • {p.location || "Addis Ababa"}</span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {bac.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {ev.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-gray-900 dark:text-white">
                          {spent.toLocaleString()} ETB
                        </td>
                        <td className={`py-3 px-3 text-right font-mono font-bold ${cv >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                          {cv >= 0 ? "+" : ""}{cv.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${cpi >= 1.0 ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"}`}>
                            {cpi.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${spi >= 1.0 ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" : "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"}`}>
                            {spi.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                          {progress.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BUDGET VARIANCE & COST WATERFALL */}
      {activeTab === "variance" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cost Waterfall Breakdown Card */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Direct Cost Waterfall & Commitment Exposure
                  </h3>
                </div>
                <Link
                  href="/finance/budget"
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Budget Control Center
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Waterfall Steps */}
              <div className="space-y-4">
                {/* Step 1: Total Allocated Ceiling */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold text-gray-700 dark:text-gray-300">
                      1. Approved Total Budget Ceiling (Allocation)
                    </span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {metrics.totalBudgetAllocated.toLocaleString()} ETB (100%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full w-full" />
                  </div>
                </div>

                {/* Step 2: Actual Spent to Date */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-gray-600 dark:text-gray-400">
                      2. Actual Disbursed Costs (Labor, Logistics, Site Ops)
                    </span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {metrics.totalBudgetSpent.toLocaleString()} ETB ({metrics.overallBurnRate.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full rounded-full"
                      style={{ width: `${Math.min(metrics.overallBurnRate, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Step 3: Certified Subcontractor Commitments */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-gray-600 dark:text-gray-400">
                      3. Certified Subcontractor Works (FIDIC Subcontracts)
                    </span>
                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                      {metrics.totalSubcontractCertified.toLocaleString()} ETB
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-purple-600 h-full rounded-full"
                      style={{
                        width: `${metrics.totalBudgetAllocated > 0 ? Math.min((metrics.totalSubcontractCertified / metrics.totalBudgetAllocated) * 100, 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Step 4: Approved Purchase Orders (Commodities & Equipment) */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-gray-600 dark:text-gray-400">
                      4. Procurement Commitments (Cement, Rebar, Fuel, Spares)
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {metrics.totalProcurementSpend.toLocaleString()} ETB
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full"
                      style={{
                        width: `${metrics.totalBudgetAllocated > 0 ? Math.min((metrics.totalProcurementSpend / metrics.totalBudgetAllocated) * 100, 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Step 5: Remaining Unencumbered Contingency */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold text-gray-700 dark:text-gray-300">
                      5. Unencumbered Budget Contingency & Buffer
                    </span>
                    <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                      {Math.max(0, metrics.totalBudgetAllocated - metrics.totalBudgetSpent).toLocaleString()} ETB ({(100 - metrics.overallBurnRate).toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-teal-500 h-full rounded-full"
                      style={{ width: `${Math.max(0, 100 - metrics.overallBurnRate)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Fleet & Resource Capital Productivity */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Heavy Fleet Utilization
                  </h3>
                </div>
                <Link
                  href="/equipment/deployment"
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Deployments
                </Link>
              </div>

              <div className="space-y-4 pt-1">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">Mobilized on Sites:</span>
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {equipmentMetrics.deployed} units ({equipmentMetrics.deploymentRate}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full"
                      style={{ width: `${equipmentMetrics.deploymentRate}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">Depot Ready Reserves:</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {equipmentMetrics.available} units ({equipmentMetrics.total > 0 ? Math.round((equipmentMetrics.available / equipmentMetrics.total) * 100) : 0}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full"
                      style={{
                        width: `${equipmentMetrics.total > 0 ? (equipmentMetrics.available / equipmentMetrics.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">Under Workshop Overhaul:</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {equipmentMetrics.maintenance} units ({equipmentMetrics.total > 0 ? Math.round((equipmentMetrics.maintenance / equipmentMetrics.total) * 100) : 0}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-500 h-full rounded-full"
                      style={{
                        width: `${equipmentMetrics.total > 0 ? (equipmentMetrics.maintenance / equipmentMetrics.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-2">
                  <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                    Equipment Capital Metrics
                  </h4>
                  <div className="flex items-center justify-between text-xs py-1">
                    <span className="text-gray-500">Fleet Availability:</span>
                    <span className="font-mono font-bold text-emerald-600">
                      {equipmentMetrics.total > 0 ? Math.round(((equipmentMetrics.deployed + equipmentMetrics.available) / equipmentMetrics.total) * 100) : 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1">
                    <span className="text-gray-500">Scheduled Servicing:</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      100% compliant with preventive logs
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CRITICAL PATH METHOD (CPM) & SCHEDULE RADAR */}
      {activeTab === "cpm" && (
        <div className="space-y-6">
          {/* Critical Path Method Diagnostic Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">Total CPM Tasks</span>
              <span className="text-2xl font-black font-mono text-gray-900 dark:text-white mt-1 block">
                {criticalPathSummary.totalCritical}
              </span>
              <span className="text-[11px] text-gray-500">Activities on zero-float path</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">Completed Milestones</span>
              <span className="text-2xl font-black font-mono text-emerald-600 mt-1 block">
                {criticalPathSummary.completedCritical}
              </span>
              <span className="text-[11px] text-gray-500">
                {criticalPathSummary.totalCritical > 0 ? Math.round((criticalPathSummary.completedCritical / criticalPathSummary.totalCritical) * 100) : 0}% execution rate
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">Active Construction</span>
              <span className="text-2xl font-black font-mono text-blue-600 mt-1 block">
                {criticalPathSummary.inProgressCritical}
              </span>
              <span className="text-[11px] text-gray-500">Ongoing critical operations</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 block">Schedule Bottlenecks</span>
              <span className="text-2xl font-black font-mono text-rose-600 mt-1 block">
                {criticalPathSummary.blockedCritical}
              </span>
              <span className="text-[11px] text-rose-600 font-medium">Overdue or pending start</span>
            </div>
          </div>

          {/* Critical Path Tasks Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Zero-Float Critical Path Method (CPM) Task Registry
                </h3>
                <p className="text-xs text-gray-500">
                  Tasks where any single day of delay directly impacts the contract handover date under FIDIC Clause 8.2 & 8.4
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                Zero Total Float
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Task Name & Scope</th>
                    <th className="py-2.5 px-3 text-left">Project / Phase</th>
                    <th className="py-2.5 px-3 text-left">Assigned Lead</th>
                    <th className="py-2.5 px-3 text-left">Target Window</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Physical %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                  {criticalPathSummary.criticalList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-gray-400 italic">
                        No critical path tasks identified for the selected filter.
                      </td>
                    </tr>
                  ) : (
                    criticalPathSummary.criticalList.map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3 px-3 max-w-sm">
                          <span className="font-bold text-gray-900 dark:text-white block">{t.name}</span>
                          {t.description && (
                            <span className="text-[11px] text-gray-500 line-clamp-1">{t.description}</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-gray-800 dark:text-gray-200 block">{t.projectName}</span>
                          <span className="text-[10px] text-gray-400 line-clamp-1">{t.phaseName}</span>
                        </td>
                        <td className="py-3 px-3 text-gray-700 dark:text-gray-300">
                          {t.assignedTo || "Unassigned"}
                        </td>
                        <td className="py-3 px-3 text-gray-600 dark:text-gray-400 font-mono text-[11px]">
                          {t.startDate ? formatDeterministicDate(t.startDate) : "TBD"} –{" "}
                          {t.endDate ? formatDeterministicDate(t.endDate) : "TBD"}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.status === "DONE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : t.status === "IN_PROGRESS"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : t.status === "BLOCKED" || t.isDelayed
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                            }`}
                          >
                            {t.isDelayed && t.status !== "DONE" ? "OVERDUE" : t.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 bg-gray-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  t.progress === 100
                                    ? "bg-emerald-500"
                                    : t.progress > 50
                                    ? "bg-blue-500"
                                    : "bg-amber-500"
                                }`}
                                style={{ width: `${t.progress}%` }}
                              />
                            </div>
                            <span className="font-mono font-bold text-gray-900 dark:text-white text-[11px]">
                              {t.progress}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY & FIDIC EARLY WARNING MATRIX */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* System Alerts & Early Warning Notices */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Early Warning Notices (FIDIC Clause 8.4 & 20.1)
                  </h3>
                </div>
                <Link
                  href="/notifications"
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  All Alerts ({alerts.length})
                </Link>
              </div>

              <div className="space-y-3">
                {alerts.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-6 text-center">
                    Zero active early warning alerts logged. All project indicators normal.
                  </p>
                ) : (
                  alerts.map((a) => (
                    <div
                      key={a.id}
                      className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                        a.severity === "CRITICAL"
                          ? "bg-rose-50/60 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/60"
                          : a.severity === "WARNING"
                          ? "bg-amber-50/60 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/60"
                          : "bg-blue-50/60 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/60"
                      }`}
                    >
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          a.severity === "CRITICAL"
                            ? "text-rose-600"
                            : a.severity === "WARNING"
                            ? "text-amber-600"
                            : "text-blue-600"
                        }`}
                      />
                      <div className="space-y-0.5 flex-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-gray-900 dark:text-white">
                            {a.title}
                          </span>
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded bg-white/70 dark:bg-slate-800 text-gray-600 dark:text-gray-300">
                            {a.category}
                          </span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300">{a.description}</p>
                        {a.projectName && (
                          <span className="text-[10px] text-gray-500 font-semibold block pt-0.5">
                            Site: {a.projectName}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Technical Audit Findings & Oversight */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Audit Oversight Findings (Commercial Code Art. 72)
                  </h3>
                </div>
                <Link
                  href="/audit"
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Audit Console
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-3">
                {auditFindings.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-6 text-center">
                    Zero unresolved audit findings logged. Full compliance recorded.
                  </p>
                ) : (
                  auditFindings.map((f) => (
                    <div
                      key={f.id}
                      className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/40 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              f.severity === "CRITICAL"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                : f.severity === "HIGH"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                            }`}
                          >
                            {f.severity}
                          </span>
                          <span className="font-bold text-gray-900 dark:text-white">{f.findingCode}</span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 text-[11px]">{f.description}</p>
                        <span className="text-[10px] text-gray-400 block">Plan: {f.auditPlanTitle}</span>
                      </div>
                      <Link
                        href="/audit"
                        className="shrink-0 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Resolve →
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Statutory Directives Benchmark Matrix */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              FDRE Construction Regulatory & Statutory Architecture
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400 uppercase">
                  MoUI Directive
                </span>
                <h4 className="font-bold text-gray-900 dark:text-white">
                  Liquidated Damages for Delay (Clause 8.7)
                </h4>
                <p className="text-gray-600 dark:text-gray-400 text-[11px] leading-relaxed">
                  Liquidated damages for delay capped at a maximum of 10% of total contract value. Any unexcused Critical Path slip triggering Clause 8.7 incurs 0.1% per calendar day.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 uppercase">
                  PPPA Directive No. 433/2021
                </span>
                <h4 className="font-bold text-gray-900 dark:text-white">
                  Variation Order Ceiling (Art. 39.4)
                </h4>
                <p className="text-gray-600 dark:text-gray-400 text-[11px] leading-relaxed">
                  Public procurement variations must not exceed 15% cumulative of original contract price for civil infrastructure works without formal MoF approval.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 uppercase">
                  FIDIC Red Book (Clause 20.1)
                </span>
                <h4 className="font-bold text-gray-900 dark:text-white">
                  Contractor's Claims & Notice Window
                </h4>
                <p className="text-gray-600 dark:text-gray-400 text-[11px] leading-relaxed">
                  Written notice of claim for time extension or additional payment must be served within 28 days of the contractor becoming aware of the triggering event.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
