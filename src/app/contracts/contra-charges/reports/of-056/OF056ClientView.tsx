"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Scale,
  ArrowLeft,
  Download,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Package,
  Wrench,
  Fuel,
  HardHat,
  AlertOctagon,
  Building2,
  DollarSign,
  FileText,
  ChevronDown,
  ChevronUp,
  Eye,
  X,
  ExternalLink,
  ShieldCheck,
  Percent,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF056ContraChargeExcelXml,
  downloadStyledExcelFile,
  OF056ContraChargeItem,
} from "@/lib/styledExcelExport";

export interface SerializedContraCharge {
  id: string;
  chargeRef: string;
  docRef: string;
  subContractorId: string;
  subContractorName: string;
  subContractorTrade: string;
  subContractorTin?: string | null;
  subContractorVat?: string | null;
  projectId: string;
  projectName: string;
  projectCode: string;
  projectLocation?: string | null;
  chargeCategory: string;
  chargeDate: string;
  description: string;
  supportingDocRef?: string | null;
  quantity?: number | null;
  unitOfMeasure?: string | null;
  unitRate?: number | null;
  grossAmount: number;
  administrativeMarkup?: number | null;
  markupAmount?: number | null;
  totalChargeAmount: number;
  deductedFromIpcRef?: string | null;
  status: string;
  issuedBy: string;
  subcontractorRepresentative?: string | null;
  pmApprovedBy?: string | null;
  agreedDate?: string | null;
  disputeNotes?: string | null;
  remarks?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  charges: SerializedContraCharge[];
  projects: ProjectOption[];
}

const CATEGORY_MAP: Record<
  string,
  { label: string; amharic: string; icon: any; badgeClass: string; desc: string }
> = {
  MATERIAL_SUPPLY: {
    label: "Material Supply",
    amharic: "የግንባታ እቃዎች አቅርቦት",
    icon: Package,
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    desc: "Contractor-supplied cement, rebar, aggregates, or pipes issued to subcontractor.",
  },
  EQUIPMENT_HIRE: {
    label: "Plant & Equipment Hire",
    amharic: "የከባድ ማሽነሪ ኪራይ",
    icon: Wrench,
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    desc: "Excavators, cranes, dump trucks, or compactors hired with operator.",
  },
  FUEL_DISPENSE: {
    label: "Fuel & Diesel Dispense",
    amharic: "የነዳጅ ወጪ ማካካሻ",
    icon: Fuel,
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    desc: "Petroleum fuels dispensed from company tankers/bowsers per Form OF-033.",
  },
  DEFECT_RECTIFICATION: {
    label: "Remedial Works & Defect Rectification",
    amharic: "የስህተት እርማት ወጪ",
    icon: AlertOctagon,
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    desc: "Third-party remedial works incurred when subcontractor fails to remedy NCR defects.",
  },
  SAFETY_PENALTY: {
    label: "HSE / Safety Penalty",
    amharic: "የደህንነት ደንብ ቅጣት",
    icon: HardHat,
    badgeClass: "bg-red-100 text-red-800 border-red-200",
    desc: "Contractual safety breaches, missing PPE, or environmental penalties.",
  },
  LABOUR_SUPPLY: {
    label: "Direct Labour Support",
    amharic: "የሰው ኃይል ድጋፍ",
    icon: Building2,
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
    desc: "Site personnel, surveyors, or riggers deployed to assist subcontractor crew.",
  },
  OTHER: {
    label: "Commercial Debit / Other",
    amharic: "አጠቃላይ የንግድ ዴቢት",
    icon: Scale,
    badgeClass: "bg-slate-100 text-slate-800 border-slate-200",
    desc: "Camp accommodation, utilities, test laboratory fees, or haulage backcharges.",
  },
};

const STATUS_MAP: Record<
  string,
  { label: string; badgeClass: string; icon: any }
> = {
  NOTIFIED: {
    label: "Notified / Pending Review",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    icon: Clock,
  },
  AGREED: {
    label: "Agreed & Confirmed",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  DEDUCTED_FROM_IPC: {
    label: "Deducted on IPC",
    badgeClass: "bg-green-100 text-green-800 border-green-300 font-bold",
    icon: ShieldCheck,
  },
  DISPUTED: {
    label: "Disputed / Contested",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    icon: AlertTriangle,
  },
  CANCELLED: {
    label: "Cancelled / Void",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    icon: X,
  },
  DRAFT: {
    label: "Draft",
    badgeClass: "bg-gray-100 text-gray-700 border-gray-300",
    icon: FileText,
  },
};

export function OF056ClientView({ charges, projects }: Props) {
  const settings = useCompanySettings();

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<"all" | "plant" | "materials" | "reconciliation">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Single Voucher Inspection Modal
  const [inspectModalCharge, setInspectModalCharge] = useState<SerializedContraCharge | null>(null);

  // Filtered dataset
  const filteredCharges = useMemo(() => {
    return charges.filter((c) => {
      // Tab filtering
      if (activeTab === "plant") {
        if (c.chargeCategory !== "EQUIPMENT_HIRE" && c.chargeCategory !== "FUEL_DISPENSE") {
          return false;
        }
      } else if (activeTab === "materials") {
        if (c.chargeCategory !== "MATERIAL_SUPPLY" && c.chargeCategory !== "DEFECT_RECTIFICATION") {
          return false;
        }
      } else if (activeTab === "reconciliation") {
        if (!c.deductedFromIpcRef && c.status !== "DEDUCTED_FROM_IPC") {
          return false;
        }
      }

      // Dropdown project filter
      if (selectedProjectId !== "ALL" && c.projectId !== selectedProjectId) {
        return false;
      }

      // Category filter
      if (selectedCategory !== "ALL" && c.chargeCategory !== selectedCategory) {
        return false;
      }

      // Status filter
      if (selectedStatus !== "ALL" && c.status !== selectedStatus) {
        return false;
      }

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesRef = c.chargeRef.toLowerCase().includes(query);
        const matchesSub = c.subContractorName.toLowerCase().includes(query);
        const matchesPrj = c.projectName.toLowerCase().includes(query) || c.projectCode.toLowerCase().includes(query);
        const matchesDesc = c.description.toLowerCase().includes(query);
        const matchesDoc = (c.supportingDocRef || "").toLowerCase().includes(query);
        const matchesIpc = (c.deductedFromIpcRef || "").toLowerCase().includes(query);
        if (!matchesRef && !matchesSub && !matchesPrj && !matchesDesc && !matchesDoc && !matchesIpc) {
          return false;
        }
      }

      return true;
    });
  }, [charges, activeTab, selectedProjectId, selectedCategory, selectedStatus, searchQuery]);

  // Aggregate Financial KPIs
  const kpis = useMemo(() => {
    let totalNotified = 0;
    let totalAgreed = 0;
    let totalDeducted = 0;
    let totalPending = 0;
    let totalMarkup = 0;

    let matSum = 0;
    let eqpSum = 0;
    let fuelSum = 0;
    let defectSum = 0;
    let otherSum = 0;

    charges.forEach((c) => {
      const amt = Number(c.totalChargeAmount || 0);
      const mk = Number(c.markupAmount || 0);

      totalNotified += amt;
      totalMarkup += mk;

      if (c.status === "AGREED") {
        totalAgreed += amt;
      } else if (c.status === "DEDUCTED_FROM_IPC") {
        totalDeducted += amt;
        totalAgreed += amt;
      } else if (c.status === "NOTIFIED" || c.status === "DISPUTED" || c.status === "DRAFT") {
        totalPending += amt;
      }

      if (c.chargeCategory === "MATERIAL_SUPPLY") matSum += amt;
      else if (c.chargeCategory === "EQUIPMENT_HIRE") eqpSum += amt;
      else if (c.chargeCategory === "FUEL_DISPENSE") fuelSum += amt;
      else if (c.chargeCategory === "DEFECT_RECTIFICATION") defectSum += amt;
      else otherSum += amt;
    });

    return {
      totalNotified,
      totalAgreed,
      totalDeducted,
      totalPending,
      totalMarkup,
      matSum,
      eqpSum,
      fuelSum,
      defectSum,
      otherSum,
    };
  }, [charges]);

  // Export to Styled Excel (.xls)
  const handleExportExcel = () => {
    const selectedPrjName =
      selectedProjectId === "ALL"
        ? "All Operational Sites"
        : projects.find((p) => p.id === selectedProjectId)?.name || "Selected Project";

    const excelData = {
      generatedAt: new Date().toISOString().split("T")[0],
      generatedBy: "Senior Commercial Quantity Surveyor",
      filterProject: selectedPrjName,
      filterCategory: selectedCategory === "ALL" ? "All Categories" : selectedCategory,
      totalNotifiedSum: kpis.totalNotified,
      totalAgreedSum: kpis.totalAgreed,
      totalDeductedSum: kpis.totalDeducted,
      totalPendingSum: kpis.totalPending,
      materialSupplySum: kpis.matSum,
      equipmentHireSum: kpis.eqpSum,
      fuelDispenseSum: kpis.fuelSum,
      defectRectificationSum: kpis.defectSum,
      safetyOrOtherSum: kpis.otherSum,
      items: filteredCharges.map((c) => ({
        id: c.id,
        chargeRef: c.chargeRef,
        docRef: c.docRef,
        chargeDate: c.chargeDate,
        projectName: c.projectName,
        projectCode: c.projectCode,
        subContractorName: c.subContractorName,
        trade: c.subContractorTrade,
        chargeCategory: c.chargeCategory,
        description: c.description,
        supportingDocRef: c.supportingDocRef,
        quantity: c.quantity,
        unitOfMeasure: c.unitOfMeasure,
        unitRate: c.unitRate,
        grossAmount: c.grossAmount,
        administrativeMarkup: c.administrativeMarkup,
        markupAmount: c.markupAmount,
        totalChargeAmount: c.totalChargeAmount,
        status: c.status,
        deductedFromIpcRef: c.deductedFromIpcRef,
        issuedBy: c.issuedBy,
        subcontractorRepresentative: c.subcontractorRepresentative,
        pmApprovedBy: c.pmApprovedBy,
        agreedDate: c.agreedDate,
        remarks: c.remarks,
      })),
    };

    const xml = buildOF056ContraChargeExcelXml(excelData, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });

    const filename = `OF-056_Contra_Charges_Register_${new Date().toISOString().split("T")[0]}.xls`;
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
                FORM OF/AGA/CON/056
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700">
                MODEL CC-01
              </span>
              <span className="text-xs text-amber-200/80 font-medium">
                FIDIC Subcontract (2011) Cl. 13 & 15 &bull; PPA 2011 Standard
              </span>
            </div>

            <div>
              <div className="text-xs font-semibold text-amber-400">
                {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} &bull; {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white print:text-black">
                የንዑስ ኮንትራክተሮች ማካካሻ እና ዴቢት ኖት ማረጋገጫ መዝገብ
              </h1>
              <p className="text-sm font-semibold text-amber-200 print:text-slate-700">
                Subcontractor Contra-Charges &amp; Backcharge Recovery Register
              </p>
            </div>

            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed print:text-slate-600">
              Official statutory register and reconciliation ledger for bulk contractor-supplied cement &amp; rebar, heavy plant rental hours, mobile fuel bowser issues, and third-party NCR defect remedial works backcharged against subcontractor Interim Payment Certificates (IPCs).
            </p>
          </div>

          {/* Action Dispatcher (Hidden on Print) */}
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <Link
              href="/contracts/contra-charges"
              className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-1.5 shadow"
            >
              <ArrowLeft className="w-4 h-4" />
              Contra-Charges Hub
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
              <span className="text-xs uppercase font-bold tracking-wider">Total Notified Debits</span>
              <Scale className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white print:text-black">
              {kpis.totalNotified.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-amber-300/80 mt-1">
              Includes {kpis.totalMarkup.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB handling markup
            </div>
          </div>

          <div className="bg-slate-900/80 border border-emerald-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-emerald-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Agreed &amp; Confirmed</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-300 print:text-black">
              {kpis.totalAgreed.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-emerald-400/80 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-emerald-400/80 mt-1">
              Confirmed by subcontractor project agent
            </div>
          </div>

          <div className="bg-slate-900/80 border border-teal-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-teal-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Deducted on IPC</span>
              <ShieldCheck className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-teal-300 print:text-black">
              {kpis.totalDeducted.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-teal-400/80 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-teal-400/80 mt-1">
              Realized cost recovery against certificates
            </div>
          </div>

          <div className="bg-slate-900/80 border border-rose-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-rose-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Pending / Contested</span>
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-rose-300 print:text-black">
              {kpis.totalPending.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-rose-400/80 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-rose-300/80 mt-1">
              Under QS review or scheduled for upcoming IPC
            </div>
          </div>
        </div>

        {/* Category Breakdown Bar */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-3 text-xs text-slate-300 print:text-black">
          <span className="font-bold uppercase tracking-wider text-amber-300">Portfolios:</span>
          <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
            Materials: <b>{kpis.matSum.toLocaleString()} ETB</b>
          </span>
          <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
            Plant Hire: <b>{kpis.eqpSum.toLocaleString()} ETB</b>
          </span>
          <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
            Fuel Bowser: <b>{kpis.fuelSum.toLocaleString()} ETB</b>
          </span>
          <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
            NCR Defects: <b>{kpis.defectSum.toLocaleString()} ETB</b>
          </span>
          {kpis.otherSum > 0 && (
            <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
              Safety/Other: <b>{kpis.otherSum.toLocaleString()} ETB</b>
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
              Master Register ({charges.length})
            </button>
            <button
              onClick={() => setActiveTab("plant")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "plant"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Plant &amp; Fuel Dispatches
            </button>
            <button
              onClick={() => setActiveTab("materials")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "materials"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Materials &amp; Remedial Backcharges
            </button>
            <button
              onClick={() => setActiveTab("reconciliation")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "reconciliation"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              IPC Deduction Tracker
            </button>
          </div>

          {/* Quick Counter */}
          <div className="text-xs text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-800">{filteredCharges.length}</span> of {charges.length} contra-charges
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search ref, subcontractor, SIV #..."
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
            <option value="ALL">All Categories</option>
            <option value="MATERIAL_SUPPLY">Material Supply</option>
            <option value="EQUIPMENT_HIRE">Plant &amp; Equipment Hire</option>
            <option value="FUEL_DISPENSE">Fuel &amp; Diesel Dispense</option>
            <option value="DEFECT_RECTIFICATION">NCR Defect Rectification</option>
            <option value="SAFETY_PENALTY">Safety Penalties</option>
            <option value="LABOUR_SUPPLY">Direct Labour Support</option>
            <option value="OTHER">Commercial / Other</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          >
            <option value="ALL">All Recovery Statuses</option>
            <option value="NOTIFIED">Notified / Pending Review</option>
            <option value="AGREED">Agreed &amp; Confirmed</option>
            <option value="DEDUCTED_FROM_IPC">Deducted on IPC</option>
            <option value="DISPUTED">Disputed / Contested</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* 4. MAIN REGISTER TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-600" />
              Contra-Charges Master Register (Form OF-056)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified debit vouchers, admin handling surcharges, and IPC certificate recoveries.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {filteredCharges.length} Vouchers
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase text-[11px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3">Debit Ref &amp; Date</th>
                <th className="py-3 px-3">Subcontractor &amp; Site</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Scope &amp; Description</th>
                <th className="py-3 px-3">Support Voucher</th>
                <th className="py-3 px-3 text-right">Base Sum</th>
                <th className="py-3 px-3 text-right">Markup</th>
                <th className="py-3 px-3 text-right">Total Debit (ETB)</th>
                <th className="py-3 px-3 text-center">IPC Offset</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCharges.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    <Scale className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No contra-charges matching the active filters.
                  </td>
                </tr>
              ) : (
                filteredCharges.map((charge, idx) => {
                  const cat = CATEGORY_MAP[charge.chargeCategory] || CATEGORY_MAP.OTHER;
                  const stat = STATUS_MAP[charge.status] || STATUS_MAP.NOTIFIED;
                  const CatIcon = cat.icon;
                  const isExpanded = expandedId === charge.id;

                  return (
                    <tr
                      key={charge.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isExpanded ? "bg-amber-50/40" : idx % 2 === 1 ? "bg-slate-50/30" : ""
                      }`}
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          {charge.chargeRef}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDeterministicDate(charge.chargeDate)}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 max-w-[200px] truncate" title={charge.subContractorName}>
                          {charge.subContractorName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <span className="font-semibold text-amber-700">{charge.projectCode}</span>
                          <span>&bull; {charge.projectName}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${cat.badgeClass}`}
                        >
                          <CatIcon className="w-3 h-3" />
                          {cat.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="line-clamp-2 text-slate-700 leading-snug">
                          {charge.description}
                        </div>
                        {charge.quantity && charge.unitOfMeasure && (
                          <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                            Qty: {Number(charge.quantity).toLocaleString()} {charge.unitOfMeasure}
                            {charge.unitRate && ` @ ${Number(charge.unitRate).toLocaleString()} ETB`}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap font-mono text-slate-600 text-[11px]">
                        {charge.supportingDocRef ? (
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {charge.supportingDocRef}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">
                        {Number(charge.grossAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-amber-700 whitespace-nowrap">
                        {charge.markupAmount && Number(charge.markupAmount) > 0 ? (
                          <div>
                            +{Number(charge.markupAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            <div className="text-[9px] text-slate-400">
                              ({Number(charge.administrativeMarkup || 0)}%)
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                        {Number(charge.totalChargeAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {charge.deductedFromIpcRef ? (
                          <span className="font-mono text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            {charge.deductedFromIpcRef}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Unscheduled</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${stat.badgeClass}`}
                        >
                          <stat.icon className="w-3 h-3" />
                          {stat.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap print:hidden">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectModalCharge(charge)}
                            title="Inspect Official Debit Voucher"
                            className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : charge.id)}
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
            {filteredCharges.length > 0 && (
              <tfoot className="bg-slate-900 text-white font-bold text-xs">
                <tr>
                  <td colSpan={6} className="py-3 px-3 text-right uppercase tracking-wider">
                    Total Filtered Contra-Charges:
                  </td>
                  <td className="py-3 px-3 text-right font-mono">
                    {filteredCharges
                      .reduce((acc, c) => acc + Number(c.grossAmount), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-amber-300">
                    +{filteredCharges
                      .reduce((acc, c) => acc + Number(c.markupAmount || 0), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-300">
                    {filteredCharges
                      .reduce((acc, c) => acc + Number(c.totalChargeAmount), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                  <td colSpan={3}></td>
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
            Standard: FIDIC Subcontract (2011) Cl. 13 &bull; PPA 2011 Works
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Tier 1 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              1. Prepared By (Commercial QS)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Tariku Moges
            </div>
            <div className="text-[11px] text-slate-500">
              Senior Commercial Quantity Surveyor
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified with SIV &amp; Plant Logs
            </div>
          </div>

          {/* Tier 2 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              2. Checked By (Chief Accountant)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Ato Berhanu Tefera
            </div>
            <div className="text-[11px] text-slate-500">
              Head of Finance &amp; Cost Control
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Reconciled with General Stock Ledger
            </div>
          </div>

          {/* Tier 3 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              3. Agreed By (Subcontractor Rep)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Authorized Project Agent
            </div>
            <div className="text-[11px] text-slate-500">
              Subcontractor Site Commercial Agent
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-amber-600 font-medium flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Debit Notice Acknowledged
            </div>
          </div>

          {/* Tier 4 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              4. Approved By (Resident PM)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Abebe Kebede
            </div>
            <div className="text-[11px] text-slate-500">
              TNT Resident Project Manager
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Authorized for IPC Certificate Offset
            </div>
          </div>
        </div>
      </div>

      {/* 6. SINGLE DEBIT VOUCHER INSPECTION MODAL */}
      {inspectModalCharge && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white p-6 relative">
              <button
                onClick={() => setInspectModalCharge(null)}
                className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                  FORM OF/AGA/CON/056
                </span>
                <span className="text-xs text-slate-300">
                  Official Debit Voucher &bull; FIDIC Cl. 13 &amp; 15
                </span>
              </div>

              <h3 className="text-xl font-black text-white">
                Subcontractor Contra-Charge Debit Note
              </h3>
              <p className="text-xs text-amber-200/80 mt-0.5">
                የንዑስ ኮንትራክተር ማካካሻ የዴቢት ኖት ማረጋገጫ ሰነድ
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Voucher Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Debit Note Ref
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {inspectModalCharge.chargeRef}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Notice Date
                  </span>
                  <span className="font-medium text-slate-800">
                    {formatDeterministicDate(inspectModalCharge.chargeDate)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Recovery Status
                  </span>
                  <span className="font-bold text-amber-700">
                    {inspectModalCharge.status}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Subcontractor
                  </span>
                  <span className="font-bold text-slate-900">
                    {inspectModalCharge.subContractorName}
                  </span>
                  <div className="text-[11px] text-slate-500">
                    Trade: {inspectModalCharge.subContractorTrade}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Project Site
                  </span>
                  <span className="font-bold text-slate-800">
                    {inspectModalCharge.projectCode}
                  </span>
                  <div className="text-[11px] text-slate-500 truncate">
                    {inspectModalCharge.projectName}
                  </div>
                </div>
              </div>

              {/* Scope & Description */}
              <div className="space-y-1.5">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                  Scope &amp; Reason for Debit
                </span>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed">
                  {inspectModalCharge.description}
                </div>
              </div>

              {/* Calculation Breakdown */}
              <div className="space-y-2">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                  Financial Offset Calculation
                </span>
                <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-150 text-xs">
                  <div className="p-3 flex justify-between items-center bg-slate-50/50">
                    <span className="text-slate-600">
                      Quantity &amp; Base Unit Rate:
                    </span>
                    <span className="font-mono text-slate-800">
                      {inspectModalCharge.quantity || "1"} {inspectModalCharge.unitOfMeasure || "LS"}
                      {inspectModalCharge.unitRate ? ` @ ${Number(inspectModalCharge.unitRate).toLocaleString()} ETB` : ""}
                    </span>
                  </div>

                  <div className="p-3 flex justify-between items-center">
                    <span className="text-slate-600">Base Direct Cost (Gross):</span>
                    <span className="font-mono font-bold text-slate-900">
                      {Number(inspectModalCharge.grossAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="p-3 flex justify-between items-center bg-amber-50/30">
                    <span className="text-amber-900">
                      Contractor Administrative Surcharge ({Number(inspectModalCharge.administrativeMarkup || 0)}%):
                    </span>
                    <span className="font-mono font-bold text-amber-700">
                      +{Number(inspectModalCharge.markupAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="p-3.5 flex justify-between items-center bg-slate-900 text-white font-bold">
                    <span className="text-xs uppercase tracking-wider">
                      Total Offset Deduction Amount:
                    </span>
                    <span className="font-mono text-base text-amber-300">
                      {Number(inspectModalCharge.totalChargeAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>
              </div>

              {/* Deducted IPC & Verification */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Linked Supporting Document
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {inspectModalCharge.supportingDocRef || "Direct Site Log Verification"}
                  </span>
                </div>

                <div className="p-3 bg-teal-50 rounded-xl border border-teal-200">
                  <span className="text-[10px] uppercase font-bold text-teal-700 block">
                    IPC Certificate Deduction
                  </span>
                  <span className="font-mono font-bold text-teal-900">
                    {inspectModalCharge.deductedFromIpcRef || "Scheduled for Next Monthly IPC"}
                  </span>
                </div>
              </div>

              {/* Signatures Footer */}
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Issued By:</span>
                  <span className="font-bold text-slate-800">{inspectModalCharge.issuedBy}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Subcontractor Rep:</span>
                  <span className="font-bold text-slate-800">
                    {inspectModalCharge.subcontractorRepresentative || "Pending Signed Copy"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">PM Approval:</span>
                  <span className="font-bold text-slate-800">
                    {inspectModalCharge.pmApprovedBy || "Approved by Project PM"}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setInspectModalCharge(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition"
              >
                Close Voucher
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
