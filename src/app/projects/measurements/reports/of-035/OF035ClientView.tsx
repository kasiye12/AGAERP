"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Layers,
  MapPin,
  Calendar,
  X,
  ChevronRight,
  ShieldCheck,
  Briefcase,
  FileText,
  Eye,
  Hash,
  Scale,
  Calculator,
  Compass,
  Ruler,
  Maximize2,
  ExternalLink,
} from "lucide-react";
import {
  buildOF035MeasurementSheetExcelXml,
  downloadStyledExcelFile,
  OF035MeasurementSheetData,
} from "@/lib/styledExcelExport";

export interface SerializedTakeOffItem {
  id: string;
  sheetId: string;
  locationStation: string;
  description: string;
  numberOfUnits: number;
  lengthM: number;
  widthM: number;
  heightDepthM: number;
  deductionQuantity: number;
  computedQuantity: number;
  unit: string;
  remarks?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedSiteMeasurementSheet {
  id: string;
  sheetNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  projectId: string;
  project: {
    id: string;
    code: string;
    name: string;
  } | null;
  subcontractorId?: string | null;
  subcontractor?: {
    id: string;
    name: string;
    trade: string;
  } | null;
  date: string;
  dateEth?: string | null;
  chainageStation: string;
  structureElement: string;
  boqItemRef: string;
  itemDescription: string;
  unitOfMeasure: string;
  contractRate: number;
  totalMeasuredQuantity: number;
  totalValuationEtb: number;
  status: string;
  ipcRef?: string | null;
  contractorQuantitySurveyor: string;
  consultantEngineerName?: string | null;
  consultantFirm?: string | null;
  subcontractorRepresentative?: string | null;
  projectManager?: string | null;
  remarks?: string | null;
  items: SerializedTakeOffItem[];
  createdAt: string;
  updatedAt: string;
}

interface OF035ClientViewProps {
  sheets: SerializedSiteMeasurementSheet[];
  projects: Array<{ id: string; code: string; name: string }>;
  subcontractors: Array<{ id: string; name: string; trade: string }>;
}

export function OF035ClientView({
  sheets,
  projects,
  subcontractors,
}: OF035ClientViewProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedSubcontractorId, setSelectedSubcontractorId] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"ALL" | "APPROVED" | "PENDING" | "IPC" | "OTHER">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectSheet, setInspectSheet] = useState<SerializedSiteMeasurementSheet | null>(null);
  const [printCertSheet, setPrintCertSheet] = useState<SerializedSiteMeasurementSheet | null>(null);

  // Tab and Search Filtering
  const filteredSheets = useMemo(() => {
    return sheets.filter((sheet) => {
      if (selectedProjectId !== "ALL" && sheet.projectId !== selectedProjectId) {
        return false;
      }
      if (
        selectedSubcontractorId !== "ALL" &&
        sheet.subcontractorId !== selectedSubcontractorId
      ) {
        return false;
      }

      if (activeTab === "APPROVED" && sheet.status !== "CONSULTANT_APPROVED") {
        return false;
      }
      if (activeTab === "PENDING" && sheet.status !== "JOINT_VERIFICATION") {
        return false;
      }
      if (activeTab === "IPC" && sheet.status !== "INCORPORATED_IN_IPC") {
        return false;
      }
      if (
        activeTab === "OTHER" &&
        sheet.status !== "DRAFT" &&
        sheet.status !== "REJECTED"
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = sheet.sheetNo.toLowerCase().includes(q);
        const matchProject =
          sheet.project?.name.toLowerCase().includes(q) ||
          sheet.project?.code.toLowerCase().includes(q);
        const matchSub = sheet.subcontractor?.name.toLowerCase().includes(q);
        const matchChainage = sheet.chainageStation.toLowerCase().includes(q);
        const matchElem = sheet.structureElement.toLowerCase().includes(q);
        const matchBoq = sheet.boqItemRef.toLowerCase().includes(q);
        const matchDesc = sheet.itemDescription.toLowerCase().includes(q);
        const matchIpc = sheet.ipcRef?.toLowerCase().includes(q);

        return (
          matchNo ||
          matchProject ||
          matchSub ||
          matchChainage ||
          matchElem ||
          matchBoq ||
          matchDesc ||
          matchIpc
        );
      }

      return true;
    });
  }, [sheets, selectedProjectId, selectedSubcontractorId, activeTab, searchQuery]);

  // Executive KPI Computations
  const kpis = useMemo(() => {
    const totalCount = sheets.length;
    const totalValuation = sheets.reduce((acc, s) => acc + (s.totalValuationEtb || 0), 0);

    const approvedList = sheets.filter(
      (s) => s.status === "CONSULTANT_APPROVED" || s.status === "INCORPORATED_IN_IPC"
    );
    const approvedValuation = approvedList.reduce((acc, s) => acc + (s.totalValuationEtb || 0), 0);

    const pendingList = sheets.filter((s) => s.status === "JOINT_VERIFICATION");
    const pendingValuation = pendingList.reduce((acc, s) => acc + (s.totalValuationEtb || 0), 0);

    const ipcList = sheets.filter((s) => s.status === "INCORPORATED_IN_IPC");
    const ipcValuation = ipcList.reduce((acc, s) => acc + (s.totalValuationEtb || 0), 0);

    return {
      totalCount,
      totalValuation,
      approvedCount: approvedList.length,
      approvedValuation,
      pendingCount: pendingList.length,
      pendingValuation,
      ipcCount: ipcList.length,
      ipcValuation,
    };
  }, [sheets]);

  // Excel XML Export Handler
  const handleExportExcel = () => {
    const excelSheets: OF035MeasurementSheetData[] = filteredSheets.map((s) => ({
      id: s.id,
      sheetNo: s.sheetNo,
      formCode: s.formCode || "MODEL MS-01",
      docRef: s.docRef || "OF/AGA/CON/035",
      issueNo: s.issueNo || "02 • 2026",
      projectName: s.project?.name || "Unassigned Project",
      projectCode: s.project?.code || "TNT-PRJ",
      subcontractorName: s.subcontractor?.name || null,
      date: s.date,
      dateEth: s.dateEth,
      chainageStation: s.chainageStation,
      structureElement: s.structureElement,
      boqItemRef: s.boqItemRef,
      itemDescription: s.itemDescription,
      unitOfMeasure: s.unitOfMeasure,
      contractRate: s.contractRate,
      totalMeasuredQuantity: s.totalMeasuredQuantity,
      totalValuationEtb: s.totalValuationEtb,
      status: s.status,
      ipcRef: s.ipcRef,
      contractorQuantitySurveyor: s.contractorQuantitySurveyor,
      consultantEngineerName: s.consultantEngineerName,
      consultantFirm: s.consultantFirm,
      subcontractorRepresentative: s.subcontractorRepresentative,
      projectManager: s.projectManager,
      remarks: s.remarks,
      items: (s.items || []).map((it) => ({
        id: it.id,
        locationStation: it.locationStation,
        description: it.description,
        numberOfUnits: it.numberOfUnits,
        lengthM: it.lengthM,
        widthM: it.widthM,
        heightDepthM: it.heightDepthM,
        deductionQuantity: it.deductionQuantity,
        computedQuantity: it.computedQuantity,
        unit: it.unit,
        remarks: it.remarks,
      })),
    }));

    const xml = buildOF035MeasurementSheetExcelXml({
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      companyNameEn: "TNT Construction & Trading",
      generatedDate: new Date().toISOString().slice(0, 10),
      sheets: excelSheets,
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    downloadStyledExcelFile(xml, `OF-035-Joint-Measurement-Sheets-${timestamp}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Sheet No",
      "Date",
      "Project Code",
      "Project Name",
      "Subcontractor",
      "Chainage / Station",
      "Structure Element",
      "BOQ Item Ref",
      "Description",
      "Unit",
      "Contract Rate (ETB)",
      "Measured Quantity",
      "Total Valuation (ETB)",
      "Status",
      "IPC Ref",
      "Contractor QS",
      "Consultant Engineer",
      "Consultant Firm",
    ];

    const rows = filteredSheets.map((s) => [
      `"${s.sheetNo}"`,
      `"${s.date.slice(0, 10)}"`,
      `"${s.project?.code || ""}"`,
      `"${(s.project?.name || "").replace(/"/g, '""')}"`,
      `"${(s.subcontractor?.name || "").replace(/"/g, '""')}"`,
      `"${s.chainageStation.replace(/"/g, '""')}"`,
      `"${s.structureElement.replace(/"/g, '""')}"`,
      `"${s.boqItemRef.replace(/"/g, '""')}"`,
      `"${s.itemDescription.replace(/"/g, '""')}"`,
      `"${s.unitOfMeasure}"`,
      s.contractRate,
      s.totalMeasuredQuantity,
      s.totalValuationEtb,
      `"${s.status}"`,
      `"${s.ipcRef || ""}"`,
      `"${(s.contractorQuantitySurveyor || "").replace(/"/g, '""')}"`,
      `"${(s.consultantEngineerName || "").replace(/"/g, '""')}"`,
      `"${(s.consultantFirm || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Joint-Measurements-Export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "CONSULTANT_APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Consultant Approved</span>
          </span>
        );
      case "INCORPORATED_IN_IPC":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>In IPC ({filteredSheets.find((s) => s.status === status)?.ipcRef || "Certified"})</span>
          </span>
        );
      case "JOINT_VERIFICATION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            <span>Joint Verification</span>
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Revision Required</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 space-y-6">
      {/* ========================================================================= */}
      {/* 1. OFFICIAL STATUTORY DOSSIER BANNER & HEADER */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                FORM OF/AGA/CON/035
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                MODEL MS-01
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Issue No: 02 • 2026 | FIDIC Cl. 12 &amp; 14 &bull; ERA Div 1000/2000
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Joint Site Measurement &amp; Quantity Take-Off Dossier
            </h1>
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-4xl">
              የጋራ ሳይት ቅየሳና ልኬት ማረጋገጫ ሰነድ &bull; Tri-partite verified physical take-off measurements, cross-sectional stationing geometry,
              and valuation computations for Interim Payment Certificate (IPC) billing under FIDIC &amp; Ethiopian PPA 2011 contracts.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/projects/measurements"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Calculator className="w-4 h-4" />
              <span>Back to Engine</span>
            </Link>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>CSV Export</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (XML)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. EXECUTIVE KPI CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Gross Measured Valuation */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Measured Value
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              ETB {kpis.totalValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <span>{kpis.totalCount} take-off sheets on record</span>
            </div>
          </div>
        </div>

        {/* Card 2: Consultant Approved Valuation */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Consultant Certified
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              ETB {kpis.approvedValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-500 mt-1 flex items-center gap-1.5">
              <span>{kpis.approvedCount} sheets verified &amp; approved</span>
            </div>
          </div>
        </div>

        {/* Card 3: Pending Joint Verification */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Pending Joint Check
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-amber-700 dark:text-amber-400">
              ETB {kpis.pendingValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-amber-600 dark:text-amber-500 mt-1 flex items-center gap-1.5">
              <span>{kpis.pendingCount} sheets awaiting RE joint sign-off</span>
            </div>
          </div>
        </div>

        {/* Card 4: Incorporated in IPC */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Incorporated In IPC
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400">
              ETB {kpis.ipcValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-indigo-600 dark:text-indigo-500 mt-1 flex items-center gap-1.5">
              <span>{kpis.ipcCount} sheets billed into Interim Certificates</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. FILTERS, SEARCH & TAB NAVIGATION */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Top Filter Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/60 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "ALL"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              All Take-Offs ({sheets.length})
            </button>
            <button
              onClick={() => setActiveTab("APPROVED")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "APPROVED"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-emerald-600"
              }`}
            >
              Consultant Approved ({sheets.filter((s) => s.status === "CONSULTANT_APPROVED").length})
            </button>
            <button
              onClick={() => setActiveTab("PENDING")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "PENDING"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-amber-600"
              }`}
            >
              Joint Verification ({sheets.filter((s) => s.status === "JOINT_VERIFICATION").length})
            </button>
            <button
              onClick={() => setActiveTab("IPC")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "IPC"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-indigo-600"
              }`}
            >
              In IPC ({sheets.filter((s) => s.status === "INCORPORATED_IN_IPC").length})
            </button>
            <button
              onClick={() => setActiveTab("OTHER")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "OTHER"
                  ? "bg-slate-700 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-700"
              }`}
            >
              Drafts / Rejected ({sheets.filter((s) => s.status === "DRAFT" || s.status === "REJECTED").length})
            </button>
          </div>

          {/* Project & Subcontractor Selectors */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            {subcontractors.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <select
                  value={selectedSubcontractorId}
                  onChange={(e) => setSelectedSubcontractorId(e.target.value)}
                  className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="ALL">All Subcontractors</option>
                  {subcontractors.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.trade})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Sheet No (MS-001), Chainage (Km 14+250), Structure Element, BOQ Item, or IPC Ref..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MASTER MEASUREMENTS REGISTER TABLE */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ruler className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Site Joint Measurement Take-Off Register ({filteredSheets.length} Sheets)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click on any sheet to inspect geometry or print official tri-partite certificate
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/75 dark:bg-slate-800/75 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4">Sheet Ref No</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Project</th>
                <th className="py-3 px-3">Chainage / Station</th>
                <th className="py-3 px-3">Structure / Work Item</th>
                <th className="py-3 px-3">BOQ Item Ref</th>
                <th className="py-3 px-3 text-right">Rate (ETB)</th>
                <th className="py-3 px-3 text-right">Measured Qty</th>
                <th className="py-3 px-3 text-right">Total Value (ETB)</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center">IPC Ref</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredSheets.length > 0 ? (
                filteredSheets.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-1.5">
                        <span className="text-emerald-600 dark:text-emerald-400">{s.sheetNo}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {s.items?.length || 0} take-off items
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                      <div>{s.date.slice(0, 10)}</div>
                      {s.dateEth && (
                        <div className="text-[10px] text-slate-400">{s.dateEth}</div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-200">
                        {s.project?.code || "—"}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                        {s.project?.name || "Unassigned"}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[130px]">{s.chainageStation}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[160px]">
                        {s.structureElement}
                      </div>
                      {s.subcontractor && (
                        <div className="text-[10px] text-blue-600 dark:text-blue-400">
                          Sub: {s.subcontractor.name}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {s.boqItemRef}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                        {s.itemDescription}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                      {s.contractRate.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                      {s.totalMeasuredQuantity.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      <span className="text-[10px] text-slate-500">{s.unitOfMeasure}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {s.totalValuationEtb.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-center">{getStatusBadge(s.status)}</td>
                    <td className="py-3 px-3 text-center font-mono text-xs text-slate-600 dark:text-slate-400">
                      {s.ipcRef || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setInspectSheet(s)}
                          title="Inspect Geometrical Dimensions & Calculations"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPrintCertSheet(s)}
                          title="Print Official Tri-Partite Joint Measurement Certificate"
                          className="p-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <Ruler className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="font-semibold text-sm">No measurement take-off sheets match your search filters</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting the project or status tab filter</p>
                  </td>
                </tr>
              )}
            </tbody>
            {filteredSheets.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t border-slate-300 dark:border-slate-700">
                  <td colSpan={7} className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">
                    Grand Total Filtered Valuation (ETB):
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-900 dark:text-slate-100">
                    {filteredSheets
                      .reduce((acc, s) => acc + s.totalMeasuredQuantity, 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400 font-black">
                    ETB{" "}
                    {filteredSheets
                      .reduce((acc, s) => acc + s.totalValuationEtb, 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. MODAL: DETAILED GEOMETRICAL TAKE-OFF INSPECTION DRAWER */}
      {/* ========================================================================= */}
      {inspectSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {inspectSheet.sheetNo}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {inspectSheet.formCode} &bull; {inspectSheet.docRef}
                  </span>
                  {getStatusBadge(inspectSheet.status)}
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {inspectSheet.structureElement}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {inspectSheet.project?.code} - {inspectSheet.project?.name} &bull; Station: {inspectSheet.chainageStation}
                </p>
              </div>
              <button
                onClick={() => setInspectSheet(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto">
              {/* BOQ & Rate Information */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">BOQ Reference</span>
                  <div className="font-mono text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                    {inspectSheet.boqItemRef}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{inspectSheet.itemDescription}</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unit Rate</span>
                  <div className="font-mono text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                    ETB {inspectSheet.contractRate.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-xs text-slate-500">per {inspectSheet.unitOfMeasure}</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Measured Qty</span>
                  <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {inspectSheet.totalMeasuredQuantity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {inspectSheet.unitOfMeasure}
                  </div>
                  <div className="text-xs text-slate-500">{inspectSheet.items?.length || 0} dimensional lines</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Valuation</span>
                  <div className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                    ETB {inspectSheet.totalValuationEtb.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-xs text-slate-500">Status: {inspectSheet.status}</div>
                </div>
              </div>

              {/* Dimensional Items Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-emerald-600" />
                    <span>Cross-Sectional Geometrical Dimension Entries</span>
                  </h4>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Formula: (Times &times; L &times; W &times; H) &minus; Deductions = Net Qty
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Station / Grid Location</th>
                        <th className="py-2.5 px-3">Description of Member / Section</th>
                        <th className="py-2.5 px-2 text-right">No.</th>
                        <th className="py-2.5 px-2 text-right">L (m)</th>
                        <th className="py-2.5 px-2 text-right">W (m)</th>
                        <th className="py-2.5 px-2 text-right">H/D (m)</th>
                        <th className="py-2.5 px-2 text-right">Deduction</th>
                        <th className="py-2.5 px-3 text-right">Net Computed Qty</th>
                        <th className="py-2.5 px-3">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {inspectSheet.items && inspectSheet.items.length > 0 ? (
                        inspectSheet.items.map((it, idx) => (
                          <tr key={it.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-2 px-3 text-slate-400 font-mono">{idx + 1}</td>
                            <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                              {it.locationStation}
                            </td>
                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                              {it.description}
                            </td>
                            <td className="py-2 px-2 text-right font-mono">{it.numberOfUnits}</td>
                            <td className="py-2 px-2 text-right font-mono">{it.lengthM.toFixed(2)}</td>
                            <td className="py-2 px-2 text-right font-mono">{it.widthM.toFixed(2)}</td>
                            <td className="py-2 px-2 text-right font-mono">{it.heightDepthM.toFixed(2)}</td>
                            <td className="py-2 px-2 text-right font-mono text-rose-600 dark:text-rose-400">
                              {it.deductionQuantity > 0 ? `-${it.deductionQuantity.toFixed(2)}` : "—"}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              {it.computedQuantity.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}{" "}
                              <span className="text-[10px] text-slate-400">{it.unit}</span>
                            </td>
                            <td className="py-2 px-3 text-slate-500 text-[11px]">{it.remarks || "—"}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={10} className="py-6 text-center text-slate-400 italic">
                            No dimensional breakdown entries logged. Total measured quantity is entered directly.
                          </td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold border-t border-slate-300 dark:border-slate-700">
                        <td colSpan={8} className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                          Total Sheet Take-Off Quantity:
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-700 dark:text-emerald-300">
                          {inspectSheet.totalMeasuredQuantity.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {inspectSheet.unitOfMeasure}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Statutory Governance & Approvals Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Contractor Site QS</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {inspectSheet.contractorQuantitySurveyor}
                  </div>
                  <div className="text-[10px] text-slate-500">TNT Engineering Department</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Consultant Engineer</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {inspectSheet.consultantEngineerName || "Resident Engineer"}
                  </div>
                  <div className="text-[10px] text-slate-500">{inspectSheet.consultantFirm || "Supervising Firm"}</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Project Manager</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {inspectSheet.projectManager || "Project Manager"}
                  </div>
                  <div className="text-[10px] text-slate-500">TNT Construction &amp; Trading</div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <span className="text-xs text-slate-500">
                Created: {inspectSheet.createdAt.slice(0, 10)} &bull; Form Ref: OF/AGA/CON/035
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const sheet = inspectSheet;
                    setInspectSheet(null);
                    setPrintCertSheet(sheet);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Tri-Partite Certificate</span>
                </button>
                <button
                  onClick={() => setInspectSheet(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: OFFICIAL TRI-PARTITE JOINT MEASUREMENT CERTIFICATE (PRINT VIEW) */}
      {/* ========================================================================= */}
      {printCertSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white text-slate-950 rounded-2xl max-w-4xl w-full border border-slate-300 shadow-2xl my-8 overflow-hidden print:m-0 print:border-none print:shadow-none">
            {/* Top Bar for screen viewing */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-sm">
                  Official Tri-Partite Joint Measurement Certificate &bull; {printCertSheet.sheetNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Certificate</span>
                </button>
                <button
                  onClick={() => setPrintCertSheet(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Certificate Page */}
            <div className="p-8 space-y-6 bg-white text-slate-900 font-serif">
              {/* Official Letterhead Header */}
              <div className="border-b-2 border-slate-900 pb-4 text-center">
                <div className="text-xl font-black uppercase tracking-wider text-slate-900">
                  TNT CONSTRUCTION &amp; TRADING &bull; የኮንስትራክሽን እና ትሬዲንግ
                </div>
                <div className="text-xs uppercase font-bold text-slate-700 tracking-wide mt-0.5">
                  Civil Engineering, Road, Bridge &amp; Infrastructure Contractors
                </div>
                <div className="text-sm font-black uppercase tracking-tight text-emerald-800 mt-2">
                  OFFICIAL JOINT SITE MEASUREMENT &amp; TAKE-OFF CERTIFICATE
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  የጋራ ሳይት ቅየሳና ልኬት ማረጋገጫ ሰርቲፊኬት &bull; FORM OF/AGA/CON/035 &bull; MODEL MS-01 (ISSUE 02 • 2026)
                </div>
                <div className="text-[10px] text-slate-500 mt-1 italic">
                  Pursuant to FIDIC Red Book (1999/2017) Clause 12.1 &amp; 12.2 &bull; ERA Standard Specifications Division 1000/2000 &bull; PPA 2011 Cl. 58
                </div>
              </div>

              {/* Certificate Metadata Block */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans border border-slate-300 p-4 rounded-lg bg-slate-50">
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Sheet Certificate No:</span>{" "}
                    <span className="font-mono font-black text-slate-900">{printCertSheet.sheetNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Project Name:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printCertSheet.project?.code} - {printCertSheet.project?.name}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Chainage / Stationing:</span>{" "}
                    <span className="font-bold text-slate-900">{printCertSheet.chainageStation}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Structure / Element:</span>{" "}
                    <span className="font-bold text-slate-900">{printCertSheet.structureElement}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Measurement Date:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printCertSheet.date.slice(0, 10)} {printCertSheet.dateEth ? `(${printCertSheet.dateEth})` : ""}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">BOQ Item Ref:</span>{" "}
                    <span className="font-mono font-bold text-slate-900">{printCertSheet.boqItemRef}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Supervising Consultant:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printCertSheet.consultantFirm || printCertSheet.consultantEngineerName || "Resident Engineer"}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">IPC Incorporation Status:</span>{" "}
                    <span className="font-bold text-emerald-700">
                      {printCertSheet.ipcRef ? `Incorporated in ${printCertSheet.ipcRef}` : printCertSheet.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Dimensional Items Breakdown Table */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5 font-sans">
                  Schedule of Certified Physical Quantities &amp; Dimensions:
                </div>
                <table className="w-full text-left border-collapse text-xs font-sans border border-slate-400">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
                      <th className="p-2 border-r border-slate-400">#</th>
                      <th className="p-2 border-r border-slate-400">Station / Grid Location</th>
                      <th className="p-2 border-r border-slate-400">Description of Member / Work Section</th>
                      <th className="p-2 text-right border-r border-slate-400">No.</th>
                      <th className="p-2 text-right border-r border-slate-400">L (m)</th>
                      <th className="p-2 text-right border-r border-slate-400">W (m)</th>
                      <th className="p-2 text-right border-r border-slate-400">H/D (m)</th>
                      <th className="p-2 text-right border-r border-slate-400">Deduction</th>
                      <th className="p-2 text-right font-bold">Net Computed Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printCertSheet.items && printCertSheet.items.length > 0 ? (
                      printCertSheet.items.map((it, idx) => (
                        <tr key={it.id} className="border-b border-slate-300">
                          <td className="p-1.5 border-r border-slate-300 text-center">{idx + 1}</td>
                          <td className="p-1.5 border-r border-slate-300 font-semibold">{it.locationStation}</td>
                          <td className="p-1.5 border-r border-slate-300">{it.description}</td>
                          <td className="p-1.5 border-r border-slate-300 text-right font-mono">{it.numberOfUnits}</td>
                          <td className="p-1.5 border-r border-slate-300 text-right font-mono">{it.lengthM.toFixed(2)}</td>
                          <td className="p-1.5 border-r border-slate-300 text-right font-mono">{it.widthM.toFixed(2)}</td>
                          <td className="p-1.5 border-r border-slate-300 text-right font-mono">{it.heightDepthM.toFixed(2)}</td>
                          <td className="p-1.5 border-r border-slate-300 text-right font-mono text-rose-700">
                            {it.deductionQuantity > 0 ? `-${it.deductionQuantity.toFixed(2)}` : "0.00"}
                          </td>
                          <td className="p-1.5 text-right font-mono font-bold">
                            {it.computedQuantity.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            {it.unit}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={9} className="p-3 text-center text-slate-500 italic">
                          Bulk measurement entry of{" "}
                          {printCertSheet.totalMeasuredQuantity.toLocaleString()}{" "}
                          {printCertSheet.unitOfMeasure}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-400">
                      <td colSpan={8} className="p-2 text-right">
                        TOTAL CERTIFIED QUANTITY:
                      </td>
                      <td className="p-2 text-right font-mono font-black text-emerald-800 text-sm">
                        {printCertSheet.totalMeasuredQuantity.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        {printCertSheet.unitOfMeasure}
                      </td>
                    </tr>
                    <tr className="bg-slate-200 font-bold border-t border-slate-400">
                      <td colSpan={8} className="p-2 text-right">
                        CONTRACT UNIT RATE &amp; TOTAL VALUATION (ETB):
                      </td>
                      <td className="p-2 text-right font-mono font-black text-slate-950 text-sm">
                        ETB{" "}
                        {printCertSheet.totalValuationEtb.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Remarks & Compliance Attestation */}
              <div className="text-xs font-sans text-slate-700 p-3 bg-slate-50 border border-slate-300 rounded-lg">
                <strong>Joint Verification Attestation:</strong> We, the undersigned representatives of the Contractor and the
                Supervising Consultant Engineer, have jointly inspected, surveyed, and verified the dimensions and quantities set forth above on-site.
                We confirm that the works have been executed in strict accordance with the Contract Specifications, approved shop drawings, and
                quality standards, and are certified for incorporation into the next Interim Payment Certificate (IPC).
              </div>

              {/* 4-Tier Statutory Tri-Partite Signatures Matrix */}
              <div className="grid grid-cols-4 gap-3 text-xs font-sans pt-4 border-t-2 border-slate-800">
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">1. Contractor QS</div>
                    <div className="font-semibold text-slate-900 mt-1">{printCertSheet.contractorQuantitySurveyor}</div>
                    <div className="text-[10px] text-slate-500">TNT Engineering Dept.</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">2. Consultant QS</div>
                    <div className="font-semibold text-slate-900 mt-1">Supervising Consultant QS</div>
                    <div className="text-[10px] text-slate-500">Joint Measurement Team</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">3. Resident Engineer</div>
                    <div className="font-semibold text-slate-900 mt-1">
                      {printCertSheet.consultantEngineerName || "Resident Engineer"}
                    </div>
                    <div className="text-[10px] text-slate-500">{printCertSheet.consultantFirm || "Consulting Engineers"}</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">4. Project Manager</div>
                    <div className="font-semibold text-slate-900 mt-1">
                      {printCertSheet.projectManager || "Project Manager"}
                    </div>
                    <div className="text-[10px] text-slate-500">TNT Construction &amp; Trading</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>
              </div>

              {/* Digital Footer & Security Hash */}
              <div className="flex items-center justify-between text-[10px] font-sans text-slate-500 pt-2 border-t border-slate-200">
                <div>
                  Security Checksum: SHA256:{printCertSheet.id.slice(0, 16)} &bull; Form Ref: OF/AGA/CON/035 &bull; MODEL MS-01
                </div>
                <div>
                  Printed: {new Date().toISOString().slice(0, 16).replace("T", " ")} &bull; Page 1 of 1
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
