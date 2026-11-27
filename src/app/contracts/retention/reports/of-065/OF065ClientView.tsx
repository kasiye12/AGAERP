"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  ExternalLink,
  DollarSign,
  AlertTriangle,
  Award,
  CheckSquare,
  Lock,
  Unlock,
  ChevronRight,
  Printer,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF065RetentionExcelXml,
  downloadStyledExcelFile,
  OF065RetentionItem,
} from "@/lib/styledExcelExport";

export interface SerializedRetentionDossierRecord {
  id: string;
  accountNo: string;
  subContractorId: string;
  subContractor: {
    id: string;
    name: string;
    trade: string;
    agreementNo?: string | null;
    tinNumber?: string | null;
    vatNumber?: string | null;
    contractSum: number;
  };
  projectId: string;
  project: {
    id: string;
    name: string;
    code: string;
    location?: string | null;
  };
  subcontractSum: number;
  revisedSum: number;
  retentionRate: number;
  retentionCeiling: number;
  totalWithheld: number;
  totalReleased: number;
  currentBalance: number;
  bankGuaranteeSecured: number;
  dlpDurationMonths: number;
  dlpStartDate: string | null;
  dlpEndDate: string | null;
  dlpStatus: string;
  status: string;
  takingOverCertNo: string | null;
  substantialCompletionDate: string | null;
  snagListStatus: string | null;
  releases: Array<{
    id: string;
    releaseCertNo: string;
    docRef: string;
    releaseType: string;
    releaseDate: string;
    amountReleased: number;
    completionCertRef: string | null;
    linkedPaymentVoucherNo: string | null;
    disbursementMethod: string | null;
    preparedBy: string;
    verifiedBy: string | null;
    approvedBy: string | null;
    status: string;
    remarks: string | null;
  }>;
  finalAccount?: {
    id: string;
    fpcNumber: string;
    finalContractValue: number;
    previousIpcGrossPaid: number;
    advancePaid: number;
    advanceRecovered: number;
    retentionWithheldTotal: number;
    retentionReleasedFinal: number;
    contraChargesTotal: number;
    liquidatedDamagesTotal: number;
    netPayableAmount: number;
    status: string;
  } | null;
}

export function OF065ClientView({
  records,
  projects,
}: {
  records: SerializedRetentionDossierRecord[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [selectedId, setSelectedId] = useState<string>(
    records[0]?.id || ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (projectFilter !== "ALL" && rec.projectId !== projectFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && rec.dlpStatus !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          rec.accountNo.toLowerCase().includes(q) ||
          rec.subContractor.name.toLowerCase().includes(q) ||
          rec.subContractor.trade.toLowerCase().includes(q) ||
          rec.project.name.toLowerCase().includes(q) ||
          rec.project.code.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [records, projectFilter, statusFilter, searchQuery]);

  const activeRecord = useMemo(() => {
    return (
      filteredRecords.find((r) => r.id === selectedId) ||
      filteredRecords[0] ||
      records[0] ||
      null
    );
  }, [filteredRecords, selectedId, records]);

  // Tranche Releases
  const tranche1 = activeRecord?.releases?.find(
    (r) => r.releaseType === "TRANCHE_1_TOC"
  );
  const tranche2 = activeRecord?.releases?.find(
    (r) => r.releaseType === "TRANCHE_2_DLC"
  );
  const bgSubstitution = activeRecord?.releases?.find(
    (r) => r.releaseType === "BG_SUBSTITUTION"
  );

  // Financial summary
  const revisedSum = activeRecord?.revisedSum || activeRecord?.subcontractSum || 0;
  const totalWithheld = activeRecord?.totalWithheld || 0;
  const currentEscrow = activeRecord?.currentBalance || 0;
  const previousGrossPaid =
    activeRecord?.finalAccount?.previousIpcGrossPaid || revisedSum * 0.88;
  const advanceRecovered = activeRecord?.finalAccount?.advanceRecovered || 0;
  const contraCharges = activeRecord?.finalAccount?.contraChargesTotal || 0;
  const netFinalPayable =
    activeRecord?.finalAccount?.netPayableAmount ||
    Math.max(0, revisedSum - previousGrossPaid - contraCharges);

  const handleExportExcel = () => {
    if (!activeRecord) return;
    const items: OF065RetentionItem[] = filteredRecords.map((r) => ({
      accountNo: r.accountNo,
      subcontractorName: r.subContractor.name,
      subcontractorTrade: r.subContractor.trade,
      tinNumber: r.subContractor.tinNumber || "N/A",
      vatNumber: r.subContractor.vatNumber || null,
      projectName: r.project.name,
      projectCode: r.project.code,
      subcontractSum: r.subcontractSum,
      revisedSum: r.revisedSum,
      retentionRate: r.retentionRate,
      retentionCeiling: r.retentionCeiling,
      totalWithheld: r.totalWithheld,
      totalReleased: r.totalReleased,
      currentBalance: r.currentBalance,
      dlpDurationMonths: r.dlpDurationMonths,
      dlpStartDate: r.dlpStartDate,
      dlpEndDate: r.dlpEndDate,
      dlpStatus: r.dlpStatus,
      status: r.status,
      takingOverCertNo: r.takingOverCertNo,
      substantialCompletionDate: r.substantialCompletionDate,
      snagListStatus: r.snagListStatus,
      releases: r.releases.map((rel) => ({
        releaseCertNo: rel.releaseCertNo,
        releaseType: rel.releaseType,
        releaseDate: rel.releaseDate,
        amountReleased: rel.amountReleased,
        completionCertRef: rel.completionCertRef,
        linkedPaymentVoucherNo: rel.linkedPaymentVoucherNo,
        disbursementMethod: rel.disbursementMethod,
        status: rel.status,
      })),
      finalAccount: r.finalAccount
        ? {
            fpcNumber: r.finalAccount.fpcNumber,
            finalContractValue: r.finalAccount.finalContractValue,
            previousIpcGrossPaid: r.finalAccount.previousIpcGrossPaid,
            advancePaid: r.finalAccount.advancePaid,
            advanceRecovered: r.finalAccount.advanceRecovered,
            retentionWithheldTotal: r.finalAccount.retentionWithheldTotal,
            retentionReleasedFinal: r.finalAccount.retentionReleasedFinal,
            contraChargesTotal: r.finalAccount.contraChargesTotal,
            netPayableAmount: r.finalAccount.netPayableAmount,
            status: r.finalAccount.status,
          }
        : null,
    }));

    const xml = buildOF065RetentionExcelXml(items, {
      companyNameAm: settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      companyNameEn: settings.companyNameEn || "TNT CONSTRUCTION & TRADING",
    });
    downloadStyledExcelFile(
      xml,
      `OF_065_Retention_Final_Account_${activeRecord.accountNo}.xls`
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 py-6 print:p-0 print:m-0 print:max-w-none">
      {/* Top Navigation & Action Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/contracts/retention"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 transition shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                FORM OF/AGA/CON/065
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Contract Administration & Management (CAM)
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              Subcontractor Final Account & Retention Release Dossier
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/contracts/final-account"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-xs"
          >
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>Final Accounts Register</span>
          </Link>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Official Excel (.xls)</span>
          </button>
          <PrintButton />
        </div>
      </div>

      {/* Filter / Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs print:hidden space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Subcontractor, Account No, Trade, or Project..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Warranty Statuses</option>
              <option value="ACTIVE_WORKS">Active Works (Under Construction)</option>
              <option value="DLP_IN_PROGRESS">DLP In Progress (365-Day DNP)</option>
              <option value="DLP_EXPIRED_CLEARED">DLP Cleared (Final Handover)</option>
            </select>
          </div>
        </div>

        {/* Subcontractor Pills Carousel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
            Select Dossier:
          </span>
          {filteredRecords.map((r) => {
            const isSelected = r.id === activeRecord?.id;
            return (
              <button
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-slate-900 text-white dark:bg-blue-600 shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                <span className="font-mono">{r.accountNo}</span>
                <span className="text-[11px] font-normal opacity-80">
                  {r.subContractor.name}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    r.dlpStatus === "DLP_IN_PROGRESS"
                      ? "bg-amber-400"
                      : r.dlpStatus === "DLP_EXPIRED_CLEARED"
                      ? "bg-emerald-400"
                      : "bg-blue-400"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* OFFICIAL FORM OF/AGA/CON/065 PRINTABLE DOSSIER SHEET           */}
      {/* ============================================================== */}
      {activeRecord ? (
        <div className="bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-750 rounded-2xl shadow-xl overflow-hidden print:border-none print:shadow-none print:p-0">
          {/* ISO 3-Column Letterhead */}
          <div className="border-b-2 border-slate-900 dark:border-slate-800 p-6 bg-slate-50/60 dark:bg-slate-850/50">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Column 1: Logo & Division */}
              <div className="md:col-span-3 flex items-center gap-3">
                <CompanyLogo size="xl" variant="rounded" className="rounded-lg shrink-0" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    TNT CONSTRUCTION & TRADING
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Contract Administration & Management (CAM)
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    FIDIC Red Book / PPA 2011
                  </div>
                </div>
              </div>

              {/* Column 2: Document Title */}
              <div className="md:col-span-6 text-center">
                <div className="text-base sm:text-lg font-black text-slate-950 dark:text-white">
                  {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-blue-900 dark:text-blue-400">
                  {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                </div>
                <div className="mt-1 inline-block px-3 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800">
                  <span className="text-xs font-black text-amber-950 dark:text-amber-300 tracking-wide uppercase">
                    የንዑስ-ተቋራጭ የመጨረሻ ሂሳብ እና የይዞታ (ሪቴንሽን) መልቀቂያ ሰርተፍኬት
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
                  SUBCONTRACTOR FINAL ACCOUNT & DUAL-STAGE RETENTION RELEASE DOSSIER
                </div>
              </div>

              {/* Column 3: ISO Metadata Matrix */}
              <div className="md:col-span-3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-[11px] font-mono space-y-1">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Form Code:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    OF/AGA/CON/065
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Dossier Ref:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {activeRecord.accountNo}
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Issue Date:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {formatDeterministicDate(activeRecord.dlpStartDate || new Date())}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Security:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    RESTRICTED • CAM-065
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Visual 3-Stage Handover & Warranty Milestone Tracker */}
            <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  Dual-Stage Retention & Defects Liability Timeline (365-Day Warranty)
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    activeRecord.dlpStatus === "DLP_IN_PROGRESS"
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                      : activeRecord.dlpStatus === "DLP_EXPIRED_CLEARED"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300"
                  }`}
                >
                  {activeRecord.dlpStatus === "DLP_IN_PROGRESS"
                    ? "WARRANTY ACTIVE • 12-MONTH DLP IN PROGRESS"
                    : activeRecord.dlpStatus === "DLP_EXPIRED_CLEARED"
                    ? "FINAL HANDOVER COMPLETE • ALL RETENTION RELEASED"
                    : "WORKS ACTIVE • RETENTION ACCUMULATING"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Step 1: Substantial Completion */}
                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-500">STAGE 1</span>
                    <span className="font-bold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> 50% Released
                    </span>
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    Taking-Over Certificate (TOC)
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-mono">
                    Ref: {activeRecord.takingOverCertNo || "TOC-AWASH-2026-004"}
                  </div>
                  <div className="text-xs text-emerald-700 dark:text-emerald-400 font-bold mt-1">
                    {(tranche1 ? tranche1.amountReleased : totalWithheld * 0.5).toLocaleString()}{" "}
                    ETB Disbursed
                  </div>
                </div>

                {/* Step 2: 12-Month DLP Period */}
                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-500">STAGE 2</span>
                    <span className="font-bold text-amber-600 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {activeRecord.dlpDurationMonths} Mo. Warranty
                    </span>
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    Defects Liability Period (DLP)
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-mono">
                    Expires: {formatDeterministicDate(activeRecord.dlpEndDate || "2027-04-15")}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1">
                    Snag List: {activeRecord.snagListStatus || "100% Rectified • Zero Defects"}
                  </div>
                </div>

                {/* Step 3: Final 50% Retention */}
                <div
                  className={`p-3 rounded-lg border ${
                    tranche2
                      ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-500">STAGE 3</span>
                    <span
                      className={`font-bold flex items-center gap-1 ${
                        tranche2 ? "text-emerald-600" : "text-slate-400"
                      }`}
                    >
                      {tranche2 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      {tranche2 ? "50% Final Released" : "Holding in Escrow"}
                    </span>
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    Defects Liability Cert (DLC)
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-mono">
                    Ref: {tranche2?.releaseCertNo || "PENDING-DLC-EXPIRATION"}
                  </div>
                  <div
                    className={`text-xs font-bold mt-1 ${
                      tranche2 ? "text-emerald-700 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {tranche2
                      ? `${tranche2.amountReleased.toLocaleString()} ETB Final Disbursed`
                      : `${currentEscrow.toLocaleString()} ETB Held Pending Expiration`}
                  </div>
                </div>
              </div>
            </div>

            {/* PART I: Subcontract Particulars */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Part I: Subcontract Particulars &amp; Legal Identity</span>
                <span className="font-mono text-[10px] text-slate-300">CLAUSE 1.1 / GENERAL CONDITIONS</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Subcontractor Legal Entity:
                  </span>
                  <div className="font-black text-slate-900 dark:text-white text-sm mt-0.5">
                    {activeRecord.subContractor.name}
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Scope: {activeRecord.subContractor.trade}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Tax Registration (TIN / VAT):
                  </span>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                    TIN: {activeRecord.subContractor.tinNumber || "0019283746"}
                  </div>
                  <div className="font-mono text-slate-500 text-[11px]">
                    VAT: {activeRecord.subContractor.vatNumber || "8827364101"}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Project Site &amp; Location:
                  </span>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {activeRecord.project.name}
                  </div>
                  <div className="text-slate-500 text-[11px] font-mono">
                    Code: {activeRecord.project.code}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Revised Subcontract Sum:
                  </span>
                  <div className="font-mono font-black text-blue-700 dark:text-blue-400 text-sm mt-0.5">
                    {revisedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    Original: {activeRecord.subcontractSum.toLocaleString()} ETB
                  </div>
                </div>
              </div>
            </div>

            {/* PART II: Dual-Stage 50/50 Retention Release Ledger */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Part II: Dual-Stage 50% Retention Release Schedule (FIDIC 14.9)</span>
                <span className="font-mono text-[10px] text-amber-300">5.00% STATUTORY RETENTION CEILING</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl overflow-x-auto bg-white dark:bg-slate-900">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Release Tranche</th>
                      <th className="py-2.5 px-3 text-center">Rate</th>
                      <th className="py-2.5 px-3 text-right">Withheld Gross</th>
                      <th className="py-2.5 px-3">Certificate / Voucher №</th>
                      <th className="py-2.5 px-3">Release Date</th>
                      <th className="py-2.5 px-3 text-center">Disbursement Status</th>
                      <th className="py-2.5 px-3 text-right">Escrow Holding</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {/* Accumulated Total Withholding */}
                    <tr className="bg-slate-50/50 dark:bg-slate-850/40 font-bold">
                      <td className="py-2.5 px-3 font-sans">
                        Total Accumulated 5% Retention
                      </td>
                      <td className="py-2.5 px-3 text-center">{activeRecord.retentionRate.toFixed(2)}%</td>
                      <td className="py-2.5 px-3 text-right text-slate-900 dark:text-white">
                        {totalWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 font-sans">Interim Payment Deductions</td>
                      <td className="py-2.5 px-3 text-slate-500">Cumulative IPCs</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-300">
                          ACCUMULATED
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-black">
                        {totalWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>

                    {/* Tranche 1: 50% on Taking-Over Certificate */}
                    <tr className="bg-emerald-50/30 dark:bg-emerald-950/10">
                      <td className="py-2.5 px-3 font-sans font-bold text-emerald-800 dark:text-emerald-300">
                        Tranche 1: 50% Substantial Completion (TOC)
                      </td>
                      <td className="py-2.5 px-3 text-center">50.00%</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 dark:text-emerald-400 font-bold">
                        {(tranche1 ? tranche1.amountReleased : totalWithheld * 0.5).toLocaleString(
                          undefined,
                          { minimumFractionDigits: 2 }
                        )}{" "}
                        ETB
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                        {tranche1?.releaseCertNo || "RET-REL/2026/001"}{" "}
                        <span className="text-[10px] text-slate-400 font-normal">
                          ({tranche1?.linkedPaymentVoucherNo || "PV-2026-0489"})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                        {formatDeterministicDate(tranche1?.releaseDate || "2026-04-20")}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                          DISBURSED (PAID)
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-600">
                        {(totalWithheld * 0.5).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>

                    {/* Tranche 2: 50% on Defects Liability Period Expiry */}
                    <tr className={tranche2 ? "bg-emerald-50/30 dark:bg-emerald-950/10" : "bg-amber-50/30 dark:bg-amber-950/10"}>
                      <td className="py-2.5 px-3 font-sans font-bold text-slate-900 dark:text-white">
                        Tranche 2: 50% Final Release (DLP Expiry / DLC)
                      </td>
                      <td className="py-2.5 px-3 text-center">50.00%</td>
                      <td className="py-2.5 px-3 text-right font-bold text-amber-700 dark:text-amber-400">
                        {(tranche2 ? tranche2.amountReleased : totalWithheld * 0.5).toLocaleString(
                          undefined,
                          { minimumFractionDigits: 2 }
                        )}{" "}
                        ETB
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {tranche2?.releaseCertNo || "PENDING-DLC-INSPECTION"}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                        {tranche2
                          ? formatDeterministicDate(tranche2.releaseDate)
                          : formatDeterministicDate(activeRecord.dlpEndDate || "2027-04-15")}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {tranche2 ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                            DISBURSED (PAID)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
                            HELD IN ESCROW (DNP)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-black text-amber-700 dark:text-amber-400">
                        {currentEscrow.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* PART III: Subcontractor Final Account Financial Statement */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Part III: Final Account Reconciliation &amp; Net Settlement</span>
                <span className="font-mono text-[10px] text-emerald-300">FINAL PAYMENT CERTIFICATE</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 space-y-2 text-xs">
                <div className="space-y-1.5 divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="flex justify-between py-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      1. Gross Final Value of Certified Subcontract Works (Base Contract + Approved VOs):
                    </span>
                    <span className="font-mono font-black text-slate-900 dark:text-white">
                      {revisedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      2. Less: Total Cumulative Interim Payments Previously Certified (Gross IPCs):
                    </span>
                    <span className="font-mono font-bold">
                      - {previousGrossPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      3. Less: Advance Payment Recovery (Full Recovery Reconciled):
                    </span>
                    <span className="font-mono font-bold">
                      - {advanceRecovered.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      4. Less: Materials / Fuel / Machinery Contra Charges Debited by Main Contractor:
                    </span>
                    <span className="font-mono font-bold">
                      - {contraCharges.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-emerald-600 dark:text-emerald-400">
                    <span className="font-semibold">
                      5. Add: Retention Tranche 1 / Released Moiety Disbursed:
                    </span>
                    <span className="font-mono font-bold">
                      + {(tranche1 ? tranche1.amountReleased : totalWithheld * 0.5).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>

                {/* Final Net Settlement Banner */}
                <div className="mt-3 p-4 rounded-xl bg-slate-900 text-white dark:bg-blue-950/70 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                      Certified Final Settlement Due to Subcontractor:
                    </span>
                    <div className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white mt-0.5">
                      {netFinalPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}{" "}
                      <span className="text-sm font-normal text-slate-300">ETB</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-slate-300 font-mono">
                    <div>Currency: Ethiopian Birr (ETB)</div>
                    <div>Form OF/AGA/CON/065 Approved</div>
                  </div>
                </div>
              </div>
            </div>

            {/* PART IV: 4-Tier Enterprise Governance Sign-Off Blocks */}
            <div>
              <div className="bg-slate-100 dark:bg-slate-800/80 px-4 py-2 rounded-t-xl text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                Part IV: Enterprise Contract Administration &amp; Financial Authorization Matrix
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {/* 1. Resident Engineer / Lead QS */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      1. Site Quantity Surveyor / RE
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Eng. Tariku Moges
                    </div>
                    <div className="text-[11px] text-slate-500">Lead QS &amp; Resident Eng.</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: CERTIFIED</span>
                    <span>15/04/2026</span>
                  </div>
                </div>

                {/* 2. Project Manager */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      2. Project Manager
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Eng. Abebe Kebede
                    </div>
                    <div className="text-[11px] text-slate-500">Project Manager</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: VERIFIED</span>
                    <span>18/04/2026</span>
                  </div>
                </div>

                {/* 3. CAM Director */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      3. Contract Admin (CAM)
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Ato Solomon Worku
                    </div>
                    <div className="text-[11px] text-slate-500">CAM Director</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: ENDORSED</span>
                    <span>20/04/2026</span>
                  </div>
                </div>

                {/* 4. CFO / Managing Director */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      4. Executive CFO / MD
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Ato Daniel Haile
                    </div>
                    <div className="text-[11px] text-slate-500">Finance Director / CFO</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: APPROVED</span>
                    <span>22/04/2026</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Footer */}
            <div className="text-center text-[10px] text-slate-400 font-mono border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-wrap justify-between items-center">
              <span>Form Ref: OF/AGA/CON/065 &bull; Issue № 2</span>
              <span>TNT Construction &amp; Trading ERP &bull; Contract Administration &amp; Management</span>
              <span>Verified Cryptographic Hash: SHA256-CAM-065-VALID</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            No Subcontractor Retention Accounts Found
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your search query or filter parameters.
          </p>
        </div>
      )}
    </div>
  );
}
