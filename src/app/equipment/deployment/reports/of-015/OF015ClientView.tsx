"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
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
  Fuel,
  Wrench,
  Layers,
  Sparkles,
  TrendingUp,
  Compass,
  AlertOctagon,
  Gauge,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF015DemobilizationExcelXml,
  downloadStyledExcelFile,
  OF015DemobilizationItem,
} from "@/lib/styledExcelExport";

export interface SerializedDemobilization {
  id: string;
  certificateNo: string;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  category: string;
  plateNumber?: string | null;
  serialNumber?: string | null;
  model?: string | null;
  originProjectId: string;
  originProjectName: string;
  originProjectCode: string;
  destinationLocation: string;
  deployDate: string;
  demobDate: string;
  deploymentDays: number;
  openingSmu: number;
  closingSmu: number;
  totalOperatingHours: number;
  mechanicalCondition: string;
  residualFuelLiters: number;
  rentalRate?: number | null;
  totalRentalAmount?: number | null;
  handoverType: string;
  operatorName?: string | null;
  inspectorName: string;
  remarks?: string | null;
  status: string;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  demobilizations: SerializedDemobilization[];
  projects: ProjectOption[];
}

const CONDITION_MAP: Record<
  string,
  { label: string; badgeClass: string; desc: string }
> = {
  RUNNING_EXCELLENT: {
    label: "Running - Excellent",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
    desc: "100% operational with zero mechanical defects or oil leaks.",
  },
  GOOD_OPERATIONAL: {
    label: "Running - Good Operational",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300 font-semibold",
    desc: "Fully operational with routine periodic service due.",
  },
  REQUIRES_SERVICE: {
    label: "Requires Minor Maintenance",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 font-semibold",
    desc: "Filter replacements, hydraulic hose repair, or track adjustment required.",
  },
  MAJOR_REPAIR: {
    label: "Major Overhaul Needed",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
    desc: "Engine/hydraulic pump failure or undercarriage overhaul required.",
  },
  NON_OPERATIONAL: {
    label: "Non-Operational / Breakdown",
    badgeClass: "bg-red-200 text-red-950 border-red-400 font-black",
    desc: "Immobilized unit transferred on lowbed transporter for workshop overhaul.",
  },
};

const HANDOVER_TYPE_MAP: Record<
  string,
  { label: string; badgeClass: string }
> = {
  RETURN_TO_BASE: {
    label: "Site to Central Workshop",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  INTER_PROJECT_TRANSFER: {
    label: "Inter-Project Direct Transfer",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  OFF_HIRE_VENDOR: {
    label: "Off-Hire Return to Vendor",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

export function OF015ClientView({ demobilizations, projects }: Props) {
  const settings = useCompanySettings();

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<"all" | "workshop" | "transfers" | "telemetry">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedCondition, setSelectedCondition] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Single Modal Inspection
  const [inspectModalDemob, setInspectModalDemob] = useState<SerializedDemobilization | null>(null);

  // Category Options
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    demobilizations.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return Array.from(set).sort();
  }, [demobilizations]);

  // Filtered dataset
  const filteredDemobilizations = useMemo(() => {
    return demobilizations.filter((d) => {
      // Tab filtering
      if (activeTab === "workshop") {
        if (d.handoverType !== "RETURN_TO_BASE") return false;
      } else if (activeTab === "transfers") {
        if (d.handoverType !== "INTER_PROJECT_TRANSFER") return false;
      } else if (activeTab === "telemetry") {
        if (d.totalOperatingHours <= 0 && d.residualFuelLiters <= 0) return false;
      }

      // Dropdown Project Filter
      if (selectedProjectId !== "ALL" && d.originProjectId !== selectedProjectId) {
        return false;
      }

      // Category Filter
      if (selectedCategory !== "ALL" && d.category !== selectedCategory) {
        return false;
      }

      // Condition Filter
      if (selectedCondition !== "ALL" && d.mechanicalCondition !== selectedCondition) {
        return false;
      }

      // Handover Type Filter
      if (selectedType !== "ALL" && d.handoverType !== selectedType) {
        return false;
      }

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesCode = d.equipmentCode.toLowerCase().includes(query);
        const matchesName = d.equipmentName.toLowerCase().includes(query);
        const matchesCert = d.certificateNo.toLowerCase().includes(query);
        const matchesPlate = (d.plateNumber || "").toLowerCase().includes(query);
        const matchesPrj = d.originProjectName.toLowerCase().includes(query) || d.originProjectCode.toLowerCase().includes(query);
        const matchesDest = d.destinationLocation.toLowerCase().includes(query);
        const matchesInspector = d.inspectorName.toLowerCase().includes(query);
        if (!matchesCode && !matchesName && !matchesCert && !matchesPlate && !matchesPrj && !matchesDest && !matchesInspector) {
          return false;
        }
      }

      return true;
    });
  }, [demobilizations, activeTab, selectedProjectId, selectedCategory, selectedCondition, selectedType, searchQuery]);

  // Aggregate KPIs
  const kpis = useMemo(() => {
    let totalDemobilizedCount = demobilizations.length;
    let totalOperatingHours = 0;
    let totalFuelReconciled = 0;
    let totalRentalSettled = 0;
    let runningGoodCount = 0;
    let requiresRepairCount = 0;

    demobilizations.forEach((d) => {
      totalOperatingHours += Number(d.totalOperatingHours || 0);
      totalFuelReconciled += Number(d.residualFuelLiters || 0);
      totalRentalSettled += Number(d.totalRentalAmount || 0);

      if (d.mechanicalCondition === "RUNNING_EXCELLENT" || d.mechanicalCondition === "GOOD_OPERATIONAL") {
        runningGoodCount++;
      } else {
        requiresRepairCount++;
      }
    });

    return {
      totalDemobilizedCount,
      totalOperatingHours,
      totalFuelReconciled,
      totalRentalSettled,
      runningGoodCount,
      requiresRepairCount,
    };
  }, [demobilizations]);

  // Export to Styled Excel (.xls)
  const handleExportExcel = () => {
    const selectedPrjName =
      selectedProjectId === "ALL"
        ? "All Operational Project Sites"
        : projects.find((p) => p.id === selectedProjectId)?.name || "Selected Project";

    const excelData = {
      generatedAt: new Date().toISOString().split("T")[0],
      generatedBy: "EAMD Workshop Mechanical Inspector",
      filterProject: selectedPrjName,
      filterCategory: selectedCategory === "ALL" ? "All Categories" : selectedCategory,
      totalDemobilizedCount: kpis.totalDemobilizedCount,
      totalOperatingHours: kpis.totalOperatingHours,
      totalFuelReconciled: kpis.totalFuelReconciled,
      totalRentalSettled: kpis.totalRentalSettled,
      runningGoodCount: kpis.runningGoodCount,
      requiresRepairCount: kpis.requiresRepairCount,
      items: filteredDemobilizations.map((d) => ({
        id: d.id,
        certificateNo: d.certificateNo,
        equipmentCode: d.equipmentCode,
        equipmentName: d.equipmentName,
        category: d.category,
        plateNumber: d.plateNumber,
        serialNumber: d.serialNumber,
        originProjectName: d.originProjectName,
        originProjectCode: d.originProjectCode,
        destinationLocation: d.destinationLocation,
        deployDate: d.deployDate,
        demobDate: d.demobDate,
        deploymentDays: d.deploymentDays,
        openingSmu: d.openingSmu,
        closingSmu: d.closingSmu,
        totalOperatingHours: d.totalOperatingHours,
        mechanicalCondition: d.mechanicalCondition,
        residualFuelLiters: d.residualFuelLiters,
        rentalRate: d.rentalRate,
        totalRentalAmount: d.totalRentalAmount,
        handoverType: d.handoverType,
        operatorName: d.operatorName,
        inspectorName: d.inspectorName,
        remarks: d.remarks,
        status: d.status,
      })),
    };

    const xml = buildOF015DemobilizationExcelXml(excelData, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });

    const filename = `OF-015_Equipment_Demobilization_Register_${new Date().toISOString().split("T")[0]}.xls`;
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
                FORM OF/AGA/EAMD/015
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700">
                MODEL ED-02
              </span>
              <span className="text-xs text-amber-200/80 font-medium">
                Heavy Fleet Off-Hire, Return &amp; Central Workshop Clearance Standard
              </span>
            </div>

            <div>
              <div className="text-xs font-semibold text-amber-400">
                {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} &bull; {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white print:text-black">
                የከባድ ማሽነሪዎች የሳይት ስራ ማጠናቀቂያ / ዲሞቢላይዜሽን እና ርክክብ ማረጋገጫ ሰነድ
              </h1>
              <p className="text-sm font-semibold text-amber-200 print:text-slate-700">
                Plant &amp; Equipment De-mobilization &amp; Site Handover Certificate
              </p>
            </div>

            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed print:text-slate-600">
              Technical inspection certificate auditing equipment release from project sites to Kality/Akaki Central Workshops or secondary projects, verifying closing SMU hour meters, residual fuel tank volumes, mechanical running condition, and financial off-hire clearances.
            </p>
          </div>

          {/* Action Dispatcher (Hidden on Print) */}
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <Link
              href="/equipment/deployment"
              className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-1.5 shadow"
            >
              <ArrowLeft className="w-4 h-4" />
              Deployment Hub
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
              Print Official Certificate
            </button>
          </div>
        </div>

        {/* 2. TOP 4 EXECUTIVE KPI SUMMARY CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 print:grid-cols-4">
          <div className="bg-slate-900/80 border border-slate-700/80 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-slate-400 print:text-gray-600 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">De-mobilized Fleet</span>
              <Truck className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white print:text-black">
              {kpis.totalDemobilizedCount}
              <span className="text-xs font-normal text-slate-400 ml-1">Units</span>
            </div>
            <div className="text-[11px] text-amber-300/80 mt-1">
              Returned or relocated machinery
            </div>
          </div>

          <div className="bg-slate-900/80 border border-blue-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-blue-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Cumulative SMU Hours</span>
              <Gauge className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-blue-300 print:text-black">
              {kpis.totalOperatingHours.toLocaleString(undefined, { minimumFractionDigits: 1 })}
              <span className="text-xs font-normal text-blue-400/80 ml-1">Hours</span>
            </div>
            <div className="text-[11px] text-blue-300/80 mt-1">
              Total billable operating telemetry
            </div>
          </div>

          <div className="bg-slate-900/80 border border-emerald-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-emerald-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Running Fleet Status</span>
              <Wrench className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-300 print:text-black">
              {kpis.runningGoodCount} / {kpis.totalDemobilizedCount}
            </div>
            <div className="text-[11px] text-emerald-400/80 mt-1">
              {kpis.requiresRepairCount} units scheduled for workshop repair
            </div>
          </div>

          <div className="bg-slate-900/80 border border-amber-500/30 p-4 rounded-2xl print:border-gray-400 print:bg-gray-50">
            <div className="flex items-center justify-between text-amber-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Settled Machine Value</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-300 print:text-black">
              {kpis.totalRentalSettled.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-normal text-amber-400/80 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-amber-300/80 mt-1">
              {kpis.totalFuelReconciled.toLocaleString()} L residual fuel credited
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
              Master Register ({demobilizations.length})
            </button>
            <button
              onClick={() => setActiveTab("workshop")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "workshop"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Workshop Returns (Kality Yard)
            </button>
            <button
              onClick={() => setActiveTab("transfers")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "transfers"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Inter-Project Transfers
            </button>
            <button
              onClick={() => setActiveTab("telemetry")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === "telemetry"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              SMU &amp; Fuel Telemetry
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-800">{filteredDemobilizations.length}</span> of {demobilizations.length} de-mobilized machinery
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          {/* Search Input */}
          <div className="relative lg:col-span-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search code, plate, model..."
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
            <option value="ALL">All Releasing Sites ({projects.length})</option>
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
            <option value="ALL">All Fleet Categories</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Mechanical Condition Filter */}
          <select
            value={selectedCondition}
            onChange={(e) => setSelectedCondition(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          >
            <option value="ALL">All Mechanical Conditions</option>
            <option value="RUNNING_EXCELLENT">Running - Excellent (100%)</option>
            <option value="GOOD_OPERATIONAL">Running - Good Operational</option>
            <option value="REQUIRES_SERVICE">Requires Minor Maintenance</option>
            <option value="MAJOR_REPAIR">Major Overhaul Needed</option>
            <option value="NON_OPERATIONAL">Non-Operational / Breakdown</option>
          </select>

          {/* Handover Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          >
            <option value="ALL">All Handover Types</option>
            <option value="RETURN_TO_BASE">Site to Central Workshop</option>
            <option value="INTER_PROJECT_TRANSFER">Inter-Project Transfer</option>
            <option value="OFF_HIRE_VENDOR">Off-Hire to Vendor</option>
          </select>
        </div>
      </div>

      {/* 4. MAIN REGISTER TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Truck className="w-4 h-4 text-amber-600" />
              Equipment De-mobilization &amp; Handover Register (Form OF-015)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified equipment return sheets, operating SMU deltas, residual fuel balances, and mechanical status.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {filteredDemobilizations.length} Certificates
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase text-[11px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3">Cert Ref &amp; Dates</th>
                <th className="py-3 px-3">Machinery &amp; Code</th>
                <th className="py-3 px-3">Releasing Site &rarr; Destination</th>
                <th className="py-3 px-3 text-center">SMU (Start / Close)</th>
                <th className="py-3 px-3 text-center font-bold">Total Hours</th>
                <th className="py-3 px-3 text-center">Fuel Balance</th>
                <th className="py-3 px-3 text-center">Condition</th>
                <th className="py-3 px-3 text-right">Settled Amount</th>
                <th className="py-3 px-3 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredDemobilizations.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <Truck className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No de-mobilization records matching the active filters.
                  </td>
                </tr>
              ) : (
                filteredDemobilizations.map((demob, idx) => {
                  const condMeta = CONDITION_MAP[demob.mechanicalCondition] || CONDITION_MAP.GOOD_OPERATIONAL;
                  const isExpanded = expandedId === demob.id;

                  return (
                    <tr
                      key={demob.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isExpanded ? "bg-amber-50/30" : idx % 2 === 1 ? "bg-slate-50/30" : ""
                      }`}
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          {demob.certificateNo}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Demob: {formatDeterministicDate(demob.demobDate)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Deploy: {formatDeterministicDate(demob.deployDate)} ({demob.deploymentDays} d)
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {demob.equipmentName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-bold text-amber-700">{demob.equipmentCode}</span>
                          {demob.plateNumber && <span>&bull; {demob.plateNumber}</span>}
                          <span className="text-[10px] bg-slate-100 px-1.5 py-0.2 rounded border">
                            {demob.category}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {demob.originProjectName}
                        </div>
                        <div className="text-[11px] text-amber-700 font-semibold flex items-center gap-1 mt-0.5">
                          <span>&rarr; {demob.destinationLocation}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Type: {HANDOVER_TYPE_MAP[demob.handoverType]?.label || demob.handoverType}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-mono whitespace-nowrap">
                        <div className="text-slate-500 text-[11px]">
                          {demob.openingSmu.toFixed(1)} &rarr; {demob.closingSmu.toFixed(1)}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-mono font-black text-slate-900 text-sm whitespace-nowrap">
                        {demob.totalOperatingHours.toFixed(1)} hrs
                      </td>

                      <td className="py-3 px-3 text-center font-mono whitespace-nowrap">
                        <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200 font-bold">
                          {demob.residualFuelLiters.toFixed(0)} L
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] border ${condMeta.badgeClass}`}
                          title={condMeta.desc}
                        >
                          {condMeta.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        {demob.totalRentalAmount
                          ? Number(demob.totalRentalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })
                          : "-"}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap print:hidden">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectModalDemob(demob)}
                            title="Inspect Official Handover Certificate"
                            className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : demob.id)}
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
            {filteredDemobilizations.length > 0 && (
              <tfoot className="bg-slate-900 text-white font-bold text-xs">
                <tr>
                  <td colSpan={5} className="py-3 px-3 text-right uppercase tracking-wider">
                    Total Operating Telemetry:
                  </td>
                  <td className="py-3 px-3 text-center font-mono text-emerald-300 text-sm">
                    {filteredDemobilizations
                      .reduce((acc, d) => acc + d.totalOperatingHours, 0)
                      .toFixed(1)} hrs
                  </td>
                  <td className="py-3 px-3 text-center font-mono text-amber-300">
                    {filteredDemobilizations
                      .reduce((acc, d) => acc + d.residualFuelLiters, 0)
                      .toFixed(0)} L
                  </td>
                  <td></td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-300">
                    {filteredDemobilizations
                      .reduce((acc, d) => acc + Number(d.totalRentalAmount || 0), 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                  <td></td>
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
            Standard: Form OF/AGA/EAMD/015 &bull; Heavy Fleet Workshop Clearance
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Tier 1 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              1. Handed Over By (Site Mechanic)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Ato Tadesse Mekonnen
            </div>
            <div className="text-[11px] text-slate-500">
              Releasing Site Chief Mechanic
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              SMU &amp; Tool Inspection Completed
            </div>
          </div>

          {/* Tier 2 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              2. Received By (Workshop / Driver)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Ato Girma Assefa
            </div>
            <div className="text-[11px] text-slate-500">
              Central Workshop Receiving Inspector
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Lowbed Loading &amp; Arrival Verified
            </div>
          </div>

          {/* Tier 3 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              3. Certified By (Resident PM)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Dawit Tadesse
            </div>
            <div className="text-[11px] text-slate-500">
              Releasing Site Project Manager
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Site Work Stoppage &amp; Clearance Certified
            </div>
          </div>

          {/* Tier 4 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              4. Approved By (EAMD Head)
            </div>
            <div className="text-xs font-bold text-slate-900">
              Eng. Abebe Kebede
            </div>
            <div className="text-[11px] text-slate-500">
              Head, Equipment &amp; Asset Management Division
            </div>
            <div className="pt-2 border-t border-slate-200 text-[10px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Workshop Overhaul / Re-allocation Authorized
            </div>
          </div>
        </div>
      </div>

      {/* 6. SINGLE EQUIPMENT DEMOBILIZATION VOUCHER MODAL */}
      {inspectModalDemob && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white p-6 relative">
              <button
                onClick={() => setInspectModalDemob(null)}
                className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                  FORM OF/AGA/EAMD/015
                </span>
                <span className="text-xs text-slate-300">
                  Model ED-02 &bull; Heavy Fleet Off-Hire Clearance
                </span>
              </div>

              <h3 className="text-xl font-black text-white">
                Equipment De-mobilization &amp; Handover Certificate
              </h3>
              <p className="text-xs text-amber-200/80 mt-0.5">
                የማሽነሪ ስራ ማጠናቀቂያ እና ርክክብ ማረጋገጫ ሰነድ
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Unit Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Certificate No.
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {inspectModalDemob.certificateNo}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Equipment Code
                  </span>
                  <span className="font-mono font-bold text-blue-700">
                    {inspectModalDemob.equipmentCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Plate / Serial
                  </span>
                  <span className="font-bold text-slate-800">
                    {inspectModalDemob.plateNumber || inspectModalDemob.serialNumber || "N/A"}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Machinery Name &amp; Category
                  </span>
                  <span className="font-bold text-slate-900">
                    {inspectModalDemob.equipmentName}
                  </span>
                  <div className="text-[11px] text-slate-500">
                    Category: {inspectModalDemob.category}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Transfer Category
                  </span>
                  <span className="font-bold text-amber-800">
                    {HANDOVER_TYPE_MAP[inspectModalDemob.handoverType]?.label || inspectModalDemob.handoverType}
                  </span>
                </div>
              </div>

              {/* Movement & Deployment Dates */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Releasing Origin Project
                  </span>
                  <div className="font-bold text-slate-900">
                    {inspectModalDemob.originProjectName} ({inspectModalDemob.originProjectCode})
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Mobilized on: {formatDeterministicDate(inspectModalDemob.deployDate)}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Destination Location
                  </span>
                  <div className="font-bold text-slate-900">
                    {inspectModalDemob.destinationLocation}
                  </div>
                  <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
                    De-mobilized on: {formatDeterministicDate(demobDate(inspectModalDemob.demobDate))} ({inspectModalDemob.deploymentDays} days)
                  </div>
                </div>
              </div>

              {/* Operational Telemetry Box */}
              <div className="space-y-2">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                  Operational SMU &amp; Consumables Reconciliation
                </span>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Opening SMU Meter
                    </span>
                    <span className="text-base font-mono font-bold text-slate-800 mt-1 block">
                      {inspectModalDemob.openingSmu.toFixed(1)} hrs
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Closing SMU Meter
                    </span>
                    <span className="text-base font-mono font-bold text-slate-800 mt-1 block">
                      {inspectModalDemob.closingSmu.toFixed(1)} hrs
                    </span>
                  </div>

                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                    <span className="text-[10px] uppercase font-bold text-emerald-800 block">
                      Total Operating SMU
                    </span>
                    <span className="text-base font-mono font-black text-emerald-900 mt-1 block">
                      {inspectModalDemob.totalOperatingHours.toFixed(1)} hrs
                    </span>
                  </div>
                </div>
              </div>

              {/* Condition & Residual Fuel */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Residual Fuel Tank Volume
                  </span>
                  <span className="font-mono font-bold text-amber-800 text-base mt-1 block">
                    {inspectModalDemob.residualFuelLiters.toFixed(0)} Liters (Diesel)
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Reconciled with site mobile bowser dispatches
                  </span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Overall Mechanical Running Status
                  </span>
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      CONDITION_MAP[inspectModalDemob.mechanicalCondition]?.badgeClass || "bg-blue-100"
                    }`}
                  >
                    {CONDITION_MAP[inspectModalDemob.mechanicalCondition]?.label || inspectModalDemob.mechanicalCondition}
                  </span>
                </div>
              </div>

              {/* Remarks */}
              {inspectModalDemob.remarks && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Inspection Remarks &amp; Defect Log
                  </span>
                  {inspectModalDemob.remarks}
                </div>
              )}

              {/* Signatures Footer */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Site Mechanic:</span>
                  <span className="font-bold text-slate-800">{inspectModalDemob.inspectorName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Transporter / Driver:</span>
                  <span className="font-bold text-slate-800">Ato Girma Assefa</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Resident PM:</span>
                  <span className="font-bold text-slate-800">Eng. Dawit Tadesse</span>
                </div>
                <div>
                  <span className="text-slate-400 block">EAMD Head:</span>
                  <span className="font-bold text-slate-800">Eng. Abebe Kebede</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setInspectModalDemob(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition"
              >
                Close Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function demobDate(dateStr: string) {
  return dateStr;
}
