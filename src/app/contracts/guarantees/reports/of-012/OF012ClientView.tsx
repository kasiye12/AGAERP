"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Landmark,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Calendar,
  Layers,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Building2,
  Printer,
  Sparkles,
  Info,
  DollarSign,
  ChevronRight,
  Percent,
  AlertOctagon,
  Eye,
  X,
  FileText,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  buildOF012GuaranteeExcelXml,
  downloadStyledExcelFile,
  OF012GuaranteeItem,
  OF012BankSummary,
} from "@/lib/styledExcelExport";

export interface SerializedBankGuarantee {
  id: string;
  guaranteeNo: string;
  guaranteeType: string;
  issuingBank: string;
  bankBranch: string | null;
  beneficiary: string;
  amount: number;
  amortizedAmount: number;
  issueDate: string;
  effectiveDate: string | null;
  expiryDate: string;
  claimPeriodDays: number;
  status: string;
  cpoNumber: string | null;
  collateralRef: string | null;
  remarks: string | null;
  contractId: string;
  contractNo: string | null;
  contractTitle: string | null;
  contractValue: number | null;
  projectId: string | null;
  projectCode: string | null;
  projectName: string | null;
  projectLocation: string | null;
}

export function OF012ClientView({
  guarantees,
  projects,
}: {
  guarantees: SerializedBankGuarantee[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<"ledger" | "apg" | "banks" | "radar">("ledger");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedBank, setSelectedBank] = useState<string>("ALL");
  const [expiryFilter, setExpiryFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedGuarantee, setSelectedGuarantee] = useState<SerializedBankGuarantee | null>(null);

  // Today reference
  const today = useMemo(() => new Date(), []);

  // Helper for remaining days
  const getDaysRemaining = (expiryDateStr: string) => {
    const exp = new Date(expiryDateStr);
    const diffTime = exp.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Filtered Guarantees
  const filteredGuarantees = useMemo(() => {
    return guarantees.filter((g) => {
      const matchProject =
        selectedProjectId === "ALL" || g.projectId === selectedProjectId;
      const matchType =
        selectedType === "ALL" || g.guaranteeType === selectedType;
      const matchStatus =
        selectedStatus === "ALL" || g.status === selectedStatus;
      const matchBank =
        selectedBank === "ALL" || g.issuingBank === selectedBank;

      const remainingDays = getDaysRemaining(g.expiryDate);
      let matchExpiry = true;
      if (expiryFilter === "EXPIRING_30D") {
        matchExpiry = remainingDays > 0 && remainingDays <= 30 && g.status !== "RELEASED";
      } else if (expiryFilter === "EXPIRED") {
        matchExpiry = remainingDays <= 0 && g.status !== "RELEASED";
      } else if (expiryFilter === "ACTIVE") {
        matchExpiry = remainingDays > 30 && (g.status === "ACTIVE" || g.status === "EXTENDED");
      } else if (expiryFilter === "RELEASED") {
        matchExpiry = g.status === "RELEASED";
      }

      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        g.guaranteeNo.toLowerCase().includes(s) ||
        g.issuingBank.toLowerCase().includes(s) ||
        g.beneficiary.toLowerCase().includes(s) ||
        (g.contractNo && g.contractNo.toLowerCase().includes(s)) ||
        (g.projectName && g.projectName.toLowerCase().includes(s));

      return matchProject && matchType && matchStatus && matchBank && matchExpiry && matchSearch;
    });
  }, [
    guarantees,
    selectedProjectId,
    selectedType,
    selectedStatus,
    selectedBank,
    expiryFilter,
    searchTerm,
  ]);

  // Unique Banks
  const uniqueBanks = useMemo(() => {
    const set = new Set<string>();
    guarantees.forEach((g) => {
      if (g.issuingBank) set.add(g.issuingBank);
    });
    return Array.from(set).sort();
  }, [guarantees]);

  // Overall KPIs
  const totalFaceValue = useMemo(() => {
    return filteredGuarantees.reduce((acc, g) => acc + Number(g.amount || 0), 0);
  }, [filteredGuarantees]);

  const totalAmortized = useMemo(() => {
    return filteredGuarantees.reduce((acc, g) => acc + Number(g.amortizedAmount || 0), 0);
  }, [filteredGuarantees]);

  const totalContingentLiability = useMemo(() => {
    return filteredGuarantees
      .filter((g) => g.status === "ACTIVE" || g.status === "EXTENDED")
      .reduce(
        (acc, g) =>
          acc + Math.max(0, Number(g.amount || 0) - Number(g.amortizedAmount || 0)),
        0
      );
  }, [filteredGuarantees]);

  const activeCount = useMemo(() => {
    return filteredGuarantees.filter(
      (g) => g.status === "ACTIVE" || g.status === "EXTENDED"
    ).length;
  }, [filteredGuarantees]);

  const expiringCount = useMemo(() => {
    return filteredGuarantees.filter((g) => {
      const days = getDaysRemaining(g.expiryDate);
      return days > 0 && days <= 30 && g.status !== "RELEASED";
    }).length;
  }, [filteredGuarantees]);

  const releasedCount = useMemo(() => {
    return filteredGuarantees.filter((g) => g.status === "RELEASED").length;
  }, [filteredGuarantees]);

  // Bank Exposure Summary
  const bankSummaries = useMemo<OF012BankSummary[]>(() => {
    const map: Record<string, { count: number; face: number; exposure: number }> = {};
    filteredGuarantees.forEach((g) => {
      const bank = g.issuingBank || "Other Bank";
      if (!map[bank]) {
        map[bank] = { count: 0, face: 0, exposure: 0 };
      }
      map[bank].count += 1;
      map[bank].face += Number(g.amount || 0);
      if (g.status === "ACTIVE" || g.status === "EXTENDED") {
        map[bank].exposure += Math.max(
          0,
          Number(g.amount || 0) - Number(g.amortizedAmount || 0)
        );
      }
    });

    return Object.entries(map).map(([bankName, stats]) => ({
      bankName,
      totalCount: stats.count,
      totalFaceValue: stats.face,
      totalExposure: stats.exposure,
    }));
  }, [filteredGuarantees]);

  // Excel Exporter
  const handleExportExcel = () => {
    const items: OF012GuaranteeItem[] = filteredGuarantees.map((g) => {
      const remainingDays = getDaysRemaining(g.expiryDate);
      const remainingExposure = Math.max(0, Number(g.amount) - Number(g.amortizedAmount));
      return {
        guaranteeNo: g.guaranteeNo,
        guaranteeType: g.guaranteeType,
        issuingBank: g.issuingBank,
        bankBranch: g.bankBranch || "Main Branch",
        beneficiary: g.beneficiary,
        projectName: g.projectName || "Central Corporate",
        contractNo: g.contractNo || "N/A",
        amount: Number(g.amount),
        amortizedAmount: Number(g.amortizedAmount),
        remainingExposure,
        issueDate: g.issueDate,
        expiryDate: g.expiryDate,
        remainingDays,
        claimPeriodDays: g.claimPeriodDays,
        status: g.status,
        cpoNumber: g.cpoNumber || "",
        collateralRef: g.collateralRef || "",
        remarks: g.remarks || "",
      };
    });

    const xml = buildOF012GuaranteeExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Finance & Contracts Directorate",
        filterProject: selectedProjectId,
        filterType: selectedType,
        totalFaceValue,
        totalAmortized,
        totalContingentLiability,
        activeCount,
        expiringCount,
        releasedCount,
        items,
        bankSummaries,
      },
      {
        companyNameAm: settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
        companyNameEn: settings.companyNameEn || "TNT CONSTRUCTION & TRADING",
      }
    );

    const filename = `OF_012_Bank_Guarantees_${new Date().toISOString().split("T")[0]}.xls`;
    downloadStyledExcelFile(xml, filename);
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "ADVANCE_PAYMENT":
        return { label: "Advance Payment (APG)", am: "ቅድመ ክፍያ ዋስትና", bg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200" };
      case "PERFORMANCE_BOND":
        return { label: "Performance Bond (PB)", am: "መልካም ሥራ አፈጻጸም", bg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200" };
      case "RETENTION_MONEY":
        return { label: "Retention Money (RMG)", am: "የይዞታ ገንዘብ ዋስትና", bg: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200" };
      case "BID_BOND":
        return { label: "Bid Bond / CPO", am: "የጨረታ ማስከበሪያ", bg: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border-teal-200" };
      case "MAINTENANCE_BOND":
        return { label: "Maintenance Warranty", am: "የጥገና ዋስትና", bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200" };
      default:
        return { label: type, am: type, bg: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200" };
    }
  };

  const getStatusBadge = (status: string, remainingDays: number) => {
    if (status === "RELEASED") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300">
          Discharged / Released
        </span>
      );
    }
    if (status === "INVOKED") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300">
          Invoked / Claimed
        </span>
      );
    }
    if (remainingDays <= 0) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300 animate-pulse">
          Expired (Action Required)
        </span>
      );
    }
    if (remainingDays <= 30) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
          Expiring in {remainingDays}d
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
        Active &bull; {remainingDays}d
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link
              href="/contracts/guarantees"
              className="hover:text-purple-600 transition-colors flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Guarantees
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-medium">
              Form OF/AGA/FIN/012
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 rounded-xl">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Bank Guarantee &amp; Security Bond Follow-up Dossier
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-300 dark:border-purple-800 font-mono">
                  OF/AGA/FIN/012
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-serif mt-0.5">
                የባንክ ዋስትና እና የቅድመ ክፍያ ማካካሻ መከታተያ ፎርም • FIDIC Cl. 4.2 &amp; 14.2 • PPA 2011 Cl. 56 • URDG 758
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PrintButton />
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:scale-[1.02]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Official Excel (OF-012)</span>
          </button>
        </div>
      </div>

      {/* 2. Executive KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Portfolio Face Value
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
              ETB {totalFaceValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Across {filteredGuarantees.length} total issued bank instruments
            </p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Progressively Amortized
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ETB {totalAmortized.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {totalFaceValue > 0
                ? `${((totalAmortized / totalFaceValue) * 100).toFixed(1)}% recovered via IPC deductions`
                : "No amortization recorded"}
            </p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Net Contingent Liability
            </span>
            <div className="p-2 bg-red-50 dark:bg-red-950/60 rounded-xl text-red-600">
              <AlertOctagon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-red-600 dark:text-red-400 font-mono">
              ETB {totalContingentLiability.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Active bank margin &amp; contractor corporate exposure
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Portfolio Vitality Status
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
              {activeCount}
            </span>
            <span className="text-xs text-slate-500 font-medium">Active</span>
            {expiringCount > 0 && (
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                &bull; {expiringCount} Expiring ≤30d
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {releasedCount} released &bull; {bankSummaries.length} banking partners
          </p>
        </div>
      </div>

      {/* 3. Filter Toolbar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by guarantee number, issuing bank, beneficiary, or project..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Project */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
          >
            <option value="ALL">All Active Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Type */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
          >
            <option value="ALL">All Guarantee Types</option>
            <option value="ADVANCE_PAYMENT">Advance Payment Guarantee (APG)</option>
            <option value="PERFORMANCE_BOND">Performance Security Bond (PB)</option>
            <option value="RETENTION_MONEY">Retention Money Guarantee (RMG)</option>
            <option value="BID_BOND">Bid Bond / CPO</option>
            <option value="MAINTENANCE_BOND">Maintenance Warranty Bond</option>
          </select>

          {/* Bank */}
          <select
            value={selectedBank}
            onChange={(e) => setSelectedBank(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
          >
            <option value="ALL">All Issuing Banks</option>
            {uniqueBanks.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          {/* Expiry Alert */}
          <select
            value={expiryFilter}
            onChange={(e) => setExpiryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
          >
            <option value="ALL">All Expiry Statuses</option>
            <option value="EXPIRING_30D">Expiring within 30 Days (Urgent)</option>
            <option value="EXPIRED">Expired (Discharge Required)</option>
            <option value="ACTIVE">Healthy Active (&gt;30 Days)</option>
            <option value="RELEASED">Released &amp; Discharged</option>
          </select>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 pt-2 gap-2">
          <button
            onClick={() => setActiveTab("ledger")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "ledger"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Guarantees Register &amp; Ledger ({filteredGuarantees.length})
          </button>
          <button
            onClick={() => setActiveTab("apg")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "apg"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            APG Amortization &amp; IPC Deductions
          </button>
          <button
            onClick={() => setActiveTab("banks")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "banks"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            Bank Exposure &amp; Collateral Breakdown
          </button>
          <button
            onClick={() => setActiveTab("radar")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "radar"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Expiry Countdown &amp; Renewal Radar
          </button>
        </div>
      </div>

      {/* 4. Tab 1: Guarantees Register & Ledger */}
      {activeTab === "ledger" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Master Guarantee Ledger &bull; Form OF/AGA/FIN/012
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Showing {filteredGuarantees.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="p-3 font-semibold text-center w-10">№</th>
                  <th className="p-3 font-semibold">Guarantee № &amp; Type</th>
                  <th className="p-3 font-semibold">Issuing Bank &amp; Branch</th>
                  <th className="p-3 font-semibold">Beneficiary / Employer</th>
                  <th className="p-3 font-semibold">Project &amp; Contract</th>
                  <th className="p-3 font-semibold text-right">Face Value (ETB)</th>
                  <th className="p-3 font-semibold text-right">Amortized (ETB)</th>
                  <th className="p-3 font-semibold text-right">Exposure (ETB)</th>
                  <th className="p-3 font-semibold text-center">Expiry &amp; Status</th>
                  <th className="p-3 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredGuarantees.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-500">
                      No bank guarantees match the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredGuarantees.map((g, index) => {
                    const remainingDays = getDaysRemaining(g.expiryDate);
                    const remainingExposure = Math.max(
                      0,
                      Number(g.amount) - Number(g.amortizedAmount)
                    );
                    const typeInfo = getTypeLabel(g.guaranteeType);

                    return (
                      <tr
                        key={g.id}
                        className="hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-colors"
                      >
                        <td className="p-3 text-center font-bold text-slate-400">
                          {index + 1}
                        </td>
                        <td className="p-3">
                          <div className="font-mono font-bold text-purple-700 dark:text-purple-300">
                            {g.guaranteeNo}
                          </div>
                          <div className="mt-1">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeInfo.bg}`}
                            >
                              {typeInfo.label}
                            </span>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Landmark className="w-3.5 h-3.5 text-slate-400" />
                            {g.issuingBank}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {g.bankBranch || "Main Corporate Branch"}
                          </div>
                          {g.cpoNumber && (
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              CPO: {g.cpoNumber}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {g.beneficiary}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Claim Grace: {g.claimPeriodDays} days (URDG 758)
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {g.projectName || "Central Company Account"}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {g.contractNo || "Direct Financial Bond"}
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {Number(g.amount).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {Number(g.amortizedAmount).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-red-600 dark:text-red-400">
                          {remainingExposure.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-3 text-center">
                          <div>{getStatusBadge(g.status, remainingDays)}</div>
                          <div className="text-[10px] text-slate-500 font-mono mt-1">
                            Exp: {g.expiryDate.slice(0, 10)}
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => setSelectedGuarantee(g)}
                            className="p-1.5 rounded-lg border border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-600 dark:text-purple-400 transition"
                            title="Inspect Bond Details & Schedule"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredGuarantees.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={5} className="p-3 text-right uppercase tracking-wider text-xs">
                      Grand Total Portfolio Summary (ETB):
                    </td>
                    <td className="p-3 text-right font-mono font-black text-purple-700 dark:text-purple-300 text-sm">
                      {totalFaceValue.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="p-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                      {totalAmortized.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="p-3 text-right font-mono font-black text-red-600 dark:text-red-400 text-sm">
                      {totalContingentLiability.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* 5. Tab 2: APG Amortization & IPC Deductions */}
      {activeTab === "apg" && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-blue-950 dark:text-blue-100">
                  Advance Payment Guarantee (APG) Progressive Amortization Ledger
                </h3>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                  Pursuant to FIDIC Clause 14.2 &amp; PPA 2011 Clause 56: 20% advance recovery is progressively deducted from monthly IPCs.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGuarantees
              .filter((g) => g.guaranteeType === "ADVANCE_PAYMENT")
              .map((g) => {
                const amount = Number(g.amount);
                const amortized = Number(g.amortizedAmount);
                const progressPct = amount > 0 ? Math.min(100, (amortized / amount) * 100) : 0;
                const remaining = Math.max(0, amount - amortized);
                const days = getDaysRemaining(g.expiryDate);

                return (
                  <div
                    key={g.id}
                    className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-purple-700 dark:text-purple-300">
                            {g.guaranteeNo}
                          </span>
                          {getStatusBadge(g.status, days)}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                          {g.projectName || "Central Corporate Advance"}
                        </h4>
                        <p className="text-xs text-slate-500">
                          Bank: {g.issuingBank} &bull; Beneficiary: {g.beneficiary}
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedGuarantee(g)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-purple-200 text-purple-600 hover:bg-purple-50 transition"
                      >
                        Inspect
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Progressive Recovery</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {progressPct.toFixed(1)}% Amortized
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            progressPct >= 100
                              ? "bg-slate-400"
                              : progressPct >= 75
                              ? "bg-emerald-500"
                              : "bg-blue-600"
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase">Original Advance</span>
                        <div className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
                          ETB {(amount / 1_000_000).toFixed(2)}M
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-emerald-600 uppercase font-semibold">Recovered via IPC</span>
                        <div className="text-xs font-bold font-mono text-emerald-600">
                          ETB {(amortized / 1_000_000).toFixed(2)}M
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-red-600 uppercase font-semibold">Unrecovered</span>
                        <div className="text-xs font-bold font-mono text-red-600">
                          ETB {(remaining / 1_000_000).toFixed(2)}M
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 6. Tab 3: Bank Exposure Breakdown */}
      {activeTab === "banks" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-purple-600" />
                Financial Institution Guarantee Capacity &amp; Corporate Exposure
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 font-semibold text-center w-12">№</th>
                    <th className="p-3 font-semibold">Issuing Financial Institution</th>
                    <th className="p-3 font-semibold text-center">Bonds Issued</th>
                    <th className="p-3 font-semibold text-right">Total Face Value (ETB)</th>
                    <th className="p-3 font-semibold text-right">Active Contingent Risk (ETB)</th>
                    <th className="p-3 font-semibold text-center">Risk Share %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {bankSummaries.map((b, idx) => {
                    const sharePct =
                      totalContingentLiability > 0
                        ? (b.totalExposure / totalContingentLiability) * 100
                        : 0;

                    return (
                      <tr key={b.bankName} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-3 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-purple-600" />
                            {b.bankName}
                          </div>
                        </td>
                        <td className="p-3 text-center font-mono font-bold">
                          {b.totalCount}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                          {b.totalFaceValue.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-red-600 dark:text-red-400">
                          {b.totalExposure.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-16 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-purple-600 h-full rounded-full"
                                style={{ width: `${Math.min(100, sharePct)}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-400">
                              {sharePct.toFixed(1)}%
                            </span>
                          </div>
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

      {/* 7. Tab 4: Expiry Countdown Radar */}
      {activeTab === "radar" && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-600 text-white rounded-xl">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                  Statutory Validity Timeline &amp; Extension Follow-up Radar
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                  Under FIDIC Clause 4.2: Performance guarantees must remain valid until the Taking-Over / Defects Liability Certificate is issued.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredGuarantees
              .slice()
              .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
              .map((g) => {
                const days = getDaysRemaining(g.expiryDate);
                const isUrgent = days <= 30 && days > 0 && g.status !== "RELEASED";
                const isExpired = days <= 0 && g.status !== "RELEASED";

                return (
                  <div
                    key={g.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      isExpired
                        ? "bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50"
                        : isUrgent
                        ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-3 rounded-xl ${
                          isExpired
                            ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : isUrgent
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                            {g.guaranteeNo}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {g.guaranteeType.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {g.projectName} &bull; {g.issuingBank} &bull; Beneficiary: {g.beneficiary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <div className="text-xs text-slate-500">Expiry Date</div>
                        <div className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                          {g.expiryDate.slice(0, 10)}
                        </div>
                      </div>

                      <div className="text-right min-w-[100px]">
                        <div className="text-xs text-slate-500">Countdown</div>
                        <div
                          className={`font-mono font-black text-sm ${
                            isExpired
                              ? "text-red-600 animate-pulse"
                              : isUrgent
                              ? "text-amber-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {days > 0 ? `${days} Days Left` : g.status === "RELEASED" ? "Discharged" : "EXPIRED"}
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedGuarantee(g)}
                        className="px-3 py-1.5 text-xs font-bold rounded-xl border border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400 hover:bg-purple-50 transition"
                      >
                        View Dossier
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 8. Single Guarantee Detailed Inspection Modal */}
      {selectedGuarantee && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 rounded-2xl">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Official Bank Guarantee Certificate
                    </h3>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                      OF/AGA/FIN/012
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {selectedGuarantee.guaranteeNo}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedGuarantee(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Certificate Details */}
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Guarantee Type:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedGuarantee.guaranteeType.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Issuing Bank:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedGuarantee.issuingBank} ({selectedGuarantee.bankBranch || "Main Branch"})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Beneficiary / Employer:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedGuarantee.beneficiary}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Project / Site:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedGuarantee.projectName} ({selectedGuarantee.projectCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Contract Reference:</span>
                  <span className="font-bold font-mono text-slate-900 dark:text-white">
                    {selectedGuarantee.contractNo || "Direct Financial Bond"}
                  </span>
                </div>
              </div>

              {/* Financial Telemetry */}
              <div className="grid grid-cols-3 gap-3 p-4 bg-purple-50 dark:bg-purple-950/30 rounded-xl text-center">
                <div>
                  <div className="text-[10px] text-purple-700 dark:text-purple-300 uppercase font-semibold">
                    Face Value
                  </div>
                  <div className="text-sm font-black font-mono text-purple-900 dark:text-purple-100 mt-1">
                    ETB {Number(selectedGuarantee.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase font-semibold">
                    Amortized via IPCs
                  </div>
                  <div className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                    ETB {Number(selectedGuarantee.amortizedAmount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-red-700 dark:text-red-300 uppercase font-semibold">
                    Remaining Exposure
                  </div>
                  <div className="text-sm font-black font-mono text-red-600 dark:text-red-400 mt-1">
                    ETB {Math.max(0, Number(selectedGuarantee.amount) - Number(selectedGuarantee.amortizedAmount)).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* Validity & Grace Period */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Date of Issuance:</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {selectedGuarantee.issueDate.slice(0, 10)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Statutory Expiry Date:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {selectedGuarantee.expiryDate.slice(0, 10)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Claim Period (URDG 758):</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedGuarantee.claimPeriodDays} Calendar Days
                  </span>
                </div>
                {selectedGuarantee.cpoNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">CPO / Cheque Ref:</span>
                    <span className="font-mono text-slate-900 dark:text-white">
                      {selectedGuarantee.cpoNumber}
                    </span>
                  </div>
                )}
                {selectedGuarantee.collateralRef && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Collateral / Margin Ref:</span>
                    <span className="font-mono text-slate-900 dark:text-white">
                      {selectedGuarantee.collateralRef}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setSelectedGuarantee(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. 4-Tier Statutory Governance Matrix */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              4-Tier Statutory Governance &amp; Financial Sign-off Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              የፋይናንስና የኮንትራት አስተዳደር ማረጋገጫ • Required for NBE, Commercial Banks &amp; Internal Audit Compliance
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
            Form OF/AGA/FIN/012
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Sign 1 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              1. Prepared by
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Dawit Tadesse
              </div>
              <div className="text-[11px] text-slate-500">
                Senior Contracts / Guarantee Engineer
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 2 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              2. Checked by
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Ato Solomon Worku
              </div>
              <div className="text-[11px] text-slate-500">
                Treasury &amp; Chief Accountant
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 3 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              3. Verified by
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                W/ro Rahel Bekele
              </div>
              <div className="text-[11px] text-slate-500">
                Commercial &amp; Contracts Director
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 4 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              4. Approved by
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Michael Assefa
              </div>
              <div className="text-[11px] text-slate-500">
                Managing Director / CEO
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
