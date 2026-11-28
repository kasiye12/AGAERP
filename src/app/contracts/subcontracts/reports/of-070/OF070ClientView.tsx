"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  UserCheck,
  ArrowLeft,
  Download,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  FileText,
  ChevronDown,
  ChevronUp,
  Eye,
  X,
  ShieldCheck,
  Star,
  Award,
  AlertOctagon,
  Building2,
  Briefcase,
  Layers,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF070SubcontractorRatingExcelXml,
  downloadStyledExcelFile,
  OF070SubcontractorRatingItem,
} from "@/lib/styledExcelExport";

export interface SerializedSubcontractorRating {
  id: string;
  subcontractorId: string;
  subcontractorName: string;
  trade: string;
  agreementNo?: string | null;
  tinNumber?: string | null;
  vatNumber?: string | null;
  projectId: string;
  projectName: string;
  projectCode: string;
  contractSum?: number | null;
  advancePayment?: number | null;
  retentionHeld?: number | null;
  evalPeriod: string;
  outputRating: number;
  qualityRating: number;
  manpowerRating: number;
  honestyRating: number;
  supervisionRating: number;
  taxComplianceType: string;
  tinVerified: boolean;
  overallScore: number;
  prequalificationTier: string; // STRATEGIC_PREFERRED, QUALIFIED_APPROVED, PROVISIONAL_CONDITIONAL, BLACKLISTED
  status: string;
  evaluatedBy: string;
  approvedBy?: string | null;
  remarks?: string | null;
  evalDate: string;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  ratings: SerializedSubcontractorRating[];
  projects: ProjectOption[];
}

const TIER_MAP: Record<
  string,
  { label: string; classTag: string; badgeClass: string; desc: string }
> = {
  STRATEGIC_PREFERRED: {
    label: "Class A: Strategic Preferred",
    classTag: "Class A (>= 4.50)",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    desc: "Eligible for single-source direct allocation and prime package bidding.",
  },
  QUALIFIED_APPROVED: {
    label: "Class B: Qualified Approved",
    classTag: "Class B (3.80 - 4.49)",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300 font-semibold",
    desc: "Eligible for standard selective trade package tendering.",
  },
  PROVISIONAL_CONDITIONAL: {
    label: "Class C: Provisional / Conditional",
    classTag: "Class C (3.00 - 3.79)",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
    desc: "Requires heightened QA/HSE supervision and maximum 1 active package.",
  },
  BLACKLISTED: {
    label: "Class D: Underperforming / Barred",
    classTag: "Class D (< 3.00)",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
    desc: "Barred from new tenders until formal remedial cure and audit.",
  },
};

export function OF070ClientView({ ratings, projects }: Props) {
  const settings = useCompanySettings();

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<"all" | "preferred" | "provisional" | "criteria">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedTrade, setSelectedTrade] = useState<string>("ALL");
  const [selectedTier, setSelectedTier] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Single Modal Inspection
  const [inspectModalRating, setInspectModalRating] = useState<SerializedSubcontractorRating | null>(null);

  // Distinct trade list
  const tradeOptions = useMemo(() => {
    const set = new Set<string>();
    ratings.forEach((r) => {
      if (r.trade) set.add(r.trade);
    });
    return Array.from(set).sort();
  }, [ratings]);

  // Filtered dataset
  const filteredRatings = useMemo(() => {
    return ratings.filter((r) => {
      // Tab filtering
      if (activeTab === "preferred") {
        if (r.prequalificationTier !== "STRATEGIC_PREFERRED" && r.prequalificationTier !== "QUALIFIED_APPROVED") {
          return false;
        }
      } else if (activeTab === "provisional") {
        if (r.prequalificationTier !== "PROVISIONAL_CONDITIONAL" && r.prequalificationTier !== "BLACKLISTED") {
          return false;
        }
      }

      // Dropdown Project Filter
      if (selectedProjectId !== "ALL" && r.projectId !== selectedProjectId) {
        return false;
      }

      // Trade Filter
      if (selectedTrade !== "ALL" && r.trade !== selectedTrade) {
        return false;
      }

      // Tier Filter
      if (selectedTier !== "ALL" && r.prequalificationTier !== selectedTier) {
        return false;
      }

      // Status Filter
      if (selectedStatus !== "ALL" && r.status !== selectedStatus) {
        return false;
      }

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = r.subcontractorName.toLowerCase().includes(query);
        const matchesTrade = r.trade.toLowerCase().includes(query);
        const matchesPrj = r.projectName.toLowerCase().includes(query) || r.projectCode.toLowerCase().includes(query);
        const matchesAgr = (r.agreementNo || "").toLowerCase().includes(query);
        const matchesTin = (r.tinNumber || "").toLowerCase().includes(query);
        const matchesNotes = (r.remarks || "").toLowerCase().includes(query);
        if (!matchesName && !matchesTrade && !matchesPrj && !matchesAgr && !matchesTin && !matchesNotes) {
          return false;
        }
      }

      return true;
    });
  }, [ratings, activeTab, selectedProjectId, selectedTrade, selectedTier, selectedStatus, searchQuery]);

  // Aggregate KPIs
  const kpis = useMemo(() => {
    let totalEvaluations = ratings.length;
    let sumScore = 0;
    let tierPreferredCount = 0;
    let tierApprovedCount = 0;
    let tierProvisionalCount = 0;
    let tierBlacklistedCount = 0;
    let totalActiveContractSum = 0;

    ratings.forEach((r) => {
      sumScore += Number(r.overallScore);
      totalActiveContractSum += Number(r.contractSum || 0);

      if (r.prequalificationTier === "STRATEGIC_PREFERRED") tierPreferredCount++;
      else if (r.prequalificationTier === "QUALIFIED_APPROVED") tierApprovedCount++;
      else if (r.prequalificationTier === "PROVISIONAL_CONDITIONAL") tierProvisionalCount++;
      else if (r.prequalificationTier === "BLACKLISTED") tierBlacklistedCount++;
    });

    const averageScore = totalEvaluations > 0 ? sumScore / totalEvaluations : 0;

    return {
      totalEvaluations,
      averageScore,
      tierPreferredCount,
      tierApprovedCount,
      tierProvisionalCount,
      tierBlacklistedCount,
      totalActiveContractSum,
    };
  }, [ratings]);

  // Export to Styled Excel (.xls)
  const handleExportExcel = () => {
    const selectedPrjName =
      selectedProjectId === "ALL"
        ? "All Operational Project Sites"
        : projects.find((p) => p.id === selectedProjectId)?.name || "Selected Project";

    const excelData = {
      generatedAt: new Date().toISOString().split("T")[0],
      generatedBy: "Subcontracts Evaluation Committee",
      filterProject: selectedPrjName,
      filterTrade: selectedTrade === "ALL" ? "All Trade Specialties" : selectedTrade,
      totalEvaluations: kpis.totalEvaluations,
      averageScore: kpis.averageScore,
      tierPreferredCount: kpis.tierPreferredCount,
      tierApprovedCount: kpis.tierApprovedCount,
      tierProvisionalCount: kpis.tierProvisionalCount,
      tierBlacklistedCount: kpis.tierBlacklistedCount,
      totalActiveContractSum: kpis.totalActiveContractSum,
      items: filteredRatings.map((r) => ({
        id: r.id,
        subcontractorName: r.subcontractorName,
        trade: r.trade,
        agreementNo: r.agreementNo,
        tinNumber: r.tinNumber,
        vatNumber: r.vatNumber,
        projectName: r.projectName,
        projectCode: r.projectCode,
        contractSum: r.contractSum,
        evalPeriod: r.evalPeriod,
        outputRating: r.outputRating,
        qualityRating: r.qualityRating,
        manpowerRating: r.manpowerRating,
        honestyRating: r.honestyRating,
        supervisionRating: r.supervisionRating,
        taxComplianceType: r.taxComplianceType,
        tinVerified: r.tinVerified,
        overallScore: r.overallScore,
        prequalificationTier: r.prequalificationTier,
        status: r.status,
        evaluatedBy: r.evaluatedBy,
        approvedBy: r.approvedBy,
        remarks: r.remarks,
        evalDate: r.evalDate,
      })),
    };

    const xml = buildOF070SubcontractorRatingExcelXml(excelData, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });

    const filename = `OF-070_Subcontractor_Ratings_Register_${new Date().toISOString().split("T")[0]}.xls`;
    downloadStyledExcelFile(xml, filename);
  };

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE DOSSIER BANNER */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white p-6 sm:p-8 rounded-3xl shadow-2xl border border-emerald-500/20 relative overflow-hidden print:border-none print:shadow-none print:bg-white print:text-black print:p-0">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80 print:border-black">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 tracking-wider">
                FORM OF/AGA/CON/070
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700">
                MODEL SPR-01
              </span>
              <span className="text-xs text-emerald-200/80 font-medium">
                Mandated Standards PA-SQA-003 &amp; PA-SQA-005 &bull; FIDIC Subcontract 2011
              </span>
            </div>

            <div>
              <div className="text-xs font-semibold text-emerald-400">
                {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} &bull; {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white print:text-black">
                የንዑስ ኮንትራክተሮች የሥራ አፈጻጸም ምዘና እና የብቃት ደረጃ ማረጋገጫ መዝገብ
              </h1>
              <p className="text-sm font-semibold text-emerald-200 print:text-slate-700">
                Subcontractor Annual Performance Rating &amp; Pre-qualification Register
              </p>
            </div>

            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed print:text-slate-600">
              Statutory 6-pillar vendor evaluation ledger auditing Output &amp; Progress, Workmanship Quality, Manpower Mobilization, Commercial Honesty, Site Supervision &amp; Safety, and Tax/TIN Compliance to establish tender prequalification tiers.
            </p>
          </div>

          {/* Action Dispatcher (Hidden on Print) */}
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <Link
              href="/contracts/subcontracts"
              className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-1.5 shadow"
            >
              <ArrowLeft className="w-4 h-4" />
              Subcontracts Hub
            </Link>

            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl shadow-lg transition flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export Styled Excel (.xls)
            </button>

            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-lg transition flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Print Official Register
            </button>
          </div>
        </div>

        {/* 2. TOP 4 EXECUTIVE KPI SUMMARY CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 print:grid-cols-4">
          <div className="bg-slate-900/80 border border-slate-700/80 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-slate-400 print:text-gray-600 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Evaluated Partners</span>
              <UserCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white print:text-black">
              {kpis.totalEvaluations}
              <span className="text-xs font-normal text-slate-400 ml-1">Trade Partners</span>
            </div>
            <div className="text-[11px] text-emerald-300/80 mt-1">
              Across {tradeOptions.length} specialized engineering trades
            </div>
          </div>

          <div className="bg-slate-900/80 border border-emerald-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-emerald-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Portfolio Average Score</span>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-300 print:text-black">
              {kpis.averageScore.toFixed(2)}
              <span className="text-xs font-normal text-emerald-400/80 ml-1">/ 5.00</span>
            </div>
            <div className="text-[11px] text-emerald-400/80 mt-1">
              6-pillar weighted statutory rating
            </div>
          </div>

          <div className="bg-slate-900/80 border border-blue-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-blue-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Class A &amp; B Qualified</span>
              <Award className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-blue-300 print:text-black">
              {kpis.tierPreferredCount + kpis.tierApprovedCount}
              <span className="text-xs font-normal text-blue-400/80 ml-1">Approved</span>
            </div>
            <div className="text-[11px] text-blue-300/80 mt-1">
              {kpis.tierPreferredCount} Strategic Preferred &bull; {kpis.tierApprovedCount} Standard Approved
            </div>
          </div>

          <div className="bg-slate-900/80 border border-amber-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-amber-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Committed Subcontracts</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-300 print:text-black">
              {kpis.totalActiveContractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-amber-400/80 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-amber-300/80 mt-1">
              Total active contractual portfolio value
            </div>
          </div>
        </div>

        {/* Tier Distribution Bar */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-3 text-xs text-slate-300 print:text-black">
          <span className="font-bold uppercase tracking-wider text-emerald-300">Prequalification Tiers:</span>
          <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
            Class A (Strategic): <b className="text-emerald-400">{kpis.tierPreferredCount}</b>
          </span>
          <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
            Class B (Approved): <b className="text-blue-400">{kpis.tierApprovedCount}</b>
          </span>
          <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
            Class C (Provisional): <b className="text-amber-400">{kpis.tierProvisionalCount}</b>
          </span>
          {kpis.tierBlacklistedCount > 0 && (
            <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
              Class D (Barred): <b className="text-rose-400">{kpis.tierBlacklistedCount}</b>
            </span>
          )}
        </div>
      </div>

      {/* 3. INTERACTIVE TABS & FILTER TOOLBAR (Hidden on Print) */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200 space-y-4 print:hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "all"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Master Register ({ratings.length})
            </button>
            <button
              onClick={() => setActiveTab("preferred")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "preferred"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Class A &amp; B Preferred Partners
            </button>
            <button
              onClick={() => setActiveTab("provisional")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "provisional"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Class C Provisional &amp; High-Risk
            </button>
            <button
              onClick={() => setActiveTab("criteria")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "criteria"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              6-Pillar Audit Comparison
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-800">{filteredRatings.length}</span> of {ratings.length} evaluated trade partners
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          {/* Search Input */}
          <div className="relative lg:col-span-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search partner, trade, TIN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {/* Project Filter */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            <option value="ALL">All Project Sites ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Trade Filter */}
          <select
            value={selectedTrade}
            onChange={(e) => setSelectedTrade(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            <option value="ALL">All Trade Specialties ({tradeOptions.length})</option>
            {tradeOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {/* Tier Filter */}
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            <option value="ALL">All Prequalification Tiers</option>
            <option value="STRATEGIC_PREFERRED">Class A: Strategic Preferred (4.50 - 5.00)</option>
            <option value="QUALIFIED_APPROVED">Class B: Qualified Approved (3.80 - 4.49)</option>
            <option value="PROVISIONAL_CONDITIONAL">Class C: Provisional (3.00 - 3.79)</option>
            <option value="BLACKLISTED">Class D: Underperforming (&lt; 3.00)</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="APPROVED">Approved &amp; Certified</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {/* 4. MAIN REGISTER TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              Subcontractor Annual Performance Register (Form OF-070)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Audited ratings across Output, Workmanship Quality, Manpower, Honesty, Safety, and Statutory Tax Compliance.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {filteredRatings.length} Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase text-[11px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3">Subcontractor &amp; Trade</th>
                <th className="py-3 px-3">Agreement &amp; Site</th>
                <th className="py-3 px-3 text-right">Contract Sum (ETB)</th>
                <th className="py-3 px-3 text-center">Review Period</th>
                <th className="py-3 px-2 text-center" title="Work Output & Progress (1-5)">Output</th>
                <th className="py-3 px-2 text-center" title="Quality of Work (1-5)">Quality</th>
                <th className="py-3 px-2 text-center" title="Crew & Manpower Mobilization (1-5)">Crew</th>
                <th className="py-3 px-2 text-center" title="Commercial Honesty & Integrity (1-5)">Honesty</th>
                <th className="py-3 px-2 text-center" title="Supervision & Safety (1-5)">Safety</th>
                <th className="py-3 px-3 text-center font-bold">Overall</th>
                <th className="py-3 px-3 text-center">Prequalification</th>
                <th className="py-3 px-3 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRatings.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-400">
                    <UserCheck className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No trade partners matching the active filters.
                  </td>
                </tr>
              ) : (
                filteredRatings.map((rating, idx) => {
                  const tierMeta = TIER_MAP[rating.prequalificationTier] || TIER_MAP.QUALIFIED_APPROVED;
                  const isExpanded = expandedId === rating.id;

                  return (
                    <tr
                      key={rating.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isExpanded ? "bg-emerald-50/30" : idx % 2 === 1 ? "bg-slate-50/30" : ""
                      }`}
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {rating.subcontractorName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span className="font-semibold text-emerald-700">{rating.trade}</span>
                          {rating.tinNumber && (
                            <span className="font-mono text-[10px] text-slate-400">
                              &bull; TIN: {rating.tinNumber}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-mono font-bold text-slate-800 text-[11px]">
                          {rating.agreementNo || "Central Master Account"}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {rating.projectCode} &bull; {rating.projectName}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                        {rating.contractSum
                          ? Number(rating.contractSum).toLocaleString(undefined, { minimumFractionDigits: 2 })
                          : "-"}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap text-[11px]">
                        <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {rating.evalPeriod}
                        </span>
                      </td>

                      {/* 5 Rating Pillars */}
                      <td className="py-3 px-2 text-center font-mono font-bold text-slate-700">
                        {rating.outputRating}/5
                      </td>
                      <td className="py-3 px-2 text-center font-mono font-bold text-slate-700">
                        {rating.qualityRating}/5
                      </td>
                      <td className="py-3 px-2 text-center font-mono font-bold text-slate-700">
                        {rating.manpowerRating}/5
                      </td>
                      <td className="py-3 px-2 text-center font-mono font-bold text-slate-700">
                        {rating.honestyRating}/5
                      </td>
                      <td className="py-3 px-2 text-center font-mono font-bold text-slate-700">
                        {rating.supervisionRating}/5
                      </td>

                      {/* Overall Score */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <div className="font-mono font-black text-sm text-emerald-700 flex items-center justify-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          {Number(rating.overallScore).toFixed(2)}
                        </div>
                      </td>

                      {/* Prequalification Tier */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] border ${tierMeta.badgeClass}`}
                          title={tierMeta.desc}
                        >
                          {tierMeta.classTag}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-3 text-center whitespace-nowrap print:hidden">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectModalRating(rating)}
                            title="Inspect Official Evaluation Dossier"
                            className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : rating.id)}
                            title="Expand Details"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredRatings.length > 0 && (
              <tfoot className="bg-slate-900 text-white font-bold text-xs">
                <tr>
                  <td colSpan={3} className="py-3 px-3 text-right uppercase tracking-wider">
                    Total Active Contract Value:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-300">
                    {filteredRatings
                      .reduce((acc, r) => acc + Number(r.contractSum || 0), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                  <td colSpan={6} className="py-3 px-3 text-right uppercase tracking-wider">
                    Portfolio Filtered Average Score:
                  </td>
                  <td className="py-3 px-3 text-center font-mono text-amber-300 text-sm">
                    {(
                      filteredRatings.reduce((acc, r) => acc + Number(r.overallScore), 0) /
                      filteredRatings.length
                    ).toFixed(2)} / 5.00
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* 5. STATUTORY 4-TIER GOVERNANCE APPROVAL MATRIX */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              4-Tier Statutory Governance Sign-Off Matrix
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Standard: PA-SQA-003 &bull; PA-SQA-005 &bull; FIDIC Subcontract 2011
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Tier 1 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              1. Evaluated By (Project Manager)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Dawit Tadesse
            </div>
            <div className="text-[11px] text-slate-500">
              TNT Resident Project Manager
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Site Progress &amp; Manpower Audited
            </div>
          </div>

          {/* Tier 2 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              2. Technical Audited (QA/QC Inspector)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Yared Tesfaye
            </div>
            <div className="text-[11px] text-slate-500">
              Lead QA/QC Quality Engineer
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Workmanship &amp; Lab Tests Verified
            </div>
          </div>

          {/* Tier 3 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              3. Commercial &amp; Tax Review (Procurement Head)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Ato Solomon Kebede
            </div>
            <div className="text-[11px] text-slate-500">
              Head of Procurement &amp; Contracts
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              TIN / VAT &amp; Financial Ledger Verified
            </div>
          </div>

          {/* Tier 4 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              4. Approved By (Managing Director)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Ato Tibebe Zerihun
            </div>
            <div className="text-[11px] text-slate-500">
              Managing Director / Chief Executive
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Authorized for Selective Trade Tenders
            </div>
          </div>
        </div>
      </div>

      {/* 6. SINGLE SUBCONTRACTOR EVALUATION DOSSIER MODAL */}
      {inspectModalRating && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white p-6 relative">
              <button
                onClick={() => setInspectModalRating(null)}
                className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
                  FORM OF/AGA/CON/070
                </span>
                <span className="text-xs text-slate-300">
                  Model SPR-01 &bull; PA-SQA-003 Statutory Audit
                </span>
              </div>

              <h3 className="text-xl font-black text-white">
                Subcontractor Performance Rating Dossier
              </h3>
              <p className="text-xs text-emerald-200/80 mt-0.5">
                የንዑስ ኮንትራክተር የሥራ አፈጻጸም ምዘና ማረጋገጫ ሰነድ
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Partner Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Trade Partner Name
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    {inspectModalRating.subcontractorName}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Trade Specialty
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {inspectModalRating.trade}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Evaluation Period
                  </span>
                  <span className="font-medium text-slate-800">
                    {inspectModalRating.evalPeriod}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Project Site
                  </span>
                  <span className="font-bold text-slate-800">
                    {inspectModalRating.projectCode}
                  </span>
                  <div className="text-[11px] text-slate-500 truncate">
                    {inspectModalRating.projectName}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    TIN &amp; Tax Status
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {inspectModalRating.tinNumber || "Not Registered"}
                  </span>
                  <div className="text-[11px] text-emerald-600 font-semibold">
                    {inspectModalRating.taxComplianceType}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Subcontract Sum
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {inspectModalRating.contractSum
                      ? `${Number(inspectModalRating.contractSum).toLocaleString()} ETB`
                      : "Master Central Agreement"}
                  </span>
                </div>
              </div>

              {/* 6 Statutory Pillar Score Matrix */}
              <div className="space-y-3">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                  6-Pillar Statutory Performance Ratings
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Pillar 1 */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800 block">1. Work Output &amp; Speed</span>
                      <span className="text-[10px] text-slate-500">Progress against monthly BoQ targets</span>
                    </div>
                    <span className="font-mono font-bold text-sm bg-white px-2.5 py-1 rounded border border-slate-200">
                      {inspectModalRating.outputRating} / 5
                    </span>
                  </div>

                  {/* Pillar 2 */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800 block">2. Workmanship Quality</span>
                      <span className="text-[10px] text-slate-500">Zero NCR defects &amp; spec compliance</span>
                    </div>
                    <span className="font-mono font-bold text-sm bg-white px-2.5 py-1 rounded border border-slate-200">
                      {inspectModalRating.qualityRating} / 5
                    </span>
                  </div>

                  {/* Pillar 3 */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800 block">3. Crew &amp; Manpower Mobilization</span>
                      <span className="text-[10px] text-slate-500">Adequate certified trade strength</span>
                    </div>
                    <span className="font-mono font-bold text-sm bg-white px-2.5 py-1 rounded border border-slate-200">
                      {inspectModalRating.manpowerRating} / 5
                    </span>
                  </div>

                  {/* Pillar 4 */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800 block">4. Commercial Honesty</span>
                      <span className="text-[10px] text-slate-500">Fair measurements &amp; prompt billing</span>
                    </div>
                    <span className="font-mono font-bold text-sm bg-white px-2.5 py-1 rounded border border-slate-200">
                      {inspectModalRating.honestyRating} / 5
                    </span>
                  </div>

                  {/* Pillar 5 */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800 block">5. Supervision &amp; Safety (HSE)</span>
                      <span className="text-[10px] text-slate-500">Site safety adherence &amp; foreman support</span>
                    </div>
                    <span className="font-mono font-bold text-sm bg-white px-2.5 py-1 rounded border border-slate-200">
                      {inspectModalRating.supervisionRating} / 5
                    </span>
                  </div>

                  {/* Pillar 6 */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800 block">6. Tax &amp; Regulatory Status</span>
                      <span className="text-[10px] text-slate-500">ERCA TIN verification &amp; VAT filing</span>
                    </div>
                    <span className="font-bold text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                      {inspectModalRating.tinVerified ? "VERIFIED" : "PENDING"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Overall Score & Prequalification Tier Box */}
              <div className="p-4 bg-slate-900 text-white rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Overall Weighted Rating
                  </span>
                  <div className="text-2xl font-mono font-black text-amber-300 flex items-center gap-1.5 mt-0.5">
                    <Star className="w-5 h-5 fill-amber-300" />
                    {Number(inspectModalRating.overallScore).toFixed(2)} / 5.00
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Prequalification Eligibility
                  </span>
                  <span
                    className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-bold border ${
                      TIER_MAP[inspectModalRating.prequalificationTier]?.badgeClass || "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {TIER_MAP[inspectModalRating.prequalificationTier]?.label || inspectModalRating.prequalificationTier}
                  </span>
                </div>
              </div>

              {/* Remarks */}
              {inspectModalRating.remarks && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Evaluation Committee Notes
                  </span>
                  {inspectModalRating.remarks}
                </div>
              )}

              {/* Signatures Footer */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Evaluated By:</span>
                  <span className="font-bold text-slate-800">{inspectModalRating.evaluatedBy}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Approved By:</span>
                  <span className="font-bold text-slate-800">
                    {inspectModalRating.approvedBy || "Supervising Consultant Engineer"}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setInspectModalRating(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
