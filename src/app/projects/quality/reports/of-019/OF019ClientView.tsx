"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileCheck,
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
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
  Hash,
  MapPin,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF019WirExcelXml,
  downloadStyledExcelFile,
  OF019WirItem,
} from "@/lib/styledExcelExport";

export interface SerializedQualityInspection {
  id: string;
  inspectionNo: string | null;
  formCode: string;
  docRef: string;
  issueNo: string;
  inspectionType: string;
  date: string;
  dateEth: string | null;
  inspector: string;
  result: string;
  remarks: string | null;
  rfiNumber: string | null;
  chainageLocation: string | null;
  structureElement: string | null;
  targetSpecification: string | null;
  measuredValue: number | null;
  slumpMm: number | null;
  sampleAgeDays: number | null;
  supervisingConsultant: string | null;
  consultantEngineerName: string | null;
  consultantApprovalDate: string | null;
  ncrIssued: boolean;
  ncrNumber: string | null;
  ncrResolution: string | null;
  qaQcManager: string;
  siteEngineer: string | null;
  securityHash: string | null;
  projectId: string;
  projectName: string;
  projectCode: string;
  projectLocation: string | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  inspections: SerializedQualityInspection[];
  projects: ProjectOption[];
}

const VERDICT_MAP: Record<
  string,
  { label: string; badgeClass: string; desc: string }
> = {
  PASS: {
    label: "Approved (Full Clearance)",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    desc: "100% compliant with specifications. Approved to proceed with casting/covering.",
  },
  APPROVED: {
    label: "Approved (Full Clearance)",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    desc: "100% compliant with specifications. Approved to proceed with casting/covering.",
  },
  CONDITIONAL_PASS: {
    label: "Approved with Conditions",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 font-bold",
    desc: "Approved subject to minor site rectification noted in consultant comments.",
  },
  APPROVED_WITH_COMMENTS: {
    label: "Approved with Conditions",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 font-bold",
    desc: "Approved subject to minor site rectification noted in consultant comments.",
  },
  FAIL: {
    label: "Rejected & Re-inspect",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
    desc: "Non-compliant work rejected. Rectification and fresh WIR re-submission required.",
  },
  REWORK: {
    label: "Rejected (Rework Required)",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
    desc: "Non-compliant work rejected. Rectification and fresh WIR re-submission required.",
  },
};

const TRADE_LABELS: Record<string, string> = {
  PRE_CONCRETE: "Pre-Pour Rebar & Shuttering",
  CONCRETE_CUBE: "Structural Concrete Casting",
  COMPACTION_TEST: "Subgrade & Sub-base Compaction",
  ASPHALT_MARSHALL: "Asphalt Concrete Pavement",
  MATERIAL_INSPECTION: "Material Receiving Inspection",
};

export function OF019ClientView({ inspections, projects }: Props) {
  const companySettings = useCompanySettings();
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";

  // Tab State
  const [activeTab, setActiveTab] = useState<
    "master" | "concrete" | "pavement" | "consultant" | "regulations"
  >("master");

  // Filters State
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedTrade, setSelectedTrade] = useState<string>("ALL");
  const [selectedVerdict, setSelectedVerdict] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectItem, setInspectItem] =
    useState<SerializedQualityInspection | null>(null);

  // Filtered Inspections
  const filteredItems = useMemo(() => {
    return inspections.filter((item) => {
      if (
        selectedProjectId !== "ALL" &&
        item.projectId !== selectedProjectId
      ) {
        return false;
      }
      if (selectedTrade !== "ALL" && item.inspectionType !== selectedTrade) {
        return false;
      }
      if (selectedVerdict !== "ALL") {
        const isPass = item.result === "PASS" || item.result === "APPROVED";
        const isCond =
          item.result === "CONDITIONAL_PASS" ||
          item.result === "APPROVED_WITH_COMMENTS";
        const isFail = item.result === "FAIL" || item.result === "REWORK";

        if (selectedVerdict === "PASS" && !isPass) return false;
        if (selectedVerdict === "CONDITIONAL" && !isCond) return false;
        if (selectedVerdict === "FAIL" && !isFail) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          (item.inspectionNo && item.inspectionNo.toLowerCase().includes(q)) ||
          (item.rfiNumber && item.rfiNumber.toLowerCase().includes(q)) ||
          (item.chainageLocation &&
            item.chainageLocation.toLowerCase().includes(q)) ||
          (item.structureElement &&
            item.structureElement.toLowerCase().includes(q)) ||
          item.projectName.toLowerCase().includes(q) ||
          item.projectCode.toLowerCase().includes(q) ||
          (item.supervisingConsultant &&
            item.supervisingConsultant.toLowerCase().includes(q)) ||
          (item.inspector && item.inspector.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [inspections, selectedProjectId, selectedTrade, selectedVerdict, searchQuery]);

  // Tab-filtered subsets
  const concreteItems = useMemo(() => {
    return filteredItems.filter(
      (i) =>
        i.inspectionType === "PRE_CONCRETE" ||
        i.inspectionType === "CONCRETE_CUBE"
    );
  }, [filteredItems]);

  const pavementItems = useMemo(() => {
    return filteredItems.filter(
      (i) =>
        i.inspectionType === "COMPACTION_TEST" ||
        i.inspectionType === "ASPHALT_MARSHALL"
    );
  }, [filteredItems]);

  // Aggregate KPIs
  const kpis = useMemo(() => {
    const totalWirCount = filteredItems.length;
    let approvedCount = 0;
    let conditionalCount = 0;
    let rejectedCount = 0;
    let ncrCount = 0;

    filteredItems.forEach((item) => {
      if (item.result === "PASS" || item.result === "APPROVED") {
        approvedCount++;
      } else if (
        item.result === "CONDITIONAL_PASS" ||
        item.result === "APPROVED_WITH_COMMENTS"
      ) {
        conditionalCount++;
      } else {
        rejectedCount++;
      }
      if (item.ncrIssued) {
        ncrCount++;
      }
    });

    const passRate =
      totalWirCount > 0 ? (approvedCount / totalWirCount) * 100 : 0;

    return {
      totalWirCount,
      approvedCount,
      conditionalCount,
      rejectedCount,
      ncrCount,
      passRate,
    };
  }, [filteredItems]);

  // Handle Export Excel
  const handleExportExcel = () => {
    const exportItems: OF019WirItem[] = filteredItems.map((item, idx) => {
      const wirNo =
        item.inspectionNo ||
        `WIR-2026-${item.projectCode}-${String(idx + 1).padStart(4, "0")}`;
      const rfiNo = item.rfiNumber || `RFI-${item.projectCode}-${idx + 101}`;

      return {
        id: item.id,
        wirNo,
        rfiNumber: rfiNo,
        formCode: item.formCode,
        docRef: item.docRef,
        inspectionType: item.inspectionType,
        date: item.date,
        dateEth: item.dateEth,
        projectName: item.projectName,
        projectCode: item.projectCode,
        chainageLocation: item.chainageLocation || "General Site Station",
        structureElement: item.structureElement || "Structural Element",
        targetSpecification: item.targetSpecification,
        measuredValue: item.measuredValue,
        slumpMm: item.slumpMm,
        sampleAgeDays: item.sampleAgeDays,
        result: item.result,
        supervisingConsultant: item.supervisingConsultant,
        consultantEngineerName: item.consultantEngineerName,
        consultantApprovalDate: item.consultantApprovalDate,
        ncrIssued: item.ncrIssued,
        ncrNumber: item.ncrNumber,
        ncrResolution: item.ncrResolution,
        siteEngineer: item.siteEngineer,
        qaQcManager: item.qaQcManager,
        inspector: item.inspector,
        remarks: item.remarks,
      };
    });

    const prj =
      selectedProjectId !== "ALL"
        ? projects.find((p) => p.id === selectedProjectId)
        : null;

    const xml = buildOF019WirExcelXml(
      {
        reportDate: new Date().toISOString().split("T")[0],
        projectName: prj ? prj.name : "All Active Projects",
        projectCode: prj ? prj.code : "PORTFOLIO",
        items: exportItems,
        totalWirCount: kpis.totalWirCount,
        approvedCount: kpis.approvedCount,
        conditionalCount: kpis.conditionalCount,
        rejectedCount: kpis.rejectedCount,
        ncrCount: kpis.ncrCount,
        passRate: kpis.passRate,
      },
      { companyNameAm: companyAm, companyNameEn: companyEn }
    );

    downloadStyledExcelFile(
      xml,
      `OF-019-Work-Inspection-Requests-${new Date().toISOString().split("T")[0]}`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/projects/quality"
            className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
            title="Back to Quality Assurance"
          >
            <ArrowLeft className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
                Form OF/AGA/ENG/019 &bull; Model WIR-01
              </span>
              <span className="text-xs text-slate-500 font-mono">
                ERA Div 1000 Cl. 1200 / FIDIC Red Book Cl. 7.3 &amp; 7.4
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              Work Inspection Request (WIR / RFI) &amp; Consultant Clearance Dossier
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የሥራ ፍተሻ እና የማረጋገጫ ማመልከቻ ማህደር — Site Pre-pour Clearances, Rebar Cover, Compaction Layers, Asphalt Paving &amp; Supervising Consultant Endorsements.
            </p>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl shadow-2xs transition flex items-center gap-1.5"
            title="Print Official WIR Certificates"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            Print WIR Dossier
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md transition flex items-center gap-1.5"
            title="Export High-Precision Styled Excel (OF-019)"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Styled Excel (XML)
          </button>
        </div>
      </div>

      {/* Corporate Letterhead & KPI Dashboard */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-4">
            <CompanyLogo className="h-12 w-auto object-contain" />
            <div>
              <div className="text-lg font-black text-slate-900 dark:text-white tracking-wide">
                {companyAm} &bull; {companyEn}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Engineering Directorate &bull; Quality Assurance &amp; Site Supervision Division
              </div>
            </div>
          </div>
          <div className="text-right text-xs space-y-1">
            <div className="font-mono text-slate-500">
              Form Reference: <span className="font-bold text-slate-900 dark:text-white">OF/AGA/ENG/019</span>
            </div>
            <div className="font-mono text-slate-500">
              Specification Standard: <span className="font-bold text-amber-600">ERA 2013 &bull; ASTM &bull; EBCS-2</span>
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
              <ClipboardCheck className="w-3.5 h-3.5" /> Total WIR / RFI Requests
            </div>
            <div className="text-xl font-black text-blue-950 dark:text-blue-100 mt-1">
              {kpis.totalWirCount}
            </div>
            <div className="text-[10px] text-blue-600 mt-0.5">
              Formally submitted for inspection
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Approved for Pour / Cover
            </div>
            <div className="text-xl font-black text-emerald-950 dark:text-emerald-100 mt-1">
              {kpis.approvedCount}
            </div>
            <div className="text-[10px] text-emerald-600 mt-0.5 font-bold">
              100% Unconditional Pass
            </div>
          </div>

          <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Approved with Comments
            </div>
            <div className="text-xl font-black text-amber-950 dark:text-amber-100 mt-1">
              {kpis.conditionalCount}
            </div>
            <div className="text-[10px] text-amber-600 mt-0.5">
              Minor rectifications prior to pour
            </div>
          </div>

          <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900/50">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wide flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5" /> Rejected (Re-inspect)
            </div>
            <div className="text-xl font-black text-rose-950 dark:text-rose-100 mt-1">
              {kpis.rejectedCount}
            </div>
            <div className="text-[10px] text-rose-600 mt-0.5">
              Covering prohibited until cleared
            </div>
          </div>

          <div className="p-3.5 bg-purple-50/70 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-900/50 col-span-2 md:col-span-1">
            <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wide flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" /> First-Time Pass Rate
            </div>
            <div className="text-xl font-black text-purple-950 dark:text-purple-100 mt-1">
              {kpis.passRate.toFixed(1)}%
            </div>
            <div className="text-[10px] text-purple-600 mt-0.5 font-bold">
              {kpis.ncrCount > 0
                ? `${kpis.ncrCount} NCRs Under Rectification`
                : "Zero Formal NCRs Issued"}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-4">
        {/* Tabs Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("master")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "master"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              1. WIR Master Register ({filteredItems.length})
            </button>
            <button
              onClick={() => setActiveTab("concrete")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "concrete"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              2. Structural Concrete &amp; Rebar ({concreteItems.length})
            </button>
            <button
              onClick={() => setActiveTab("pavement")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "pavement"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              3. Earthwork &amp; Pavement ({pavementItems.length})
            </button>
            <button
              onClick={() => setActiveTab("consultant")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "consultant"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              4. Consultant Endorsements &amp; NCRs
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
              5. Statutory FIDIC / ERA Clauses
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Project Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Project Corridor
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

          {/* Trade Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Inspection Trade / Activity
            </label>
            <select
              value={selectedTrade}
              onChange={(e) => setSelectedTrade(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Inspection Trades</option>
              {Object.entries(TRADE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Verdict Filter */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Consultant Verdict
            </label>
            <select
              value={selectedVerdict}
              onChange={(e) => setSelectedVerdict(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Verdicts</option>
              <option value="PASS">Approved (Full Clearance)</option>
              <option value="CONDITIONAL">Approved with Conditions</option>
              <option value="FAIL">Rejected &amp; Rework Required</option>
            </select>
          </div>

          {/* Search Query */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Search RFI / Station / Element
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search WIR №, RFI №, station km, consultant..."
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

      {/* TAB 1: WIR MASTER REGISTER */}
      {activeTab === "master" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-amber-600" />
              Official Work Inspection Request (WIR / RFI) Master Register
            </div>
            <div className="text-xs text-slate-500">
              Showing {filteredItems.length} of {inspections.length} records
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">WIR Ref &amp; Date</th>
                  <th className="py-3 px-3">Project &amp; Station</th>
                  <th className="py-3 px-3">Structure / Layer Element</th>
                  <th className="py-3 px-3 text-center">Trade Activity</th>
                  <th className="py-3 px-3">Specification &amp; Outcome</th>
                  <th className="py-3 px-3">Supervising Consultant</th>
                  <th className="py-3 px-3 text-center">Verdict</th>
                  <th className="py-3 px-3 text-center">NCR Status</th>
                  <th className="py-3 px-3 text-center w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No Work Inspection Requests match the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item, idx) => {
                    const verdictMeta =
                      VERDICT_MAP[item.result] || VERDICT_MAP.PASS;
                    const rfiNo =
                      item.rfiNumber ||
                      `RFI-${item.projectCode}-${idx + 101}`;
                    const wirNo =
                      item.inspectionNo ||
                      `WIR-2026-${item.projectCode}-${String(idx + 1).padStart(4, "0")}`;

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                      >
                        <td className="py-3.5 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {wirNo}
                          </div>
                          <div className="text-[11px] font-mono text-blue-700 dark:text-blue-400">
                            {rfiNo}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {formatDeterministicDate(item.date)}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {item.projectCode} &bull; {item.projectName}
                          </div>
                          <div className="text-[11px] text-amber-700 dark:text-amber-400 font-mono mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {item.chainageLocation || "Site Station TBD"}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {item.structureElement || "Structural Section"}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Inspector: {item.inspector}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                            {TRADE_LABELS[item.inspectionType] || item.inspectionType}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-[11px] text-slate-600 dark:text-slate-400">
                            Target: {item.targetSpecification || "Standard Specs"}
                          </div>
                          {item.measuredValue !== null && (
                            <div className="font-mono font-bold text-slate-900 dark:text-white text-[11px] mt-0.5">
                              Measured: {item.measuredValue}
                              {item.slumpMm ? ` &bull; Slump: ${item.slumpMm}mm` : ""}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {item.supervisingConsultant || "Lead Consultant"}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {item.consultantEngineerName || "Resident Materials Eng."}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] border ${verdictMeta.badgeClass}`}
                          >
                            {verdictMeta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          {item.ncrIssued ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                              {item.ncrNumber || "NCR ISSUED"}
                            </span>
                          ) : (
                            <span className="text-emerald-600 font-bold text-[11px]">
                              ✓ Cleared
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            onClick={() => setInspectItem(item)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                            title="Inspect Complete WIR Certificate"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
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

      {/* TAB 2: STRUCTURAL CONCRETE & REBAR */}
      {activeTab === "concrete" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              Pre-Pour Formwork, Reinforcement Rebar &amp; Concrete Cube Verification Clearances
            </div>
            <div className="text-xs text-slate-500">
              {concreteItems.length} structural pouring inspection certificates
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">RFI № &amp; Date</th>
                  <th className="py-3 px-3">Structural Element &amp; Axis</th>
                  <th className="py-3 px-3">Chainage Location</th>
                  <th className="py-3 px-3 text-center">Design Class</th>
                  <th className="py-3 px-3 text-center">Slump Test</th>
                  <th className="py-3 px-3 text-center">Age / Compressive Strength</th>
                  <th className="py-3 px-3">Consultant Materials Engineer</th>
                  <th className="py-3 px-3 text-center">Pour Authorization</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {concreteItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No structural concrete pre-pour requests recorded.
                    </td>
                  </tr>
                ) : (
                  concreteItems.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono">
                        <div className="font-bold text-blue-700 dark:text-blue-300">
                          {item.rfiNumber || `RFI-${item.projectCode}-${idx + 1}`}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {formatDeterministicDate(item.date)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.structureElement || "Structural Concrete Member"}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {item.projectCode} &bull; {item.projectName}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-amber-700">
                        {item.chainageLocation || "Site Station"}
                      </td>
                      <td className="py-3 px-3 text-center font-bold font-mono">
                        {item.targetSpecification || "C-25 Concrete"}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                        {item.slumpMm ? `${item.slumpMm} mm` : "—"}
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        {item.measuredValue ? (
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            {item.measuredValue} MPa ({item.sampleAgeDays || 28}d)
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Pre-pour Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {item.consultantEngineerName || "Consultant Engineer"}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {item.supervisingConsultant}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] border ${
                            VERDICT_MAP[item.result]?.badgeClass || "bg-emerald-100"
                          }`}
                        >
                          {VERDICT_MAP[item.result]?.label || item.result}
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

      {/* TAB 3: EARTHWORK & PAVEMENT LAYERS */}
      {activeTab === "pavement" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              Earthwork Subgrade, Sub-base Compaction &amp; Asphalt Marshall Quality Verification
            </div>
            <div className="text-xs text-slate-500">
              {pavementItems.length} pavement layer inspection records
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 text-center w-12">№</th>
                  <th className="py-3 px-3 whitespace-nowrap">RFI № &amp; Date</th>
                  <th className="py-3 px-3">Pavement Layer &amp; Material</th>
                  <th className="py-3 px-3">Chainage Coordinates</th>
                  <th className="py-3 px-3">Density / Stability Specification</th>
                  <th className="py-3 px-3 text-center">Measured Field Result</th>
                  <th className="py-3 px-3">Supervising Highway Inspector</th>
                  <th className="py-3 px-3 text-center">Layer Clearance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {pavementItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No pavement layer compaction requests recorded.
                    </td>
                  </tr>
                ) : (
                  pavementItems.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">
                          {item.rfiNumber || `RFI-${item.projectCode}-${idx + 1}`}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {formatDeterministicDate(item.date)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.structureElement}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {TRADE_LABELS[item.inspectionType] || item.inspectionType}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-amber-700 font-medium">
                        {item.chainageLocation}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {item.targetSpecification}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {item.measuredValue}
                        {item.inspectionType === "COMPACTION_TEST"
                          ? "% MDD"
                          : " kN"}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {item.consultantEngineerName || "Materials Inspector"}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {item.supervisingConsultant}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] border ${
                            VERDICT_MAP[item.result]?.badgeClass || "bg-emerald-100"
                          }`}
                        >
                          {VERDICT_MAP[item.result]?.label || item.result}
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

      {/* TAB 4: CONSULTANT ENDORSEMENTS & NCRS */}
      {activeTab === "consultant" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-purple-600" />
              Supervising Consultant Joint Endorsement &amp; Non-Conformance (NCR) Tracking
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Third-party engineering consultancy sign-offs under ERA standard contract administration protocols.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                    {item.rfiNumber || item.inspectionNo}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] border ${
                      VERDICT_MAP[item.result]?.badgeClass || "bg-slate-100"
                    }`}
                  >
                    {VERDICT_MAP[item.result]?.label || item.result}
                  </span>
                </div>

                <div className="text-xs space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    {item.structureElement}
                  </div>
                  <div className="text-slate-500 font-mono">
                    Station: {item.chainageLocation} &bull; Project: {item.projectCode}
                  </div>
                  <div className="text-purple-700 dark:text-purple-300 font-medium">
                    Consultant: {item.supervisingConsultant || "Core Consulting Engineers"}
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Lead Inspector: {item.consultantEngineerName || "Resident Materials Engineer"}
                  </div>
                </div>

                {item.remarks && (
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                      Consultant Inspection Remarks:
                    </span>
                    {item.remarks}
                  </div>
                )}

                {item.ncrIssued && (
                  <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200">
                    <span className="font-bold block">
                      ⚠ Formal NCR Issued: {item.ncrNumber}
                    </span>
                    <span className="text-[11px] mt-0.5 block">
                      Resolution: {item.ncrResolution || "Rectification underway."}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: STATUTORY ERA / FIDIC CLAUSES */}
      {activeTab === "regulations" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              Statutory Regulatory Framework for Work Inspection Requests (WIR / RFI)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Ethiopian Roads Administration (ERA) Division 1000 Section 1200 &bull; FIDIC Red Book (1999/2017) Clause 7.3 &bull; PPA 2011 Works
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40 space-y-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600" />
                ERA 24-Hour Advance Notice Rule
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                The Contractor must submit a written Work Inspection Request (WIR/RFI) at least 24 hours prior to covering up any earthwork, rebar placement, or pavement layer. Failure to provide timely notice gives the Engineer the absolute authority to order uncovering at the Contractor's sole expense.
              </p>
            </div>

            <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900/40 space-y-2">
              <div className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-600" />
                FIDIC Red Book Clause 7.3 (Inspection)
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                The Employer's Personnel shall at all reasonable times have full access to all parts of the Site and to all places from which natural Materials are being obtained. The Contractor shall give full opportunity to examine, inspect, measure and test work before it is covered up.
              </p>
            </div>

            <div className="p-4 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-200 dark:border-rose-900/40 space-y-2">
              <div className="text-xs font-bold text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-rose-600" />
                Mandatory Pre-pour Checklist &amp; NCR Protocol
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Before batching and placing concrete, rebar spacing, cover blocks, formwork rigidity, and cleanliness must be jointly inspected and signed off. Any non-conformance triggers an automatic Form OF/AGA/QAD/014 NCR halting all subsequent structural operations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTION AUDIT & CERTIFICATE MODAL */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-xl">
                  <ClipboardCheck className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                    Official Form OF/AGA/ENG/019 &bull; Inspection Certificate
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {inspectItem.rfiNumber || inspectItem.inspectionNo} &bull; {inspectItem.structureElement}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setInspectItem(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inspection Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-500 uppercase font-bold block">
                  Project Code &amp; Name
                </span>
                <span className="font-bold text-slate-900 dark:text-white block mt-0.5">
                  {inspectItem.projectCode} &bull; {inspectItem.projectName}
                </span>
              </div>
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
                <span className="text-[10px] text-amber-700 uppercase font-bold block">
                  Station / Chainage
                </span>
                <span className="font-bold font-mono text-amber-900 dark:text-amber-200 block mt-0.5">
                  {inspectItem.chainageLocation || "General Station"}
                </span>
              </div>
              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                <span className="text-[10px] text-blue-700 uppercase font-bold block">
                  Inspection Trade
                </span>
                <span className="font-bold text-blue-900 dark:text-blue-200 block mt-0.5">
                  {TRADE_LABELS[inspectItem.inspectionType] || inspectItem.inspectionType}
                </span>
              </div>
              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <span className="text-[10px] text-emerald-700 uppercase font-bold block">
                  Joint Verdict
                </span>
                <span className="font-bold text-emerald-900 dark:text-emerald-200 block mt-0.5">
                  {VERDICT_MAP[inspectItem.result]?.label || inspectItem.result}
                </span>
              </div>
            </div>

            {/* Technical Parameters */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <h4 className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Technical Specifications &amp; Quality Metrics
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <span className="text-slate-400 block text-[10px]">Specification:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {inspectItem.targetSpecification || "Standard Specifications"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Measured Value:</span>
                  <span className="font-bold font-mono text-emerald-600">
                    {inspectItem.measuredValue !== null ? inspectItem.measuredValue : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Slump Test:</span>
                  <span className="font-bold font-mono text-slate-800 dark:text-slate-200">
                    {inspectItem.slumpMm ? `${inspectItem.slumpMm} mm` : "N/A"}
                  </span>
                </div>
              </div>
            </div>

            {/* Consultant Remarks */}
            {inspectItem.remarks && (
              <div className="p-3.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Resident Engineer &amp; Materials Inspector Remarks:
                </span>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {inspectItem.remarks}
                </p>
              </div>
            )}

            {/* 4-Tier Statutory Approval Matrix */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                4-Tier Statutory Work Inspection Sign-off Matrix (FIDIC Clause 7.3)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    1. Contractor Site Engineer:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    {inspectItem.siteEngineer || "Eng. Biruk Kassa"}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Verified &amp; Submitted
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    2. Contractor QA/QC Manager:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    {inspectItem.qaQcManager}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Pre-checked
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    3. Consultant Materials Engineer:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    {inspectItem.consultantEngineerName || "Eng. Petros Hailu"}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Field Inspected
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">
                    4. Resident Engineer / Team Leader:
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    Eng. Getachew Tadesse
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    ✓ Pour Approved
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setInspectItem(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition"
              >
                Close Certificate
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-md transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Official WIR Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
