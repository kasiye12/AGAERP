"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign,
  Scale,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  BarChart3,
  ArrowRightLeft,
  Building2,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  buildOF007BudgetExcelXml,
  downloadStyledExcelFile,
  OF007BudgetItem,
} from "@/lib/styledExcelExport";

export interface SerializedBudgetRecord {
  id: string;
  budgetCode: string;
  fiscalYear: string;
  department: string;
  classification: "PROJECT" | "CORPORATE";
  targetName: string;
  projectId: string | null;
  projectCode: string;
  projectName: string | null;
  projectLocation: string | null;
  totalAmount: number;
  allocatedAmount: number;
  utilizedAmount: number;
  remainingHeadroom: number;
  burnRatePct: number;
  status: string;
  actualCostLedger: number;
  actualLabor: number;
  actualMaterial: number;
  actualEquipment: number;
  actualOther: number;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

interface OF007BudgetClientViewProps {
  budgets: SerializedBudgetRecord[];
  projects: ProjectOption[];
}

export function OF007BudgetClientView({
  budgets,
  projects,
}: OF007BudgetClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "burn" | "virement" | "governance"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedClass, setSelectedClass] = useState<string>("ALL");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");

  const [inspectBudget, setInspectBudget] =
    useState<SerializedBudgetRecord | null>(null);
  const [printBudget, setPrintBudget] =
    useState<SerializedBudgetRecord | null>(null);

  const filteredBudgets = useMemo(() => {
    return budgets.filter((b) => {
      const matchProj =
        selectedProjectId === "ALL" || b.projectId === selectedProjectId;
      const matchClass =
        selectedClass === "ALL" || b.classification === selectedClass;
      const matchSeverity =
        selectedSeverity === "ALL" ||
        (selectedSeverity === "CRITICAL" && b.burnRatePct >= 90) ||
        (selectedSeverity === "WARNING" &&
          b.burnRatePct >= 75 &&
          b.burnRatePct < 90) ||
        (selectedSeverity === "HEALTHY" && b.burnRatePct < 75);
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        b.budgetCode.toLowerCase().includes(q) ||
        b.targetName.toLowerCase().includes(q) ||
        b.department.toLowerCase().includes(q) ||
        b.fiscalYear.toLowerCase().includes(q);
      return matchProj && matchClass && matchSeverity && matchSearch;
    });
  }, [
    budgets,
    selectedProjectId,
    selectedClass,
    selectedSeverity,
    searchTerm,
  ]);

  const kpis = useMemo(() => {
    const totalCeiling = filteredBudgets.reduce(
      (sum, b) => sum + b.totalAmount,
      0
    );
    const totalAllocated = filteredBudgets.reduce(
      (sum, b) => sum + b.allocatedAmount,
      0
    );
    const totalUtilized = filteredBudgets.reduce(
      (sum, b) => sum + b.utilizedAmount,
      0
    );
    const totalHeadroom = totalCeiling - totalUtilized;
    const overallBurnRate =
      totalCeiling > 0 ? (totalUtilized / totalCeiling) * 100 : 0;

    return {
      totalCeiling,
      totalAllocated,
      totalUtilized,
      totalHeadroom,
      overallBurnRate,
      count: filteredBudgets.length,
    };
  }, [filteredBudgets]);

  const handleExportExcel = () => {
    const items: OF007BudgetItem[] = filteredBudgets.map((b) => ({
      budgetCode: b.budgetCode,
      fiscalYear: b.fiscalYear,
      targetName: b.targetName,
      classification: b.classification,
      department: b.department,
      totalAmount: b.totalAmount,
      allocatedAmount: b.allocatedAmount,
      utilizedAmount: b.utilizedAmount,
      actualCostLedger: b.actualCostLedger,
      remainingHeadroom: b.remainingHeadroom,
      burnRatePct: b.burnRatePct,
      status: b.status,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "All Cost Centers & Projects"
        : projects.find((p) => p.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF007BudgetExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Budget Control & Financial Planning Desk",
        filterScope: selectedProjName,
        totalCeiling: kpis.totalCeiling,
        totalAllocated: kpis.totalAllocated,
        totalUtilized: kpis.totalUtilized,
        totalHeadroom: kpis.totalHeadroom,
        overallBurnRate: kpis.overallBurnRate,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-007_Budget_Control_Variance_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Approved
          </span>
        );
      case "REVISED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <ArrowRightLeft className="w-3 h-3" /> Revised
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="w-3 h-3" /> Draft
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-blue-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/finance/budget"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Budget Control Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  FORM OF/AGA/FIN/007 &bull; MODEL BF-BC
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <Scale className="w-7 h-7 text-blue-400 shrink-0" />
                Corporate &amp; Project Budget Control, Ceilings &amp; Variance Dossier
              </h1>
              <p className="text-xs sm:text-sm text-blue-200/90 font-medium">
                የበጀት ቁጥጥር፣ የፋይናንስ ጣሪያ እና የወጪ ልዩነት መዝገብ &bull; Ethiopian Financial Proclamation No. 648/2009 &bull; MoF Fiscal Discipline
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-blue-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Approved Budget Ceiling
                </span>
                <Building2 className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalCeiling.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; የጸደቀ ጠቅላላ በጀት ({kpis.count} lines)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-indigo-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Allocated Funds
                </span>
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalAllocated.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; የተመደበ እና የተለቀቀ በጀት
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Utilized Expenditure ({kpis.overallBurnRate.toFixed(1)}%)
                </span>
                <TrendingUp className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {kpis.totalUtilized.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; እስካሁን የወጣ ወጪ
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Remaining Headroom
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div
                className={`text-2xl font-black font-mono ${
                  kpis.totalHeadroom >= 0
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {kpis.totalHeadroom.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; ቀሪ የበጀት አቅም
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search budget code, project, department, or fiscal year..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Classifications</option>
              <option value="PROJECT">Project-Specific</option>
              <option value="CORPORATE">Corporate Department</option>
            </select>

            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Burn Levels</option>
              <option value="HEALTHY">&lt; 75% (Healthy)</option>
              <option value="WARNING">75%–89% (Warning)</option>
              <option value="CRITICAL">&ge; 90% (Critical)</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master Budget Ceilings Register
          </button>
          <button
            onClick={() => setActiveTab("burn")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "burn"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            2. Burn-Rate &amp; Actual Ledger Cross-Check
          </button>
          <button
            onClick={() => setActiveTab("virement")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "virement"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            3. Allocation &amp; Virement Headroom
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "governance"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            4. 5-Tier Fiscal Governance
          </button>
        </div>

        {/* TAB 1: MASTER REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Budget Code &amp; FY</th>
                    <th className="py-3.5 px-4">Cost Center / Target</th>
                    <th className="py-3.5 px-4 text-right">
                      Ceiling (ETB)
                    </th>
                    <th className="py-3.5 px-4 text-right">
                      Utilized (ETB)
                    </th>
                    <th className="py-3.5 px-4 text-right">
                      Headroom (ETB)
                    </th>
                    <th className="py-3.5 px-4 text-center">Burn %</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredBudgets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-12 text-center text-slate-500"
                      >
                        No Budget lines match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredBudgets.map((b) => (
                      <tr
                        key={b.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold">
                            {b.budgetCode}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            FY {b.fiscalYear} &bull; {b.classification}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">{b.targetName}</div>
                          <div className="text-[11px] text-slate-500">
                            {b.department}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold">
                          {b.totalAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-amber-600 dark:text-amber-400">
                          {b.utilizedAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono font-bold ${
                            b.remainingHeadroom >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {b.remainingHeadroom.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                              b.burnRatePct >= 90
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
                                : b.burnRatePct >= 75
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                            }`}
                          >
                            {b.burnRatePct.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(b.status)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectBudget(b)}
                              title="Inspect Budget Dossier"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintBudget(b)}
                              title="Print Official Budget Sheet"
                              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: BURN-RATE & ACTUAL LEDGER CROSS-CHECK */}
        {activeTab === "burn" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <h2 className="text-sm font-bold">
                Budget Utilization vs. ActualCost Ledger Breakdown (Labor / Material / Equipment / Other)
              </h2>
              <p className="text-xs text-slate-500">
                Real-time reconciliation between Budget Control ceilings and posted project ActualCost vouchers.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-sans">
                    <th className="py-3 px-4">Budget Code &amp; Project</th>
                    <th className="py-3 px-4 text-right">Labor</th>
                    <th className="py-3 px-4 text-right">Material</th>
                    <th className="py-3 px-4 text-right">Equipment</th>
                    <th className="py-3 px-4 text-right">Other</th>
                    <th className="py-3 px-4 text-right">
                      Actual Ledger Total
                    </th>
                    <th className="py-3 px-4">Utilization Bar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredBudgets.map((b) => (
                    <tr
                      key={b.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-sans">
                        <div className="font-mono font-bold">
                          {b.budgetCode}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {b.targetName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {b.actualLabor.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {b.actualMaterial.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {b.actualEquipment.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {b.actualOther.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-blue-600 dark:text-blue-400">
                        {b.actualCostLedger.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 w-44">
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-2 rounded-full ${
                              b.burnRatePct >= 90
                                ? "bg-rose-500"
                                : b.burnRatePct >= 75
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(0, b.burnRatePct))}%`,
                            }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1 text-right">
                          {b.burnRatePct.toFixed(1)}% used
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ALLOCATION & VIREMENT HEADROOM */}
        {activeTab === "virement" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <h2 className="text-sm font-bold">
                Allocation Release &amp; Virement Capacity Analysis
              </h2>
              <p className="text-xs text-slate-500">
                Unallocated Reserve (Ceiling minus Allocated) and Unspent Released Balance (Allocated minus Utilized) available for statutory virement.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-sans">
                    <th className="py-3 px-4">Budget Code</th>
                    <th className="py-3 px-4 text-right">
                      Approved Ceiling
                    </th>
                    <th className="py-3 px-4 text-right">Allocated Funds</th>
                    <th className="py-3 px-4 text-right">
                      Unallocated Reserve
                    </th>
                    <th className="py-3 px-4 text-right">
                      Released Unspent
                    </th>
                    <th className="py-3 px-4">Virement Eligibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredBudgets.map((b) => {
                    const unalloc = b.totalAmount - b.allocatedAmount;
                    const releasedUnspent =
                      b.allocatedAmount - b.utilizedAmount;
                    return (
                      <tr
                        key={b.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4 font-sans">
                          <div className="font-mono font-bold">
                            {b.budgetCode}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {b.targetName}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {b.totalAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {b.allocatedAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 text-right text-blue-600 dark:text-blue-400">
                          {unalloc.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                          {releasedUnspent.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 font-sans">
                          {b.remainingHeadroom > 0 && b.burnRatePct < 85 ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold text-[10px]">
                              SOURCE ELIGIBLE
                            </span>
                          ) : b.burnRatePct >= 90 ? (
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 font-bold text-[10px]">
                              NEEDS SUPPLEMENT
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-bold text-[10px]">
                              BALANCED
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: 5-TIER FISCAL GOVERNANCE */}
        {activeTab === "governance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  Ethiopian Financial Administration Proclamation No. 648/2009 — 5-Tier Budget Governance
                </h3>
                <p className="text-xs text-slate-500">
                  የበጀት ቁጥጥር እና ዝውውር የማጽደቅ ሥልጣን መዋቅር
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                {
                  tier: "1. Cost & Budget Analyst",
                  am: "ያዘጋጀው የበጀት ባለሙያ",
                  desc: "Compiles annual BOQ/departmental cost baselines and monitors monthly burn rates.",
                },
                {
                  tier: "2. Project Control / Planning Head",
                  am: "ያረጋገጠው የፕሮጀክት ቁጥጥር",
                  desc: "Verifies physical work progress against financial utilization ratios (EV vs AC).",
                },
                {
                  tier: "3. Chief Finance Officer (CFO)",
                  am: "የፋይናንስ ዳይሬክተር",
                  desc: "Enforces expenditure ceilings, blocks unauthorized PO/PV commitments, and endorses virements.",
                },
                {
                  tier: "4. Internal Audit Head",
                  am: "የውስጥ ኦዲት ኃላፊ",
                  desc: "Audits budget compliance against MoF rules and flags variance exceptions.",
                },
                {
                  tier: "5. Managing Director / CEO",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  desc: "Grants sovereign authorization for annual budgets and supplementary ceilings.",
                },
              ].map((t, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="font-bold">{t.tier}</div>
                  <div className="text-[11px] text-blue-700 dark:text-blue-400">
                    {t.am}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectBudget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400">
                  OF/AGA/FIN/007 &bull; FY {inspectBudget.fiscalYear}
                </span>
                <h3 className="text-lg font-black">
                  {inspectBudget.budgetCode} — {inspectBudget.targetName}
                </h3>
              </div>
              <button
                onClick={() => setInspectBudget(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 font-mono">
                <div>
                  <div className="text-slate-500 font-sans">
                    Approved Ceiling
                  </div>
                  <div className="font-bold text-sm">
                    {inspectBudget.totalAmount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">
                    Allocated Funds
                  </div>
                  <div className="font-bold text-sm">
                    {inspectBudget.allocatedAmount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">
                    Utilized Expenditure
                  </div>
                  <div className="font-bold text-sm text-amber-600">
                    {inspectBudget.utilizedAmount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">
                    Remaining Headroom
                  </div>
                  <div className="font-bold text-sm text-emerald-600">
                    {inspectBudget.remainingHeadroom.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setPrintBudget(inspectBudget);
                    setInspectBudget(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Budget Certificate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printBudget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Certificate
              </button>
              <button
                onClick={() => setPrintBudget(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-2 border-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: OF/AGA/FIN/007</div>
                  <div>Model: MODEL BF-BC</div>
                  <div>Code: {printBudget.budgetCode}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  BUDGET CEILING, UTILIZATION &amp; VARIANCE AUTHORIZATION CERTIFICATE
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የበጀት ቁጥጥር፣ የፋይናንስ ጣሪያ እና የወጪ ልዩነት ማረጋገጫ ሰነድ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Cost Center / Target:</b> {printBudget.targetName}
                </div>
                <div>
                  <b>Fiscal Year / በጀት ዓመት:</b> {printBudget.fiscalYear}
                </div>
                <div>
                  <b>Department:</b> {printBudget.department}
                </div>
                <div>
                  <b>Classification:</b> {printBudget.classification} (
                  {printBudget.status})
                </div>
              </div>

              <table className="w-full text-xs border-collapse font-mono">
                <thead>
                  <tr className="bg-slate-800 text-white font-sans">
                    <th className="border border-slate-900 p-2 text-left">
                      Budget Control Line Item / የበጀት መስመር
                    </th>
                    <th className="border border-slate-900 p-2 text-right">
                      Amount (ETB)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Approved Budget Ceiling / የጸደቀ የበጀት ጣሪያ
                    </td>
                    <td className="border border-slate-300 p-2 text-right font-bold">
                      {printBudget.totalAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Allocated &amp; Released Funds / የተመደበ በጀት
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printBudget.allocatedAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Utilized Expenditure / የወጣ ወጪ ({printBudget.burnRatePct.toFixed(1)}%)
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printBudget.utilizedAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      ActualCost Ledger Cross-Check (Labor + Material + Equip + Other)
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printBudget.actualCostLedger.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  <tr className="bg-blue-50 font-bold">
                    <td className="border border-slate-400 p-2 font-sans">
                      Available Budget Headroom / ቀሪ የበጀት አቅም
                    </td>
                    <td className="border border-slate-400 p-2 text-right">
                      {printBudget.remainingHeadroom.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  { role: "1. Budget Analyst", am: "ያዘጋጀው" },
                  { role: "2. Project Control", am: "ያረጋገጠው" },
                  { role: "3. Finance Director", am: "የፋይናንስ ዳይሬክተር" },
                  { role: "4. Internal Audit", am: "የውስጥ ኦዲት" },
                  { role: "5. Managing Dir.", am: "ዋና ሥራ አስኪያጅ" },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-6 border-t border-slate-400 pt-1 text-slate-500">
                      Sign / Date
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
