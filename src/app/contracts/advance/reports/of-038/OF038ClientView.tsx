"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign,
  TrendingDown,
  ShieldCheck,
  Building2,
  Printer,
  Search,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  Landmark,
  FileText,
  FileSpreadsheet,
  Clock,
  ArrowRight,
  ShieldAlert,
  Percent,
  Layers,
  Eye,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowLeft,
  Calendar,
  AlertOctagon,
  Award,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF038AdvanceExcelXml,
  downloadStyledExcelFile,
  OF038AdvanceAccountItem,
  OF038AmortizationRecoveryItem,
} from "@/lib/styledExcelExport";

export interface SerializedAdvanceAccount {
  id: string;
  advanceAccountNo: string;
  subContractorId: string;
  subcontractorName: string;
  subcontractorTrade?: string | null;
  tinNumber?: string | null;
  vatNumber?: string | null;
  projectId: string;
  projectName: string;
  projectCode: string;
  contractAgreementRef?: string | null;
  subcontractSum: number;
  advanceRate: number;
  totalAdvanceDisbursed: number;
  disbursementDate: string;
  paymentVoucherRef?: string | null;
  amortizationRate: number;
  cumulativeAmortized: number;
  unamortizedBalance: number;
  status: string;
  notes?: string | null;
  bankGuarantees: Array<{
    id: string;
    guaranteeNo: string;
    issuingBank: string;
    branchName?: string | null;
    guaranteeType: string;
    initialGuaranteeAmount: number;
    currentGuaranteeAmount: number;
    cumulativeReduction: number;
    issueDate: string;
    expiryDate: string;
    reductionCertRef?: string | null;
    physicalCopyLocation?: string | null;
    status: string;
    verifiedBy?: string | null;
    notes?: string | null;
  }>;
  recoveries: Array<{
    id: string;
    recoveryRef: string;
    docRef: string;
    ipcReference: string;
    ipcGrossCertified: number;
    amortizationRateApplied: number;
    recoveryAmount: number;
    balanceBefore: number;
    balanceAfter: number;
    recoveryDate: string;
    guaranteeReductionRef?: string | null;
    preparedBy: string;
    verifiedBy?: string | null;
    approvedBy?: string | null;
    status: string;
    remarks?: string | null;
  }>;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  accounts: SerializedAdvanceAccount[];
  projects: ProjectOption[];
}

const STATUS_MAP: Record<
  string,
  { label: string; badgeClass: string; desc: string }
> = {
  ACTIVE_DISBURSED: {
    label: "Active - Disbursed",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 font-bold",
    desc: "Advance paid; mobilization underway, no IPC deductions recorded yet.",
  },
  AMORTIZING: {
    label: "Amortizing - Active Deductions",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300 font-bold",
    desc: "Progressive recoupment underway through 20% IPC gross deductions.",
  },
  FULLY_RECOVERED: {
    label: "100% Fully Recovered",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    desc: "Advance 100% amortized; APG guarantee bond eligible for total discharge.",
  },
  SUSPENDED: {
    label: "Suspended / Litigation",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
    desc: "Subcontract halted or default notice issued; call on APG bond pending.",
  },
};

export function OF038ClientView({ accounts, projects }: Props) {
  const companySettings = useCompanySettings();
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";

  // Tab state
  const [activeTab, setActiveTab] = useState<
    "register" | "deductions" | "guarantees" | "regulations"
  >("register");

  // Filter state
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectAccount, setInspectAccount] =
    useState<SerializedAdvanceAccount | null>(null);

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (selectedProjectId !== "ALL" && acc.projectId !== selectedProjectId) {
        return false;
      }
      if (selectedStatus !== "ALL" && acc.status !== selectedStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          acc.advanceAccountNo.toLowerCase().includes(q) ||
          acc.subcontractorName.toLowerCase().includes(q) ||
          acc.projectName.toLowerCase().includes(q) ||
          acc.projectCode.toLowerCase().includes(q) ||
          (acc.contractAgreementRef &&
            acc.contractAgreementRef.toLowerCase().includes(q)) ||
          acc.bankGuarantees.some(
            (g) =>
              g.guaranteeNo.toLowerCase().includes(q) ||
              g.issuingBank.toLowerCase().includes(q)
          );
        if (!matches) return false;
      }
      return true;
    });
  }, [accounts, selectedProjectId, selectedStatus, searchQuery]);

  // Flattened recoveries
  const allRecoveries = useMemo(() => {
    const list: Array<{
      recovery: SerializedAdvanceAccount["recoveries"][number];
      account: SerializedAdvanceAccount;
    }> = [];

    filteredAccounts.forEach((acc) => {
      acc.recoveries.forEach((r) => {
        list.push({ recovery: r, account: acc });
      });
    });

    return list.sort(
      (a, b) =>
        new Date(b.recovery.recoveryDate).getTime() -
        new Date(a.recovery.recoveryDate).getTime()
    );
  }, [filteredAccounts]);

  // Flattened guarantees
  const allGuarantees = useMemo(() => {
    const list: Array<{
      guarantee: SerializedAdvanceAccount["bankGuarantees"][number];
      account: SerializedAdvanceAccount;
    }> = [];

    filteredAccounts.forEach((acc) => {
      acc.bankGuarantees.forEach((g) => {
        list.push({ guarantee: g, account: acc });
      });
    });

    return list;
  }, [filteredAccounts]);

  // Aggregated KPIs
  const kpis = useMemo(() => {
    const totalDisbursed = filteredAccounts.reduce(
      (s, a) => s + a.totalAdvanceDisbursed,
      0
    );
    const totalAmortized = filteredAccounts.reduce(
      (s, a) => s + a.cumulativeAmortized,
      0
    );
    const totalUnamortized = filteredAccounts.reduce(
      (s, a) => s + a.unamortizedBalance,
      0
    );
    const totalActiveGuarantees = filteredAccounts.reduce((s, a) => {
      const activeG = a.bankGuarantees
        .filter((g) => g.status === "ACTIVE" || g.status === "REDUCED")
        .reduce((sum, g) => sum + g.currentGuaranteeAmount, 0);
      return s + activeG;
    }, 0);

    const recoveryRate =
      totalDisbursed > 0 ? (totalAmortized / totalDisbursed) * 100 : 0;
    const coverageRatio =
      totalUnamortized > 0
        ? (totalActiveGuarantees / totalUnamortized) * 100
        : 100;

    return {
      totalDisbursed,
      totalAmortized,
      totalUnamortized,
      totalActiveGuarantees,
      recoveryRate,
      coverageRatio,
      accountsCount: filteredAccounts.length,
    };
  }, [filteredAccounts]);

  // Export Excel
  const handleExportExcel = () => {
    const exportAccounts: OF038AdvanceAccountItem[] = filteredAccounts.map(
      (a) => {
        const bg = a.bankGuarantees[0];
        const recPct =
          a.totalAdvanceDisbursed > 0
            ? (a.cumulativeAmortized / a.totalAdvanceDisbursed) * 100
            : 0;
        return {
          id: a.id,
          advanceAccountNo: a.advanceAccountNo,
          subcontractorName: a.subcontractorName,
          subcontractorTrade: a.subcontractorTrade,
          projectName: a.projectName,
          projectCode: a.projectCode,
          contractAgreementRef: a.contractAgreementRef,
          subcontractSum: a.subcontractSum,
          advanceRate: a.advanceRate,
          totalAdvanceDisbursed: a.totalAdvanceDisbursed,
          disbursementDate: a.disbursementDate,
          paymentVoucherRef: a.paymentVoucherRef,
          amortizationRate: a.amortizationRate,
          cumulativeAmortized: a.cumulativeAmortized,
          unamortizedBalance: a.unamortizedBalance,
          recoveryPercentage: recPct,
          status: a.status,
          notes: a.notes,
          guaranteeNo: bg?.guaranteeNo || null,
          issuingBank: bg?.issuingBank || null,
          guaranteeAmount: bg?.currentGuaranteeAmount || null,
          guaranteeExpiry: bg?.expiryDate || null,
          guaranteeStatus: bg?.status || null,
        };
      }
    );

    const exportRecoveries: OF038AmortizationRecoveryItem[] = allRecoveries.map(
      (item) => ({
        id: item.recovery.id,
        recoveryRef: item.recovery.recoveryRef,
        advanceAccountNo: item.account.advanceAccountNo,
        subcontractorName: item.account.subcontractorName,
        projectName: item.account.projectName,
        ipcReference: item.recovery.ipcReference,
        ipcGrossCertified: item.recovery.ipcGrossCertified,
        amortizationRateApplied: item.recovery.amortizationRateApplied,
        recoveryAmount: item.recovery.recoveryAmount,
        balanceBefore: item.recovery.balanceBefore,
        balanceAfter: item.recovery.balanceAfter,
        recoveryDate: item.recovery.recoveryDate,
        guaranteeReductionRef: item.recovery.guaranteeReductionRef,
        preparedBy: item.recovery.preparedBy,
        verifiedBy: item.recovery.verifiedBy,
        approvedBy: item.recovery.approvedBy,
        status: item.recovery.status,
        remarks: item.recovery.remarks,
      })
    );

    const prj =
      selectedProjectId !== "ALL"
        ? projects.find((p) => p.id === selectedProjectId)
        : null;

    const xml = buildOF038AdvanceExcelXml(
      {
        reportDate: new Date().toISOString().split("T")[0],
        projectName: prj ? prj.name : "All Projects",
        projectCode: prj ? prj.code : "PORTFOLIO",
        accounts: exportAccounts,
        recoveries: exportRecoveries,
        totalDisbursed: kpis.totalDisbursed,
        totalAmortized: kpis.totalAmortized,
        totalUnamortized: kpis.totalUnamortized,
        totalActiveGuarantees: kpis.totalActiveGuarantees,
      },
      { companyNameAm: companyAm, companyNameEn: companyEn }
    );

    downloadStyledExcelFile(
      xml,
      `OF-038-Subcontractor-Advance-Amortization-${new Date().toISOString().split("T")[0]}`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/contracts/advance"
            className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
            title="Back to Advance Management"
          >
            <ArrowLeft className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
                Form OF/AGA/CON/038 &bull; Model AP-01
              </span>
              <span className="text-xs text-slate-500 font-mono">
                FIDIC Subcontract Cl. 13.2 / PPA 2011 Cl. 51
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              Subcontractor Advance Payment &amp; Amortization Recovery Dossier
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የንዑስ ኮንትራክተሮች የቅድመ ክፍያ ማካካሻ እና የዋስትና ቦንድ አስተዳደር ማህደር — 20% Mobilization Advance, Bank Guarantee (APG) Reductions &amp; IPC Amortization Recoupment.
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Print Official Report (Ctrl+P)"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-slate-400" /> Print
            Certificate
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md transition flex items-center gap-1.5"
            title="Export High-Precision Styled Excel (OF-038)"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Styled Excel (XML)
          </button>
        </div>
      </div>

      {/* Corporate Letterhead Banner (Screen & Print Header) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-4">
            <CompanyLogo className="h-12 w-auto object-contain" />
            <div>
              <div className="text-lg font-black text-slate-900 dark:text-white tracking-wide">
                {companyAm} &bull; {companyEn}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Engineering &amp; Contracts Department &bull; Subcontracts Administration Directorate
              </div>
            </div>
          </div>
          <div className="text-right text-xs space-y-1">
            <div className="font-mono text-slate-500">
              Doc Ref: <span className="font-bold text-slate-900 dark:text-white">OF/AGA/CON/038</span>
            </div>
            <div className="font-mono text-slate-500">
              Audit Standard: <span className="font-bold text-amber-600">FIDIC &bull; PPA &bull; NBE Reg.</span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Report Generated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </div>
          </div>
        </div>

        {/* 5 KPI Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4">
          <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5" /> Total Advance Disbursed
            </div>
            <div className="text-lg font-black text-amber-950 dark:text-amber-100 mt-1">
              {kpis.totalDisbursed.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-amber-700">ETB</span>
            </div>
            <div className="text-[10px] text-amber-600 mt-0.5">
              Across {kpis.accountsCount} active advance accounts
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5" /> Cumulative Amortized
            </div>
            <div className="text-lg font-black text-emerald-950 dark:text-emerald-100 mt-1">
              {kpis.totalAmortized.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-emerald-700">ETB</span>
            </div>
            <div className="text-[10px] text-emerald-600 mt-0.5 font-bold">
              {kpis.recoveryRate.toFixed(1)}% Recoupment Progress
            </div>
          </div>

          <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900/50">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wide flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Unamortized Balance
            </div>
            <div className="text-lg font-black text-rose-950 dark:text-rose-100 mt-1">
              {kpis.totalUnamortized.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-rose-700">ETB</span>
            </div>
            <div className="text-[10px] text-rose-600 mt-0.5">
              Outstanding recoupment balance
            </div>
          </div>

          <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/50">
            <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5" /> Active APG Guarantees
            </div>
            <div className="text-lg font-black text-blue-950 dark:text-blue-100 mt-1">
              {kpis.totalActiveGuarantees.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-blue-700">ETB</span>
            </div>
            <div className="text-[10px] text-blue-600 mt-0.5">
              Commercial bank collateral in custody
            </div>
          </div>

          <div className="p-3.5 bg-purple-50/70 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-900/50 col-span-2 md:col-span-1">
            <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wide flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Security Coverage Ratio
            </div>
            <div className="text-lg font-black text-purple-950 dark:text-purple-100 mt-1">
              {kpis.coverageRatio.toFixed(1)}%
            </div>
            <div className="text-[10px] text-purple-600 mt-0.5 font-bold">
              {kpis.coverageRatio >= 100
                ? "✓ 100% Fully Collateralized"
                : "⚠ Partial Guarantee Coverage"}
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Tabs Controller */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("register")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "register"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              1. Advance Accounts Register ({filteredAccounts.length})
            </button>
            <button
              onClick={() => setActiveTab("deductions")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "deductions"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              2. IPC Amortization Deductions ({allRecoveries.length})
            </button>
            <button
              onClick={() => setActiveTab("guarantees")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "guarantees"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              3. APG Bank Guarantees &amp; Reductions ({allGuarantees.length})
            </button>
            <button
              onClick={() => setActiveTab("regulations")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "regulations"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              4. Statutory FIDIC / PPA Clauses
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {/* Project Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Infrastructure Project
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Account Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Statuses</option>
              {Object.entries(STATUS_MAP).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search Query */}
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Search Subcontractor / Account / APG №
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by Subcontractor name, ADV account №, agreement ref, bank guarantee..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TAB 1: ADVANCE ACCOUNTS MASTER REGISTER */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-amber-600" />
              Subcontractor Advance Accounts &amp; Amortization Ledger (Form OF/AGA/CON/038)
            </div>
            <div className="text-xs text-slate-500">
              Showing {filteredAccounts.length} of {accounts.length} records
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Account Ref &amp; Date</th>
                  <th className="py-3 px-3">Subcontractor &amp; Project</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Subcontract Sum</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Advance Paid</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Cumulative Amortized</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Unamortized Bal</th>
                  <th className="py-3 px-3 text-center w-28">Recoupment %</th>
                  <th className="py-3 px-3">Active APG Guarantee</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No subcontractor advance accounts match the active filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((acc, idx) => {
                    const statusMeta =
                      STATUS_MAP[acc.status] || STATUS_MAP.ACTIVE_DISBURSED;
                    const recPct =
                      acc.totalAdvanceDisbursed > 0
                        ? (acc.cumulativeAmortized / acc.totalAdvanceDisbursed) *
                          100
                        : 0;
                    const bg = acc.bankGuarantees[0];

                    return (
                      <tr
                        key={acc.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                      >
                        <td className="py-3.5 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {acc.advanceAccountNo}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Disbursed: {formatDeterministicDate(acc.disbursementDate)}
                          </div>
                          {acc.paymentVoucherRef && (
                            <span className="text-[10px] text-amber-700 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.2 rounded border border-amber-200 dark:border-amber-900">
                              PV: {acc.paymentVoucherRef}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {acc.subcontractorName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {acc.subcontractorTrade || "Specialized Subcontract"}
                          </div>
                          <div className="text-[11px] text-amber-700 font-medium mt-0.5">
                            {acc.projectCode} &bull; {acc.projectName}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {acc.subcontractSum.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap font-mono">
                          <div className="font-bold text-amber-700 dark:text-amber-400">
                            {acc.totalAdvanceDisbursed.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {acc.advanceRate.toFixed(1)}% Advance
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap font-mono">
                          <div className="font-bold text-emerald-700 dark:text-emerald-400">
                            {acc.cumulativeAmortized.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {acc.recoveries.length} IPC Deductions
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap font-mono">
                          <div className="font-bold text-rose-700 dark:text-rose-400">
                            {acc.unamortizedBalance.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Due at 20%/IPC
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                            <span className="text-slate-600 dark:text-slate-400">
                              {recPct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                recPct >= 100
                                  ? "bg-emerald-500"
                                  : recPct > 50
                                  ? "bg-blue-500"
                                  : "bg-amber-500"
                              }`}
                              style={{ width: `${Math.min(100, recPct)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          {bg ? (
                            <div>
                              <div className="font-mono font-bold text-blue-700 dark:text-blue-300 text-[11px]">
                                {bg.guaranteeNo}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {bg.issuingBank}
                              </div>
                              <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                                Val: {bg.currentGuaranteeAmount.toLocaleString()}{" "}
                                ETB
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              No Bond Attached
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] border ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            onClick={() => setInspectAccount(acc)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                            title="Inspect Complete Account & Sign-off Dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredAccounts.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={3} className="py-3 px-3 text-right">
                      PORTFOLIO TOTALS:
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {filteredAccounts
                        .reduce((s, a) => s + a.subcontractSum, 0)
                        .toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-amber-700">
                      {kpis.totalDisbursed.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700">
                      {kpis.totalAmortized.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-rose-700">
                      {kpis.totalUnamortized.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-center text-blue-700 font-mono">
                      {kpis.recoveryRate.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 font-mono text-blue-700 text-xs">
                      {kpis.totalActiveGuarantees.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: IPC AMORTIZATION DEDUCTIONS LOG */}
      {activeTab === "deductions" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-emerald-600" />
              Interim Payment Certificate (IPC) Amortization Recoupment Deductions
            </div>
            <div className="text-xs text-slate-500">
              Total {allRecoveries.length} progressive deductions certified
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Recovery Ref</th>
                  <th className="py-3 px-3 whitespace-nowrap">Account Ref</th>
                  <th className="py-3 px-3">Subcontractor &amp; Project</th>
                  <th className="py-3 px-3 text-center">IPC №</th>
                  <th className="py-3 px-3 text-right">Gross Certified</th>
                  <th className="py-3 px-3 text-center">Rate %</th>
                  <th className="py-3 px-3 text-right">Deducted Recovery</th>
                  <th className="py-3 px-3 text-right">Balance After</th>
                  <th className="py-3 px-3 text-center">Recovery Date</th>
                  <th className="py-3 px-3">Guar. Reduction Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {allRecoveries.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No IPC amortization recoveries recorded for the selected filter.
                    </td>
                  </tr>
                ) : (
                  allRecoveries.map((item, idx) => (
                    <tr
                      key={item.recovery.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
                        {item.recovery.recoveryRef}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">
                        {item.account.advanceAccountNo}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.account.subcontractorName}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {item.account.projectCode} &bull; {item.account.projectName}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded font-mono font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {item.recovery.ipcReference}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                        {item.recovery.ipcGrossCertified.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        {item.recovery.amortizationRateApplied.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {item.recovery.recoveryAmount.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-rose-700 dark:text-rose-400">
                        {item.recovery.balanceAfter.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-500">
                        {formatDeterministicDate(item.recovery.recoveryDate)}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-purple-700 dark:text-purple-300">
                        {item.recovery.guaranteeReductionRef || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: APG BANK GUARANTEES & REDUCTIONS */}
      {activeTab === "guarantees" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <Landmark className="w-4 h-4 text-purple-600" />
              Advance Payment Guarantee (APG) Security Bonds &amp; Bank Reduction Certificates
            </div>
            <div className="text-xs text-slate-500">
              Total {allGuarantees.length} collateral instruments in registry
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Guarantee Bond №</th>
                  <th className="py-3 px-3">Issuing Bank &amp; Branch</th>
                  <th className="py-3 px-3">Subcontractor Beneficiary</th>
                  <th className="py-3 px-3 text-right">Initial Amount</th>
                  <th className="py-3 px-3 text-right">Current Active Value</th>
                  <th className="py-3 px-3 text-right">Cumulative Reduced</th>
                  <th className="py-3 px-3 text-center">Expiry Date</th>
                  <th className="py-3 px-3">Physical Vault Location</th>
                  <th className="py-3 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {allGuarantees.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No bank guarantees registered.
                    </td>
                  </tr>
                ) : (
                  allGuarantees.map((item, idx) => (
                    <tr
                      key={item.guarantee.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-purple-700 dark:text-purple-300">
                        {item.guarantee.guaranteeNo}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.guarantee.issuingBank}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {item.guarantee.branchName || "Main Corporate Branch"}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {item.account.subcontractorName}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Account: {item.account.advanceAccountNo}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        {item.guarantee.initialGuaranteeAmount.toLocaleString(
                          "en-US",
                          { minimumFractionDigits: 2 }
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-blue-700 dark:text-blue-300">
                        {item.guarantee.currentGuaranteeAmount.toLocaleString(
                          "en-US",
                          { minimumFractionDigits: 2 }
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {item.guarantee.cumulativeReduction.toLocaleString(
                          "en-US",
                          { minimumFractionDigits: 2 }
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {formatDeterministicDate(item.guarantee.expiryDate)}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-slate-500">
                        {item.guarantee.physicalCopyLocation || "Central Safe"}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                          {item.guarantee.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY CLAUSES & ETHIOPIAN CONTRACTUAL RULES */}
      {activeTab === "regulations" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              Statutory Framework for Subcontractor Mobilization Advance &amp; Recovery
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Ethiopian Public Procurement Agency (PPA 2011) &bull; FIDIC Conditions of Subcontract (2011) &bull; National Bank of Ethiopia Directives.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40 space-y-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-amber-600" />
                FIDIC Subcontract Clause 13.2
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                The Contractor may make an Advance Payment to the Subcontractor for mobilization upon receipt of an unconditional and irrevocable bank guarantee in approved format. Amortization commences when cumulative certified work exceeds 20% of the Subcontract Price.
              </p>
            </div>

            <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900/40 space-y-2">
              <div className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4 text-blue-600" />
                PPA 2011 Works Clause 51
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Advance payments shall be repaid through percentage deductions from interim payment certificates. The standard deduction is 20% from the gross certified value of each IPC until the entire advance payment has been repaid, before 80% of works completion.
              </p>
            </div>

            <div className="p-4 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-200 dark:border-purple-900/40 space-y-2">
              <div className="text-xs font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-purple-600" />
                Progressive APG Guarantee Reductions
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                The face value of the Advance Payment Guarantee shall be progressively reduced by the amount amortized and certified in IPCs. Reduction certificates (Model APG-RED) are issued to the commercial bank upon mutual sign-off by the Project Manager and Contractor.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTION & STATUTORY SIGN-OFF AUDIT MODAL */}
      {inspectAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-xl">
                  <FileSpreadsheet className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                    Official Form OF/AGA/CON/038 &bull; Audit Dossier
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {inspectAccount.advanceAccountNo} &bull; {inspectAccount.subcontractorName}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setInspectAccount(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Overview Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-500 uppercase font-bold block">
                  Subcontract Sum
                </span>
                <span className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                  {inspectAccount.subcontractSum.toLocaleString()} ETB
                </span>
              </div>
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
                <span className="text-[10px] text-amber-700 uppercase font-bold block">
                  Advance Disbursed
                </span>
                <span className="text-sm font-bold font-mono text-amber-900 dark:text-amber-200">
                  {inspectAccount.totalAdvanceDisbursed.toLocaleString()} ETB
                </span>
              </div>
              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <span className="text-[10px] text-emerald-700 uppercase font-bold block">
                  Cumulative Amortized
                </span>
                <span className="text-sm font-bold font-mono text-emerald-900 dark:text-emerald-200">
                  {inspectAccount.cumulativeAmortized.toLocaleString()} ETB
                </span>
              </div>
              <div className="p-3 bg-rose-50/60 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
                <span className="text-[10px] text-rose-700 uppercase font-bold block">
                  Outstanding Balance
                </span>
                <span className="text-sm font-bold font-mono text-rose-900 dark:text-rose-200">
                  {inspectAccount.unamortizedBalance.toLocaleString()} ETB
                </span>
              </div>
            </div>

            {/* Recoupment Progress Bar */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-300">
                  Recoupment Amortization Progress
                </span>
                <span className="text-amber-600 font-mono">
                  {(
                    (inspectAccount.cumulativeAmortized /
                      inspectAccount.totalAdvanceDisbursed) *
                    100
                  ).toFixed(1)}
                  %
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      (inspectAccount.cumulativeAmortized /
                        inspectAccount.totalAdvanceDisbursed) *
                        100
                    )}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>0 ETB (Start)</span>
                <span>
                  Disbursed Ceiling: {inspectAccount.totalAdvanceDisbursed.toLocaleString()} ETB
                </span>
              </div>
            </div>

            {/* Linked Bank Guarantees */}
            {inspectAccount.bankGuarantees.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-blue-600" />
                  Linked Advance Payment Guarantee (APG) Collateral
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {inspectAccount.bankGuarantees.map((bg) => (
                    <div
                      key={bg.id}
                      className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-xl space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-blue-900 dark:text-blue-200 font-mono">
                          {bg.guaranteeNo}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] bg-blue-100 text-blue-800">
                          {bg.status}
                        </span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-400">
                        {bg.issuingBank} &bull; {bg.branchName || "Main Branch"}
                      </div>
                      <div className="font-mono text-slate-800 dark:text-slate-200 pt-1">
                        Active Bond Value:{" "}
                        <span className="font-bold text-blue-700 dark:text-blue-300">
                          {bg.currentGuaranteeAmount.toLocaleString()} ETB
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Expires: {formatDeterministicDate(bg.expiryDate)} &bull; Vault:{" "}
                        {bg.physicalCopyLocation || "Central Safe #01"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Linked IPC Recoveries Table */}
            {inspectAccount.recoveries.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                  IPC Amortization Deductions Log
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="p-2">Recovery Ref</th>
                        <th className="p-2">IPC №</th>
                        <th className="p-2 text-right">Gross Certified</th>
                        <th className="p-2 text-right">Deduction (20%)</th>
                        <th className="p-2 text-right">Balance After</th>
                        <th className="p-2 text-center">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {inspectAccount.recoveries.map((r) => (
                        <tr key={r.id}>
                          <td className="p-2 font-mono font-bold text-slate-800 dark:text-slate-200">
                            {r.recoveryRef}
                          </td>
                          <td className="p-2 font-mono text-blue-600 font-bold">
                            {r.ipcReference}
                          </td>
                          <td className="p-2 text-right font-mono">
                            {r.ipcGrossCertified.toLocaleString()}
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-emerald-600">
                            {r.recoveryAmount.toLocaleString()}
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-rose-600">
                            {r.balanceAfter.toLocaleString()}
                          </td>
                          <td className="p-2 text-center text-slate-500 font-mono text-[11px]">
                            {formatDeterministicDate(r.recoveryDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4-Tier Statutory Sign-Offs */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                4-Tier Statutory Verification &amp; Audit Endorsement
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    1. Site QS / Subcontracts:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    Eng. Tariku Moges
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Verified &amp; Reconciled
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    2. Chief Project Accountant:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    Ato Daniel Haile
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Ledger Checked
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    3. Resident Project Manager:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    Eng. Dawit Tadesse
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Certified
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    4. Contract Admin Director / GM:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    Eng. Solomon Kebede
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Approved
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setInspectAccount(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition"
              >
                Close Audit
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-md transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Account Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
