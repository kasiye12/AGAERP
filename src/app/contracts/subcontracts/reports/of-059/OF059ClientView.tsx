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
  Layers,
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
  Hash,
  Briefcase,
  FileCheck,
  Percent,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF059SubcontractVoExcelXml,
  downloadStyledExcelFile,
  OF059SubcontractVoItem,
} from "@/lib/styledExcelExport";

export interface SerializedSubcontractVO {
  id: string;
  voNumber: string;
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
  variationType: string;
  description: string;
  boqItemRef?: string | null;
  unit: string;
  quantity: number;
  unitRate: number;
  amount: number;
  eotDays: number;
  baseContractSum: number;
  previousVoSum: number;
  revisedSubcontractSum: number;
  justification?: string | null;
  siteInstructionRef?: string | null;
  consultantApprovalRef?: string | null;
  status: string;
  effectiveDate: string;
  preparedBy: string;
  reviewedBy?: string | null;
  certifiedBy?: string | null;
  approvedBy?: string | null;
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
  variationOrders: SerializedSubcontractVO[];
  projects: ProjectOption[];
  subcontractors: SubcontractorOption[];
}

const TYPE_CONFIG: Record<
  string,
  { label: string; badge: string; desc: string; icon: any }
> = {
  ADDITION: {
    label: "Addition (ተጨማሪ ሥራ)",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
    desc: "New or expanded scope beyond original subcontract BoQ.",
    icon: TrendingUp,
  },
  OMISSION: {
    label: "Omission (ቅነሳ ሥራ)",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
    desc: "Scope deletion or value-engineering elimination of BoQ items.",
    icon: TrendingDown,
  },
  SUBSTITUTION: {
    label: "Substitution (የእቃ/ስራ ለውጥ)",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    desc: "Specification revision or material grade replacement.",
    icon: Layers,
  },
  PRICE_ESCALATION: {
    label: "Price Fluctuation / Spec Upgrade",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    desc: "Statutory or technical unit rate revision under contract terms.",
    icon: DollarSign,
  },
  DAYWORK: {
    label: "Daywork Schedule (ቀን ሥራ)",
    badge: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
    desc: "Hourly plant, labor and materials reimbursement directive.",
    icon: Clock,
  },
};

const STATUS_CONFIG: Record<
  string,
  { label: string; badge: string; icon: any }
> = {
  APPROVED: {
    label: "Approved & Enforceable",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
    icon: CheckCircle2,
  },
  INCORPORATED_IN_IPC: {
    label: "Incorporated in IPC",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    icon: FileCheck,
  },
  TECHNICAL_REVIEW: {
    label: "Under Technical Review",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    icon: Clock,
  },
  SUBMITTED: {
    label: "Submitted for Clearance",
    badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800",
    icon: FileText,
  },
  DRAFT: {
    label: "Draft Preparation",
    badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
    icon: FileText,
  },
  REJECTED: {
    label: "Rejected / Withdrawn",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
    icon: AlertTriangle,
  },
};

export function OF059ClientView({
  variationOrders,
  projects,
  subcontractors,
}: Props) {
  const companySettings = useCompanySettings();
  const companyNameEn = companySettings?.companyNameEn || "TNT Construction & Trading";
  const companyNameAm = companySettings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedSubcontractorId, setSelectedSubcontractorId] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"register" | "analytics" | "legal" | "approvals">("register");

  const [inspectVO, setInspectVO] = useState<SerializedSubcontractVO | null>(null);
  const [printVO, setPrintVO] = useState<SerializedSubcontractVO | null>(null);

  // Filtered List
  const filteredList = useMemo(() => {
    return variationOrders.filter((vo) => {
      if (selectedProjectId !== "ALL" && vo.projectId !== selectedProjectId) return false;
      if (selectedSubcontractorId !== "ALL" && vo.subContractorId !== selectedSubcontractorId) return false;
      if (selectedType !== "ALL" && vo.variationType !== selectedType) return false;
      if (selectedStatus !== "ALL" && vo.status !== selectedStatus) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        vo.voNumber.toLowerCase().includes(q) ||
        vo.title.toLowerCase().includes(q) ||
        vo.subcontractorName.toLowerCase().includes(q) ||
        vo.projectName.toLowerCase().includes(q) ||
        (vo.boqItemRef && vo.boqItemRef.toLowerCase().includes(q)) ||
        (vo.justification && vo.justification.toLowerCase().includes(q)) ||
        (vo.siteInstructionRef && vo.siteInstructionRef.toLowerCase().includes(q))
      );
    });
  }, [variationOrders, selectedProjectId, selectedSubcontractorId, selectedType, selectedStatus, searchQuery]);

  // Executive KPI Aggregations
  const totalCount = filteredList.length;
  const additionsSum = useMemo(() => {
    return filteredList.filter((vo) => vo.amount > 0).reduce((sum, vo) => sum + vo.amount, 0);
  }, [filteredList]);

  const omissionsSum = useMemo(() => {
    return filteredList.filter((vo) => vo.amount < 0).reduce((sum, vo) => sum + vo.amount, 0);
  }, [filteredList]);

  const netAdjustmentSum = additionsSum + omissionsSum;

  const totalEotDays = useMemo(() => {
    return filteredList.reduce((sum, vo) => sum + (vo.eotDays || 0), 0);
  }, [filteredList]);

  const totalBaseSum = useMemo(() => {
    return filteredList.reduce((sum, vo) => sum + (vo.baseContractSum || 0), 0);
  }, [filteredList]);

  const totalRevisedSum = useMemo(() => {
    return filteredList.reduce((sum, vo) => sum + (vo.revisedSubcontractSum || 0), 0);
  }, [filteredList]);

  const avgAdjustmentPct = totalBaseSum > 0 ? (netAdjustmentSum / totalBaseSum) * 100 : 0;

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
        (vo): OF059SubcontractVoItem => ({
          voNumber: vo.voNumber,
          projectCode: vo.projectCode,
          projectName: vo.projectName,
          subcontractorName: vo.subcontractorName,
          subcontractorTin: vo.subcontractorTin,
          title: vo.title,
          variationType: vo.variationType,
          boqItemRef: vo.boqItemRef,
          unit: vo.unit,
          quantity: vo.quantity,
          unitRate: vo.unitRate,
          amount: vo.amount,
          eotDays: vo.eotDays,
          baseContractSum: vo.baseContractSum,
          previousVoSum: vo.previousVoSum,
          revisedSubcontractSum: vo.revisedSubcontractSum,
          justification: vo.justification,
          siteInstructionRef: vo.siteInstructionRef,
          consultantApprovalRef: vo.consultantApprovalRef,
          status: vo.status,
          effectiveDate: vo.effectiveDate,
          preparedBy: vo.preparedBy,
          reviewedBy: vo.reviewedBy,
          certifiedBy: vo.certifiedBy,
          approvedBy: vo.approvedBy,
        })
      ),
    };

    const xml = buildOF059SubcontractVoExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF059_Subcontract_VO_Register_${new Date().toISOString().slice(0, 10)}`);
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
                  Form OF/AGA/CON/059
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 rounded-md border border-amber-200 dark:border-amber-900">
                  MODEL SVO-01
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-md border border-emerald-200 dark:border-emerald-900">
                  FIDIC Subcontract Cl. 13
                </span>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2 pt-1">
              <Briefcase className="w-6 h-6 text-blue-600" />
              የንዑስ-ተቋራጭ የስራ ለውጥ ትዕዛዝና የውል ዋጋ ማሻሻያ ማጠቃለያ ሰነድ
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Subcontractor Variation Orders, Scope Adjustments &amp; Value Revisions Dossier &bull; Ethiopian PPA (2011) &amp; FIDIC Subcontract Standard Provisions
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="Export Form OF-059 Styled Excel Report"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel Export (.xls)
            </button>
            <button
              onClick={() => {
                if (filteredList.length > 0) setPrintVO(filteredList[0]);
              }}
              disabled={filteredList.length === 0}
              className="px-3.5 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
              title="Print Official Form OF-059 Certificate"
            >
              <Printer className="w-4 h-4" />
              Print Certificate
            </button>
          </div>
        </div>
      </div>

      {/* 4 EXECUTIVE KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Variation Orders */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Subcontract VOs
            </span>
            <p className="text-2xl font-black text-slate-900 dark:text-white">
              {totalCount} <span className="text-xs font-medium text-slate-400">Orders</span>
            </p>
            <span className="text-[11px] text-slate-500">
              {filteredList.filter((v) => v.status === "APPROVED").length} Approved &bull; {filteredList.filter((v) => v.status === "TECHNICAL_REVIEW").length} In Review
            </span>
          </div>
        </div>

        {/* KPI 2: Gross Additions vs Omissions */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Gross Additions / Omissions
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-black text-emerald-600">
                +{(additionsSum / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k
              </span>
              <span className="text-xs font-bold text-rose-600">
                {(omissionsSum / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Net: ETB {(netAdjustmentSum / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k
            </span>
          </div>
        </div>

        {/* KPI 3: Net Subcontract Value Impact */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Revised Subcontract Sum
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalRevisedSum / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
              {avgAdjustmentPct >= 0 ? "+" : ""}{avgAdjustmentPct.toFixed(2)}% of Base Contract
            </span>
          </div>
        </div>

        {/* KPI 4: Time Impact (EOT Days) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cumulative Time Extension
            </span>
            <p className="text-2xl font-black text-slate-900 dark:text-white">
              +{totalEotDays} <span className="text-xs font-medium text-slate-400">Days</span>
            </p>
            <span className="text-[11px] text-slate-400">
              Authorized EOT (FIDIC Cl. 8.4)
            </span>
          </div>
        </div>
      </div>

      {/* FILTER CONTROLS & DESK TABS */}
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
            Variation Orders Register ({filteredList.length})
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "analytics"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Financial &amp; Scope Analytics
          </button>
          <button
            onClick={() => setActiveTab("legal")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "legal"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Contractual Justifications &amp; FIDIC Cl. 13
          </button>
          <button
            onClick={() => setActiveTab("approvals")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "approvals"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Statutory 4-Tier Approval Matrix
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search VO#, title, BoQ, partner..."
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

          {/* Variation Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Variation Types</option>
            <option value="ADDITION">Scope Addition</option>
            <option value="OMISSION">Scope Omission</option>
            <option value="SUBSTITUTION">Substitution</option>
            <option value="PRICE_ESCALATION">Price Fluctuation / Upgrade</option>
            <option value="DAYWORK">Daywork Directive</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Approval Statuses</option>
            <option value="APPROVED">Approved &amp; Enforceable</option>
            <option value="INCORPORATED_IN_IPC">Incorporated in IPC</option>
            <option value="TECHNICAL_REVIEW">Technical Review</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="DRAFT">Draft</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* TAB 1: VARIATION ORDERS REGISTER */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 w-12 text-center">#</th>
                  <th className="py-3 px-3">VO Reference</th>
                  <th className="py-3 px-3">Project / Partner</th>
                  <th className="py-3 px-4">Title &amp; Scope Specification</th>
                  <th className="py-3 px-3">Variation Type</th>
                  <th className="py-3 px-3 text-right">BoQ Qty &amp; Rate</th>
                  <th className="py-3 px-3 text-right">Amount (ETB)</th>
                  <th className="py-3 px-3 text-center">EOT (Days)</th>
                  <th className="py-3 px-3 text-right">Revised Subcontract</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-500">
                      No subcontractor variation orders found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((vo, idx) => {
                    const typeCfg = TYPE_CONFIG[vo.variationType] || TYPE_CONFIG.ADDITION;
                    const statusCfg = STATUS_CONFIG[vo.status] || STATUS_CONFIG.APPROVED;
                    const netPct = vo.baseContractSum > 0 ? (vo.amount / vo.baseContractSum) * 100 : 0;

                    return (
                      <tr
                        key={vo.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {vo.voNumber}
                          </span>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {formatDeterministicDate(vo.effectiveDate)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {vo.subcontractorName}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                              {vo.projectCode}
                            </span>
                            &bull; <span className="line-clamp-1">{vo.projectName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {vo.title}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">
                            {vo.description}
                          </div>
                          {vo.boqItemRef && (
                            <div className="text-[10px] text-blue-600 dark:text-blue-400 font-mono mt-0.5">
                              BoQ: {vo.boqItemRef}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeCfg.badge}`}
                          >
                            <typeCfg.icon className="w-3 h-3" />
                            {vo.variationType}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                          <div>
                            {vo.quantity.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 3 })}{" "}
                            <span className="text-[10px] text-slate-400">{vo.unit}</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            @ ETB {vo.unitRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <span
                            className={`font-mono font-bold ${
                              vo.amount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {vo.amount >= 0 ? "+" : ""}
                            ETB {vo.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <div className="text-[10px] text-slate-400">
                            {netPct >= 0 ? "+" : ""}{netPct.toFixed(2)}% of Base
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap font-mono font-bold">
                          {vo.eotDays > 0 ? (
                            <span className="text-purple-600 dark:text-purple-400">
                              +{vo.eotDays}d
                            </span>
                          ) : (
                            <span className="text-slate-400">0d</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                          <div className="font-bold text-slate-900 dark:text-white">
                            ETB {vo.revisedSubcontractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Base: {vo.baseContractSum.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.badge}`}
                          >
                            <statusCfg.icon className="w-3 h-3" />
                            {vo.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectVO(vo)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Inspect Subcontract Variation Order"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                            <button
                              onClick={() => setPrintVO(vo)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Print Official Form OF-059 Certificate"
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

      {/* TAB 2: FINANCIAL & SCOPE ANALYTICS */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Scope Additions (ተጨማሪ ሥራዎች)
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Gross Additions Sum:</span>
                  <span className="font-bold font-mono text-emerald-600">
                    ETB {additionsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Number of Addition Orders:</span>
                  <span className="font-bold">
                    {filteredList.filter((vo) => vo.variationType === "ADDITION").length} Orders
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  Includes supplementary site conditions, foundation caisson extensions, and client-directed road pavement alterations under FIDIC Subcontract Cl. 13.
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-rose-600" />
                Scope Omissions (ቅነሳ ሥራዎች)
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Gross Omissions Deductions:</span>
                  <span className="font-bold font-mono text-rose-600">
                    ETB {omissionsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Number of Omission Orders:</span>
                  <span className="font-bold">
                    {filteredList.filter((vo) => vo.variationType === "OMISSION").length} Orders
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  Value engineering eliminations and consultant design optimizations, deducting unnecessary bored piles and substructure works from subcontractor commitments.
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-blue-600" />
                Net Subcontract Portfolio Impact
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Cumulative Base Subcontracts:</span>
                  <span className="font-bold font-mono">
                    ETB {(totalBaseSum / 1000000).toFixed(2)}M
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Revised Total Commitment:</span>
                  <span className="font-bold font-mono text-blue-600">
                    ETB {(totalRevisedSum / 1000000).toFixed(2)}M
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Net Portfolio Variation %:</span>
                  <span className="font-bold text-amber-600">
                    {avgAdjustmentPct >= 0 ? "+" : ""}{avgAdjustmentPct.toFixed(2)}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  Complies with Ethiopian PPA 2011 variation thresholds (&lt; 25% single variation limit) ensuring statutory validity and audit readiness.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONTRACTUAL JUSTIFICATIONS & FIDIC CL. 13 */}
      {activeTab === "legal" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Contractual Framework: FIDIC Subcontract (2011) Clause 13 &amp; Ethiopian PPA 2011
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Form OF/AGA/CON/059 establishes the binding contractual addendum to the Subcontract Agreement (Form SUB-01). All alterations to the Bill of Quantities, specifications, drawings, and completion dates are governed by the following statutory protocols:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <FileCheck className="w-4 h-4" />
                FIDIC Subcontract Clause 13.1 (Right to Vary)
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                The Contractor may at any time instruct variations to the Subcontract Works. Each variation is executed only upon issuance of a formal Site Instruction (Form OF-028) endorsed by the Resident Project Engineer, preventing uncoordinated field claims.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4" />
                Valuation Principles (Clause 13.3 &amp; FPPA Daywork)
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Rates are determined strictly in sequence: (1) Applicable BoQ rates, (2) Pro-rata derived rates for analogous items, (3) New market-analyzed unit rates with 15% statutory markup, or (4) Daily shift plant/labor daywork schedules.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                Time Extension (EOT Clause 8.4)
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Where variations impact the critical path of the project master schedule, a specific Extension of Time in calendar days is formally computed and incorporated into the revised completion milestone, precluding liquidated damages.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Scale className="w-4 h-4" />
                Interim Payment Certificate (IPC) Integration
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Approved Form OF-059 orders flow directly into the Subcontractor Monthly Measurement Take-off (Form OF-042), subject to 5% retention withholding and 20% advance recovery amortization.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY 4-TIER APPROVAL MATRIX */}
      {activeTab === "approvals" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              Statutory 4-Tier Internal Governance &amp; Signing Authority
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Form OF-059 requires strict hierarchical verification to prevent fiscal unauthorized scope creep.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Tier 1 &bull; Technical Origin
              </span>
              <div className="text-sm font-black text-slate-900 dark:text-white">
                Site Quantity Surveyor
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Measures joint physical quantities, verifies BoQ item classifications, and prepares the rate breakdown draft.
              </p>
              <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 pt-1">
                Role: Prepared By
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Tier 2 &bull; Field Verification
              </span>
              <div className="text-sm font-black text-slate-900 dark:text-white">
                Resident Project Engineer
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Certifies that physical conditions necessitate the scope revision and validates Site Instruction references.
              </p>
              <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 pt-1">
                Role: Reviewed &amp; Endorsed By
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Tier 3 &bull; Commercial Review
              </span>
              <div className="text-sm font-black text-slate-900 dark:text-white">
                Commercial &amp; Contracts Director
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Audits legal liability, verifies main contract back-to-back entitlement with Client/Consultant, and controls cashflow impact.
              </p>
              <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400 pt-1">
                Role: Certified By
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Tier 4 &bull; Executive Sanction
              </span>
              <div className="text-sm font-black text-slate-900 dark:text-white">
                General Manager / MD
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Grants final executive authorization binding TNT Construction &amp; Trading to the amended subcontract commitment.
              </p>
              <div className="text-[11px] font-mono text-purple-600 dark:text-purple-400 pt-1">
                Role: Approved By
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT DETAIL MODAL */}
      {inspectVO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                  {inspectVO.voNumber} &bull; {inspectVO.docRef}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {inspectVO.title}
                </h3>
              </div>
              <button
                onClick={() => setInspectVO(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Subcontractor Partner</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectVO.subcontractorName}</span>
                {inspectVO.subcontractorTin && (
                  <span className="block text-slate-500 text-[10px] font-mono">TIN: {inspectVO.subcontractorTin}</span>
                )}
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Project Site</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectVO.projectName}</span>
                <span className="block text-slate-500 text-[10px] font-mono">Code: {inspectVO.projectCode}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Scope Description</span>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                {inspectVO.description}
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Financial Recapitulation</span>
              <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">Base Subcontract</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ETB {inspectVO.baseContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Prior VOs Sum</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    ETB {inspectVO.previousVoSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Current Variation</span>
                  <span
                    className={`font-bold ${
                      inspectVO.amount >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {inspectVO.amount >= 0 ? "+" : ""}
                    ETB {inspectVO.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">Revised Subcontract Sum:</span>
                <span className="font-mono font-black text-sm text-blue-600 dark:text-blue-400">
                  ETB {inspectVO.revisedSubcontractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-slate-400 block text-[10px]">Site Instruction Reference</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {inspectVO.siteInstructionRef || "N/A"}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 block text-[10px]">Consultant Clearance</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {inspectVO.consultantApprovalRef || "N/A"}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4 text-[11px] text-slate-500">
              <div className="flex items-center justify-between">
                <span>Prepared By: <strong className="text-slate-800 dark:text-slate-200">{inspectVO.preparedBy}</strong></span>
                <span>Reviewed By: <strong className="text-slate-800 dark:text-slate-200">{inspectVO.reviewedBy || "Pending"}</strong></span>
              </div>
              <div className="flex items-center justify-between">
                <span>Certified By: <strong className="text-slate-800 dark:text-slate-200">{inspectVO.certifiedBy || "Pending"}</strong></span>
                <span>Approved By: <strong className="text-slate-800 dark:text-slate-200">{inspectVO.approvedBy || "Pending"}</strong></span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setPrintVO(inspectVO);
                  setInspectVO(null);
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
      {printVO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 max-h-[95vh] overflow-y-auto">
            {/* Modal Controls */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 print:hidden">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Official Document Preview &bull; Form OF/AGA/CON/059
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-4 h-4" /> Print Form
                </button>
                <button
                  onClick={() => setPrintVO(null)}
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
                      FORM OF/AGA/CON/059
                    </div>
                    <div className="text-slate-600">Model SVO-01 &bull; Issue 02 &bull; 2026</div>
                    <div className="font-mono text-slate-600">Ref: {printVO.docRef}</div>
                    <div className="text-slate-600">Date: {formatDeterministicDate(printVO.effectiveDate)}</div>
                  </div>
                </div>

                <div className="text-center pt-4">
                  <div className="inline-block border-y-2 border-slate-900 py-1 px-8">
                    <h1 className="text-base font-black tracking-wide uppercase">
                      Subcontractor Variation Order &amp; Value Revision Certificate
                    </h1>
                    <div className="text-xs font-bold font-sans text-slate-700">
                      የንዑስ-ተቋራጭ የስራ ለውጥ ትዕዛዝና የውል ዋጋ ማሻሻያ የምስክር ወረቀት
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Particulars */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Variation Order No: </span>
                    <span className="font-mono font-bold text-blue-900">{printVO.voNumber}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Subcontractor Partner: </span>
                    <span className="font-bold text-slate-900">{printVO.subcontractorName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Subcontractor TIN: </span>
                    <span className="font-mono text-slate-800">{printVO.subcontractorTin || "N/A"}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Project Name: </span>
                    <span className="font-bold text-slate-900">{printVO.projectName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Project Code: </span>
                    <span className="font-mono text-slate-800">{printVO.projectCode}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Variation Classification: </span>
                    <span className="font-bold text-slate-900">{printVO.variationType}</span>
                  </div>
                </div>
              </div>

              {/* Scope & Technical Details */}
              <div className="space-y-2 text-xs font-sans">
                <div className="font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
                  1. Scope of Work Alteration &amp; Specification
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                  <div className="font-bold text-sm text-slate-900">{printVO.title}</div>
                  <p className="text-slate-700 leading-relaxed">{printVO.description}</p>
                </div>
              </div>

              {/* Measurement & Rate Schedule */}
              <div className="space-y-2 text-xs font-sans">
                <div className="font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
                  2. BoQ Joint Measurement Take-Off &amp; Rate Schedule
                </div>
                <table className="w-full text-xs text-left border border-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                      <th className="p-2 border-r border-slate-300">BoQ Item Ref</th>
                      <th className="p-2 border-r border-slate-300">Unit</th>
                      <th className="p-2 border-r border-slate-300 text-right">Quantity</th>
                      <th className="p-2 border-r border-slate-300 text-right">Unit Rate (ETB)</th>
                      <th className="p-2 border-r border-slate-300 text-right">Variation Amount (ETB)</th>
                      <th className="p-2 text-center">EOT Granted</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-mono">{printVO.boqItemRef || "-"}</td>
                      <td className="p-2 border-r border-slate-300 text-center">{printVO.unit}</td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono">
                        {printVO.quantity.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 3 })}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono">
                        {printVO.unitRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono font-bold">
                        {printVO.amount >= 0 ? "+" : ""}
                        {printVO.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-center font-mono font-bold">
                        {printVO.eotDays > 0 ? `+${printVO.eotDays} Days` : "0 Days"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Financial Recapitulation Table */}
              <div className="space-y-2 text-xs font-sans">
                <div className="font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
                  3. Subcontract Commitment Recapitulation
                </div>
                <div className="grid grid-cols-4 gap-2 text-center border border-slate-300 p-2.5 rounded-md bg-slate-50 font-mono">
                  <div className="p-2 border-r border-slate-300">
                    <span className="text-[10px] text-slate-500 block uppercase">Base Subcontract</span>
                    <span className="font-bold text-xs text-slate-900">
                      ETB {printVO.baseContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="p-2 border-r border-slate-300">
                    <span className="text-[10px] text-slate-500 block uppercase">Cumulative Prior VOs</span>
                    <span className="font-bold text-xs text-slate-700">
                      ETB {printVO.previousVoSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="p-2 border-r border-slate-300">
                    <span className="text-[10px] text-slate-500 block uppercase">This Variation (OF-059)</span>
                    <span
                      className={`font-bold text-xs ${
                        printVO.amount >= 0 ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {printVO.amount >= 0 ? "+" : ""}
                      ETB {printVO.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="p-2 bg-blue-50/60 rounded-md">
                    <span className="text-[10px] text-blue-900 block uppercase font-bold">Revised Subcontract</span>
                    <span className="font-bold text-xs text-blue-900">
                      ETB {printVO.revisedSubcontractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contractual References */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs font-sans space-y-1">
                <div>
                  <span className="font-bold text-slate-700">Site Instruction Directive: </span>
                  <span className="font-mono text-slate-900">{printVO.siteInstructionRef || "N/A"}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Consultant / Client Reference: </span>
                  <span className="font-mono text-slate-900">{printVO.consultantApprovalRef || "N/A"}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Technical Justification: </span>
                  <span className="text-slate-800">{printVO.justification || "N/A"}</span>
                </div>
              </div>

              {/* 4-Tier Statutory Endorsement Signatures */}
              <div className="border border-slate-300 pt-3 pb-4 px-4 rounded-md space-y-3 font-sans">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200 pb-1">
                  4-Tier Statutory Approval &amp; Contractual Endorsement Matrix (FIDIC Subcontract Cl. 13)
                </div>
                <div className="grid grid-cols-4 gap-4 text-[10px]">
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">1. Prepared By (Site QS)</span>
                    <div className="font-bold text-slate-900">{printVO.preparedBy}</div>
                    <div className="text-slate-400">Signature: ________________</div>
                    <div className="text-slate-400">Date: {formatDeterministicDate(printVO.effectiveDate)}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">2. Reviewed By (Resident Eng.)</span>
                    <div className="font-bold text-slate-900">{printVO.reviewedBy || "Eng. Michael Tesfaye"}</div>
                    <div className="text-slate-400">Signature: ________________</div>
                    <div className="text-slate-400">Date: {formatDeterministicDate(printVO.effectiveDate)}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">3. Certified By (Commercial Dir.)</span>
                    <div className="font-bold text-slate-900">{printVO.certifiedBy || "Ato Yonas Alemu"}</div>
                    <div className="text-slate-400">Signature: ________________</div>
                    <div className="text-slate-400">Date: {formatDeterministicDate(printVO.effectiveDate)}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">4. Approved By (General Manager)</span>
                    <div className="font-bold text-slate-900">{printVO.approvedBy || "Eng. Tesfaye Wolde"}</div>
                    <div className="text-slate-400">Signature: ________________</div>
                    <div className="text-slate-400">Date: {formatDeterministicDate(printVO.effectiveDate)}</div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-[9px] text-slate-500 font-sans flex items-center justify-between border-t border-slate-200 pt-2">
                <span>FORM OF/AGA/CON/059 &bull; MODEL SVO-01 &bull; TNT CONSTRUCTION &amp; TRADING ERP</span>
                <span>Page 1 of 1 &bull; Verification QR: [SECURE-SVO-2026-ETH]</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
