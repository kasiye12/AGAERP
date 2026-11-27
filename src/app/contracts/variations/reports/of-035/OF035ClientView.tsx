"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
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
  Building2,
  Scale,
  Sparkles,
  Percent,
  ChevronRight,
  Printer,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF035VariationExcelXml,
  downloadStyledExcelFile,
  OF035VariationItem,
} from "@/lib/styledExcelExport";

export interface SerializedVariationDossier {
  id: string;
  voNumber: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  subContractorId: string;
  subcontractorName: string;
  subcontractorTrade: string;
  agreementNo: string | null;
  projectId: string;
  projectCode: string;
  projectName: string;
  projectLocation: string | null;
  title: string;
  variationType: string;
  description: string;
  boqItemRef: string | null;
  unit: string;
  quantity: number;
  unitRate: number;
  amount: number;
  eotDays: number;
  baseContractSum: number;
  previousVoSum: number;
  revisedSubcontractSum: number;
  justification: string | null;
  siteInstructionRef: string | null;
  consultantApprovalRef: string | null;
  status: string;
  effectiveDate: string;
  preparedBy: string;
  reviewedBy: string | null;
  certifiedBy: string | null;
  approvedBy: string | null;
}

export function OF035ClientView({
  variations,
  projects,
}: {
  variations: SerializedVariationDossier[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedVoId, setSelectedVoId] = useState<string>(
    variations[0]?.id || ""
  );

  // Filtered Variations
  const filteredVariations = useMemo(() => {
    return variations.filter((v) => {
      const matchProject =
        selectedProjectId === "ALL" || v.projectId === selectedProjectId;
      const matchType =
        typeFilter === "ALL" ||
        v.variationType.toUpperCase() === typeFilter.toUpperCase();
      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        v.voNumber.toLowerCase().includes(s) ||
        v.title.toLowerCase().includes(s) ||
        v.subcontractorName.toLowerCase().includes(s) ||
        v.projectName.toLowerCase().includes(s) ||
        (v.boqItemRef && v.boqItemRef.toLowerCase().includes(s));

      return matchProject && matchType && matchSearch;
    });
  }, [variations, selectedProjectId, typeFilter, searchTerm]);

  // Active Selected VO
  const activeVo = useMemo(() => {
    return (
      filteredVariations.find((v) => v.id === selectedVoId) ||
      filteredVariations[0] ||
      null
    );
  }, [filteredVariations, selectedVoId]);

  // Cumulative Metrics across all variations
  const stats = useMemo(() => {
    const totalCount = variations.length;
    const totalAmount = variations.reduce((acc, v) => acc + v.amount, 0);
    const totalEot = variations.reduce((acc, v) => acc + (v.eotDays || 0), 0);
    const approvedCount = variations.filter((v) => v.status === "APPROVED").length;

    return { totalCount, totalAmount, totalEot, approvedCount };
  }, [variations]);

  // Active VO cumulative calculation
  const activeCumulativeVoSum = useMemo(() => {
    if (!activeVo) return 0;
    return Number(activeVo.previousVoSum || 0) + Number(activeVo.amount || 0);
  }, [activeVo]);

  const activeCumulativePct = useMemo(() => {
    if (!activeVo || Number(activeVo.baseContractSum) <= 0) return 0;
    return (activeCumulativeVoSum / Number(activeVo.baseContractSum)) * 100;
  }, [activeVo, activeCumulativeVoSum]);

  // Export to Excel handler
  const handleExportExcel = () => {
    const exportItems: OF035VariationItem[] = filteredVariations.map((v) => ({
      id: v.id,
      voNumber: v.voNumber,
      formCode: v.formCode,
      docRef: v.docRef,
      issueNo: v.issueNo,
      projectName: v.projectName,
      projectCode: v.projectCode,
      projectLocation: v.projectLocation,
      subcontractorName: v.subcontractorName,
      subcontractorTrade: v.subcontractorTrade,
      agreementNo: v.agreementNo,
      title: v.title,
      variationType: v.variationType,
      description: v.description,
      boqItemRef: v.boqItemRef,
      unit: v.unit,
      quantity: v.quantity,
      unitRate: v.unitRate,
      amount: v.amount,
      eotDays: v.eotDays,
      baseContractSum: v.baseContractSum,
      previousVoSum: v.previousVoSum,
      revisedSubcontractSum: v.revisedSubcontractSum,
      justification: v.justification,
      siteInstructionRef: v.siteInstructionRef,
      consultantApprovalRef: v.consultantApprovalRef,
      status: v.status,
      effectiveDate: v.effectiveDate,
      preparedBy: v.preparedBy,
      reviewedBy: v.reviewedBy,
      certifiedBy: v.certifiedBy,
      approvedBy: v.approvedBy,
    }));

    const xml = buildOF035VariationExcelXml(exportItems, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });
    const filename = `OF035_Variation_Orders_${new Date().toISOString().split("T")[0]}`;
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
                href="/contracts/variations"
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Variations Hub
              </Link>
              <span className="text-slate-300 dark:text-slate-700">&bull;</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                FORM OF/AGA/CON/035 • ISSUE 02 / REV 02
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              Contract Variation Order (VO) &amp; Scope Change Dossier
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የኮንትራት ስራ ውል ለውጥ ትዕዛዝና ማሻሻያ ሰነድ • FIDIC 2011 Clause 13 / PPA 2011 Statutory 25% Variation Limit Monitoring &amp; Rate Analysis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (.xls)</span>
            </button>
            <PrintButton />
          </div>
        </div>

        {/* 4 KPI Scorecard Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <FileText className="w-4 h-4 text-sky-600" />
              <span>Variation Orders</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.totalCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {stats.approvedCount} fully approved &amp; ratified
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>Net Variation Value</span>
            </div>
            <div className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {stats.totalAmount.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}{" "}
              <span className="text-xs">ETB</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Net scope financial adjustments
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Extension of Time (EoT)</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
              +{stats.totalEot}{" "}
              <span className="text-xs font-normal text-slate-500">Days</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Approved schedule extensions
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Scale className="w-4 h-4 text-sky-600" />
              <span>PPA Statutory Limit</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              &le; 25.0%
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Ethiopian FPPA legal ceiling benchmark
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search VO #, project, title, subcontractor, BoQ item..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Variation Types</option>
                <option value="ADDITION">Addition</option>
                <option value="OMISSION">Omission</option>
                <option value="SUBSTITUTION">Substitution</option>
                <option value="PRICE_ESCALATION">Price Escalation</option>
                <option value="DAYWORK">Daywork</option>
              </select>
            </div>
          </div>

          {/* Quick Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 text-xs">
            <span className="text-slate-400 font-semibold uppercase text-[10px] shrink-0">
              Select VO:
            </span>
            {filteredVariations.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedVoId(v.id)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeVo?.id === v.id
                    ? "bg-sky-700 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {v.voNumber}{" "}
                <span className="text-[10px] font-sans opacity-80">
                  ({v.variationType})
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================================
          OFFICIAL FORM OF/AGA/CON/035 DOSSIER VIEW
          ========================================================================= */}
      {activeVo ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 print:border-none print:p-0 print:shadow-none">
          {/* ISO Standard 3-Column Header */}
          <div className="border-2 border-sky-900 rounded-xl overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-12 bg-sky-950 text-white divide-y md:divide-y-0 md:divide-x divide-sky-800">
              {/* Left Column: Organization & Logo */}
              <div className="md:col-span-4 p-4 flex items-center gap-3.5">
                <div className="p-1 bg-white rounded-lg shrink-0">
                  <CompanyLogo size="lg" variant="rounded" />
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base tracking-tight leading-tight">
                    {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                  </div>
                  <div className="font-bold text-xs tracking-wider text-sky-200">
                    {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                  </div>
                  <div className="text-[10px] text-sky-300 mt-1 uppercase font-semibold">
                    Commercial &amp; Contract Administration Directorate
                  </div>
                </div>
              </div>

              {/* Center Column: Official Title */}
              <div className="md:col-span-5 p-4 flex flex-col justify-center text-center">
                <span className="text-[11px] font-extrabold text-sky-300 tracking-wider uppercase">
                  Institutional Scope Change Protocol
                </span>
                <h2 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                  CONTRACT VARIATION ORDER (VO) DOSSIER
                </h2>
                <div className="text-xs text-sky-200 font-medium">
                  የኮንትራት ስራ ውል ለውጥ ትዕዛዝና ማሻሻያ ሰነድ
                </div>
                <div className="text-[10px] text-sky-400 mt-1 font-mono">
                  FIDIC Subcontract 2011 Cl. 13 • Public Procurement Authority (PPA 2011)
                </div>
              </div>

              {/* Right Column: Metadata */}
              <div className="md:col-span-3 p-3.5 flex flex-col justify-center text-xs bg-sky-900/60 font-mono space-y-1">
                <div className="flex justify-between border-b border-sky-800 pb-1">
                  <span className="text-sky-300 font-sans">Form Ref:</span>
                  <span className="font-bold text-white">OF/AGA/CON/035</span>
                </div>
                <div className="flex justify-between border-b border-sky-800 pb-1">
                  <span className="text-sky-300 font-sans">VO Number:</span>
                  <span className="font-bold text-amber-300">{activeVo.voNumber}</span>
                </div>
                <div className="flex justify-between border-b border-sky-800 pb-1">
                  <span className="text-sky-300 font-sans">Issue №:</span>
                  <span>02 (Nov 2026)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sky-300 font-sans">Effective Date:</span>
                  <span>{formatDeterministicDate(activeVo.effectiveDate)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 1: PROJECT & SUBCONTRACT PROFILE */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-sky-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>Section 1 &bull; Project &amp; Subcontract Profile (የፕሮጀክትና የንዑስ ስራ ተቋራጭ መረጃ)</span>
              <span className="font-mono text-[11px] bg-sky-950 px-2 py-0.5 rounded">
                {activeVo.variationType}
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-500 font-medium">Project Name &amp; Code:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeVo.projectName}
                </div>
                <div className="font-mono text-[11px] text-sky-600 font-semibold">
                  {activeVo.projectCode}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Subcontractor Entity:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeVo.subcontractorName}
                </div>
                <div className="text-slate-400 text-[11px]">
                  Trade: {activeVo.subcontractorTrade}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Site Instruction (SI) Ref:</span>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeVo.siteInstructionRef || "N/A"}
                </div>
                <div className="text-slate-400 text-[11px]">
                  Consultant Ref: {activeVo.consultantApprovalRef || "N/A"}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Approval Status:</span>
                <div className="mt-0.5">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {activeVo.status}
                  </span>
                </div>
              </div>

              <div className="col-span-1 md:col-span-4 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-lg p-3">
                <span className="text-sky-800 dark:text-sky-300 font-semibold">
                  Variation Scope Title:
                </span>
                <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                  {activeVo.title}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: FINANCIAL RECONCILIATION & 25% STATUTORY LIMIT VERIFICATION */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-800/40">
            <div className="bg-sky-900 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>Section 2 &bull; Financial Valuation &amp; Statutory 25% Limit Verification</span>
              <span className="font-mono text-[11px] bg-sky-950 px-2 py-0.5 rounded">
                Cumulative: {activeCumulativePct.toFixed(2)}%
              </span>
            </div>
            <div className="p-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Original Contract Sum</span>
                <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-1">
                  {activeVo.baseContractSum.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="text-[10px] text-slate-400">Baseline Agreement</div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Previous VOs Sum</span>
                <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-1">
                  {activeVo.previousVoSum.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="text-[10px] text-slate-400">Prior amendments</div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border-2 border-sky-500">
                <span className="text-sky-700 dark:text-sky-300 font-bold">This VO Valuation</span>
                <div
                  className={`font-mono font-black text-sm mt-1 ${
                    activeVo.amount >= 0 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {activeVo.amount >= 0 ? "+" : ""}
                  {activeVo.amount.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="text-[10px] text-slate-400">
                  {activeVo.amount >= 0 ? "Scope Addition" : "Scope Omission"}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Revised Subcontract Sum</span>
                <div className="font-mono font-bold text-sm text-sky-700 dark:text-sky-300 mt-1">
                  {activeVo.revisedSubcontractSum.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="text-[10px] text-slate-400">New ceiling amount</div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Extension of Time (EoT)</span>
                <div className="font-mono font-bold text-sm text-amber-600 dark:text-amber-400 mt-1">
                  {activeVo.eotDays > 0 ? `+${activeVo.eotDays} Days` : "0 Days"}
                </div>
                <div className="text-[10px] text-slate-400">Calendar time impact</div>
              </div>
            </div>

            {/* PPA 25% Statutory Limit Progress Bar */}
            <div className="px-4 pb-4">
              <div className="flex justify-between items-center text-xs font-bold mb-1">
                <span>PPA 2011 Statutory Variation Ceiling (Max 25.0%)</span>
                <span
                  className={
                    activeCumulativePct <= 25 ? "text-emerald-600" : "text-red-600"
                  }
                >
                  {activeCumulativePct.toFixed(2)}% Cumulative &bull;{" "}
                  {activeCumulativePct <= 25
                    ? "COMPLIANT WITH ETHIOPIAN PUBLIC PROCUREMENT LAW"
                    : "REQUIRES PPA FORMAL EXCEPTION RATIFICATION"}
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-2.5 rounded-full ${
                    activeCumulativePct <= 15
                      ? "bg-emerald-600"
                      : activeCumulativePct <= 25
                      ? "bg-amber-500"
                      : "bg-red-600"
                  }`}
                  style={{ width: `${Math.min(100, activeCumulativePct * 4)}%` }}
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: BOQ SPECIFICATIONS & TECHNICAL JUSTIFICATION */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-sky-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
              Section 3 &bull; BoQ Item Specifications &amp; Technical Justification (የስራው ዝርዝርና ቴክኒካል ማብራሪያ)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-sky-50 dark:bg-sky-950/60 text-sky-950 dark:text-sky-200 font-bold border-b border-sky-200 dark:border-sky-800">
                  <tr>
                    <th className="px-4 py-2.5 w-36">BoQ Item Ref</th>
                    <th className="px-4 py-2.5">Scope Description &amp; Specifications</th>
                    <th className="px-3 py-2.5 text-center w-16">UoM</th>
                    <th className="px-3 py-2.5 text-right w-24">Quantity</th>
                    <th className="px-4 py-2.5 text-right w-28">Unit Rate (ETB)</th>
                    <th className="px-4 py-2.5 text-right w-36">Total Valuation (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  <tr>
                    <td className="px-4 py-3 font-mono font-bold text-sky-700 dark:text-sky-300">
                      {activeVo.boqItemRef || "NEW BOQ ITEM"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {activeVo.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {activeVo.description}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-slate-700 dark:text-slate-300">
                      {activeVo.unit}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {Number(activeVo.quantity).toLocaleString("en-US", {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 3,
                      })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
                      {Number(activeVo.unitRate).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-black text-sky-700 dark:text-sky-300 text-sm">
                      {Number(activeVo.amount).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  {activeVo.justification && (
                    <tr className="bg-slate-50/60 dark:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-bold text-slate-600 dark:text-slate-400">
                        Contractual Basis:
                      </td>
                      <td colSpan={5} className="px-4 py-2.5 text-slate-700 dark:text-slate-300 text-[11px]">
                        {activeVo.justification}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 4: 4-TIER CONTRACTUAL APPROVAL & SIGN-OFF MATRIX */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-sky-900 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
              Section 4 &bull; 4-Tier Contractual Approval &amp; Sign-Off Matrix (የስራ አመራር ማረጋገጫና ፊርማ)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                  1. Prepared By (QS)
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeVo.preparedBy || "Site Quantity Surveyor"}</div>
                  <div><b>Role:</b> Quantity Surveyor</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Date: {formatDeterministicDate(activeVo.effectiveDate)}
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                  2. Reviewed By (Engineer)
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeVo.reviewedBy || "Resident Engineer"}</div>
                  <div><b>Role:</b> Resident Consultant Engineer</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Date: {formatDeterministicDate(activeVo.effectiveDate)}
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                  3. Certified By (Commercial)
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeVo.certifiedBy || "Commercial Director"}</div>
                  <div><b>Role:</b> Commercial &amp; Contracts Director</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Date: {formatDeterministicDate(activeVo.effectiveDate)}
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                  4. Approved By (GM)
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeVo.approvedBy || "General Manager"}</div>
                  <div><b>Role:</b> Managing Director &amp; CEO</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Status: <span className="text-emerald-600 font-bold">APPROVED &amp; RATIFIED</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="text-[11px] text-slate-400 flex flex-col sm:flex-row justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>
              Form Ref: OF/AGA/CON/035 &bull; Subcontract &amp; Prime Contract Variation Order (VO) Dossier
            </span>
            <span>
              TNT Construction &amp; Trading ERP &bull; Commercial &amp; Contracts Directorate
            </span>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No Variation Orders Found
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your project, variation type, or search filter.
          </p>
        </div>
      )}
    </div>
  );
}
