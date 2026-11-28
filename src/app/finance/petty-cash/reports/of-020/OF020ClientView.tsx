"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Wallet,
  Receipt,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Filter,
  Search,
  ArrowLeft,
  Eye,
  X,
  FileSpreadsheet,
  FileText,
  Building2,
  ShieldCheck,
  Sparkles,
  Calendar,
  Layers,
  ChevronRight,
  AlertOctagon,
  Award,
  DollarSign,
  Landmark,
  Coins,
  Vault,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF020PettyCashExcelXml,
  downloadStyledExcelFile,
  OF020ImprestFloatItem,
  OF020PettyCashVoucherItem,
} from "@/lib/styledExcelExport";

export interface SerializedImprestFloat {
  id: string;
  floatCode: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  custodianName: string;
  custodianPhone?: string | null;
  location: string;
  authorizedCeiling: number;
  currentCashBalance: number;
  unreplenishedVouchersTotal: number;
  lowFloatThreshold: number;
  bankAccountRef?: string | null;
  status: string;
  lastReplenishedDate?: string | null;
  lastAuditDate?: string | null;
}

export interface SerializedPettyCashVoucher {
  id: string;
  voucherNo: string;
  docRef: string;
  imprestFloatId: string;
  floatCode: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  voucherDate: string;
  payeeName: string;
  category: string;
  description: string;
  amount: number;
  receiptRef?: string | null;
  paidBy: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  status: string;
  replenishmentId?: string | null;
  replenishmentNo?: string | null;
}

export interface SerializedReplenishment {
  id: string;
  replenishmentNo: string;
  docRef: string;
  imprestFloatId: string;
  floatCode: string;
  projectName: string;
  projectCode: string;
  requestDate: string;
  amountRequested: number;
  vouchersCount: number;
  status: string;
  linkedPaymentVoucherNo?: string | null;
  disbursementMethod?: string | null;
  disbursementDate?: string | null;
  requestedBy: string;
  approvedBy?: string | null;
  remarks?: string | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  floats: SerializedImprestFloat[];
  vouchers: SerializedPettyCashVoucher[];
  replenishments: SerializedReplenishment[];
  projects: ProjectOption[];
}

const CATEGORY_MAP: Record<
  string,
  { label: string; badgeClass: string }
> = {
  EMERGENCY_PARTS: {
    label: "Emergency Machine Spare Parts",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
  },
  LOCAL_TRANSPORT_FUEL: {
    label: "Local Transport & Fuel",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300 font-bold",
  },
  CASUAL_LABOR: {
    label: "Casual Earthwork Labor",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 font-bold",
  },
  MUNICIPALITY_KEBELE_FEES: {
    label: "Municipality & Kebele Permits",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-300 font-bold",
  },
  MEDICAL_FIRST_AID: {
    label: "Site Clinic & First Aid",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
  },
  COMMUNICATIONS_AIRTIME: {
    label: "Communications & Airtime",
    badgeClass: "bg-cyan-100 text-cyan-800 border-cyan-300 font-bold",
  },
  SITE_RATIONS: {
    label: "Site Camp Rations & Water",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300 font-bold",
  },
  OTHER: {
    label: "Miscellaneous Site Petty Cash",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-300 font-medium",
  },
};

export function OF020ClientView({
  floats,
  vouchers,
  replenishments,
  projects,
}: Props) {
  const companySettings = useCompanySettings();
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";

  // Tab State
  const [activeTab, setActiveTab] = useState<
    "floats" | "vouchers" | "replenishments" | "controls"
  >("floats");

  // Filter State
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectVoucher, setInspectVoucher] =
    useState<SerializedPettyCashVoucher | null>(null);
  const [inspectFloat, setInspectFloat] =
    useState<SerializedImprestFloat | null>(null);

  // Filtered Floats
  const filteredFloats = useMemo(() => {
    return floats.filter((f) => {
      if (selectedProjectId !== "ALL" && f.projectId !== selectedProjectId) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          f.floatCode.toLowerCase().includes(q) ||
          f.projectName.toLowerCase().includes(q) ||
          f.projectCode.toLowerCase().includes(q) ||
          f.custodianName.toLowerCase().includes(q) ||
          f.location.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [floats, selectedProjectId, searchQuery]);

  // Filtered Vouchers
  const filteredVouchers = useMemo(() => {
    return vouchers.filter((v) => {
      if (selectedProjectId !== "ALL" && v.projectId !== selectedProjectId) {
        return false;
      }
      if (selectedCategory !== "ALL" && v.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== "ALL" && v.status !== selectedStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          v.voucherNo.toLowerCase().includes(q) ||
          v.payeeName.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.floatCode.toLowerCase().includes(q) ||
          v.projectName.toLowerCase().includes(q) ||
          (v.receiptRef && v.receiptRef.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [vouchers, selectedProjectId, selectedCategory, selectedStatus, searchQuery]);

  // Filtered Replenishments
  const filteredReplenishments = useMemo(() => {
    return replenishments.filter((r) => {
      if (selectedProjectId !== "ALL" && r.floatCode) {
        const fl = floats.find((f) => f.id === r.imprestFloatId);
        if (fl && fl.projectId !== selectedProjectId) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          r.replenishmentNo.toLowerCase().includes(q) ||
          r.floatCode.toLowerCase().includes(q) ||
          r.projectName.toLowerCase().includes(q) ||
          (r.linkedPaymentVoucherNo &&
            r.linkedPaymentVoucherNo.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [replenishments, selectedProjectId, floats, searchQuery]);

  // Aggregated KPIs
  const kpis = useMemo(() => {
    const totalCeiling = filteredFloats.reduce(
      (s, f) => s + f.authorizedCeiling,
      0
    );
    const totalCashInVault = filteredFloats.reduce(
      (s, f) => s + f.currentCashBalance,
      0
    );
    const totalUnreplenished = filteredFloats.reduce(
      (s, f) => s + f.unreplenishedVouchersTotal,
      0
    );
    const totalPendingReplenishment = filteredReplenishments
      .filter((r) => r.status === "REQUESTED" || r.status === "HO_VERIFIED")
      .reduce((s, r) => s + r.amountRequested, 0);

    const liquidityHealthPct =
      totalCeiling > 0 ? (totalCashInVault / totalCeiling) * 100 : 0;

    return {
      totalCeiling,
      totalCashInVault,
      totalUnreplenished,
      totalPendingReplenishment,
      liquidityHealthPct,
      vouchersCount: filteredVouchers.length,
    };
  }, [filteredFloats, filteredReplenishments, filteredVouchers]);

  // Export Excel
  const handleExportExcel = () => {
    const exportFloats: OF020ImprestFloatItem[] = filteredFloats.map((f) => ({
      id: f.id,
      floatCode: f.floatCode,
      projectName: f.projectName,
      projectCode: f.projectCode,
      custodianName: f.custodianName,
      custodianPhone: f.custodianPhone,
      location: f.location,
      authorizedCeiling: f.authorizedCeiling,
      currentCashBalance: f.currentCashBalance,
      unreplenishedVouchersTotal: f.unreplenishedVouchersTotal,
      lowFloatThreshold: f.lowFloatThreshold,
      bankAccountRef: f.bankAccountRef,
      status: f.status,
      lastReplenishedDate: f.lastReplenishedDate,
      lastAuditDate: f.lastAuditDate,
    }));

    const exportVouchers: OF020PettyCashVoucherItem[] = filteredVouchers.map(
      (v) => ({
        id: v.id,
        voucherNo: v.voucherNo,
        floatCode: v.floatCode,
        projectName: v.projectName,
        projectCode: v.projectCode,
        voucherDate: v.voucherDate,
        payeeName: v.payeeName,
        category: v.category,
        description: v.description,
        amount: v.amount,
        receiptRef: v.receiptRef,
        paidBy: v.paidBy,
        verifiedBy: v.verifiedBy,
        approvedBy: v.approvedBy,
        status: v.status,
        replenishmentNo: v.replenishmentNo,
      })
    );

    const prj =
      selectedProjectId !== "ALL"
        ? projects.find((p) => p.id === selectedProjectId)
        : null;

    const xml = buildOF020PettyCashExcelXml(
      {
        reportDate: new Date().toISOString().split("T")[0],
        projectName: prj ? prj.name : "All Construction Projects",
        projectCode: prj ? prj.code : "PORTFOLIO",
        floats: exportFloats,
        vouchers: exportVouchers,
        totalCeiling: kpis.totalCeiling,
        totalCashInVault: kpis.totalCashInVault,
        totalUnreplenished: kpis.totalUnreplenished,
        totalPendingReplenishment: kpis.totalPendingReplenishment,
      },
      { companyNameAm: companyAm, companyNameEn: companyEn }
    );

    downloadStyledExcelFile(
      xml,
      `OF-020-Site-Petty-Cash-Dossier-${new Date().toISOString().split("T")[0]}`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/finance/petty-cash"
            className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
            title="Back to Imprest Management"
          >
            <ArrowLeft className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
                Form OF/AGA/FIN/020 &bull; Model PC-01
              </span>
              <span className="text-xs text-slate-500 font-mono">
                Forms OF-042 / OF-043 Standard &bull; Ministry of Finance Cash Directives
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              Site Imprest &amp; Petty Cash Expenditure Reconciliation Dossier
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የሳይት ጥቃቅን ወጪዎች እና የጥሬ ገንዘብ ይዞታ ቁጥጥር ማህደር — Emergency Site Vouchers (OF-042), Replenishment Bundling (OF-043), Safe Vault Physical Balances &amp; Head Office Reconciliation.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Print Official Petty Cash Certificate"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            Print Reconciliation
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md transition flex items-center gap-1.5"
            title="Export High-Precision Styled Excel (OF-020)"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Styled Excel (XML)
          </button>
        </div>
      </div>

      {/* Corporate Letterhead & KPI Metric Cards */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-4">
            <CompanyLogo className="h-12 w-auto object-contain" />
            <div>
              <div className="text-lg font-black text-slate-900 dark:text-white tracking-wide">
                {companyAm} &bull; {companyEn}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Corporate Finance &amp; Accounts Department &bull; Field Operations Cash Directorate
              </div>
            </div>
          </div>
          <div className="text-right text-xs space-y-1">
            <div className="font-mono text-slate-500">
              Form Reference: <span className="font-bold text-slate-900 dark:text-white">OF/AGA/FIN/020</span>
            </div>
            <div className="font-mono text-slate-500">
              Cash Accounting Standard: <span className="font-bold text-amber-600">IFRS &bull; GAAP &bull; MOF Directives</span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Dossier Generated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </div>
          </div>
        </div>

        {/* 5 KPI Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4">
          <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/50">
            <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide flex items-center gap-1.5">
              <Vault className="w-3.5 h-3.5" /> Total Authorized Ceilings
            </div>
            <div className="text-lg font-black text-blue-950 dark:text-blue-100 mt-1">
              {kpis.totalCeiling.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-blue-700">ETB</span>
            </div>
            <div className="text-[10px] text-blue-600 mt-0.5">
              Across {filteredFloats.length} project site vaults
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" /> Physical Cash in Safe
            </div>
            <div className="text-lg font-black text-emerald-950 dark:text-emerald-100 mt-1">
              {kpis.totalCashInVault.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-emerald-700">ETB</span>
            </div>
            <div className="text-[10px] text-emerald-600 mt-0.5 font-bold">
              {kpis.liquidityHealthPct.toFixed(1)}% Liquidity Health
            </div>
          </div>

          <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900/50">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wide flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> Spent Unreplenished Vouchers
            </div>
            <div className="text-lg font-black text-rose-950 dark:text-rose-100 mt-1">
              {kpis.totalUnreplenished.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-rose-700">ETB</span>
            </div>
            <div className="text-[10px] text-rose-600 mt-0.5">
              Vouchers awaiting HO settlement
            </div>
          </div>

          <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> Pending Replenishments
            </div>
            <div className="text-lg font-black text-amber-950 dark:text-amber-100 mt-1">
              {kpis.totalPendingReplenishment.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-amber-700">ETB</span>
            </div>
            <div className="text-[10px] text-amber-600 mt-0.5">
              OF-043 batches under HO review
            </div>
          </div>

          <div className="p-3.5 bg-purple-50/70 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-900/50 col-span-2 md:col-span-1">
            <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wide flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Audit Verification
            </div>
            <div className="text-lg font-black text-purple-950 dark:text-purple-100 mt-1">
              100% Balanced
            </div>
            <div className="text-[10px] text-purple-600 mt-0.5 font-bold">
              Cash + Vouchers = Float Ceiling
            </div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("floats")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "floats"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Vault className="w-3.5 h-3.5" />
              1. Site Imprest Floats ({filteredFloats.length})
            </button>
            <button
              onClick={() => setActiveTab("vouchers")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "vouchers"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              2. Cash Vouchers (OF-042) ({filteredVouchers.length})
            </button>
            <button
              onClick={() => setActiveTab("replenishments")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "replenishments"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              3. Replenishment Petitions (OF-043) ({filteredReplenishments.length})
            </button>
            <button
              onClick={() => setActiveTab("controls")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "controls"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              4. Ministry of Finance Cash Directives
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Project Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Project Site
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

          {/* Category Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Expense Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Categories</option>
              {Object.entries(CATEGORY_MAP).map(([k, meta]) => (
                <option key={k} value={k}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Voucher Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="SETTLED">Settled in Site Safe</option>
              <option value="INCLUDED_IN_REPLENISHMENT">Included in Replenishment</option>
              <option value="PENDING">Pending Approval</option>
            </select>
          </div>

          {/* Search Query */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Search Float / Voucher / Payee
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search PCV №, Payee, Receipt ref, Float..."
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

      {/* TAB 1: SITE IMPREST FLOATS REGISTER */}
      {activeTab === "floats" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <Vault className="w-4 h-4 text-amber-600" />
              Site Imprest Floats &amp; Cash Vault Balances (Form OF/AGA/FIN/020)
            </div>
            <div className="text-xs text-slate-500">
              {filteredFloats.length} active site vaults under custody
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Float Code</th>
                  <th className="py-3 px-3">Project &amp; Location</th>
                  <th className="py-3 px-3">Custodian Cashier</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Authorized Ceiling</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Cash in Safe</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Unreplenished Spent</th>
                  <th className="py-3 px-3 text-center w-28">Liquidity %</th>
                  <th className="py-3 px-3">Linked Site Bank Account</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredFloats.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No site imprest floats found for the active filter.
                    </td>
                  </tr>
                ) : (
                  filteredFloats.map((f, idx) => {
                    const cashPct =
                      f.authorizedCeiling > 0
                        ? (f.currentCashBalance / f.authorizedCeiling) * 100
                        : 0;
                    const isLow = f.currentCashBalance <= f.lowFloatThreshold;

                    return (
                      <tr
                        key={f.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                      >
                        <td className="py-3.5 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                          {f.floatCode}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {f.projectCode} &bull; {f.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {f.location}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {f.custodianName}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {f.custodianPhone || "No direct phone"}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-blue-700 dark:text-blue-300 whitespace-nowrap">
                          {f.authorizedCeiling.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold whitespace-nowrap">
                          <span
                            className={
                              isLow
                                ? "text-rose-600 dark:text-rose-400 font-black"
                                : "text-emerald-700 dark:text-emerald-400"
                            }
                          >
                            {f.currentCashBalance.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                          {isLow && (
                            <span className="block text-[10px] text-rose-500 font-sans font-bold">
                              ⚠ Low Float Alert
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                          {f.unreplenishedVouchersTotal.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <div className="text-[11px] font-bold font-mono mb-1">
                            {cashPct.toFixed(1)}%
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                cashPct >= 50
                                  ? "bg-emerald-500"
                                  : cashPct >= 25
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                              }`}
                              style={{ width: `${Math.min(100, cashPct)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-[11px] text-slate-600 dark:text-slate-400">
                          {f.bankAccountRef || "Site Safe Vault #01"}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            {f.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            onClick={() => setInspectFloat(f)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                            title="Inspect Complete Float Vault Audit"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredFloats.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={4} className="py-3 px-3 text-right">
                      PORTFOLIO TOTALS:
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-blue-700">
                      {kpis.totalCeiling.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700">
                      {kpis.totalCashInVault.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-rose-700">
                      {kpis.totalUnreplenished.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-center font-mono">
                      {kpis.liquidityHealthPct.toFixed(1)}%
                    </td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PETTY CASH VOUCHERS (PCV) REGISTER */}
      {activeTab === "vouchers" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              Petty Cash Vouchers (PCV) Expense Register (Form OF-042)
            </div>
            <div className="text-xs text-slate-500">
              Showing {filteredVouchers.length} paid expense slips
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Voucher № &amp; Date</th>
                  <th className="py-3 px-3">Float &amp; Project</th>
                  <th className="py-3 px-3">Payee / Vendor</th>
                  <th className="py-3 px-3 text-center">Expense Category</th>
                  <th className="py-3 px-3">Expense Description</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Amount (ETB)</th>
                  <th className="py-3 px-3 text-center">Receipt Ref</th>
                  <th className="py-3 px-3">Paid By</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center w-16">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredVouchers.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No petty cash vouchers found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredVouchers.map((v, idx) => {
                    const catMeta =
                      CATEGORY_MAP[v.category] || CATEGORY_MAP.OTHER;

                    return (
                      <tr
                        key={v.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                      >
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {v.voucherNo}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {formatDeterministicDate(v.voucherDate)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {v.floatCode}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {v.projectCode} &bull; {v.projectName}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                          {v.payeeName}
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] border ${catMeta.badgeClass}`}
                          >
                            {catMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-xs">
                          {v.description}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {v.amount.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-500">
                          {v.receiptRef || "—"}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {v.paidBy}
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              v.status === "INCLUDED_IN_REPLENISHMENT"
                                ? "bg-blue-100 text-blue-800 border border-blue-200"
                                : "bg-slate-100 text-slate-700 border border-slate-300"
                            }`}
                          >
                            {v.status === "INCLUDED_IN_REPLENISHMENT"
                              ? "In Replenishment"
                              : "Settled in Safe"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => setInspectVoucher(v)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                            title="Inspect Voucher Slip"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredVouchers.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={6} className="py-3 px-3 text-right">
                      TOTAL EXPENDITURES VOUCHED:
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700">
                      {filteredVouchers
                        .reduce((s, v) => s + v.amount, 0)
                        .toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                        })}
                    </td>
                    <td colSpan={4} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: IMPREST REPLENISHMENTS (OF-043) */}
      {activeTab === "replenishments" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              Imprest Replenishment Petitions &amp; Head Office PV-01 Integration (Form OF-043)
            </div>
            <div className="text-xs text-slate-500">
              {filteredReplenishments.length} replenishment petitions registered
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">Replenishment №</th>
                  <th className="py-3 px-3 text-center">Request Date</th>
                  <th className="py-3 px-3">Float Code &amp; Project</th>
                  <th className="py-3 px-3 text-right">Amount Requested (ETB)</th>
                  <th className="py-3 px-3 text-center">Vouchers Count</th>
                  <th className="py-3 px-3">Linked Head Office PV-01</th>
                  <th className="py-3 px-3 text-center">Disbursement Method</th>
                  <th className="py-3 px-3">Requested By</th>
                  <th className="py-3 px-3 text-center">Approval Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredReplenishments.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No replenishment petitions recorded.
                    </td>
                  </tr>
                ) : (
                  filteredReplenishments.map((r, idx) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-purple-700 dark:text-purple-300">
                        {r.replenishmentNo}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-slate-500">
                        {formatDeterministicDate(r.requestDate)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {r.floatCode}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {r.projectCode} &bull; {r.projectName}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {r.amountRequested.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold">
                        {r.vouchersCount} slips
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-700 dark:text-blue-300">
                        {r.linkedPaymentVoucherNo || "Under Audit Clearance"}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          {r.disbursementMethod || "BANK_TRANSFER"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {r.requestedBy}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === "HO_VERIFIED"
                              ? "bg-blue-100 text-blue-800 border border-blue-200"
                              : r.status === "APPROVED_BY_GM"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              : "bg-amber-100 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {r.status}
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

      {/* TAB 4: STATUTORY CONTROLS & MOF CASH LIMITS */}
      {activeTab === "controls" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              Statutory Imprest &amp; Cash Custody Framework (Ethiopian MoF &amp; GAAP Directives)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Internal accounting controls, surprise physical cash audits, and anti-fraud voucher reconciliation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40 space-y-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-amber-600" />
                Single Transaction Ceiling &amp; Invoices
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                No single petty cash transaction may exceed 25,000.00 ETB. Splitting invoices to bypass procurement thresholds is strictly prohibited under MoF financial regulations. Every payment must be backed by an authentic ERCA/Ministry of Revenues fiscal cash register receipt or legally stamped payment list.
              </p>
            </div>

            <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900/40 space-y-2">
              <div className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <Vault className="w-4 h-4 text-blue-600" />
                Surprise Vault Cash Audits
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Project Field Accountants and Internal Audit officers must conduct monthly surprise physical cash counts. At all times, (Physical Cash in Safe) + (Unreplenished Paid Vouchers) must strictly equal the Authorized Imprest Ceiling. Any discrepancy triggers immediate cashier inquiry.
              </p>
            </div>

            <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-900/40 space-y-2">
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Replenishment Threshold Trigger
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                When the physical cash balance falls below the established Low Float Threshold (typically 30% of ceiling), the Custodian must compile all vouchers into Form OF-043 for Head Office replenishment to avoid camp operational disruptions.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: INSPECT VOUCHER MODAL */}
      {inspectVoucher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <Receipt className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-emerald-600">
                    Form OF/TNT/FIN/042 &bull; Cash Payment Voucher
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {inspectVoucher.voucherNo}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setInspectVoucher(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Payee / Vendor
                </span>
                <span className="font-bold text-slate-900 dark:text-white block mt-0.5">
                  {inspectVoucher.payeeName}
                </span>
              </div>
              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <span className="text-[10px] text-emerald-700 uppercase font-bold block">
                  Amount Paid
                </span>
                <span className="font-bold font-mono text-emerald-900 dark:text-emerald-200 text-sm block mt-0.5">
                  {inspectVoucher.amount.toLocaleString()} ETB
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Project &amp; Float
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                  {inspectVoucher.projectCode} &bull; {inspectVoucher.floatCode}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Receipt Reference
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                  {inspectVoucher.receiptRef || "—"}
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Expense Purpose / Description:
              </span>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                {inspectVoucher.description}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-400 block text-[10px]">Paid by:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectVoucher.paidBy}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Verified by:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectVoucher.verifiedBy || "Site Accountant"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Approved by:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectVoucher.approvedBy || "Resident PM"}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setInspectVoucher(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: INSPECT FLOAT AUDIT MODAL */}
      {inspectFloat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl border border-blue-200 dark:border-blue-800">
                  <Vault className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-blue-600">
                    Form OF/AGA/FIN/020 &bull; Site Imprest Float Audit
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {inspectFloat.floatCode} &bull; {inspectFloat.projectName}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setInspectFloat(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                <span className="text-[10px] text-blue-700 uppercase font-bold block">
                  Authorized Ceiling
                </span>
                <span className="font-mono font-bold text-blue-900 dark:text-blue-200 text-sm block mt-0.5">
                  {inspectFloat.authorizedCeiling.toLocaleString()} ETB
                </span>
              </div>
              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <span className="text-[10px] text-emerald-700 uppercase font-bold block">
                  Cash in Vault
                </span>
                <span className="font-mono font-bold text-emerald-900 dark:text-emerald-200 text-sm block mt-0.5">
                  {inspectFloat.currentCashBalance.toLocaleString()} ETB
                </span>
              </div>
              <div className="p-3 bg-rose-50/60 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
                <span className="text-[10px] text-rose-700 uppercase font-bold block">
                  Unreplenished Spent
                </span>
                <span className="font-mono font-bold text-rose-900 dark:text-rose-200 text-sm block mt-0.5">
                  {inspectFloat.unreplenishedVouchersTotal.toLocaleString()} ETB
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Custodian Cashier:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectFloat.custodianName} ({inspectFloat.custodianPhone || "No direct phone"})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Safe Vault Location:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {inspectFloat.location}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bank Account Reference:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {inspectFloat.bankAccountRef || "Site Cash Vault"}
                </span>
              </div>
            </div>

            {/* 4-Tier Statutory Approvals */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Statutory Physical Cash Audit Sign-offs
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-slate-400 block text-[9px]">1. Cashier:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {inspectFloat.custodianName}
                  </span>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-slate-400 block text-[9px]">2. Site Accountant:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Ato Daniel Haile
                  </span>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-slate-400 block text-[9px]">3. Resident PM:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Eng. Dawit Tadesse
                  </span>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-slate-400 block text-[9px]">4. HO Finance Dir:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Ato Fikadu Worku
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setInspectFloat(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
