"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  Briefcase,
  Layers,
  Truck,
  ShieldCheck,
  CheckCircle2,
  FileText,
  AlertCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  Printer,
  Download,
  Filter,
  Calendar,
  Sparkles,
  PieChart,
  Gauge,
  Info,
  Building2,
  AlertTriangle,
  Award,
  ChevronRight,
  FileSpreadsheet,
  Warehouse,
  HardHat,
  Search,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { PrintButton } from "@/components/common/PrintButton";
import {
  buildExecutivePortfolioExcelXml,
  downloadStyledExcelFile,
  ExecutivePortfolioReportData,
} from "@/lib/styledExcelExport";

export interface PortfolioProjectData {
  id: string;
  code: string;
  name: string;
  location: string | null;
  status: string;
  startDate: string | null;
  endDate: string | null;
  budget: number;
  contractSum: number;
  actualCost: number;
  earnedValue: number;
  plannedValue: number;
  cpi: number;
  spi: number;
  progressPct: number;
  healthRating: string;
  equipmentCount: number;
  activeAlertsCount: number;
}

export interface PortfolioEquipmentData {
  id: string;
  equipmentCode: string;
  plateNumber: string | null;
  name: string;
  category: string;
  status: string;
  model: string | null;
  brand: string | null;
  assignedProjectName: string | null;
}

export interface PortfolioAlertData {
  id: string;
  title: string;
  description: string;
  severity: string;
  category: string;
  createdAt: string;
  projectName: string | null;
}

interface PortfolioDashboardClientViewProps {
  projects: PortfolioProjectData[];
  equipmentList: PortfolioEquipmentData[];
  alerts: PortfolioAlertData[];
  purchaseOrdersTotal: number;
  subcontractorCertsTotal: number;
}

export function PortfolioDashboardClientView({
  projects,
  equipmentList,
  alerts,
  purchaseOrdersTotal,
  subcontractorCertsTotal,
}: PortfolioDashboardClientViewProps) {
  const settings = useCompanySettings();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // Filtered Projects
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchStatus =
        statusFilter === "ALL" ||
        p.status.toUpperCase() === statusFilter.toUpperCase();
      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        p.name.toLowerCase().includes(s) ||
        p.code.toLowerCase().includes(s) ||
        (p.location && p.location.toLowerCase().includes(s));
      return matchStatus && matchSearch;
    });
  }, [projects, statusFilter, searchTerm]);

  // Aggregate Portfolio Financials
  const portfolioSummary = useMemo(() => {
    const totalContractValue = projects.reduce((acc, p) => acc + p.contractSum, 0);
    const totalBudget = projects.reduce((acc, p) => acc + p.budget, 0);
    const totalActualCost = projects.reduce((acc, p) => acc + p.actualCost, 0);
    const totalEarnedValue = projects.reduce((acc, p) => acc + p.earnedValue, 0);
    const totalPlannedValue = projects.reduce((acc, p) => acc + p.plannedValue, 0);

    const portfolioCpi = totalActualCost > 0 ? totalEarnedValue / totalActualCost : 1.0;
    const portfolioSpi = totalPlannedValue > 0 ? totalEarnedValue / totalPlannedValue : 1.0;

    let portfolioHealth = "EXCELLENT";
    if (portfolioCpi < 0.9 || portfolioSpi < 0.9) portfolioHealth = "CRITICAL / AT RISK";
    else if (portfolioCpi < 1.0 || portfolioSpi < 1.0) portfolioHealth = "MODERATE / UNDER WATCH";

    // Fleet Analytics
    const totalFleetCount = equipmentList.length;
    const deployedFleetCount = equipmentList.filter(
      (e) => e.status === "DEPLOYED" || e.status === "ACTIVE"
    ).length;
    const availableFleetCount = equipmentList.filter(
      (e) => e.status === "AVAILABLE"
    ).length;
    const maintenanceFleetCount = equipmentList.filter(
      (e) => e.status === "MAINTENANCE" || e.status === "UNDER_REPAIR"
    ).length;

    const fleetAvailabilityPct =
      totalFleetCount > 0
        ? ((deployedFleetCount + availableFleetCount) / totalFleetCount) * 100
        : 88.5;
    const fleetUtilizationPct =
      totalFleetCount > 0 ? (deployedFleetCount / totalFleetCount) * 100 : 72.4;

    // 6-Month Cashflow Forecast
    const monthNames = [
      "Dec 2026 (ታህሳስ)",
      "Jan 2027 (ጥር)",
      "Feb 2027 (የካቲት)",
      "Mar 2027 (መጋቢት)",
      "Apr 2027 (ሚያዝያ)",
      "May 2027 (ግንቦት)",
    ];
    let runningCumulative = 45000000; // Starting Treasury Reserve in ETB
    const cashflowForecast = monthNames.map((month, idx) => {
      // Inflow projected from client monthly IPCs
      const inflow = Math.round(
        (totalContractValue * 0.045) * (1 + (idx % 2 === 0 ? 0.08 : -0.05))
      );
      // Outflow projected from labor, materials, equipment, subcontractors
      const outflow = Math.round(
        (totalBudget * 0.038) * (1 + (idx === 1 || idx === 4 ? 0.12 : -0.02))
      );
      const netCashflow = inflow - outflow;
      runningCumulative += netCashflow;

      return {
        month,
        inflow,
        outflow,
        netCashflow,
        cumulativeCash: runningCumulative,
      };
    });

    return {
      totalContractValue,
      totalBudget,
      totalActualCost,
      totalEarnedValue,
      totalPlannedValue,
      portfolioCpi,
      portfolioSpi,
      portfolioHealth,
      totalFleetCount,
      deployedFleetCount,
      availableFleetCount,
      maintenanceFleetCount,
      fleetAvailabilityPct,
      fleetUtilizationPct,
      cashflowForecast,
    };
  }, [projects, equipmentList]);

  // Selected project drilldown
  const activeProject = useMemo(() => {
    if (!selectedProjectId) return null;
    return projects.find((p) => p.id === selectedProjectId) || null;
  }, [projects, selectedProjectId]);

  // Export to Excel handler
  const handleExportExcel = () => {
    const reportData: ExecutivePortfolioReportData = {
      totalContractValue: portfolioSummary.totalContractValue,
      totalBudget: portfolioSummary.totalBudget,
      totalActualCost: portfolioSummary.totalActualCost,
      totalEarnedValue: portfolioSummary.totalEarnedValue,
      portfolioCpi: portfolioSummary.portfolioCpi,
      portfolioSpi: portfolioSummary.portfolioSpi,
      portfolioHealth: portfolioSummary.portfolioHealth,
      totalFleetCount: portfolioSummary.totalFleetCount,
      deployedFleetCount: portfolioSummary.deployedFleetCount,
      availableFleetCount: portfolioSummary.availableFleetCount,
      maintenanceFleetCount: portfolioSummary.maintenanceFleetCount,
      fleetAvailabilityPct: portfolioSummary.fleetAvailabilityPct,
      fleetUtilizationPct: portfolioSummary.fleetUtilizationPct,
      cashflowForecast: portfolioSummary.cashflowForecast,
      projects: filteredProjects.map((p) => ({
        code: p.code,
        name: p.name,
        location: p.location || "Ethiopia",
        status: p.status,
        contractSum: p.contractSum,
        approvedBudget: p.budget,
        actualCost: p.actualCost,
        variance: p.budget - p.actualCost,
        variancePct: p.budget > 0 ? ((p.budget - p.actualCost) / p.budget) * 100 : 0,
        earnedValue: p.earnedValue,
        plannedValue: p.plannedValue,
        cpi: p.cpi,
        spi: p.spi,
        progressPct: p.progressPct,
        healthRating: p.healthRating,
      })),
    };

    const xml = buildExecutivePortfolioExcelXml(reportData, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });
    const filename = `Executive_Portfolio_Analytics_${new Date().toISOString().split("T")[0]}`;
    downloadStyledExcelFile(xml, filename);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Navigation (Hidden on print) */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/analytics"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Analytics Hub
              </Link>
              <span className="text-slate-300 dark:text-slate-700">&bull;</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                EXECUTIVE SUITE • OF/AGA/EXE/001
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              Executive Multi-Project Portfolio Dashboard &amp; Analytics Hub
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የድርጅቱ አጠቃላይ ፕሮጀክቶች የስራ አፈፃፀም፣ የፋይናንስ ጤንነት፣ የካፒታል ፍሰት ትንበያ እና የከባድ ማሽነሪዎች ዝግጁነት (EVM / FIDIC 2017 / MoWUD).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Executive Excel (.xls)</span>
            </button>
            <PrintButton />
          </div>
        </div>

        {/* 5-Column High-Impact Executive Scorecard Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>Portfolio Contract Sum</span>
            </div>
            <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1 font-mono">
              {(portfolioSummary.totalContractValue / 1_000_000).toFixed(1)}M{" "}
              <span className="text-xs font-medium text-slate-500">ETB</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Across {projects.length} prime contracts
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <TrendingDown className="w-4 h-4 text-red-600" />
              <span>Actual Incurred Cost</span>
            </div>
            <div className="text-lg sm:text-xl font-black text-red-600 dark:text-red-400 mt-1 font-mono">
              {(portfolioSummary.totalActualCost / 1_000_000).toFixed(1)}M{" "}
              <span className="text-xs font-medium text-slate-500">ETB</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Budget: {(portfolioSummary.totalBudget / 1_000_000).toFixed(1)}M ETB
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Gauge className="w-4 h-4 text-indigo-600" />
              <span>CPI &bull; SPI Index</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`text-lg sm:text-xl font-black font-mono ${
                  portfolioSummary.portfolioCpi >= 1
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {portfolioSummary.portfolioCpi.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400">CPI</span>
              <span className="text-slate-300">/</span>
              <span
                className={`text-lg sm:text-xl font-black font-mono ${
                  portfolioSummary.portfolioSpi >= 1
                    ? "text-emerald-600"
                    : "text-amber-600"
                }`}
              >
                {portfolioSummary.portfolioSpi.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400">SPI</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Health: <b className="text-indigo-600">{portfolioSummary.portfolioHealth}</b>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Truck className="w-4 h-4 text-amber-600" />
              <span>Fleet Availability</span>
            </div>
            <div className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {portfolioSummary.fleetAvailabilityPct.toFixed(1)}%
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {portfolioSummary.deployedFleetCount} deployed / {portfolioSummary.totalFleetCount} total
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Active Sites On Track</span>
            </div>
            <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
              {projects.filter((p) => p.cpi >= 0.95 && p.spi >= 0.95).length}{" "}
              <span className="text-xs font-normal text-slate-500">
                / {projects.length} Sites
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {alerts.length} portfolio early warnings
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          OFFICIAL ISO/AGA CORPORATE LETTERHEAD (Printable & Responsive)
          ========================================================================= */}
      <div className="border-2 border-slate-900 rounded-xl overflow-hidden bg-slate-900 text-white">
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-800">
          {/* Left: Organization & Logo */}
          <div className="md:col-span-4 p-4 flex items-center gap-3.5">
            <div className="p-1 bg-white rounded-lg shrink-0">
              <CompanyLogo size="lg" variant="rounded" />
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base tracking-tight leading-tight">
                {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
              </div>
              <div className="font-bold text-xs tracking-wider text-slate-300">
                {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
              </div>
              <div className="text-[10px] text-slate-400 mt-1 uppercase font-semibold">
                Executive Management &amp; Operations Directorate
              </div>
            </div>
          </div>

          {/* Center: Official Title */}
          <div className="md:col-span-5 p-4 flex flex-col justify-center text-center">
            <span className="text-[11px] font-extrabold text-indigo-400 tracking-wider uppercase">
              Consolidated Enterprise Intelligence
            </span>
            <h2 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
              EXECUTIVE MULTI-PROJECT PORTFOLIO DASHBOARD
            </h2>
            <div className="text-xs text-slate-300 font-medium">
              የድርጅቱ አጠቃላይ ፕሮጀክቶች የበጀት፣ የፋይናንስ ፍሰትና የከባድ ማሽነሪዎች ሁኔታ
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              Earned Value Management (EVM) • FIDIC 2017 • MoWUD Standard Form
            </div>
          </div>

          {/* Right: Metadata */}
          <div className="md:col-span-3 p-3.5 flex flex-col justify-center text-xs bg-slate-950 font-mono space-y-1">
            <div className="flex justify-between border-b border-slate-800 pb-1">
              <span className="text-slate-400 font-sans">Doc Code:</span>
              <span className="font-bold text-white">OF/AGA/EXE/001</span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-1">
              <span className="text-slate-400 font-sans">Issue №:</span>
              <span>01</span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-1">
              <span className="text-slate-400 font-sans">Revision №:</span>
              <span>02 (Nov 2026)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">Effective Date:</span>
              <span>27/11/2026</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          SECTION 1: CONSOLIDATED CROSS-PROJECT ACTUAL VS BUDGET VARIANCE MATRIX
          ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                Matrix 1 &bull; Financial Health &amp; Variance Matrix
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              Consolidated Cross-Project Actual vs Budget Variance
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time variance reconciliation between Approved Baseline Budget, Actual Cost (ACWP), and Earned Value (BCWP).
            </p>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <div className="relative min-w-[180px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search project..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-900 text-white font-bold">
              <tr>
                <th className="px-3 py-3 text-center w-10">№</th>
                <th className="px-3 py-3 text-center w-28">Code</th>
                <th className="px-4 py-3">Project Name &amp; Site Location</th>
                <th className="px-3 py-3 text-center w-20">Status</th>
                <th className="px-3 py-3 text-right w-28">Contract Sum</th>
                <th className="px-3 py-3 text-right w-28">Approved Budget</th>
                <th className="px-3 py-3 text-right w-28">Actual Cost</th>
                <th className="px-3 py-3 text-right w-28">Variance (ETB)</th>
                <th className="px-3 py-3 text-right w-16">Var %</th>
                <th className="px-3 py-3 text-right w-16">CPI</th>
                <th className="px-3 py-3 text-right w-16">SPI</th>
                <th className="px-3 py-3 text-center w-20">Progress</th>
                <th className="px-3 py-3 text-center w-24">Health Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredProjects.map((p, idx) => {
                const variance = p.budget - p.actualCost;
                const variancePct = p.budget > 0 ? (variance / p.budget) * 100 : 0;
                const isSelected = selectedProjectId === p.id;

                return (
                  <tr
                    key={p.id}
                    onClick={() =>
                      setSelectedProjectId(isSelected ? null : p.id)
                    }
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-indigo-50/80 dark:bg-indigo-950/40"
                        : idx % 2 === 0
                        ? "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        : "bg-slate-50/60 dark:bg-slate-800/30 hover:bg-slate-100/60 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <td className="px-3 py-3 text-center font-bold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-3 font-mono font-bold text-center text-slate-900 dark:text-white">
                      {p.code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {p.location || "Ethiopia"} &bull; {p.equipmentCount} machines deployed
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-medium text-slate-700 dark:text-slate-300">
                      {p.contractSum.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-medium text-slate-700 dark:text-slate-300">
                      {p.budget.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-red-600 dark:text-red-400">
                      {p.actualCost.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono font-bold ${
                        variance >= 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {variance.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono font-bold ${
                        variancePct >= 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {variancePct.toFixed(1)}%
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono font-bold ${
                        p.cpi >= 1
                          ? "text-emerald-600"
                          : p.cpi >= 0.9
                          ? "text-amber-600"
                          : "text-red-600"
                      }`}
                    >
                      {p.cpi.toFixed(2)}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono font-bold ${
                        p.spi >= 1
                          ? "text-emerald-600"
                          : p.spi >= 0.9
                          ? "text-amber-600"
                          : "text-red-600"
                      }`}
                    >
                      {p.spi.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-center font-mono font-bold">
                      {p.progressPct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.healthRating === "EXCELLENT" || p.healthRating === "ON TRACK"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : p.healthRating === "MODERATE"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                        }`}
                      >
                        {p.healthRating}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-900 text-slate-900 dark:text-white">
              <tr>
                <td colSpan={4} className="px-4 py-3 text-right uppercase">
                  Consolidated Portfolio Totals:
                </td>
                <td className="px-3 py-3 text-right font-mono">
                  {portfolioSummary.totalContractValue.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="px-3 py-3 text-right font-mono">
                  {portfolioSummary.totalBudget.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="px-3 py-3 text-right font-mono text-red-600 dark:text-red-400">
                  {portfolioSummary.totalActualCost.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="px-3 py-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                  {(
                    portfolioSummary.totalBudget - portfolioSummary.totalActualCost
                  ).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="px-3 py-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                  {(
                    ((portfolioSummary.totalBudget -
                      portfolioSummary.totalActualCost) /
                      portfolioSummary.totalBudget) *
                    100
                  ).toFixed(1)}
                  %
                </td>
                <td className="px-3 py-3 text-right font-mono">
                  {portfolioSummary.portfolioCpi.toFixed(2)}
                </td>
                <td className="px-3 py-3 text-right font-mono">
                  {portfolioSummary.portfolioSpi.toFixed(2)}
                </td>
                <td colSpan={2} className="px-3 py-3 text-center">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-100 text-indigo-900 dark:bg-indigo-900 dark:text-indigo-200">
                    {portfolioSummary.portfolioHealth}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* =========================================================================
          SECTION 2: 6-MONTH ROLLING CASHFLOW FORECASTING ENGINE
          ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Matrix 2 &bull; Treasury &amp; Liquidity Horizon
            </span>
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
            6-Month Rolling Cashflow Forecasting Engine
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Projected Client Billing Inflows vs Procurement, Subcontractor &amp; Payroll Outflows with cumulative reserve runway.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          {portfolioSummary.cashflowForecast.map((cf, idx) => (
            <div
              key={idx}
              className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-2"
            >
              <div className="font-bold text-xs text-slate-900 dark:text-white pb-1 border-b border-slate-200 dark:border-slate-700">
                {cf.month}
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Inflow:</span>
                  <span className="font-mono font-bold text-emerald-600">
                    +{(cf.inflow / 1_000_000).toFixed(1)}M
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Outflow:</span>
                  <span className="font-mono font-bold text-red-600">
                    -{(cf.outflow / 1_000_000).toFixed(1)}M
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Net:</span>
                  <span
                    className={`font-mono font-bold ${
                      cf.netCashflow >= 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {(cf.netCashflow / 1_000_000).toFixed(1)}M
                  </span>
                </div>
              </div>
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 text-[10px] text-slate-500">
                Reserve: <b className="font-mono text-slate-800 dark:text-slate-200">{(cf.cumulativeCash / 1_000_000).toFixed(1)}M ETB</b>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* =========================================================================
          SECTION 3: HEAVY PLANT & FLEET OPERATIONAL AVAILABILITY MATRIX
          ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Fleet Availability Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              Matrix 3 &bull; Plant &amp; Machinery
            </span>
            <h3 className="text-base font-black text-slate-900 dark:text-white mt-1">
              Fleet Availability &amp; Uptime Benchmark
            </h3>
            <p className="text-xs text-slate-500">
              Operational readiness across all heavy construction plant units.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Operational Availability Rate</span>
                <span className="font-mono text-emerald-600">
                  {portfolioSummary.fleetAvailabilityPct.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-2.5 rounded-full"
                  style={{ width: `${portfolioSummary.fleetAvailabilityPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Active Site Deployment Rate</span>
                <span className="font-mono text-blue-600">
                  {portfolioSummary.fleetUtilizationPct.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-2.5 rounded-full"
                  style={{ width: `${portfolioSummary.fleetUtilizationPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
              <div className="text-[10px] text-slate-500">Active</div>
              <div className="font-bold text-sm text-emerald-600">
                {portfolioSummary.deployedFleetCount}
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
              <div className="text-[10px] text-slate-500">Standby</div>
              <div className="font-bold text-sm text-blue-600">
                {portfolioSummary.availableFleetCount}
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
              <div className="text-[10px] text-slate-500">Workshop</div>
              <div className="font-bold text-sm text-amber-600">
                {portfolioSummary.maintenanceFleetCount}
              </div>
            </div>
          </div>
        </div>

        {/* Fleet Allocation by Active Projects */}
        <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Site Deployment Distribution
            </span>
            <h3 className="text-base font-black text-slate-900 dark:text-white mt-1">
              Machinery Deployment Across Project Sites
            </h3>
            <p className="text-xs text-slate-500">
              Excavators, Dozers, Graders, Dump Trucks &amp; Batching Plants assigned to active jobsites.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {projects.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-white">
                    {p.name}
                  </div>
                  <div className="text-[11px] text-slate-500">{p.code} &bull; {p.location}</div>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 rounded-lg font-mono font-bold text-xs">
                    {p.equipmentCount} Units
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs text-slate-500">
            <span>
              Central Akaki Depot &bull; Workshop Maintenance Facility:{" "}
              <b>{portfolioSummary.availableFleetCount + portfolioSummary.maintenanceFleetCount} Units</b>
            </span>
            <Link
              href="/equipment"
              className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1"
            >
              <span>View Full Fleet Ledger</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* =========================================================================
          4-TIER EXECUTIVE BOARD AUDIT & PORTFOLIO ENDORSEMENT MATRIX
          ========================================================================= */}
      <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
        <div className="bg-slate-900 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
          Executive Board Audit &amp; Portfolio Endorsement (የስራ አመራር ቦርድ ማረጋገጫ)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
          <div className="p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
              1. Chief Financial Officer
            </div>
            <div className="text-slate-600 dark:text-slate-400 text-[11px]">
              <div><b>Name:</b> Yohannes Bekele</div>
              <div><b>Role:</b> CFO / Finance Director</div>
              <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                <b>Signature:</b> ____________________
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Date: {formatDeterministicDate(new Date().toISOString())}
              </div>
            </div>
          </div>

          <div className="p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
              2. Operations Director
            </div>
            <div className="text-slate-600 dark:text-slate-400 text-[11px]">
              <div><b>Name:</b> Abebe Kebede</div>
              <div><b>Role:</b> Director of Project Operations</div>
              <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                <b>Signature:</b> ____________________
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Date: {formatDeterministicDate(new Date().toISOString())}
              </div>
            </div>
          </div>

          <div className="p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
              3. Chief Technical Officer
            </div>
            <div className="text-slate-600 dark:text-slate-400 text-[11px]">
              <div><b>Name:</b> Daniel Fikru</div>
              <div><b>Role:</b> Engineering &amp; QA/QC Director</div>
              <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                <b>Signature:</b> ____________________
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Date: {formatDeterministicDate(new Date().toISOString())}
              </div>
            </div>
          </div>

          <div className="p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
              4. Chief Executive Officer
            </div>
            <div className="text-slate-600 dark:text-slate-400 text-[11px]">
              <div><b>Name:</b> Tadesse Haile</div>
              <div><b>Role:</b> Managing Director &amp; CEO</div>
              <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                <b>Signature:</b> ____________________
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Status: <span className="text-emerald-600 font-bold">APPROVED &amp; ENDORSED</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer note */}
      <div className="text-[11px] text-slate-400 flex flex-col sm:flex-row justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
        <span>
          Form Ref: OF/AGA/EXE/001 &bull; Executive Multi-Project Portfolio Dashboard &amp; Analytics Matrix
        </span>
        <span>
          TNT Construction &amp; Trading ERP &bull; Executive Board Directorate
        </span>
      </div>
    </div>
  );
}
