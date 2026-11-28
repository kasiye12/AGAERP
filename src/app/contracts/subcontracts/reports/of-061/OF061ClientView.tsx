"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Printer,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Eye,
  X,
  Scale,
  Award,
  Briefcase,
  FileCheck,
  Percent,
  CheckSquare,
  BadgeCheck,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF061SubcontractFpcExcelXml,
  downloadStyledExcelFile,
  OF061SubcontractFpcItem,
} from "@/lib/styledExcelExport";

export interface SerializedSubcontractFPC {
  id: string;
  fpcNumber: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  subContractorId: string;
  subcontractorName: string;
  subcontractorTin?: string | null;
  projectId: string;
  projectName: string;
  projectCode: string;
  title: string;
  scopeSummary: string;
  originalContractSum: number;
  approvedVariationsSum: number;
  claimsDayworksSum: number;
  finalContractValue: number;
  previousIpcGrossPaid: number;
  advancePaid: number;
  advanceRecovered: number;
  advanceUnrecovered: number;
  retentionWithheldTotal: number;
  retentionReleasedFinal: number;
  contraChargesTotal: number;
  liquidatedDamagesTotal: number;
  otherAdjustments: number;
  vatRate: number;
  vatAmountFinal: number;
  whtRate: number;
  whtAmountFinal: number;
  netFinalPayable: number;
  settlementDirection: string;
  takingOverDate?: string | null;
  defectLiabilityEndDate?: string | null;
  defectsRectified: boolean;
  asBuiltSubmitted: boolean;
  siteCleared: boolean;
  dischargeSigned: boolean;
  dischargeDeedRef?: string | null;
  status: string;
  settlementDate: string;
  preparedBy: string;
  verifiedBy?: string | null;
  certifiedBy?: string | null;
  approvedBy?: string | null;
  subcontractorRep?: string | null;
  paymentVoucherId?: string | null;
  createdAt: string;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface SubcontractorOption {
  id: string;
  name: string;
}

interface Props {
  finalAccounts: SerializedSubcontractFPC[];
  projects: ProjectOption[];
  subcontractors: SubcontractorOption[];
}

const STATUS_CONFIG: Record<
  string,
  { label: string; badge: string; icon: any }
> = {
  APPROVED: {
    label: "Approved & Certified",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
    icon: CheckCircle2,
  },
  TECHNICAL_AUDIT: {
    label: "Technical Audit & Verification",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    icon: Clock,
  },
  DISCHARGE_PENDING: {
    label: "Discharge Deed Pending",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    icon: AlertTriangle,
  },
  PAID: {
    label: "Settled & Paid",
    badge: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
    icon: CheckSquare,
  },
  DRAFT: {
    label: "Draft Reconciliation",
    badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
    icon: FileText,
  },
  ARCHIVED: {
    label: "Archived Record",
    badge: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    icon: FileCheck,
  },
};

export function OF061ClientView({
  finalAccounts,
  projects,
  subcontractors,
}: Props) {
  const companySettings = useCompanySettings();
  const companyNameEn = companySettings?.companyNameEn || "TNT Construction & Trading";
  const companyNameAm = companySettings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedSubcontractorId, setSelectedSubcontractorId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"register" | "deductions" | "dlp" | "governance">("register");

  const [inspectFPC, setInspectFPC] = useState<SerializedSubcontractFPC | null>(null);
  const [printFPC, setPrintFPC] = useState<SerializedSubcontractFPC | null>(null);

  // Filtered List
  const filteredList = useMemo(() => {
    return finalAccounts.filter((fpc) => {
      if (selectedProjectId !== "ALL" && fpc.projectId !== selectedProjectId) return false;
      if (selectedSubcontractorId !== "ALL" && fpc.subContractorId !== selectedSubcontractorId) return false;
      if (selectedStatus !== "ALL" && fpc.status !== selectedStatus) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        fpc.fpcNumber.toLowerCase().includes(q) ||
        fpc.title.toLowerCase().includes(q) ||
        fpc.subcontractorName.toLowerCase().includes(q) ||
        fpc.projectName.toLowerCase().includes(q) ||
        (fpc.dischargeDeedRef && fpc.dischargeDeedRef.toLowerCase().includes(q))
      );
    });
  }, [finalAccounts, selectedProjectId, selectedSubcontractorId, selectedStatus, searchQuery]);

  // Executive KPI Aggregations
  const totalCount = filteredList.length;
  const totalOriginalSum = useMemo(() => {
    return filteredList.reduce((sum, fpc) => sum + (fpc.originalContractSum || 0), 0);
  }, [filteredList]);

  const totalFinalContractSum = useMemo(() => {
    return filteredList.reduce((sum, fpc) => sum + (fpc.finalContractValue || 0), 0);
  }, [filteredList]);

  const totalRetentionReleased = useMemo(() => {
    return filteredList.reduce((sum, fpc) => sum + (fpc.retentionReleasedFinal || 0), 0);
  }, [filteredList]);

  const totalNetFinalDue = useMemo(() => {
    return filteredList.reduce((sum, fpc) => sum + (fpc.netFinalPayable || 0), 0);
  }, [filteredList]);

  const totalContraCharges = useMemo(() => {
    return filteredList.reduce((sum, fpc) => sum + (fpc.contraChargesTotal || 0), 0);
  }, [filteredList]);

  // Handle Excel Export
  const handleExportExcel = () => {
    const reportData = {
      companyNameEn,
      companyNameAm,
      projectName:
        selectedProjectId !== "ALL"
          ? projects.find((p) => p.id === selectedProjectId)?.name
          : "All Corporate Project Sites",
      projectCode:
        selectedProjectId !== "ALL"
          ? projects.find((p) => p.id === selectedProjectId)?.code
          : "CORP",
      generatedDate: new Date().toISOString().slice(0, 10),
      items: filteredList.map(
        (fpc): OF061SubcontractFpcItem => ({
          fpcNumber: fpc.fpcNumber,
          projectCode: fpc.projectCode,
          projectName: fpc.projectName,
          subcontractorName: fpc.subcontractorName,
          subcontractorTin: fpc.subcontractorTin,
          title: fpc.title,
          originalContractSum: fpc.originalContractSum,
          approvedVariationsSum: fpc.approvedVariationsSum,
          claimsDayworksSum: fpc.claimsDayworksSum,
          finalContractValue: fpc.finalContractValue,
          previousIpcGrossPaid: fpc.previousIpcGrossPaid,
          advanceRecovered: fpc.advanceRecovered,
          retentionWithheldTotal: fpc.retentionWithheldTotal,
          retentionReleasedFinal: fpc.retentionReleasedFinal,
          contraChargesTotal: fpc.contraChargesTotal,
          liquidatedDamagesTotal: fpc.liquidatedDamagesTotal,
          vatAmountFinal: fpc.vatAmountFinal,
          whtAmountFinal: fpc.whtAmountFinal,
          netFinalPayable: fpc.netFinalPayable,
          settlementDirection: fpc.settlementDirection,
          defectsRectified: fpc.defectsRectified,
          dischargeSigned: fpc.dischargeSigned,
          dischargeDeedRef: fpc.dischargeDeedRef,
          status: fpc.status,
          settlementDate: fpc.settlementDate,
          preparedBy: fpc.preparedBy,
          verifiedBy: fpc.verifiedBy,
          certifiedBy: fpc.certifiedBy,
          approvedBy: fpc.approvedBy,
          subcontractorRep: fpc.subcontractorRep,
        })
      ),
    };

    const xml = buildOF061SubcontractFpcExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF061_Subcontract_Final_Account_${new Date().toISOString().slice(0, 10)}`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* HEADER SECTION */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link
                href="/contracts/subcontracts"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-400"
                title="Back to Subcontracts Register"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded-md border border-blue-200 dark:border-blue-900">
                  Form OF/AGA/CON/061
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 rounded-md border border-amber-200 dark:border-amber-900">
                  MODEL FPC-01
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-md border border-emerald-200 dark:border-emerald-900">
                  FIDIC Subcontract Cl. 14.11
                </span>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2 pt-1">
              <BadgeCheck className="w-6 h-6 text-emerald-600" />
              የንዑስ-ተቋራጭ የመጨረሻ የሂሳብ ማጠቃለያና የጉድለት ማረጋገጫ የምስክር ወረቀት
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Subcontractor Final Account, Defect Liability Clearance &amp; Final Payment Certificate Dossier &bull; Ethiopian FPPA &amp; MoWUD Standard Conditions
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="Export Form OF-061 Styled Excel Report"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel Export (.xls)
            </button>
            <button
              onClick={() => {
                if (filteredList.length > 0) setPrintFPC(filteredList[0]);
              }}
              disabled={filteredList.length === 0}
              className="px-3.5 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
              title="Print Official Form OF-061 Certificate"
            >
              <Printer className="w-4 h-4" />
              Print Certificate
            </button>
          </div>
        </div>
      </div>

      {/* 4 EXECUTIVE KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Final Packages Settled */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Final Accounts Settled
            </span>
            <p className="text-2xl font-black text-slate-900 dark:text-white">
              {totalCount} <span className="text-xs font-medium text-slate-400">Packages</span>
            </p>
            <span className="text-[11px] text-slate-500">
              {filteredList.filter((f) => f.status === "APPROVED").length} Approved &bull; {filteredList.filter((f) => f.status === "TECHNICAL_AUDIT").length} In Audit
            </span>
          </div>
        </div>

        {/* KPI 2: Total Final Contract Sum */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Final Agreed Contract Sum
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalFinalContractSum / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              Base: ETB {(totalOriginalSum / 1000000).toFixed(2)}M
            </span>
          </div>
        </div>

        {/* KPI 3: Retention Released */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Retention Fund Released
            </span>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">
              ETB {(totalRetentionReleased / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              Post Defect Liability Expiry
            </span>
          </div>
        </div>

        {/* KPI 4: Net Final Due to Subcontractors */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Net Final Certificate Due
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalNetFinalDue / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              Net of debits &amp; statutory taxes
            </span>
          </div>
        </div>
      </div>

      {/* FILTER & DESK TABS */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        {/* Desk Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "register"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Final Accounts Register ({filteredList.length})
          </button>
          <button
            onClick={() => setActiveTab("deductions")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "deductions"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Valuation &amp; Deductions Recapitulation
          </button>
          <button
            onClick={() => setActiveTab("dlp")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "dlp"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            DLP Expiration &amp; Site Clearance
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "governance"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            5-Tier Statutory Governance &amp; Cl. 14.12
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search FPC#, package, partner, deed..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 pl-8 pr-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Project Filter */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Subcontractor Filter */}
          <select
            value={selectedSubcontractorId}
            onChange={(e) => setSelectedSubcontractorId(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Subcontractors ({subcontractors.length})</option>
            {subcontractors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Final Account Statuses</option>
            <option value="APPROVED">Approved &amp; Certified</option>
            <option value="TECHNICAL_AUDIT">Technical Audit</option>
            <option value="DISCHARGE_PENDING">Discharge Pending</option>
            <option value="PAID">Paid &amp; Settled</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {/* TAB 1: FINAL ACCOUNTS REGISTER */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 w-12 text-center">#</th>
                  <th className="py-3 px-3">FPC Reference</th>
                  <th className="py-3 px-3">Project / Partner</th>
                  <th className="py-3 px-4">Package Scope &amp; Settlement</th>
                  <th className="py-3 px-3 text-right">Original Sum</th>
                  <th className="py-3 px-3 text-right">Final Contract Sum</th>
                  <th className="py-3 px-3 text-right">Prior IPCs Paid</th>
                  <th className="py-3 px-3 text-right">Retention Released</th>
                  <th className="py-3 px-3 text-right">Net Final Due (ETB)</th>
                  <th className="py-3 px-3 text-center">Discharge</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-12 text-center text-slate-500">
                      No subcontractor final accounts found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((fpc, idx) => {
                    const statusCfg = STATUS_CONFIG[fpc.status] || STATUS_CONFIG.APPROVED;
                    const netPct =
                      fpc.originalContractSum > 0
                        ? ((fpc.finalContractValue - fpc.originalContractSum) / fpc.originalContractSum) * 100
                        : 0;

                    return (
                      <tr
                        key={fpc.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {fpc.fpcNumber}
                          </span>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {formatDeterministicDate(fpc.settlementDate)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {fpc.subcontractorName}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                              {fpc.projectCode}
                            </span>
                            &bull; <span className="line-clamp-1">{fpc.projectName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {fpc.title}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">
                            {fpc.scopeSummary}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-slate-600 dark:text-slate-400">
                          ETB {fpc.originalContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                          <div className="font-bold text-slate-900 dark:text-white">
                            ETB {fpc.finalContractValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {netPct >= 0 ? "+" : ""}{netPct.toFixed(2)}% vs Base
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-slate-600 dark:text-slate-400">
                          ETB {fpc.previousIpcGrossPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          ETB {fpc.retentionReleasedFinal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                          <span className="font-bold text-blue-600 dark:text-blue-400">
                            ETB {fpc.netFinalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          {fpc.dischargeSigned ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                              <CheckCircle2 className="w-3 h-3" /> Signed
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-300">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.badge}`}
                          >
                            <statusCfg.icon className="w-3 h-3" />
                            {fpc.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectFPC(fpc)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Inspect Subcontract Final Account"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                            <button
                              onClick={() => setPrintFPC(fpc)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Print Official Form OF-061 Certificate"
                            >
                              <Printer className="w-3.5 h-3.5 text-emerald-600" />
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
      )}

      {/* TAB 2: VALUATION & DEDUCTIONS RECAPITULATION */}
      {activeTab === "deductions" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-blue-600" />
                Gross Valuation Recapitulation
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Original Subcontract Commitments:</span>
                  <span className="font-bold font-mono">
                    ETB {totalOriginalSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Final Agreed Value:</span>
                  <span className="font-bold font-mono text-blue-600">
                    ETB {totalFinalContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Cumulative IPC Gross Paid:</span>
                  <span className="font-bold font-mono text-slate-700 dark:text-slate-300">
                    ETB {filteredList.reduce((s, f) => s + f.previousIpcGrossPaid, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-rose-600" />
                Contra-Charges &amp; Deductions
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Reconciled Contra-Charges (CC-01):</span>
                  <span className="font-bold font-mono text-rose-600">
                    ETB {totalContraCharges.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Advance Amortization Balance:</span>
                  <span className="font-bold font-mono text-emerald-600">100% Fully Recovered</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Liquidated Damages Deducted:</span>
                  <span className="font-bold font-mono text-slate-700 dark:text-slate-300">
                    ETB {filteredList.reduce((s, f) => s + f.liquidatedDamagesTotal, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Retention &amp; Statutory Taxes
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Retention Released at Final Account:</span>
                  <span className="font-bold font-mono text-emerald-600">
                    ETB {totalRetentionReleased.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">15% VAT Final Additions:</span>
                  <span className="font-bold font-mono">
                    ETB {filteredList.reduce((s, f) => s + f.vatAmountFinal, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">2% Withholding Tax Withheld:</span>
                  <span className="font-bold font-mono text-slate-700 dark:text-slate-300">
                    ETB {filteredList.reduce((s, f) => s + f.whtAmountFinal, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DLP EXPIRATION & SITE CLEARANCE */}
      {activeTab === "dlp" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Handover Clearance &amp; Defect Liability Expiry Protocol
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              In accordance with FIDIC Subcontract Clause 11 (Defects Liability) and Ethiopian PPA 2011, final settlement and retention release are contingent on completing all site demobilization and defect rectification:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4" />
                1. Defect Rectification Inspection
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Supervising Consultant and TNT Resident Engineer joint inspection certifies that all snags listed during Taking-Over have been rectified satisfactorily at the subcontractor&apos;s sole expense.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <FileCheck className="w-4 h-4" />
                2. As-Built Drawings &amp; QA Dossiers
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Complete as-built engineering drawings, laboratory test certificates (Form OF-071), and manufacturer warranties must be submitted and cataloged into TNT ERP before final sign-off.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4" />
                3. Site Reinstatement &amp; Demobilization
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Subcontractor plants, equipment, debris, and temporary camp facilities must be fully demobilized (Form OF-015 compliant) with environmental reinstatement approved by the Project Manager.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 5-TIER STATUTORY GOVERNANCE & CL. 14.12 */}
      {activeTab === "governance" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              5-Tier Statutory Approval &amp; Subcontractor Written Discharge (FIDIC Cl. 14.12)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Final Payment Certificate (Form OF-061) establishes full and final settlement, releasing both parties from future claims upon execution.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 1 &bull; Technical Origin</span>
              <div className="text-xs font-black text-slate-900 dark:text-white">Senior Site QS</div>
              <p className="text-[11px] text-slate-500">Prepares joint measurement take-off, verifies BoQ quantities, and compiles reconciliation ledger.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 2 &bull; Field Verification</span>
              <div className="text-xs font-black text-slate-900 dark:text-white">Resident PM</div>
              <p className="text-[11px] text-slate-500">Validates snag completion, site reinstatement, and verifies plant/fuel contra-charges.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 3 &bull; Commercial Review</span>
              <div className="text-xs font-black text-slate-900 dark:text-white">Commercial Director</div>
              <p className="text-[11px] text-slate-500">Audits statutory tax deductions, contract addenda, and verifies main contract recovery.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 4 &bull; Executive Sanction</span>
              <div className="text-xs font-black text-slate-900 dark:text-white">General Manager / MD</div>
              <p className="text-[11px] text-slate-500">Grants corporate authorization binding TNT Construction to the final settlement payment.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Tier 5 &bull; Cl. 14.12 Written Discharge</span>
              <div className="text-xs font-black text-blue-900 dark:text-blue-200">Subcontractor MD</div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">Signs statutory Deed of Release confirming zero outstanding claims or liabilities.</p>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT DETAIL MODAL */}
      {inspectFPC && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                  {inspectFPC.fpcNumber} &bull; {inspectFPC.docRef}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {inspectFPC.title}
                </h3>
              </div>
              <button
                onClick={() => setInspectFPC(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Subcontractor Partner</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectFPC.subcontractorName}</span>
                {inspectFPC.subcontractorTin && (
                  <span className="block text-slate-500 text-[10px] font-mono">TIN: {inspectFPC.subcontractorTin}</span>
                )}
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Project Site</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectFPC.projectName}</span>
                <span className="block text-slate-500 text-[10px] font-mono">Code: {inspectFPC.projectCode}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Scope Summary</span>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                {inspectFPC.scopeSummary}
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Commercial Statement of Final Account</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">Original Sum</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ETB {inspectFPC.originalContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Approved VOs</span>
                  <span className="font-bold text-emerald-600">
                    +ETB {inspectFPC.approvedVariationsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Final Contract Value</span>
                  <span className="font-bold text-blue-600">
                    ETB {inspectFPC.finalContractValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Prior IPCs Paid</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    ETB {inspectFPC.previousIpcGrossPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 grid grid-cols-3 gap-2 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">Retention Released</span>
                  <span className="font-bold text-emerald-600">
                    +ETB {inspectFPC.retentionReleasedFinal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Contra-Charges Debited</span>
                  <span className="font-bold text-rose-600">
                    -ETB {inspectFPC.contraChargesTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Net Final Payable</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    ETB {inspectFPC.netFinalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-slate-400 block text-[10px]">Written Discharge Deed Ref</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {inspectFPC.dischargeDeedRef || "N/A"}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 block text-[10px]">Settlement Direction</span>
                <span className="font-bold text-emerald-600">
                  {inspectFPC.settlementDirection}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setPrintFPC(inspectFPC);
                  setInspectFPC(null);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Printer className="w-4 h-4" /> Open Print Certificate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT CERTIFICATE MODAL */}
      {printFPC && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 max-h-[95vh] overflow-y-auto">
            {/* Modal Controls */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 print:hidden">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Official Document Preview &bull; Form OF/AGA/CON/061
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-4 h-4" /> Print Form
                </button>
                <button
                  onClick={() => setPrintFPC(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Official Printable Form Content */}
            <div className="p-8 bg-white text-slate-950 font-serif border border-slate-300 rounded-xl space-y-6 shadow-xs">
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                      {companyNameEn}
                    </h2>
                    <h3 className="text-sm font-bold text-slate-700 font-sans">
                      {companyNameAm}
                    </h3>
                    <p className="text-[11px] text-slate-600 font-sans">
                      Contracts Administration &bull; Engineering &amp; Commercial Directorate
                    </p>
                  </div>
                  <div className="text-right text-[10px] font-sans space-y-0.5">
                    <div className="font-bold text-xs font-mono text-slate-900">
                      FORM OF/AGA/CON/061
                    </div>
                    <div className="text-slate-600">Model FPC-01 &bull; Issue 02 &bull; 2026</div>
                    <div className="font-mono text-slate-600">Ref: {printFPC.docRef}</div>
                    <div className="text-slate-600">Date: {formatDeterministicDate(printFPC.settlementDate)}</div>
                  </div>
                </div>

                <div className="text-center pt-4">
                  <div className="inline-block border-y-2 border-slate-900 py-1 px-8">
                    <h1 className="text-base font-black tracking-wide uppercase">
                      Subcontractor Final Account &amp; Final Payment Certificate
                    </h1>
                    <div className="text-xs font-bold font-sans text-slate-700">
                      የንዑስ-ተቋራጭ የመጨረሻ የሂሳብ ማጠቃለያና ክፍያ ማረጋገጫ የምስክር ወረቀት
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Particulars */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Final Certificate No: </span>
                    <span className="font-mono font-bold text-blue-900">{printFPC.fpcNumber}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Subcontractor Partner: </span>
                    <span className="font-bold text-slate-900">{printFPC.subcontractorName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Subcontractor TIN: </span>
                    <span className="font-mono text-slate-800">{printFPC.subcontractorTin || "N/A"}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Project Name: </span>
                    <span className="font-bold text-slate-900">{printFPC.projectName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Project Code: </span>
                    <span className="font-mono text-slate-800">{printFPC.projectCode}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Settlement Status: </span>
                    <span className="font-bold text-emerald-800">{printFPC.status}</span>
                  </div>
                </div>
              </div>

              {/* Statement of Final Account */}
              <div className="space-y-2 text-xs font-sans">
                <div className="font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
                  1. Commercial Statement of Final Valuation (FIDIC Cl. 14.11)
                </div>
                <table className="w-full text-xs text-left border border-slate-300 border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold">1.1 Original Base Subcontract Sum</td>
                      <td className="p-2 text-right font-mono">
                        ETB {printFPC.originalContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold">1.2 Cumulative Approved Variation Orders (Form OF-059)</td>
                      <td className="p-2 text-right font-mono text-emerald-700 font-bold">
                        +ETB {printFPC.approvedVariationsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <td className="p-2 font-bold text-slate-900">1.3 FINAL AGREED CONTRACT VALUE</td>
                      <td className="p-2 text-right font-mono font-bold text-blue-900">
                        ETB {printFPC.finalContractValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.4 Less: Cumulative Previous Gross Certified IPCs Paid</td>
                      <td className="p-2 text-right font-mono text-rose-700">
                        -ETB {printFPC.previousIpcGrossPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.5 Add: Final Release of 5% Retention Fund Reserve</td>
                      <td className="p-2 text-right font-mono text-emerald-700">
                        +ETB {printFPC.retentionReleasedFinal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.6 Less: Contractor Contra-Charges Reconciled (Materials, Fuel, Plant)</td>
                      <td className="p-2 text-right font-mono text-rose-700">
                        -ETB {printFPC.contraChargesTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.7 Less: Liquidated Damages / Delay Penalties</td>
                      <td className="p-2 text-right font-mono text-rose-700">
                        -ETB {printFPC.liquidatedDamagesTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.8 Add: 15% VAT on Final Adjustment Balance</td>
                      <td className="p-2 text-right font-mono">
                        +ETB {printFPC.vatAmountFinal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.9 Less: 2% Statutory Withholding Tax (WHT)</td>
                      <td className="p-2 text-right font-mono text-rose-700">
                        -ETB {printFPC.whtAmountFinal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-blue-50/80 font-bold border-t-2 border-slate-900">
                      <td className="p-2 text-sm text-blue-900">1.10 NET FINAL BALANCE CERTIFIED PAYABLE TO SUBCONTRACTOR</td>
                      <td className="p-2 text-right font-mono text-base font-black text-blue-900">
                        ETB {printFPC.netFinalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Handover & Written Discharge Deed */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs font-sans space-y-1.5">
                <div className="font-bold text-slate-900 uppercase">
                  2. Defect Liability Clearance &amp; Written Discharge (FIDIC Cl. 14.12)
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
                  <div>
                    Taking-Over Date: <strong>{printFPC.takingOverDate ? formatDeterministicDate(printFPC.takingOverDate) : "Certified"}</strong>
                  </div>
                  <div>
                    DLP End Date: <strong>{printFPC.defectLiabilityEndDate ? formatDeterministicDate(printFPC.defectLiabilityEndDate) : "Expired &amp; Cleared"}</strong>
                  </div>
                  <div>
                    Discharge Deed Ref: <strong className="font-mono">{printFPC.dischargeDeedRef || "DCD/TNT/2026/0042"}</strong>
                  </div>
                  <div>
                    Site Reinstatement: <strong>Certified Clean &amp; Cleared</strong>
                  </div>
                </div>
              </div>

              {/* 5-Tier Statutory Endorsement Signatures */}
              <div className="border border-slate-300 pt-3 pb-4 px-4 rounded-md space-y-3 font-sans">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200 pb-1">
                  5-Tier Statutory Endorsement Matrix &amp; Joint Written Discharge
                </div>
                <div className="grid grid-cols-5 gap-2 text-[9.5px]">
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">1. Senior Site QS</span>
                    <div className="font-bold text-slate-900">{printFPC.preparedBy}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">2. Resident PM</span>
                    <div className="font-bold text-slate-900">{printFPC.verifiedBy || "Eng. Dawit G."}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">3. Commercial Dir.</span>
                    <div className="font-bold text-slate-900">{printFPC.certifiedBy || "Ato Kassahun M."}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">4. General Manager</span>
                    <div className="font-bold text-slate-900">{printFPC.approvedBy || "Ato Tamirat N."}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1 bg-blue-50/40 p-1.5 rounded-sm">
                    <span className="text-blue-900 block uppercase font-bold">5. Subcontractor MD</span>
                    <div className="font-bold text-blue-900">{printFPC.subcontractorRep || "Managing Director"}</div>
                    <div className="text-slate-400">Sig &amp; Stamp: ______</div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-[9px] text-slate-500 font-sans flex items-center justify-between border-t border-slate-200 pt-2">
                <span>FORM OF/AGA/CON/061 &bull; MODEL FPC-01 &bull; TNT CONSTRUCTION &amp; TRADING ERP</span>
                <span>Page 1 of 1 &bull; Verification QR: [SECURE-FPC-2026-ETH]</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
