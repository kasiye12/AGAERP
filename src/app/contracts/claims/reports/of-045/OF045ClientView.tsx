"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Gavel,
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
  Calendar,
  Layers,
  Sparkles,
  TrendingUp,
  Building2,
  AlertOctagon,
  Scale,
  Compass,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF045ClaimExcelXml,
  downloadStyledExcelFile,
  OF045ClaimItem,
  OF045ClaimCostItem,
} from "@/lib/styledExcelExport";

export interface SerializedClaimCostItem {
  id: string;
  costCategory: string;
  description: string;
  quantity: number;
  unit: string;
  unitRate: number;
  claimedTotal: number;
  approvedTotal: number;
  remarks?: string | null;
}

export interface SerializedContractClaim {
  id: string;
  claimNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  contractId: string;
  contractNo: string;
  contractTitle: string;
  clientName: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  claimTitle: string;
  clauseReference: string;
  claimCategory: string;
  eventStartDate: string;
  eventEndDate?: string | null;
  noticeDate: string;
  noticeRef?: string | null;
  detailedSubmissionDate?: string | null;
  eotDaysClaimed: number;
  financialAmountClaimed: number;
  eotDaysApproved: number;
  financialAmountApproved: number;
  status: string;
  justification: string;
  contemporaryRecords?: string | null;
  engineerDeterminationRef?: string | null;
  engineerDeterminationNotes?: string | null;
  leadClaimEngineer: string;
  approvedBy: string;
  costs: SerializedClaimCostItem[];
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  claims: SerializedContractClaim[];
  projects: ProjectOption[];
}

const CATEGORY_MAP: Record<
  string,
  { label: string; amharic: string; icon: any; badgeClass: string }
> = {
  RIGHT_OF_WAY_DELAY: {
    label: "Right of Way (RoW) Delay",
    amharic: "የወሰን ማስከበር መዘግየት",
    icon: Compass,
    badgeClass: "bg-red-100 text-red-800 border-red-200",
  },
  ADVERSE_WEATHER: {
    label: "Adverse Weather (Cl. 8.4c)",
    amharic: "አስከፊ የአየር ሁኔታ",
    icon: CloudFogIcon,
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
  },
  LATE_DRAWINGS_INSTRUCTIONS: {
    label: "Late Drawings & Instructions",
    amharic: "የዲዛይንና ትዕዛዝ መዘግየት",
    icon: Layers,
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  EMPLOYER_SUSPENSION: {
    label: "Employer Suspension (Cl. 8.8)",
    amharic: "የአሰሪው የስራ ማቆም ትዕዛዝ",
    icon: AlertOctagon,
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
  },
  PRICE_ADJUSTMENT: {
    label: "Price Escalation & Cost Shift",
    amharic: "የዋጋ ማስተካከያና ንረት",
    icon: TrendingUp,
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  VARIATION_IMPACT: {
    label: "Variation Scope Disruption",
    amharic: "የስራ ለውጥ መዛባት",
    icon: Scale,
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
  },
  FORCE_MAJEURE: {
    label: "Force Majeure / Exceptional Event",
    amharic: "ከአቅም በላይ የሆነ ክስተት",
    icon: AlertTriangle,
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
  },
};

function CloudFogIcon(props: any) {
  return <Clock {...props} />;
}

const STATUS_MAP: Record<
  string,
  { label: string; badgeClass: string; icon: any }
> = {
  NOTICE_SUBMITTED: {
    label: "28-Day Notice Served",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 font-semibold",
    icon: Clock,
  },
  DETAILED_CLAIM_FILED: {
    label: "42-Day Particulars Filed",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300 font-semibold",
    icon: FileText,
  },
  UNDER_ENGINEER_REVIEW: {
    label: "Under Engineer Review",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-300",
    icon: Clock,
  },
  DETERMINED_PARTIAL: {
    label: "Partially Determined (Cl. 3.5)",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    icon: CheckCircle2,
  },
  DETERMINED_FULL: {
    label: "Fully Approved as Claimed",
    badgeClass: "bg-green-200 text-green-950 border-green-400 font-black",
    icon: ShieldCheck,
  },
  REJECTED: {
    label: "Engineer Rejected",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
    icon: X,
  },
  REFERRED_TO_DAB: {
    label: "Referred to DAB (Cl. 20.2)",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300 font-bold",
    icon: Gavel,
  },
  SETTLED: {
    label: "Settled / Paid on IPC",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-300 font-bold",
    icon: CheckCircle2,
  },
};

export function OF045ClientView({ claims, projects }: Props) {
  const settings = useCompanySettings();

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<"all" | "eot" | "financial" | "milestones">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Single Modal Inspection
  const [inspectModalClaim, setInspectModalClaim] = useState<SerializedContractClaim | null>(null);

  // Filtered dataset
  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      // Tab filtering
      if (activeTab === "eot") {
        if (c.eotDaysClaimed <= 0) return false;
      } else if (activeTab === "financial") {
        if (Number(c.financialAmountClaimed) <= 0) return false;
      } else if (activeTab === "milestones") {
        if (!c.noticeDate && !c.detailedSubmissionDate) return false;
      }

      // Dropdown Project Filter
      if (selectedProjectId !== "ALL" && c.projectId !== selectedProjectId) {
        return false;
      }

      // Category Filter
      if (selectedCategory !== "ALL" && c.claimCategory !== selectedCategory) {
        return false;
      }

      // Status Filter
      if (selectedStatus !== "ALL" && c.status !== selectedStatus) {
        return false;
      }

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesNo = c.claimNo.toLowerCase().includes(query);
        const matchesTitle = c.claimTitle.toLowerCase().includes(query);
        const matchesJust = c.justification.toLowerCase().includes(query);
        const matchesPrj = c.projectName.toLowerCase().includes(query) || c.projectCode.toLowerCase().includes(query);
        const matchesClient = c.clientName.toLowerCase().includes(query);
        const matchesClause = c.clauseReference.toLowerCase().includes(query);
        const matchesNotice = (c.noticeRef || "").toLowerCase().includes(query);
        if (!matchesNo && !matchesTitle && !matchesJust && !matchesPrj && !matchesClient && !matchesClause && !matchesNotice) {
          return false;
        }
      }

      return true;
    });
  }, [claims, activeTab, selectedProjectId, selectedCategory, selectedStatus, searchQuery]);

  // Aggregate KPIs
  const kpis = useMemo(() => {
    let totalClaimsCount = claims.length;
    let totalFinancialClaimed = 0;
    let totalFinancialApproved = 0;
    let totalEotDaysClaimed = 0;
    let totalEotDaysApproved = 0;
    let pendingClaimsCount = 0;
    let determinedClaimsCount = 0;

    claims.forEach((c) => {
      totalFinancialClaimed += Number(c.financialAmountClaimed || 0);
      totalFinancialApproved += Number(c.financialAmountApproved || 0);
      totalEotDaysClaimed += Number(c.eotDaysClaimed || 0);
      totalEotDaysApproved += Number(c.eotDaysApproved || 0);

      if (c.status === "DETERMINED_FULL" || c.status === "DETERMINED_PARTIAL" || c.status === "SETTLED") {
        determinedClaimsCount++;
      } else if (c.status === "NOTICE_SUBMITTED" || c.status === "DETAILED_CLAIM_FILED" || c.status === "UNDER_ENGINEER_REVIEW") {
        pendingClaimsCount++;
      }
    });

    const recoveryRate =
      totalFinancialClaimed > 0
        ? (totalFinancialApproved / totalFinancialClaimed) * 100
        : 0;

    return {
      totalClaimsCount,
      totalFinancialClaimed,
      totalFinancialApproved,
      totalEotDaysClaimed,
      totalEotDaysApproved,
      pendingClaimsCount,
      determinedClaimsCount,
      recoveryRate,
    };
  }, [claims]);

  // Export to Styled Excel (.xls)
  const handleExportExcel = () => {
    const selectedPrjName =
      selectedProjectId === "ALL"
        ? "All Operational Project Sites"
        : projects.find((p) => p.id === selectedProjectId)?.name || "Selected Project";

    const excelData = {
      generatedAt: new Date().toISOString().split("T")[0],
      generatedBy: "Senior Claims & Contracts Specialist",
      filterProject: selectedPrjName,
      filterCategory: selectedCategory === "ALL" ? "All Categories" : selectedCategory,
      totalClaimsCount: kpis.totalClaimsCount,
      totalFinancialClaimed: kpis.totalFinancialClaimed,
      totalFinancialApproved: kpis.totalFinancialApproved,
      totalEotDaysClaimed: kpis.totalEotDaysClaimed,
      totalEotDaysApproved: kpis.totalEotDaysApproved,
      pendingClaimsCount: kpis.pendingClaimsCount,
      determinedClaimsCount: kpis.determinedClaimsCount,
      items: filteredClaims.map((c) => ({
        id: c.id,
        claimNo: c.claimNo,
        formCode: c.formCode,
        docRef: c.docRef,
        contractNo: c.contractNo,
        contractTitle: c.contractTitle,
        clientName: c.clientName,
        projectName: c.projectName,
        projectCode: c.projectCode,
        claimTitle: c.claimTitle,
        clauseReference: c.clauseReference,
        claimCategory: c.claimCategory,
        eventStartDate: c.eventStartDate,
        eventEndDate: c.eventEndDate,
        noticeDate: c.noticeDate,
        noticeRef: c.noticeRef,
        detailedSubmissionDate: c.detailedSubmissionDate,
        eotDaysClaimed: c.eotDaysClaimed,
        financialAmountClaimed: c.financialAmountClaimed,
        eotDaysApproved: c.eotDaysApproved,
        financialAmountApproved: c.financialAmountApproved,
        status: c.status,
        justification: c.justification,
        contemporaryRecords: c.contemporaryRecords,
        engineerDeterminationRef: c.engineerDeterminationRef,
        engineerDeterminationNotes: c.engineerDeterminationNotes,
        leadClaimEngineer: c.leadClaimEngineer,
        approvedBy: c.approvedBy,
        costs: c.costs.map((k) => ({
          costCategory: k.costCategory,
          description: k.description,
          quantity: k.quantity,
          unit: k.unit,
          unitRate: k.unitRate,
          claimedTotal: k.claimedTotal,
          approvedTotal: k.approvedTotal,
          remarks: k.remarks,
        })),
      })),
    };

    const xml = buildOF045ClaimExcelXml(excelData, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });

    const filename = `OF-045_Contractor_Claims_Register_${new Date().toISOString().split("T")[0]}.xls`;
    downloadStyledExcelFile(xml, filename);
  };

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE DOSSIER BANNER */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 text-white p-6 sm:p-8 rounded-3xl shadow-2xl border border-amber-500/20 relative overflow-hidden print:border-none print:shadow-none print:bg-white print:text-black print:p-0">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80 print:border-black">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 tracking-wider">
                FORM OF/AGA/CON/045
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700">
                MODEL CLM-01
              </span>
              <span className="text-xs text-amber-200/80 font-medium">
                FIDIC Red Book (1999/2017) Sub-Clause 20.1 &amp; 8.4 &bull; PPA 2011 Works
              </span>
            </div>

            <div>
              <div className="text-xs font-semibold text-amber-400">
                {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} &bull; {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white print:text-black">
                የኮንትራክተሩ የይገባኛል ጥያቄ እና የጊዜ ማራዘሚያ ማረጋገጫ መዝገብ
              </h1>
              <p className="text-sm font-semibold text-amber-200 print:text-slate-700">
                Contractor Formal Notice of Claim &amp; Extension of Time (EOT) Register
              </p>
            </div>

            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed print:text-slate-600">
              Statutory claims administration ledger auditing 28-day notices, 42-day detailed cost substantiations, contemporary site diary &amp; weather records, schedule delay critical path impacts, and Engineer determinations under FIDIC Clause 20.1.
            </p>
          </div>

          {/* Action Dispatcher (Hidden on Print) */}
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <Link
              href="/contracts/claims"
              className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-1.5 shadow"
            >
              <ArrowLeft className="w-4 h-4" />
              Claims Hub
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
              <span className="text-xs uppercase font-bold tracking-wider">Formal Claims Filed</span>
              <Gavel className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white print:text-black">
              {kpis.totalClaimsCount}
              <span className="text-xs font-normal text-slate-400 ml-1">Disputes</span>
            </div>
            <div className="text-[11px] text-amber-300/80 mt-1">
              {kpis.determinedClaimsCount} determined &bull; {kpis.pendingClaimsCount} under review
            </div>
          </div>

          <div className="bg-slate-900/80 border border-amber-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-amber-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Financial Claimed</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-300 print:text-black">
              {kpis.totalFinancialClaimed.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-amber-400/80 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              {kpis.totalFinancialApproved.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB certified
            </div>
          </div>

          <div className="bg-slate-900/80 border border-blue-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-blue-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Time Extension (EOT)</span>
              <Clock className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-blue-300 print:text-black">
              {kpis.totalEotDaysClaimed}
              <span className="text-xs font-normal text-blue-400/80 ml-1">Days</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              +{kpis.totalEotDaysApproved} days Engineer certified
            </div>
          </div>

          <div className="bg-slate-900/80 border border-emerald-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-emerald-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Recovery Success Ratio</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-300 print:text-black">
              {kpis.recoveryRate.toFixed(1)}%
            </div>
            <div className="text-[11px] text-emerald-400/80 mt-1">
              Certified settlement percentage
            </div>
          </div>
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
              Master Register ({claims.length})
            </button>
            <button
              onClick={() => setActiveTab("eot")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "eot"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Time Extensions (EOT)
            </button>
            <button
              onClick={() => setActiveTab("financial")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "financial"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Financial &amp; Idling Costs
            </button>
            <button
              onClick={() => setActiveTab("milestones")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "milestones"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Statutory 28/42-Day Milestones
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-800">{filteredClaims.length}</span> of {claims.length} claims
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search claim #, title, clause..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>

          {/* Project Filter */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          >
            <option value="ALL">All Project Sites ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          >
            <option value="ALL">All Claim Categories</option>
            <option value="RIGHT_OF_WAY_DELAY">Right of Way (RoW) Delay</option>
            <option value="ADVERSE_WEATHER">Adverse Weather (Cl. 8.4c)</option>
            <option value="LATE_DRAWINGS_INSTRUCTIONS">Late Drawings &amp; Instructions</option>
            <option value="EMPLOYER_SUSPENSION">Employer Suspension</option>
            <option value="PRICE_ADJUSTMENT">Price Escalation</option>
            <option value="VARIATION_IMPACT">Variation Scope Disruption</option>
            <option value="FORCE_MAJEURE">Force Majeure</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          >
            <option value="ALL">All Adjudication Statuses</option>
            <option value="NOTICE_SUBMITTED">28-Day Notice Served</option>
            <option value="DETAILED_CLAIM_FILED">42-Day Particulars Filed</option>
            <option value="UNDER_ENGINEER_REVIEW">Under Engineer Review</option>
            <option value="DETERMINED_PARTIAL">Partially Determined</option>
            <option value="DETERMINED_FULL">Fully Approved</option>
            <option value="REJECTED">Engineer Rejected</option>
            <option value="REFERRED_TO_DAB">Referred to DAB</option>
            <option value="SETTLED">Settled / Paid on IPC</option>
          </select>
        </div>
      </div>

      {/* 4. MAIN REGISTER TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Gavel className="w-4 h-4 text-amber-600" />
              Contractor Claims Master Register (Form OF-045)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Audited statutory claims, 28-day notice time-bar tracking, EOT calendar delays, and Engineer determinations.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {filteredClaims.length} Claims
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase text-[11px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3">Claim No. &amp; Notice</th>
                <th className="py-3 px-3">Project &amp; Client</th>
                <th className="py-3 px-3">Category &amp; Clause</th>
                <th className="py-3 px-3">Disruption Event &amp; Scope</th>
                <th className="py-3 px-3 text-center">EOT Clm / Appr</th>
                <th className="py-3 px-3 text-right">Claimed (ETB)</th>
                <th className="py-3 px-3 text-right">Certified (ETB)</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <Gavel className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No claims matching the active filters.
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim, idx) => {
                  const catMeta = CATEGORY_MAP[claim.claimCategory] || CATEGORY_MAP.VARIATION_IMPACT;
                  const statMeta = STATUS_MAP[claim.status] || STATUS_MAP.NOTICE_SUBMITTED;
                  const CatIcon = catMeta.icon;
                  const isExpanded = expandedId === claim.id;

                  return (
                    <tr
                      key={claim.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isExpanded ? "bg-amber-50/30" : idx % 2 === 1 ? "bg-slate-50/30" : ""
                      }`}
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          {claim.claimNo}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDeterministicDate(claim.noticeDate)}
                        </div>
                        {claim.noticeRef && (
                          <div className="text-[10px] text-slate-400 truncate max-w-[130px]">
                            {claim.noticeRef}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {claim.projectName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <span className="font-semibold text-amber-700">{claim.projectCode}</span>
                          <span>&bull; {claim.clientName}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${catMeta.badgeClass}`}
                        >
                          <CatIcon className="w-3 h-3" />
                          {catMeta.label}
                        </span>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {claim.clauseReference}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {claim.claimTitle}
                        </div>
                        <div className="line-clamp-2 text-slate-600 text-[11px] mt-0.5 leading-snug">
                          {claim.justification}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap font-mono">
                        <div className="font-bold text-amber-800">
                          +{claim.eotDaysClaimed} d
                        </div>
                        <div className="text-[11px] text-emerald-700 font-bold">
                          +{claim.eotDaysApproved} d certified
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-800 whitespace-nowrap">
                        {Number(claim.financialAmountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {Number(claim.financialAmountApproved).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] border ${statMeta.badgeClass}`}
                        >
                          <statMeta.icon className="w-3 h-3" />
                          {statMeta.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap print:hidden">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectModalClaim(claim)}
                            title="Inspect Official Claim Dossier"
                            className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : claim.id)}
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
            {filteredClaims.length > 0 && (
              <tfoot className="bg-slate-900 text-white font-bold text-xs">
                <tr>
                  <td colSpan={5} className="py-3 px-3 text-right uppercase tracking-wider">
                    Total Filtered Claims:
                  </td>
                  <td className="py-3 px-3 text-center font-mono text-amber-300">
                    +{filteredClaims.reduce((acc, c) => acc + c.eotDaysClaimed, 0)} d / +{filteredClaims.reduce((acc, c) => acc + c.eotDaysApproved, 0)} d
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-amber-300">
                    {filteredClaims
                      .reduce((acc, c) => acc + Number(c.financialAmountClaimed), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-300">
                    {filteredClaims
                      .reduce((acc, c) => acc + Number(c.financialAmountApproved), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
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
            <ShieldCheck className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              4-Tier Statutory Governance Sign-Off Matrix
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Standard: FIDIC Red Book Sub-Clause 20.1 &bull; PPA 2011 Works
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Tier 1 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              1. Prepared By (Claims Specialist)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Dawit Kebede
            </div>
            <div className="text-[11px] text-slate-500">
              Senior Claims &amp; Contracts Specialist
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              28-Day Notice Formally Served
            </div>
          </div>

          {/* Tier 2 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              2. Delay Audited (Planning Engineer)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Yared Tesfaye
            </div>
            <div className="text-[11px] text-slate-500">
              Planning &amp; Critical Path Delay Analyst
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Critical Path Delay Substantiated
            </div>
          </div>

          {/* Tier 3 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              3. Certified By (Supervising RE)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Fikru Haile
            </div>
            <div className="text-[11px] text-slate-500">
              Supervising Consultant Resident Engineer
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-amber-600 font-medium flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Clause 3.5 Determination Rendered
            </div>
          </div>

          {/* Tier 4 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              4. Approved By (Project Director)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Ato Solomon Tadesse
            </div>
            <div className="text-[11px] text-slate-500">
              Managing Director &amp; Project Director
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Settlement &amp; Legal Sign-off Complete
            </div>
          </div>
        </div>
      </div>

      {/* 6. SINGLE CLAIM INSPECTION MODAL */}
      {inspectModalClaim && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white p-6 relative">
              <button
                onClick={() => setInspectModalClaim(null)}
                className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                  FORM OF/AGA/CON/045
                </span>
                <span className="text-xs text-slate-300">
                  Model CLM-01 &bull; FIDIC Sub-Clause 20.1 &amp; 8.4
                </span>
              </div>

              <h3 className="text-xl font-black text-white">
                Formal Notice of Claim &amp; Extension of Time
              </h3>
              <p className="text-xs text-amber-200/80 mt-0.5">
                የኮንትራክተሩ ይገባኛል ጥያቄ እና የጊዜ ማራዘሚያ ሰነድ
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Claim Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Claim Ref No.
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {inspectModalClaim.claimNo}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    28-Day Notice Date
                  </span>
                  <span className="font-medium text-slate-800">
                    {formatDeterministicDate(inspectModalClaim.noticeDate)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Notice Letter Ref
                  </span>
                  <span className="font-mono font-bold text-amber-800">
                    {inspectModalClaim.noticeRef || "Direct Notice"}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Project &amp; Contract
                  </span>
                  <span className="font-bold text-slate-900">
                    {inspectModalClaim.projectName} ({inspectModalClaim.projectCode})
                  </span>
                  <div className="text-[11px] text-slate-500">
                    Contract: {inspectModalClaim.contractNo} &bull; {inspectModalClaim.clientName}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Clause Reference
                  </span>
                  <span className="font-bold text-slate-800">
                    {inspectModalClaim.clauseReference}
                  </span>
                </div>
              </div>

              {/* Subject & Detailed Justification */}
              <div className="space-y-1.5">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                  Claim Subject &amp; Event Details
                </span>
                <div className="font-bold text-slate-900 text-sm">
                  {inspectModalClaim.claimTitle}
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed mt-2 whitespace-pre-wrap">
                  {inspectModalClaim.justification}
                </div>
              </div>

              {/* Quantum Box: Time & Cost Comparison */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-2xl space-y-1">
                  <span className="text-[10px] uppercase font-bold text-amber-800 block">
                    Extension of Time (EOT)
                  </span>
                  <div className="text-lg font-mono font-black text-amber-900">
                    +{inspectModalClaim.eotDaysClaimed} Calendar Days Requested
                  </div>
                  <div className="text-[11px] text-emerald-700 font-bold">
                    +{inspectModalClaim.eotDaysApproved} Days Certified by Engineer
                  </div>
                </div>

                <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-1">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">
                    Additional Financial Compensation
                  </span>
                  <div className="text-lg font-mono font-black text-amber-900">
                    {Number(inspectModalClaim.financialAmountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                  <div className="text-[11px] text-emerald-700 font-bold">
                    {Number(inspectModalClaim.financialAmountApproved).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB Certified
                  </div>
                </div>
              </div>

              {/* Itemized Cost Breakdown */}
              {inspectModalClaim.costs.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                    Itemized Cost Substantiation Breakdown
                  </span>
                  <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-150 text-xs">
                    {inspectModalClaim.costs.map((c, i) => (
                      <div key={i} className="p-3 flex justify-between items-center bg-slate-50/40">
                        <div>
                          <span className="font-bold text-slate-800 block">{c.description}</span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Category: {c.costCategory} &bull; {Number(c.quantity).toLocaleString()} {c.unit} @ {Number(c.unitRate).toLocaleString()} ETB
                          </span>
                        </div>
                        <div className="text-right font-mono">
                          <span className="font-bold text-amber-900 block">
                            {Number(c.claimedTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </span>
                          {Number(c.approvedTotal) > 0 && (
                            <span className="text-[10px] text-emerald-600 font-semibold">
                              Approved: {Number(c.approvedTotal).toLocaleString()} ETB
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Contemporary Records */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Contemporary Records &amp; Verification Evidence
                </span>
                {inspectModalClaim.contemporaryRecords || "Site Daily Diaries (OF-005/028), Weather Logs, and Minutes of Meeting"}
              </div>

              {/* Determination Remarks */}
              {inspectModalClaim.engineerDeterminationNotes && (
                <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200 text-xs text-slate-800">
                  <span className="text-[10px] uppercase font-bold text-blue-700 block mb-1">
                    Engineer Determination Notes ({inspectModalClaim.engineerDeterminationRef || "Cl. 3.5"})
                  </span>
                  {inspectModalClaim.engineerDeterminationNotes}
                </div>
              )}

              {/* Signatures Footer */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Lead Claims Specialist:</span>
                  <span className="font-bold text-slate-800">{inspectModalClaim.leadClaimEngineer}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Approved By (Director):</span>
                  <span className="font-bold text-slate-800">{inspectModalClaim.approvedBy}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setInspectModalClaim(null)}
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
