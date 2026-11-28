"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  FileSpreadsheet,
  Printer,
  Download,
  Search,
  Filter,
  Plus,
  Building2,
  Trash2,
  Layers,
  Scale,
  Award,
  TrendingUp,
  Clock,
  ShieldCheck,
  Flame,
  Activity,
  Check,
  X,
  MapPin,
  Eye,
  Edit,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewInspectionModal,
  EditQualityInspectionModal,
  ResolveNcrModal,
  OfficialQualityPrintModal,
  DeleteInspectionModal,
  ProjectOption,
} from "./QualityModals";

export function QualityClientView({
  inspections,
  projects,
  initialProjectId,
}: {
  inspections: any[];
  projects: ProjectOption[];
  initialProjectId?: string;
}) {
  const [activeTab, setActiveTab] = useState<
    "all" | "concrete" | "compaction" | "ncr"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectId || "ALL"
  );
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedResult, setSelectedResult] = useState<string>("ALL");
  const [ncrOnly, setNcrOnly] = useState<boolean>(false);

  // Modals state
  const [isNewInspectionOpen, setIsNewInspectionOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<any | null>(null);
  const [resolveNcrTarget, setResolveNcrTarget] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; no: string } | null>(null);
  const [editTarget, setEditTarget] = useState<any | null>(null);

  // -----------------------------------------------------------
  // KPI CALCULATIONS
  // -----------------------------------------------------------
  const totalTests = inspections.length;

  const passedTests = useMemo(() => {
    return inspections.filter(
      (i) => i.result === "PASS" || i.result === "CONDITIONAL_PASS"
    ).length;
  }, [inspections]);

  const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;

  const openNcrs = useMemo(() => {
    return inspections.filter(
      (i) => i.ncrIssued && (i.result === "FAIL" || !i.ncrResolution)
    ).length;
  }, [inspections]);

  const concreteCubeTests = useMemo(() => {
    return inspections.filter((i) => i.inspectionType === "CONCRETE_CUBE");
  }, [inspections]);

  const avgConcreteStrength = useMemo(() => {
    const cubesWithValues = concreteCubeTests.filter((c) => c.measuredValue && c.measuredValue > 0);
    if (cubesWithValues.length === 0) return 0;
    const sum = cubesWithValues.reduce((acc, c) => acc + Number(c.measuredValue), 0);
    return Math.round((sum / cubesWithValues.length) * 10) / 10;
  }, [concreteCubeTests]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredInspections = useMemo(() => {
    return inspections.filter((item) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        item.inspectionNo?.toLowerCase().includes(q) ||
        item.rfiNumber?.toLowerCase().includes(q) ||
        item.chainageLocation?.toLowerCase().includes(q) ||
        item.structureElement?.toLowerCase().includes(q) ||
        item.targetSpecification?.toLowerCase().includes(q) ||
        item.inspector?.toLowerCase().includes(q) ||
        item.project?.name?.toLowerCase().includes(q) ||
        item.ncrNumber?.toLowerCase().includes(q);

      const matchesProject =
        selectedProjectId === "ALL" || item.projectId === selectedProjectId;

      const matchesType =
        selectedType === "ALL" || item.inspectionType === selectedType;

      const matchesResult =
        selectedResult === "ALL" || item.result === selectedResult;

      const matchesNcr = !ncrOnly || item.ncrIssued;

      return (
        matchesSearch &&
        matchesProject &&
        matchesType &&
        matchesResult &&
        matchesNcr
      );
    });
  }, [
    inspections,
    searchTerm,
    selectedProjectId,
    selectedType,
    selectedResult,
    ncrOnly,
  ]);

  // Tab-specific views
  const concreteItems = useMemo(() => {
    return filteredInspections.filter((i) => i.inspectionType === "CONCRETE_CUBE");
  }, [filteredInspections]);

  const compactionItems = useMemo(() => {
    return filteredInspections.filter(
      (i) => i.inspectionType === "COMPACTION_TEST" || i.inspectionType === "ASPHALT_MARSHALL"
    );
  }, [filteredInspections]);

  const ncrItems = useMemo(() => {
    return filteredInspections.filter((i) => i.ncrIssued || i.result === "FAIL");
  }, [filteredInspections]);

  // -----------------------------------------------------------
  // CSV EXPORT
  // -----------------------------------------------------------
  const handleExportCsv = () => {
    const headers = [
      "Inspection No",
      "Form Model",
      "Date",
      "Date (Eth)",
      "Project Code",
      "Project Name",
      "RFI Number",
      "Chainage / Station",
      "Structure Element",
      "Inspection Type",
      "Target Specification",
      "Measured Value",
      "Slump (mm)",
      "Age (Days)",
      "Result",
      "NCR Issued",
      "NCR Number",
      "NCR Resolution",
      "Supervising Consultant",
      "Consultant Engineer",
      "Inspector",
    ];

    const rows = filteredInspections.map((i) => [
      `"${i.inspectionNo || ""}"`,
      `"${i.formCode || "MODEL QC-01"}"`,
      `"${formatDeterministicDate(i.date)}"`,
      `"${i.dateEth || ""}"`,
      `"${i.project?.code || ""}"`,
      `"${(i.project?.name || "").replace(/"/g, '""')}"`,
      `"${i.rfiNumber || ""}"`,
      `"${i.chainageLocation || ""}"`,
      `"${(i.structureElement || "").replace(/"/g, '""')}"`,
      `"${i.inspectionType || ""}"`,
      `"${(i.targetSpecification || "").replace(/"/g, '""')}"`,
      i.measuredValue !== null ? i.measuredValue : "",
      i.slumpMm !== null ? i.slumpMm : "",
      i.sampleAgeDays !== null ? i.sampleAgeDays : "",
      `"${i.result || ""}"`,
      i.ncrIssued ? "YES" : "NO",
      `"${i.ncrNumber || ""}"`,
      `"${(i.ncrResolution || "").replace(/"/g, '""')}"`,
      `"${(i.supervisingConsultant || "").replace(/"/g, '""')}"`,
      `"${(i.consultantEngineerName || "").replace(/"/g, '""')}"`,
      `"${(i.inspector || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Site_Quality_Lab_Register_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getResultBadge = (result: string) => {
    switch (result) {
      case "PASS":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> PASS
          </span>
        );
      case "CONDITIONAL_PASS":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
            <ShieldCheck className="w-3 h-3" /> CONDITIONAL PASS
          </span>
        );
      case "FAIL":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300 border border-red-300 dark:border-red-800">
            <AlertTriangle className="w-3 h-3" /> FAILED (NCR)
          </span>
        );
      case "REWORK_REQUIRED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Flame className="w-3 h-3" /> REWORK REQ.
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            {result}
          </span>
        );
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "CONCRETE_CUBE":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            <Scale className="w-3 h-3" /> Concrete Cube
          </span>
        );
      case "COMPACTION_TEST":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Layers className="w-3 h-3" /> Compaction FDT
          </span>
        );
      case "ASPHALT_MARSHALL":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700">
            <TrendingUp className="w-3 h-3" /> Asphalt Marshall
          </span>
        );
      case "AGGREGATE_SIEVE":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
            Aggregate Sieve
          </span>
        );
      case "REBAR_TENSILE":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
            Rebar Tensile
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {type.replace("_", " ")}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* ----------------------------------------------------------- */}
      {/* HEADER SECTION */}
      {/* ----------------------------------------------------------- */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              FORM MODEL QC-01 • OF/AGA/QC/071
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              የጥራት ቁጥጥር እና የላቦራቶሪ ፍተሻ ሰነድ
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
            Site Quality Assurance & Material Laboratory Engine
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
            ASTM C39 concrete cube crushing strength (7d / 14d / 28d), Field Density Tests (FDT / Sand Cone ASTM D1556),
            Asphalt Marshall stability (ASTM D6927), RFI chainage station endorsements, and Non-Conformance Report (NCR) rectification workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/projects/quality/reports/of-019"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors shadow-2xs"
            title="Open official OF/AGA/ENG/019 Work Inspection Request (WIR/RFI) Dossier"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Form OF-019 WIR Dossier</span>
          </Link>
          <Link
            href="/projects/quality/reports/of-071"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white transition-colors shadow-2xs"
            title="Open official OF/AGA/QC/071 Material Lab Test & QA Dossier"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Form OF-071 Lab Dossier</span>
          </Link>
          <Link
            href="/audit/ncr/reports/of-014"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-colors shadow-2xs"
            title="Open official OF/AGA/QAD/014 Non-Conformance & CAPA Audit Dossier"
          >
            <FileText className="w-4 h-4" />
            <span>Official OF-014 NCR Dossier</span>
          </Link>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Quality CSV</span>
          </button>
          <button
            onClick={() => setIsNewInspectionOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Quality / Lab Test</span>
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 4 TOP KPI CARDS */}
      {/* ----------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Quality Tests */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Tests Performed
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {totalTests}
            </span>
            <span className="text-xs text-slate-500">tests registered</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-2">
            <span>Concrete: {concreteCubeTests.length}</span>
            <span>•</span>
            <span>Compaction: {compactionItems.length}</span>
          </div>
        </div>

        {/* Card 2: Pass Rate */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Compliance Pass Rate
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {passRate}%
            </span>
            <span className="text-xs text-slate-500">
              ({passedTests} conforming)
            </span>
          </div>
          <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, passRate)}%` }}
            />
          </div>
        </div>

        {/* Card 3: Open NCRs */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Active NCR Deficiencies
            </span>
            <div className={`p-2 rounded-xl ${openNcrs > 0 ? "bg-red-50 dark:bg-red-950/60 text-red-600" : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600"}`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-2xl font-black ${openNcrs > 0 ? "text-red-600" : "text-slate-900 dark:text-white"}`}>
              {openNcrs}
            </span>
            <span className="text-xs text-slate-500">unresolved items</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {openNcrs > 0 ? (
              <span className="text-red-600 font-semibold">Requires rectification & core testing</span>
            ) : (
              <span className="text-emerald-600 font-semibold">All non-conformances cleared</span>
            )}
          </div>
        </div>

        {/* Card 4: Concrete Strength Average */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Avg 28-Day Strength
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {avgConcreteStrength}
            </span>
            <span className="text-xs font-semibold text-slate-500">MPa (ASTM C39)</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Across {concreteCubeTests.length} crushed specimen sets
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* FILTER & SEARCH CONTROLS */}
      {/* ----------------------------------------------------------- */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by QC No, RFI, Chainage, Structure, Inspector, Spec, or NCR..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Project dropdown */}
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Test Type dropdown */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Test Types</option>
              <option value="CONCRETE_CUBE">Concrete Cube Crushing</option>
              <option value="COMPACTION_TEST">Soil / FDT Compaction</option>
              <option value="ASPHALT_MARSHALL">Asphalt Marshall</option>
              <option value="AGGREGATE_SIEVE">Aggregate Sieve</option>
              <option value="REBAR_TENSILE">Rebar Tensile</option>
              <option value="WATER_CEMENT">Water-Cement Ratio</option>
              <option value="OTHER">Other Field Tests</option>
            </select>
          </div>

          {/* Result dropdown */}
          <select
            value={selectedResult}
            onChange={(e) => setSelectedResult(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Results</option>
            <option value="PASS">PASS</option>
            <option value="CONDITIONAL_PASS">CONDITIONAL PASS</option>
            <option value="FAIL">FAIL (NCR)</option>
            <option value="REWORK_REQUIRED">REWORK REQUIRED</option>
          </select>

          {/* NCR toggle */}
          <button
            type="button"
            onClick={() => setNcrOnly(!ncrOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
              ncrOnly
                ? "bg-red-50 text-red-700 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800"
                : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>NCR Only</span>
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* TABS / OPERATIONAL DESKS */}
      {/* ----------------------------------------------------------- */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("all")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "all"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>All Lab Tests & Inspections ({filteredInspections.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("concrete")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "concrete"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Concrete Crushing & Slump Matrix ({concreteItems.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("compaction")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "compaction"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Earthworks & Compaction FDT ({compactionItems.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("ncr")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "ncr"
              ? "border-red-600 text-red-600 dark:border-red-400 dark:text-red-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Non-Conformance (NCR) Register ({ncrItems.length})</span>
        </button>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* DESK 1: ALL QUALITY INSPECTIONS & LAB TESTS */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "all" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Inspection / Form No</th>
                  <th className="px-4 py-3">Date & Eth Date</th>
                  <th className="px-4 py-3">Project & RFI</th>
                  <th className="px-4 py-3">Chainage & Structure</th>
                  <th className="px-4 py-3">Test Type & Spec</th>
                  <th className="px-4 py-3">Measured Result</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Consultant / Engineer</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredInspections.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <ClipboardCheck className="w-8 h-8 text-slate-400 stroke-1" />
                        <p className="font-semibold">No quality inspection records found</p>
                        <p className="text-[11px] text-slate-400">
                          Try adjusting search keywords or register a new laboratory test.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredInspections.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                          {item.inspectionNo}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {item.formCode} • {item.docRef}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {formatDeterministicDate(item.date)}
                        </div>
                        {item.dateEth && (
                          <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                            {item.dateEth}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.project?.code || "GEN"}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                          {item.project?.name}
                        </div>
                        {item.rfiNumber && (
                          <div className="inline-flex items-center gap-0.5 mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            RFI: {item.rfiNumber}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {item.structureElement}
                        </div>
                        {item.chainageLocation && (
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{item.chainageLocation}</span>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div>{getTypeBadge(item.inspectionType)}</div>
                        {item.targetSpecification && (
                          <div className="text-[11px] text-slate-500 font-mono mt-1">
                            Req: {item.targetSpecification}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {item.measuredValue !== null ? (
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {item.measuredValue}{" "}
                            <span className="text-[10px] font-normal text-slate-500">
                              {item.inspectionType === "CONCRETE_CUBE"
                                ? "MPa"
                                : item.inspectionType === "COMPACTION_TEST"
                                ? "% MDD"
                                : item.inspectionType === "ASPHALT_MARSHALL"
                                ? "kN"
                                : ""}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Visual Check</span>
                        )}

                        {item.slumpMm !== null && (
                          <div className="text-[10px] text-slate-500">
                            Slump: {item.slumpMm} mm
                          </div>
                        )}
                        {item.sampleAgeDays !== null && (
                          <div className="text-[10px] text-slate-500">
                            Age: {item.sampleAgeDays} days
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div>{getResultBadge(item.result)}</div>
                        {item.ncrIssued && (
                          <div className="mt-1">
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300">
                              NCR: {item.ncrNumber || "ISSUED"}
                            </span>
                            {item.ncrResolution && (
                              <div className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                                ✓ Resolved
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-[11px] font-medium text-slate-900 dark:text-white">
                          {item.consultantEngineerName || item.supervisingConsultant || "ERA / AACRA Res. Eng."}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Tech: {item.inspector}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setPrintTarget(item)}
                            title="Print Form Model QC-01 Official Sheet"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {(item.ncrIssued || item.result === "FAIL") && (
                            <button
                              onClick={() => setResolveNcrTarget(item)}
                              title="Resolve / Rectify Non-Conformance"
                              className="p-1.5 rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
                            >
                              <ShieldCheck className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => setEditTarget(item)}
                            title="Edit Record"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() =>
                              setDeleteTarget({
                                id: item.id,
                                no: item.inspectionNo,
                              })
                            }
                            title="Delete Record"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* DESK 2: CONCRETE CRUSHING & SLUMP MATRIX */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "concrete" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 flex items-start gap-3">
            <Scale className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h3 className="font-bold text-indigo-950 dark:text-indigo-200">
                ASTM C39 / ES EN 12390 Compressive Concrete Cube Crushing Protocol
              </h3>
              <p className="text-indigo-800 dark:text-indigo-300 mt-0.5">
                Standard 150mm x 150mm x 150mm concrete cubes cured in controlled water tanks at 23°C ± 2°C.
                7-day crushing targets ~65-70% of 28-day characteristic strength; 28-day crushing must exceed specified grade (e.g. C-25 ≥ 25.0 MPa, C-30 ≥ 30.0 MPa).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {concreteItems.length === 0 ? (
              <div className="col-span-full p-12 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                No concrete cube crushing tests registered.
              </div>
            ) : (
              concreteItems.map((cube) => {
                const targetMpa = cube.targetSpecification
                  ? parseFloat(cube.targetSpecification.replace(/[^0-9.]/g, "")) || 25
                  : 25;
                const measured = cube.measuredValue || 0;
                const percentOfTarget = targetMpa > 0 ? Math.round((measured / targetMpa) * 100) : 0;
                const isPassed = measured >= targetMpa || cube.result === "PASS" || cube.result === "CONDITIONAL_PASS";

                return (
                  <div
                    key={cube.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
                          {cube.inspectionNo}
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                          {cube.structureElement}
                        </h4>
                        <div className="text-[11px] text-slate-500">
                          {cube.project?.name} • RFI: {cube.rfiNumber || "N/A"}
                        </div>
                      </div>
                      <div>{getResultBadge(cube.result)}</div>
                    </div>

                    {/* Spec and Measured Comparison */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Target Grade:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {cube.targetSpecification || "C-25 (25 MPa)"}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Crushing Strength:</span>
                        <span className="font-mono font-black text-base text-slate-900 dark:text-white">
                          {cube.measuredValue} MPa
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Slump (Workability):</span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                          {cube.slumpMm ? `${cube.slumpMm} mm` : "N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Curing Specimen Age:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {cube.sampleAgeDays ? `${cube.sampleAgeDays} Days` : "28 Days"}
                        </span>
                      </div>
                    </div>

                    {/* Achievement Bar */}
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold mb-1">
                        <span className="text-slate-500">Design Target Ratio</span>
                        <span className={isPassed ? "text-emerald-600" : "text-red-600"}>
                          {percentOfTarget}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isPassed ? "bg-emerald-500" : "bg-red-500"
                          }`}
                          style={{ width: `${Math.min(100, percentOfTarget)}%` }}
                        />
                      </div>
                    </div>

                    {/* Remarks or NCR note */}
                    {cube.remarks && (
                      <div className="text-[11px] text-slate-500 italic bg-slate-50 dark:bg-slate-800/40 p-2 rounded-lg">
                        "{cube.remarks}"
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">
                        {formatDeterministicDate(cube.date)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setPrintTarget(cube)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 transition-colors flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3" /> Sheet
                        </button>
                        <button
                          onClick={() => setEditTarget(cube)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 transition-colors flex items-center gap-1"
                        >
                          <Edit className="w-3 h-3" /> Edit
                        </button>
                        {(cube.ncrIssued || cube.result === "FAIL") && (
                          <button
                            onClick={() => setResolveNcrTarget(cube)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 transition-colors flex items-center gap-1"
                          >
                            <ShieldCheck className="w-3 h-3" /> Core Test
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* DESK 3: EARTHWORKS & COMPACTION FDT DESK */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "compaction" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex items-start gap-3">
            <Layers className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h3 className="font-bold text-amber-950 dark:text-amber-200">
                Earthworks Compaction & Field Density Testing (ASTM D1556 Sand Cone Method)
              </h3>
              <p className="text-amber-800 dark:text-amber-300 mt-0.5">
                Every subgrade layer, sub-base course, and crushed stone base course requires in-situ dry density testing verified against Modified Proctor Maximum Dry Density (MDD).
                Subgrade requirement: ≥ 95% MDD; Crushed aggregate base course: ≥ 98% to 100% MDD.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">FDT Record No</th>
                  <th className="px-4 py-3">Project & Chainage</th>
                  <th className="px-4 py-3">Pavement / Earthwork Layer</th>
                  <th className="px-4 py-3">Specified MDD</th>
                  <th className="px-4 py-3">Tested Density</th>
                  <th className="px-4 py-3">Compliance Result</th>
                  <th className="px-4 py-3">Supervising Engineer</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {compactionItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                      No earthworks compaction tests found matching filters.
                    </td>
                  </tr>
                ) : (
                  compactionItems.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                          {item.inspectionNo}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {formatDeterministicDate(item.date)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.project?.code} - {item.project?.name}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{item.chainageLocation || "Stationing N/A"}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {item.structureElement}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          RFI Ref: {item.rfiNumber || "Direct FDT"}
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {item.targetSpecification || "≥ 95% MDD"}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-mono font-black text-sm text-slate-900 dark:text-white">
                          {item.measuredValue}{" "}
                          <span className="text-[10px] font-normal text-slate-500">
                            {item.inspectionType === "COMPACTION_TEST" ? "% MDD" : "kN"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {getResultBadge(item.result)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-slate-900 dark:text-white font-medium">
                          {item.consultantEngineerName || item.supervisingConsultant || "Resident Consultant"}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Inspector: {item.inspector}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setPrintTarget(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditTarget(item)}
                            title="Edit Record"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              setDeleteTarget({
                                id: item.id,
                                no: item.inspectionNo,
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* DESK 4: NON-CONFORMANCE REPORTS (NCR) REGISTER */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "ncr" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-red-50/60 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <h3 className="font-bold text-red-950 dark:text-red-200">
                  Non-Conformance Tracking & Remedial Action Protocol (ISO 9001 / ERA Manual)
                </h3>
                <p className="text-red-800 dark:text-red-300 mt-0.5">
                  Any civil construction work or material batch failing specification limits triggers a formal Non-Conformance Report (NCR).
                  No subsequent pavement layer or structural concrete can be cast over an unresolved NCR area. Rectification requires core extraction, re-rolling, or consultant engineering clearance.
                </p>
              </div>
            </div>
            <Link
              href="/audit/ncr/reports/of-014"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl font-bold text-xs shrink-0 shadow-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Open OF-014 NCR Dossier</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ncrItems.length === 0 ? (
              <div className="col-span-full p-12 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Zero active Non-Conformance Reports!
                </p>
                <p className="text-xs text-slate-400">
                  All ongoing project elements comply fully with technical specifications.
                </p>
              </div>
            ) : (
              ncrItems.map((ncr) => {
                const isResolved = ncr.result === "CONDITIONAL_PASS" || ncr.result === "PASS" || Boolean(ncr.ncrResolution);

                return (
                  <div
                    key={ncr.id}
                    className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border shadow-2xs space-y-3 ${
                      isResolved
                        ? "border-emerald-200 dark:border-emerald-900"
                        : "border-red-300 dark:border-red-900"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className={`p-2 rounded-xl ${
                            isResolved
                              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60"
                              : "bg-red-50 text-red-600 dark:bg-red-950/60"
                          }`}
                        >
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-mono font-bold text-xs text-red-600 dark:text-red-400">
                            NCR: {ncr.ncrNumber || ncr.inspectionNo}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Ref QC No: {ncr.inspectionNo}
                          </div>
                        </div>
                      </div>
                      <div>{getResultBadge(ncr.result)}</div>
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {ncr.structureElement}
                      </h4>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {ncr.project?.code} - {ncr.project?.name} • Station: {ncr.chainageLocation || "N/A"}
                      </div>
                    </div>

                    <div className="p-3 bg-red-50/50 dark:bg-red-950/20 rounded-xl border border-red-100 dark:border-red-950 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Required Spec:</span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {ncr.targetSpecification || "Target N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Measured Non-Conforming Value:</span>
                        <span className="font-mono font-bold text-red-600">
                          {ncr.measuredValue}
                        </span>
                      </div>
                      {ncr.remarks && (
                        <div className="text-[11px] text-slate-500 italic pt-1 border-t border-red-100 dark:border-red-950">
                          "{ncr.remarks}"
                        </div>
                      )}
                    </div>

                    {/* Resolution Status */}
                    {ncr.ncrResolution ? (
                      <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-xs space-y-1">
                        <div className="font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          <span>Rectification / Clearance Verified:</span>
                        </div>
                        <div className="text-slate-700 dark:text-slate-300">
                          {ncr.ncrResolution}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-xs flex items-center justify-between">
                        <span className="text-amber-800 dark:text-amber-300 font-semibold">
                          Deficiency open • Rework or core extraction required
                        </span>
                        <button
                          onClick={() => setResolveNcrTarget(ncr)}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-2xs"
                        >
                          Resolve NCR
                        </button>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">
                        Consultant: {ncr.consultantEngineerName || ncr.supervisingConsultant || "Resident Eng."}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setPrintTarget(ncr)}
                          className="px-2 py-1 text-slate-500 hover:text-blue-600 rounded flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" /> Print
                        </button>
                        {isResolved && (
                          <button
                            onClick={() => setResolveNcrTarget(ncr)}
                            className="px-2 py-1 text-emerald-600 hover:text-emerald-700 rounded flex items-center gap-1 font-semibold"
                          >
                            Update Clearance
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* MODALS */}
      {/* ----------------------------------------------------------- */}
      <NewInspectionModal
        isOpen={isNewInspectionOpen}
        onClose={() => setIsNewInspectionOpen(false)}
        projects={projects}
      />

      <ResolveNcrModal
        isOpen={Boolean(resolveNcrTarget)}
        onClose={() => setResolveNcrTarget(null)}
        inspection={resolveNcrTarget}
      />

      <OfficialQualityPrintModal
        isOpen={Boolean(printTarget)}
        onClose={() => setPrintTarget(null)}
        inspection={printTarget}
      />

      {editTarget && (
        <EditQualityInspectionModal
          isOpen={Boolean(editTarget)}
          onClose={() => setEditTarget(null)}
          inspection={editTarget}
          projects={projects}
        />
      )}

      {deleteTarget && (
        <DeleteInspectionModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          inspectionId={deleteTarget.id}
          inspectionNo={deleteTarget.no}
        />
      )}
    </div>
  );
}
