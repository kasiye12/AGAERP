"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  HardHat,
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
  ExternalLink,
  ShieldCheck,
  AlertOctagon,
  Calendar,
  Layers,
  Wrench,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF028SiteInstructionExcelXml,
  downloadStyledExcelFile,
  OF028SiteInstructionItem,
} from "@/lib/styledExcelExport";

export interface SerializedSiteInstruction {
  id: string;
  instructionNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  title: string;
  instructionType: string;
  priority: string;
  issuanceDate: string;
  issuanceDateEth?: string | null;
  complianceDeadline?: string | null;
  statutoryConfirmation2Day?: string | null;
  isOralConfirmation: boolean;
  locationChainage: string;
  structureElement: string;
  drawingReferences?: string | null;
  instructionDetails: string;
  costImpactType: string;
  estimatedCostImpact: number;
  timeImpactType: string;
  estimatedDelayDays: number;
  status: string;
  linkedVariationOrderRef?: string | null;
  linkedClaimRef?: string | null;
  issuingEngineer: string;
  supervisingFirm: string;
  contractorRepresentative: string;
  qaQcInspector?: string | null;
  commercialQsReviewer?: string | null;
  acknowledgedAt?: string | null;
  acknowledgmentRemarks?: string | null;
  completionNotes?: string | null;
  inspectedAt?: string | null;
  inspectedBy?: string | null;
  securityHash?: string | null;
  securityLevel: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  projectLocation?: string | null;
  contractId?: string | null;
  contractNo?: string | null;
  contractTitle?: string | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  instructions: SerializedSiteInstruction[];
  projects: ProjectOption[];
}

const TYPE_MAP: Record<
  string,
  { label: string; amharic: string; icon: any; badgeClass: string }
> = {
  TECHNICAL_MODIFICATION: {
    label: "Technical Modification",
    amharic: "የቴክኒክ ማሻሻያ",
    icon: Wrench,
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
  },
  WORK_SUSPENSION: {
    label: "Work Suspension",
    amharic: "የስራ ማቆም ትዕዛዝ",
    icon: AlertOctagon,
    badgeClass: "bg-red-100 text-red-800 border-red-200",
  },
  VARIATION_DIRECTIVE: {
    label: "Variation Directive",
    amharic: "የስራ ለውጥ መመሪያ",
    icon: TrendingUp,
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
  },
  DEFECT_RECTIFICATION: {
    label: "Defect Rectification",
    amharic: "የስህተት እርማት ማሳሰቢያ",
    icon: AlertTriangle,
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  URGENT_SAFETY_HSE: {
    label: "Urgent Safety (HSE)",
    amharic: "አስቸኳይ የደህንነት ትዕዛዝ",
    icon: HardHat,
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
  },
  METHOD_STATEMENT_REVISION: {
    label: "Method Revision",
    amharic: "የአሰራር ዘዴ ክለሳ",
    icon: Layers,
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
  },
};

const STATUS_MAP: Record<
  string,
  { label: string; badgeClass: string; icon: any }
> = {
  ISSUED: {
    label: "Issued / Pending Acknowledgment",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    icon: Clock,
  },
  ACKNOWLEDGED: {
    label: "Acknowledged by Contractor",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: FileText,
  },
  IN_PROGRESS: {
    label: "Execution In Progress",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Wrench,
  },
  COMPLETED_INSPECTED: {
    label: "Inspected & Completed",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    icon: CheckCircle2,
  },
  REFERRED_TO_VARIATION: {
    label: "Referred to Variation (VO)",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200 font-bold",
    icon: TrendingUp,
  },
  REFERRED_TO_CLAIM: {
    label: "Referred to Claim (Cl. 20.1)",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200 font-bold",
    icon: AlertTriangle,
  },
  DISPUTED_CANCELLED: {
    label: "Disputed / Cancelled",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    icon: X,
  },
};

export function OF028ClientView({ instructions, projects }: Props) {
  const settings = useCompanySettings();

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<"all" | "variations" | "defects" | "safety">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedPriority, setSelectedPriority] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Single Modal Inspection
  const [inspectModalInstruction, setInspectModalInstruction] = useState<SerializedSiteInstruction | null>(null);

  // Filtered dataset
  const filteredInstructions = useMemo(() => {
    return instructions.filter((inst) => {
      // Tab filtering
      if (activeTab === "variations") {
        if (
          inst.instructionType !== "VARIATION_DIRECTIVE" &&
          !inst.linkedVariationOrderRef &&
          Number(inst.estimatedCostImpact) <= 0
        ) {
          return false;
        }
      } else if (activeTab === "defects") {
        if (inst.instructionType !== "DEFECT_RECTIFICATION" && inst.instructionType !== "TECHNICAL_MODIFICATION") {
          return false;
        }
      } else if (activeTab === "safety") {
        if (inst.instructionType !== "URGENT_SAFETY_HSE" && inst.instructionType !== "WORK_SUSPENSION" && inst.priority !== "URGENT_IMMEDIATE") {
          return false;
        }
      }

      // Dropdown Project Filter
      if (selectedProjectId !== "ALL" && inst.projectId !== selectedProjectId) {
        return false;
      }

      // Type Filter
      if (selectedType !== "ALL" && inst.instructionType !== selectedType) {
        return false;
      }

      // Priority Filter
      if (selectedPriority !== "ALL" && inst.priority !== selectedPriority) {
        return false;
      }

      // Status Filter
      if (selectedStatus !== "ALL" && inst.status !== selectedStatus) {
        return false;
      }

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesNo = inst.instructionNo.toLowerCase().includes(query);
        const matchesTitle = inst.title.toLowerCase().includes(query);
        const matchesDesc = inst.instructionDetails.toLowerCase().includes(query);
        const matchesPrj = inst.projectName.toLowerCase().includes(query) || inst.projectCode.toLowerCase().includes(query);
        const matchesLoc = inst.locationChainage.toLowerCase().includes(query);
        const matchesEng = inst.issuingEngineer.toLowerCase().includes(query);
        const matchesVo = (inst.linkedVariationOrderRef || "").toLowerCase().includes(query);
        if (!matchesNo && !matchesTitle && !matchesDesc && !matchesPrj && !matchesLoc && !matchesEng && !matchesVo) {
          return false;
        }
      }

      return true;
    });
  }, [instructions, activeTab, selectedProjectId, selectedType, selectedPriority, selectedStatus, searchQuery]);

  // Aggregate KPIs
  const kpis = useMemo(() => {
    let totalInstructions = instructions.length;
    let activeCount = 0;
    let completedCount = 0;
    let totalCostImpact = 0;
    let totalDelayDays = 0;
    let urgentCount = 0;
    let variationsReferredCount = 0;

    instructions.forEach((inst) => {
      if (inst.status === "ISSUED" || inst.status === "ACKNOWLEDGED" || inst.status === "IN_PROGRESS") {
        activeCount++;
      } else if (inst.status === "COMPLETED_INSPECTED") {
        completedCount++;
      }

      if (inst.status === "REFERRED_TO_VARIATION" || inst.linkedVariationOrderRef) {
        variationsReferredCount++;
      }

      if (inst.priority === "URGENT_IMMEDIATE" || inst.priority === "HIGH") {
        urgentCount++;
      }

      totalCostImpact += Number(inst.estimatedCostImpact || 0);
      totalDelayDays += Number(inst.estimatedDelayDays || 0);
    });

    return {
      totalInstructions,
      activeCount,
      completedCount,
      totalCostImpact,
      totalDelayDays,
      urgentCount,
      variationsReferredCount,
    };
  }, [instructions]);

  // Export to Styled Excel (.xls)
  const handleExportExcel = () => {
    const selectedPrjName =
      selectedProjectId === "ALL"
        ? "All Operational Projects"
        : projects.find((p) => p.id === selectedProjectId)?.name || "Selected Project";

    const excelData = {
      generatedAt: new Date().toISOString().split("T")[0],
      generatedBy: "Consultant Resident Engineer / TNT Lead QS",
      filterProject: selectedPrjName,
      filterType: selectedType === "ALL" ? "All Directive Types" : selectedType,
      totalInstructions: kpis.totalInstructions,
      activeCount: kpis.activeCount,
      completedCount: kpis.completedCount,
      totalCostImpact: kpis.totalCostImpact,
      totalDelayDays: kpis.totalDelayDays,
      urgentCount: kpis.urgentCount,
      variationsReferredCount: kpis.variationsReferredCount,
      items: filteredInstructions.map((inst) => ({
        id: inst.id,
        instructionNo: inst.instructionNo,
        formCode: inst.formCode,
        docRef: inst.docRef,
        issueNo: inst.issueNo,
        title: inst.title,
        instructionType: inst.instructionType,
        priority: inst.priority,
        issuanceDate: inst.issuanceDate,
        issuanceDateEth: inst.issuanceDateEth,
        complianceDeadline: inst.complianceDeadline,
        statutoryConfirmation2Day: inst.statutoryConfirmation2Day,
        isOralConfirmation: inst.isOralConfirmation,
        locationChainage: inst.locationChainage,
        structureElement: inst.structureElement,
        drawingReferences: inst.drawingReferences,
        instructionDetails: inst.instructionDetails,
        costImpactType: inst.costImpactType,
        estimatedCostImpact: inst.estimatedCostImpact,
        timeImpactType: inst.timeImpactType,
        estimatedDelayDays: inst.estimatedDelayDays,
        status: inst.status,
        linkedVariationOrderRef: inst.linkedVariationOrderRef,
        linkedClaimRef: inst.linkedClaimRef,
        issuingEngineer: inst.issuingEngineer,
        supervisingFirm: inst.supervisingFirm,
        contractorRepresentative: inst.contractorRepresentative,
        qaQcInspector: inst.qaQcInspector,
        commercialQsReviewer: inst.commercialQsReviewer,
        acknowledgedAt: inst.acknowledgedAt,
        projectName: inst.projectName,
        projectCode: inst.projectCode,
        contractNo: inst.contractNo,
      })),
    };

    const xml = buildOF028SiteInstructionExcelXml(excelData, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });

    const filename = `OF-028_Site_Instructions_Register_${new Date().toISOString().split("T")[0]}.xls`;
    downloadStyledExcelFile(xml, filename);
  };

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE DOSSIER BANNER */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white p-6 sm:p-8 rounded-3xl shadow-2xl border border-blue-500/20 relative overflow-hidden print:border-none print:shadow-none print:bg-white print:text-black print:p-0">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80 print:border-black">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-blue-500/20 text-blue-300 border border-blue-500/40 tracking-wider">
                FORM OF/AGA/ENG/028
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700">
                MODEL SI-01
              </span>
              <span className="text-xs text-blue-200/80 font-medium">
                FIDIC Conditions of Contract (1999/2017) Clause 3.3 &bull; PPA 2011 Works Standard
              </span>
            </div>

            <div>
              <div className="text-xs font-semibold text-blue-400">
                {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} &bull; {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white print:text-black">
                የኢንጂነሩ ሳይት ትዕዛዝና ማሳሰቢያ መዝገብ
              </h1>
              <p className="text-sm font-semibold text-blue-200 print:text-slate-700">
                Site Instruction (SI) &amp; Resident Engineer's Directives Register
              </p>
            </div>

            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed print:text-slate-600">
              Contractual governance dossier tracking formal written site directives, 2-day oral confirmation compliance (FIDIC Cl. 3.3), technical modifications, quality defect remedial instructions, work suspensions, and downstream variation order/claim linkages.
            </p>
          </div>

          {/* Action Dispatcher (Hidden on Print) */}
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <Link
              href="/projects/instructions"
              className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-1.5 shadow"
            >
              <ArrowLeft className="w-4 h-4" />
              Directives Hub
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
              className="px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg transition flex items-center gap-2"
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
              <span className="text-xs uppercase font-bold tracking-wider">Total Directives</span>
              <HardHat className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white print:text-black">
              {kpis.totalInstructions}
              <span className="text-xs font-normal text-slate-400 ml-1">Issued</span>
            </div>
            <div className="text-[11px] text-blue-300/80 mt-1">
              {kpis.activeCount} active in execution
            </div>
          </div>

          <div className="bg-slate-900/80 border border-amber-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-amber-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Potential Cost Impact</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-300 print:text-black">
              {kpis.totalCostImpact.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-amber-400/80 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-amber-300/80 mt-1">
              {kpis.variationsReferredCount} referred to Variation Orders
            </div>
          </div>

          <div className="bg-slate-900/80 border border-rose-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-rose-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Critical Schedule Delay</span>
              <Clock className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-rose-300 print:text-black">
              {kpis.totalDelayDays}
              <span className="text-xs font-normal text-rose-400/80 ml-1">Days</span>
            </div>
            <div className="text-[11px] text-rose-300/80 mt-1">
              {kpis.urgentCount} high / urgent immediate priority
            </div>
          </div>

          <div className="bg-slate-900/80 border border-emerald-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-emerald-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Verified Close-outs</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-300 print:text-black">
              {kpis.completedCount}
              <span className="text-xs font-normal text-emerald-400/80 ml-1">Inspected</span>
            </div>
            <div className="text-[11px] text-emerald-400/80 mt-1">
              Signed off by Consultant Resident Engineer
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
              Master Register ({instructions.length})
            </button>
            <button
              onClick={() => setActiveTab("variations")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "variations"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Cost &amp; Variation Impacts
            </button>
            <button
              onClick={() => setActiveTab("defects")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "defects"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Defects &amp; Quality Rectifications
            </button>
            <button
              onClick={() => setActiveTab("safety")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "safety"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Urgent Safety &amp; Suspensions
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-800">{filteredInstructions.length}</span> of {instructions.length} site instructions
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          {/* Search Input */}
          <div className="relative lg:col-span-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search SI #, subject, chainage..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Project Filter */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="ALL">All Project Sites ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="ALL">All Directive Types</option>
            <option value="TECHNICAL_MODIFICATION">Technical Modification</option>
            <option value="WORK_SUSPENSION">Work Suspension</option>
            <option value="VARIATION_DIRECTIVE">Variation Directive</option>
            <option value="DEFECT_RECTIFICATION">Defect Rectification</option>
            <option value="URGENT_SAFETY_HSE">Urgent Safety (HSE)</option>
            <option value="METHOD_STATEMENT_REVISION">Method Revision</option>
          </select>

          {/* Priority Filter */}
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT_IMMEDIATE">Urgent Immediate</option>
            <option value="HIGH">High Priority</option>
            <option value="NORMAL">Normal Priority</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ISSUED">Issued / Pending Acknowledgment</option>
            <option value="ACKNOWLEDGED">Acknowledged by Contractor</option>
            <option value="IN_PROGRESS">Execution In Progress</option>
            <option value="COMPLETED_INSPECTED">Inspected &amp; Completed</option>
            <option value="REFERRED_TO_VARIATION">Referred to Variation (VO)</option>
            <option value="REFERRED_TO_CLAIM">Referred to Claim (Cl. 20.1)</option>
          </select>
        </div>
      </div>

      {/* 4. MAIN REGISTER TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <HardHat className="w-4 h-4 text-blue-600" />
              Site Instructions Master Register (Form OF-028)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Statutory log of written instructions, 2-day confirmations, impact assessments, and VO references.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {filteredInstructions.length} Directives
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase text-[11px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3">SI No. &amp; Date</th>
                <th className="py-3 px-3">Project &amp; Location</th>
                <th className="py-3 px-3">Directive Type</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Instruction Subject &amp; Scope</th>
                <th className="py-3 px-3 text-center">Oral Conf.</th>
                <th className="py-3 px-3 text-right">Cost Impact (ETB)</th>
                <th className="py-3 px-3 text-center">Delay</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredInstructions.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <HardHat className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No site instructions matching the active filters.
                  </td>
                </tr>
              ) : (
                filteredInstructions.map((inst, idx) => {
                  const typeMeta = TYPE_MAP[inst.instructionType] || TYPE_MAP.TECHNICAL_MODIFICATION;
                  const statMeta = STATUS_MAP[inst.status] || STATUS_MAP.ISSUED;
                  const TypeIcon = typeMeta.icon;
                  const isExpanded = expandedId === inst.id;

                  let prioClass = "bg-slate-100 text-slate-700 border-slate-300";
                  if (inst.priority === "URGENT_IMMEDIATE") {
                    prioClass = "bg-rose-100 text-rose-800 border-rose-300 font-bold animate-pulse";
                  } else if (inst.priority === "HIGH") {
                    prioClass = "bg-amber-100 text-amber-800 border-amber-300 font-bold";
                  }

                  return (
                    <tr
                      key={inst.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isExpanded ? "bg-blue-50/30" : idx % 2 === 1 ? "bg-slate-50/30" : ""
                      }`}
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          {inst.instructionNo}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDeterministicDate(inst.issuanceDate)}
                        </div>
                        {inst.issuanceDateEth && (
                          <div className="text-[10px] text-slate-400">
                            {inst.issuanceDateEth}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {inst.projectName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <span className="font-semibold text-blue-700">{inst.projectCode}</span>
                          <span>&bull; {inst.locationChainage}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 italic">
                          {inst.structureElement}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${typeMeta.badgeClass}`}
                        >
                          <TypeIcon className="w-3 h-3" />
                          {typeMeta.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] border ${prioClass}`}>
                          {inst.priority.replace("_", " ")}
                        </span>
                      </td>

                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {inst.title}
                        </div>
                        <div className="line-clamp-2 text-slate-600 text-[11px] mt-0.5 leading-snug">
                          {inst.instructionDetails}
                        </div>
                        {inst.drawingReferences && (
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            Ref: {inst.drawingReferences}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {inst.isOralConfirmation ? (
                          <span className="font-mono text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            YES (Oral)
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Written</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold whitespace-nowrap">
                        {Number(inst.estimatedCostImpact) > 0 ? (
                          <div className="text-amber-800">
                            +{Number(inst.estimatedCostImpact).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            <div className="text-[9px] text-slate-400 font-normal">
                              {inst.costImpactType.replace("_", " ")}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-normal">0.00</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center font-mono whitespace-nowrap">
                        {inst.estimatedDelayDays && inst.estimatedDelayDays > 0 ? (
                          <span className="font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                            +{inst.estimatedDelayDays} d
                          </span>
                        ) : (
                          <span className="text-slate-400">0 d</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statMeta.badgeClass}`}
                        >
                          <statMeta.icon className="w-3 h-3" />
                          {statMeta.label}
                        </span>
                        {inst.linkedVariationOrderRef && (
                          <div className="text-[10px] font-mono font-bold text-purple-700 mt-0.5">
                            VO: {inst.linkedVariationOrderRef}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap print:hidden">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectModalInstruction(inst)}
                            title="Inspect Official Site Instruction"
                            className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : inst.id)}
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
            {filteredInstructions.length > 0 && (
              <tfoot className="bg-slate-900 text-white font-bold text-xs">
                <tr>
                  <td colSpan={7} className="py-3 px-3 text-right uppercase tracking-wider">
                    Total Estimated Directive Impacts:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-amber-300">
                    {filteredInstructions
                      .reduce((acc, i) => acc + Number(i.estimatedCostImpact || 0), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                  <td className="py-3 px-3 text-center font-mono text-rose-300">
                    +{filteredInstructions.reduce((acc, i) => acc + Number(i.estimatedDelayDays || 0), 0)} d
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
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              4-Tier Statutory Governance Sign-Off Matrix
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Standard: FIDIC Red Book (1999/2017) Clause 3.3 &bull; PPA 2011 Works
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Tier 1 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              1. Issued By (Resident Engineer)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Fikru Haile
            </div>
            <div className="text-[11px] text-slate-500">
              Supervising Consultant Engineer
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Contractual Directive Issued (Cl. 3.3)
            </div>
          </div>

          {/* Tier 2 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              2. Received By (Contractor PM)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Dawit Tadesse
            </div>
            <div className="text-[11px] text-slate-500">
              TNT Resident Project Manager
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Written Receipt Formally Acknowledged
            </div>
          </div>

          {/* Tier 3 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              3. Quality Verified (QA/QC Inspector)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Yared Tesfaye
            </div>
            <div className="text-[11px] text-slate-500">
              Lead QA/QC Quality Engineer
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Field Inspection &amp; Compliance Verified
            </div>
          </div>

          {/* Tier 4 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              4. Cost Reviewed (Senior Commercial QS)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Ato Solomon Kebede
            </div>
            <div className="text-[11px] text-slate-500">
              Senior Commercial Quantity Surveyor
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-amber-600 font-medium flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Variation Impact Evaluated under Cl. 13
            </div>
          </div>
        </div>
      </div>

      {/* 6. SINGLE SITE INSTRUCTION INSPECTION MODAL */}
      {inspectModalInstruction && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-6 relative">
              <button
                onClick={() => setInspectModalInstruction(null)}
                className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-blue-500/20 text-blue-300 border border-blue-500/40 font-mono">
                  FORM OF/AGA/ENG/028
                </span>
                <span className="text-xs text-slate-300">
                  Model SI-01 &bull; FIDIC Clause 3.3
                </span>
              </div>

              <h3 className="text-xl font-black text-white">
                Engineer's Site Instruction &amp; Directive
              </h3>
              <p className="text-xs text-blue-200/80 mt-0.5">
                የኢንጂነሩ ሳይት ትዕዛዝና ማሳሰቢያ ቅጽ
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Directive Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Instruction No.
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {inspectModalInstruction.instructionNo}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Issuance Date
                  </span>
                  <span className="font-medium text-slate-800">
                    {formatDeterministicDate(inspectModalInstruction.issuanceDate)}
                  </span>
                  {inspectModalInstruction.issuanceDateEth && (
                    <div className="text-[10px] text-slate-400">
                      {inspectModalInstruction.issuanceDateEth}
                    </div>
                  )}
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Priority
                  </span>
                  <span className="font-bold text-blue-700">
                    {inspectModalInstruction.priority.replace("_", " ")}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Project &amp; Location
                  </span>
                  <span className="font-bold text-slate-900">
                    {inspectModalInstruction.projectName} ({inspectModalInstruction.projectCode})
                  </span>
                  <div className="text-[11px] text-slate-500">
                    Chainage: {inspectModalInstruction.locationChainage} &bull; {inspectModalInstruction.structureElement}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Directive Type
                  </span>
                  <span className="font-bold text-slate-800">
                    {inspectModalInstruction.instructionType.replace(/_/g, " ")}
                  </span>
                </div>
              </div>

              {/* Title & Detailed Scope */}
              <div className="space-y-1.5">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                  Subject / Instruction Title
                </span>
                <div className="font-bold text-slate-900 text-sm">
                  {inspectModalInstruction.title}
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed mt-2 whitespace-pre-wrap">
                  {inspectModalInstruction.instructionDetails}
                </div>
              </div>

              {/* Impact Assessment Matrix */}
              <div className="space-y-2">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                  FIDIC Clause 3.3 Impact Assessment
                </span>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 bg-amber-50/50 border border-amber-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-amber-800 block">
                      Estimated Cost Impact
                    </span>
                    <div className="text-base font-mono font-bold text-amber-900 mt-1">
                      {Number(inspectModalInstruction.estimatedCostImpact).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </div>
                    <div className="text-[10px] text-amber-700 mt-0.5">
                      Type: {inspectModalInstruction.costImpactType.replace(/_/g, " ")}
                    </div>
                  </div>

                  <div className="p-3.5 bg-rose-50/50 border border-rose-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-rose-800 block">
                      Estimated Time Impact
                    </span>
                    <div className="text-base font-mono font-bold text-rose-900 mt-1">
                      +{inspectModalInstruction.estimatedDelayDays || 0} Days Delay
                    </div>
                    <div className="text-[10px] text-rose-700 mt-0.5">
                      Type: {inspectModalInstruction.timeImpactType.replace(/_/g, " ")}
                    </div>
                  </div>
                </div>
              </div>

              {/* Downstream Tracking & Oral Confirmation */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Statutory 2-Day Oral Confirmation
                  </span>
                  <span className="font-bold text-slate-800">
                    {inspectModalInstruction.isOralConfirmation
                      ? `Yes — Confirmed deadline: ${inspectModalInstruction.statutoryConfirmation2Day ? formatDeterministicDate(inspectModalInstruction.statutoryConfirmation2Day) : "Complied"}`
                      : "Direct Written Directive"}
                  </span>
                </div>

                <div className="p-3 bg-purple-50 rounded-xl border border-purple-200">
                  <span className="text-[10px] uppercase font-bold text-purple-700 block">
                    Downstream Variation / Claim
                  </span>
                  <span className="font-mono font-bold text-purple-900">
                    {inspectModalInstruction.linkedVariationOrderRef || inspectModalInstruction.linkedClaimRef || "Under Commercial Review"}
                  </span>
                </div>
              </div>

              {/* Signatures Footer */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Resident Engineer:</span>
                  <span className="font-bold text-slate-800 line-clamp-1">{inspectModalInstruction.issuingEngineer}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Contractor PM:</span>
                  <span className="font-bold text-slate-800 line-clamp-1">{inspectModalInstruction.contractorRepresentative}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">QA/QC Inspector:</span>
                  <span className="font-bold text-slate-800 line-clamp-1">{inspectModalInstruction.qaQcInspector || "Eng. Yared Tesfaye"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Commercial QS:</span>
                  <span className="font-bold text-slate-800 line-clamp-1">{inspectModalInstruction.commercialQsReviewer || "Ato Solomon Kebede"}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setInspectModalInstruction(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition"
              >
                Close Directive
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
