"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  DollarSign,
  Clock,
  ClipboardCheck,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Building2,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Layers,
  BarChart3,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  Eye,
  Printer,
  Sparkles,
  Info,
  X,
  Calendar,
  Check,
  MapPin,
  Wrench,
  Percent,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF054TakingOverExcelXml,
  downloadStyledExcelFile,
  OF054TakingOverItem,
  OF054SnagItem,
} from "@/lib/styledExcelExport";

export interface SerializedSnagListItem {
  id: string;
  itemNo: number;
  description: string;
  location: string;
  responsibleTrade: string;
  targetRectificationDate: string;
  status: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
  remarks: string | null;
}

export interface SerializedTakingOverCertificate {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  takingOverScope: string;
  scopeDescription: string;
  sectionChainage: string | null;
  substantialCompletionDate: string;
  completionDateEth: string | null;
  dnpDays: number;
  dnpExpiryDate: string;
  dnpExpiryDateEth: string | null;
  totalCertifiedContractValue: number;
  retentionTotalWithheld: number;
  retention50ReleaseSum: number;
  retentionBalanceRemaining: number;
  status: string;
  handoverNotes: string | null;
  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  authorityRepresentative: string | null;
  securityHash: string | null;
  contractId: string;
  contractNo: string | null;
  contractTitle: string | null;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  projectLocation: string | null;
  snagListItems: SerializedSnagListItem[];
}

export function OF054ClientView({
  certificates,
  projects,
}: {
  certificates: SerializedTakingOverCertificate[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<"register" | "dnp" | "snags" | "retention">("register");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedScope, setSelectedScope] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCertificate, setSelectedCertificate] = useState<SerializedTakingOverCertificate | null>(null);

  // Today reference
  const today = useMemo(() => new Date(), []);

  // Helper for remaining DNP days
  const getDnpDaysRemaining = (expiryDateStr: string) => {
    const exp = new Date(expiryDateStr);
    const diffTime = exp.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const matchProject =
        selectedProjectId === "ALL" || c.projectId === selectedProjectId;
      const matchStatus =
        selectedStatus === "ALL" || c.status === selectedStatus;
      const matchScope =
        selectedScope === "ALL" || c.takingOverScope === selectedScope;

      const s = searchTerm.trim().toLowerCase();
      const matchSearch =
        !s ||
        c.certificateNo.toLowerCase().includes(s) ||
        c.scopeDescription.toLowerCase().includes(s) ||
        (c.sectionChainage && c.sectionChainage.toLowerCase().includes(s)) ||
        (c.contractNo && c.contractNo.toLowerCase().includes(s)) ||
        c.projectName.toLowerCase().includes(s);

      return matchProject && matchStatus && matchScope && matchSearch;
    });
  }, [certificates, selectedProjectId, selectedStatus, selectedScope, searchTerm]);

  // Overall KPIs
  const totalCertifiedValue = useMemo(() => {
    return filteredCertificates.reduce((acc, c) => acc + Number(c.totalCertifiedContractValue || 0), 0);
  }, [filteredCertificates]);

  const totalRetentionWithheld = useMemo(() => {
    return filteredCertificates.reduce((acc, c) => acc + Number(c.retentionTotalWithheld || 0), 0);
  }, [filteredCertificates]);

  const totalRetentionReleased = useMemo(() => {
    return filteredCertificates.reduce((acc, c) => acc + Number(c.retention50ReleaseSum || 0), 0);
  }, [filteredCertificates]);

  const totalRetentionRemaining = useMemo(() => {
    return filteredCertificates.reduce((acc, c) => acc + Number(c.retentionBalanceRemaining || 0), 0);
  }, [filteredCertificates]);

  const activeDnpCount = useMemo(() => {
    return filteredCertificates.filter((c) => c.status === "DNP_ACTIVE").length;
  }, [filteredCertificates]);

  const completedHandoverCount = useMemo(() => {
    return filteredCertificates.filter((c) => c.status === "FINAL_HANDOVER_COMPLETE").length;
  }, [filteredCertificates]);

  const allSnags = useMemo(() => {
    return filteredCertificates.flatMap((c) =>
      c.snagListItems.map((s) => ({ ...s, certNo: c.certificateNo, project: c.projectName }))
    );
  }, [filteredCertificates]);

  const totalSnagsCount = allSnags.length;
  const pendingSnagsCount = useMemo(() => {
    return allSnags.filter((s) => s.status !== "VERIFIED_BY_ENGINEER" && s.status !== "RECTIFIED").length;
  }, [allSnags]);

  // Excel Exporter
  const handleExportExcel = () => {
    const items: OF054TakingOverItem[] = filteredCertificates.map((c) => ({
      certificateNo: c.certificateNo,
      scope: c.takingOverScope,
      scopeDescription: c.scopeDescription,
      chainage: c.sectionChainage || "Full Corridor",
      substantialCompletionDate: c.substantialCompletionDate,
      completionDateEth: c.completionDateEth || "",
      dnpDays: c.dnpDays,
      dnpExpiryDate: c.dnpExpiryDate,
      projectName: c.projectName,
      contractNo: c.contractNo || "Direct Contract",
      totalCertifiedContractValue: Number(c.totalCertifiedContractValue),
      retentionTotalWithheld: Number(c.retentionTotalWithheld),
      retention50ReleaseSum: Number(c.retention50ReleaseSum),
      retentionBalanceRemaining: Number(c.retentionBalanceRemaining),
      status: c.status,
      snagsCount: c.snagListItems.length,
      pendingSnagsCount: c.snagListItems.filter((s) => s.status !== "VERIFIED_BY_ENGINEER" && s.status !== "RECTIFIED").length,
      snags: c.snagListItems.map((s) => ({
        itemNo: s.itemNo,
        description: s.description,
        location: s.location,
        responsibleTrade: s.responsibleTrade,
        targetRectificationDate: s.targetRectificationDate,
        status: s.status,
        verifiedBy: s.verifiedBy || undefined,
      })),
    }));

    const xml = buildOF054TakingOverExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Contracts & Handover Directorate",
        filterProject: selectedProjectId,
        totalCertifiedValue,
        totalRetentionWithheld,
        totalRetentionReleased,
        totalRetentionRemaining,
        activeDnpCount,
        completedHandoverCount,
        totalSnagsCount,
        items,
      },
      {
        companyNameAm: settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
        companyNameEn: settings.companyNameEn || "TNT CONSTRUCTION & TRADING",
      }
    );

    const filename = `OF_054_Taking_Over_${new Date().toISOString().split("T")[0]}.xls`;
    downloadStyledExcelFile(xml, filename);
  };

  const getScopeBadge = (scope: string) => {
    switch (scope) {
      case "WHOLE_WORKS":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200">Whole Works</span>;
      case "SECTION_A":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200">Section A</span>;
      case "SECTION_B":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200">Section B</span>;
      case "PARTIAL_FACILITY":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-200">Partial Facility</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">{scope}</span>;
    }
  };

  const getStatusBadge = (status: string, dnpDaysLeft?: number) => {
    switch (status) {
      case "DNP_ACTIVE":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
            DNP Active ({dnpDaysLeft !== undefined ? `${dnpDaysLeft}d left` : "365d"})
          </span>
        );
      case "FINAL_HANDOVER_COMPLETE":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300">
            Final Handover Complete
          </span>
        );
      case "COMMITTEE_INSPECTED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
            Committee Inspected
          </span>
        );
      case "ENGINEER_RECOMMENDED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-300">
            Engineer Recommended
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link
              href="/contracts/taking-over"
              className="hover:text-blue-600 transition-colors flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Taking-Over Desk
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-medium">
              Form OF/AGA/CON/054
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 rounded-xl">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Taking-Over Certificate &amp; 50% Retention Release Dossier
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800 font-mono">
                  MODEL TOC-01
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-serif mt-0.5">
                የጊዜያዊ ርክክብ ምስክር ወረቀት፣ የጉድለት ማስተካከያ ዝርዝር እና የይዞታ ገንዘብ ክፍያ ሰነድ • FIDIC Cl. 10.1 &amp; 14.9 • PPA 2011 Cl. 57
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PrintButton />
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:scale-[1.02]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Official Excel (OF-054)</span>
          </button>
        </div>
      </div>

      {/* 2. Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Works Substantially Taken Over
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-blue-700 dark:text-blue-300 font-mono">
              ETB {totalCertifiedValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Across {filteredCertificates.length} substantial completion certificates
            </p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              50% Retention Released on TOC
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ETB {totalRetentionReleased.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Dual-stage statutory release under FIDIC Clause 14.9
            </p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Remaining Retention (50%)
            </span>
            <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-slate-800 dark:text-slate-200 font-mono">
              ETB {totalRetentionRemaining.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Held until Final Performance Certificate (FPC)
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              365-Day DNP &amp; Snag Status
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
              {activeDnpCount} DLP Active
            </span>
            {pendingSnagsCount > 0 && (
              <span className="text-xs font-bold text-red-600 dark:text-red-400">
                &bull; {pendingSnagsCount} Snags Open
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {totalSnagsCount} total punch-list items recorded
          </p>
        </div>
      </div>

      {/* 3. Filters & Tabs */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by certificate №, scope description, chainage, project..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Project */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Active Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Scope */}
          <select
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Taking-Over Scopes</option>
            <option value="WHOLE_WORKS">Whole Works</option>
            <option value="SECTION_A">Section A</option>
            <option value="SECTION_B">Section B</option>
            <option value="PARTIAL_FACILITY">Partial Facility</option>
          </select>

          {/* Status */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Handover Statuses</option>
            <option value="DNP_ACTIVE">DNP Active (Warranty Period)</option>
            <option value="COMMITTEE_INSPECTED">Committee Inspected</option>
            <option value="ENGINEER_RECOMMENDED">Engineer Recommended</option>
            <option value="FINAL_HANDOVER_COMPLETE">Final Handover Complete</option>
          </select>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 pt-2 gap-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "register"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Taking-Over Register ({filteredCertificates.length})
          </button>
          <button
            onClick={() => setActiveTab("dnp")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "dnp"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Defects Notification Period (365d Radar)
          </button>
          <button
            onClick={() => setActiveTab("snags")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "snags"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Outstanding Works Snag List ({allSnags.length})
          </button>
          <button
            onClick={() => setActiveTab("retention")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "retention"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            Dual-Stage Retention Release (FIDIC 14.9)
          </button>
        </div>
      </div>

      {/* 4. Tab 1: Master Taking-Over Register */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Taking-Over Certificates Register &bull; Form OF/AGA/CON/054
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Showing {filteredCertificates.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="p-3 font-semibold text-center w-10">№</th>
                  <th className="p-3 font-semibold">Certificate №</th>
                  <th className="p-3 font-semibold">Scope &amp; Description</th>
                  <th className="p-3 font-semibold">Project &amp; Chainage</th>
                  <th className="p-3 font-semibold text-center">Substantial Date</th>
                  <th className="p-3 font-semibold text-center">DNP Expiry</th>
                  <th className="p-3 font-semibold text-right">Taken-Over Sum (ETB)</th>
                  <th className="p-3 font-semibold text-right">50% Released (ETB)</th>
                  <th className="p-3 font-semibold text-center">Snags</th>
                  <th className="p-3 font-semibold text-center">Status</th>
                  <th className="p-3 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredCertificates.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="p-8 text-center text-slate-500">
                      No taking-over certificates match the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCertificates.map((cert, index) => {
                    const daysLeft = getDnpDaysRemaining(cert.dnpExpiryDate);
                    return (
                      <tr
                        key={cert.id}
                        className="hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-colors"
                      >
                        <td className="p-3 text-center font-bold text-slate-400">
                          {index + 1}
                        </td>
                        <td className="p-3">
                          <div className="font-mono font-bold text-blue-700 dark:text-blue-300">
                            {cert.certificateNo}
                          </div>
                          <div className="mt-1">
                            {getScopeBadge(cert.takingOverScope)}
                          </div>
                        </td>
                        <td className="p-3 max-w-[220px]">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {cert.scopeDescription}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {cert.contractNo || "Direct Contract"}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {cert.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {cert.sectionChainage || "Corridor Scope"}
                          </div>
                        </td>
                        <td className="p-3 text-center font-mono">
                          <div>{cert.substantialCompletionDate.slice(0, 10)}</div>
                          <div className="text-[10px] text-slate-500 font-amharic">
                            {cert.completionDateEth}
                          </div>
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-amber-600 dark:text-amber-400">
                          <div>{cert.dnpExpiryDate.slice(0, 10)}</div>
                          <div className="text-[10px] text-slate-400">
                            {daysLeft > 0 ? `${daysLeft}d left` : "Expired"}
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {Number(cert.totalCertifiedContractValue).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {Number(cert.retention50ReleaseSum).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-3 text-center font-mono font-bold">
                          <span className="text-slate-800 dark:text-slate-200">
                            {cert.snagListItems.length}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {getStatusBadge(cert.status, daysLeft)}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => setSelectedCertificate(cert)}
                            className="p-1.5 rounded-lg border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 transition"
                            title="Inspect Taking-Over Certificate & Snags"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredCertificates.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={6} className="p-3 text-right uppercase tracking-wider text-xs">
                      Grand Total Handed Over Portfolio (ETB):
                    </td>
                    <td className="p-3 text-right font-mono font-black text-blue-700 dark:text-blue-300 text-sm">
                      {totalCertifiedValue.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="p-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                      {totalRetentionReleased.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td colSpan={3}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* 5. Tab 2: DNP 365-Day Countdown Radar */}
      {activeTab === "dnp" && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-600 text-white rounded-xl">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                  Defects Notification Period (DNP / DLP) Statutory 365-Day Countdown
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                  FIDIC Sub-Clause 11.1 &bull; Contractor warranty period remains active until Defects Liability Certificate is executed.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredCertificates.map((cert) => {
              const daysLeft = getDnpDaysRemaining(cert.dnpExpiryDate);
              const progressPct = Math.max(0, Math.min(100, ((365 - daysLeft) / 365) * 100));

              return (
                <div
                  key={cert.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-blue-700 dark:text-blue-300">
                          {cert.certificateNo}
                        </span>
                        {getStatusBadge(cert.status, daysLeft)}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        {cert.projectName} &bull; {cert.scopeDescription}
                      </h4>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-slate-500 font-mono">
                        Completion: {cert.substantialCompletionDate.slice(0, 10)}
                      </div>
                      <div className="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono mt-0.5">
                        Warranty Concludes: {cert.dnpExpiryDate.slice(0, 10)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">365-Day Warranty Elapse</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {daysLeft > 0 ? `${daysLeft} Days Remaining (${progressPct.toFixed(1)}% Elapsed)` : "DLP Concluded"}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          daysLeft <= 30
                            ? "bg-amber-500"
                            : "bg-blue-600"
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Tab 3: Outstanding Works Snag List */}
      {activeTab === "snags" && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-850 text-white border border-slate-700 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-slate-700 rounded-xl text-amber-400">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  Outstanding Works Snag List &amp; Punch-List Closeout Register
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Clause 10.1 minor defects required to be completed expeditiously without hindering full commercial operation.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {pendingSnagsCount} Open / {allSnags.length} Total
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 font-semibold text-center w-10">№</th>
                    <th className="p-3 font-semibold">TOC Ref</th>
                    <th className="p-3 font-semibold">Defect Description</th>
                    <th className="p-3 font-semibold">Location / Chainage</th>
                    <th className="p-3 font-semibold">Responsible Trade</th>
                    <th className="p-3 font-semibold text-center">Target Date</th>
                    <th className="p-3 font-semibold text-center">Rectification Status</th>
                    <th className="p-3 font-semibold">Engineer Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {allSnags.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        No outstanding snag list items recorded.
                      </td>
                    </tr>
                  ) : (
                    allSnags.map((snag, sIdx) => (
                      <tr key={snag.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-3 text-center font-bold text-slate-400">{sIdx + 1}</td>
                        <td className="p-3 font-mono font-bold text-blue-700 dark:text-blue-300">
                          {snag.certNo}
                        </td>
                        <td className="p-3 font-medium text-slate-900 dark:text-white max-w-xs">
                          {snag.description}
                        </td>
                        <td className="p-3 font-mono text-slate-600 dark:text-slate-400">
                          {snag.location}
                        </td>
                        <td className="p-3 font-bold text-slate-800 dark:text-slate-200">
                          {snag.responsibleTrade}
                        </td>
                        <td className="p-3 text-center font-mono">
                          {snag.targetRectificationDate ? snag.targetRectificationDate.slice(0, 10) : "—"}
                        </td>
                        <td className="p-3 text-center">
                          {snag.status === "VERIFIED_BY_ENGINEER" ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                              Verified Closed
                            </span>
                          ) : snag.status === "RECTIFIED" ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300">
                              Rectified
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-[11px] text-slate-500">
                          {snag.verifiedBy ? (
                            <span className="text-emerald-600 font-semibold">{snag.verifiedBy}</span>
                          ) : (
                            "—"
                          )}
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

      {/* 7. Tab 4: Dual-Stage Retention Release */}
      {activeTab === "retention" && (
        <div className="space-y-4">
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                  Dual-Stage Retention Release Schedule (FIDIC Sub-Clause 14.9)
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Stage 1: 50% released upon Taking-Over Certificate &bull; Stage 2: 50% held until Final Performance Certificate.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCertificates.map((cert) => (
              <div
                key={cert.id}
                className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono font-bold text-xs text-blue-700 dark:text-blue-300">
                      {cert.certificateNo}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {cert.projectName}
                    </h4>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-600">
                    50% Moiety Released
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase">5% Total Withheld</span>
                    <div className="text-xs font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                      ETB {(Number(cert.retentionTotalWithheld) / 1_000_000).toFixed(2)}M
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-600 uppercase font-semibold">TOC 50% Cash Release</span>
                    <div className="text-xs font-bold font-mono text-emerald-600 mt-0.5">
                      ETB {(Number(cert.retention50ReleaseSum) / 1_000_000).toFixed(2)}M
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase">50% Held for FPC</span>
                    <div className="text-xs font-bold font-mono text-slate-600 dark:text-slate-400 mt-0.5">
                      ETB {(Number(cert.retentionBalanceRemaining) / 1_000_000).toFixed(2)}M
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Single Certificate Inspection Modal */}
      {selectedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-2xl">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Official Taking-Over Certificate (TOC)
                    </h3>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                      MODEL TOC-01
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {selectedCertificate.certificateNo} &bull; Form Ref: OF/AGA/CON/054
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCertificate(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Certificate Details */}
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Project / Site:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.projectName} ({selectedCertificate.projectCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Taking-Over Scope:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.takingOverScope.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Section Chainage:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.sectionChainage || "Complete Contract Scope"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Scope Description:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.scopeDescription}
                  </span>
                </div>
              </div>

              {/* Financial Telemetry */}
              <div className="grid grid-cols-3 gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-xl text-center">
                <div>
                  <div className="text-[10px] text-blue-700 dark:text-blue-300 uppercase font-semibold">
                    Substantially Completed
                  </div>
                  <div className="text-sm font-black font-mono text-blue-900 dark:text-blue-100 mt-1">
                    ETB {Number(selectedCertificate.totalCertifiedContractValue).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase font-semibold">
                    50% Released on TOC
                  </div>
                  <div className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                    ETB {Number(selectedCertificate.retention50ReleaseSum).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-700 dark:text-slate-300 uppercase font-semibold">
                    Remaining 50% Held
                  </div>
                  <div className="text-sm font-black font-mono text-slate-800 dark:text-slate-200 mt-1">
                    ETB {Number(selectedCertificate.retentionBalanceRemaining).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* DNP Dates & Signatories */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Substantial Completion Date:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.substantialCompletionDate.slice(0, 10)} {selectedCertificate.completionDateEth ? `(${selectedCertificate.completionDateEth})` : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Defects Notification Expiry:</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    {selectedCertificate.dnpExpiryDate.slice(0, 10)} (365 Days Duration)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Contractor Representative:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.contractorRepresentative}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Supervising Consultant:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.supervisingConsultant}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Employer Representative:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.employerRepresentative}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setSelectedCertificate(null)}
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
              4-Tier Statutory Joint Handover Committee Governance Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              የጊዜያዊ ርክክብ የኮሚቴ ማረጋገጫ • Required for FIDIC Sub-Clause 10.1 &amp; PPA 2011 Cl. 57 Statutory Taking-Over Endorsement
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
            Form OF/AGA/CON/054
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Sign 1 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              1. Contractor Project Manager
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Samuel Girma
              </div>
              <div className="text-[11px] text-slate-500">
                Contractor Authorized Representative
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 2 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              2. Supervising Consultant
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Fikru Haile
              </div>
              <div className="text-[11px] text-slate-500">
                Resident Supervising Engineer
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 3 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              3. Employer Representative
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Michael Assefa
              </div>
              <div className="text-[11px] text-slate-500">
                Employer / Project Director
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 4 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              4. Committee Chairperson
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Ato Solomon Worku
              </div>
              <div className="text-[11px] text-slate-500">
                Public Works Handover Committee Chair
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
