"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Calculator,
  CheckCircle2,
  AlertTriangle,
  FileText,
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
  Activity,
  Check,
  X,
  MapPin,
  Eye,
  Briefcase,
  BookOpen,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewMeasurementSheetModal,
  UpdateMeasurementStatusModal,
  OfficialMeasurementPrintModal,
  DeleteMeasurementModal,
  ProjectOption,
  SubcontractorOption,
} from "./MeasurementModals";

export function MeasurementClientView({
  sheets,
  projects,
  subcontractors,
  initialProjectId,
}: {
  sheets: any[];
  projects: ProjectOption[];
  subcontractors: SubcontractorOption[];
  initialProjectId?: string;
}) {
  const [activeTab, setActiveTab] = useState<
    "all" | "boq_ledger" | "cross_sections" | "protocol"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectId || "ALL"
  );
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedUom, setSelectedUom] = useState<string>("ALL");

  // Modals state
  const [isNewSheetOpen, setIsNewSheetOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<any | null>(null);
  const [updateStatusTarget, setUpdateStatusTarget] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; no: string } | null>(null);

  // -----------------------------------------------------------
  // KPI CALCULATIONS
  // -----------------------------------------------------------
  const totalSheets = sheets.length;

  const totalCertifiedValuation = useMemo(() => {
    return sheets.reduce((acc, s) => acc + Number(s.totalValuationEtb || 0), 0);
  }, [sheets]);

  const incorporatedIpcValuation = useMemo(() => {
    return sheets
      .filter((s) => s.status === "INCORPORATED_IN_IPC")
      .reduce((acc, s) => acc + Number(s.totalValuationEtb || 0), 0);
  }, [sheets]);

  const approvedSheetsCount = useMemo(() => {
    return sheets.filter(
      (s) => s.status === "CONSULTANT_APPROVED" || s.status === "INCORPORATED_IN_IPC"
    ).length;
  }, [sheets]);

  const pendingVerificationValuation = useMemo(() => {
    return sheets
      .filter((s) => s.status === "JOINT_VERIFICATION" || s.status === "DRAFT")
      .reduce((acc, s) => acc + Number(s.totalValuationEtb || 0), 0);
  }, [sheets]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredSheets = useMemo(() => {
    return sheets.filter((item) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        item.sheetNo?.toLowerCase().includes(q) ||
        item.chainageStation?.toLowerCase().includes(q) ||
        item.structureElement?.toLowerCase().includes(q) ||
        item.boqItemRef?.toLowerCase().includes(q) ||
        item.itemDescription?.toLowerCase().includes(q) ||
        item.contractorQuantitySurveyor?.toLowerCase().includes(q) ||
        item.consultantEngineerName?.toLowerCase().includes(q) ||
        item.ipcRef?.toLowerCase().includes(q) ||
        item.project?.name?.toLowerCase().includes(q) ||
        item.subcontractor?.name?.toLowerCase().includes(q);

      const matchesProject =
        selectedProjectId === "ALL" || item.projectId === selectedProjectId;

      const matchesStatus =
        selectedStatus === "ALL" || item.status === selectedStatus;

      const matchesUom =
        selectedUom === "ALL" || item.unitOfMeasure === selectedUom;

      return matchesSearch && matchesProject && matchesStatus && matchesUom;
    });
  }, [sheets, searchTerm, selectedProjectId, selectedStatus, selectedUom]);

  // Collect all cross-sections for Desk 3
  const allCrossSections = useMemo(() => {
    const list: any[] = [];
    filteredSheets.forEach((s) => {
      (s.items || []).forEach((it: any) => {
        list.push({
          ...it,
          sheetNo: s.sheetNo,
          chainageStation: s.chainageStation,
          structureElement: s.structureElement,
          boqItemRef: s.boqItemRef,
          projectName: s.project?.name,
          status: s.status,
          parentUom: s.unitOfMeasure,
        });
      });
    });
    return list;
  }, [filteredSheets]);

  // -----------------------------------------------------------
  // CSV EXPORT
  // -----------------------------------------------------------
  const handleExportCsv = () => {
    const headers = [
      "Sheet No",
      "Form Model",
      "Date",
      "Date (Eth)",
      "Project Code",
      "Project Name",
      "Subcontractor",
      "Chainage Station",
      "Structure Element",
      "BOQ Item Ref",
      "BOQ Description",
      "Unit of Measure",
      "Contract Rate (ETB)",
      "Total Measured Quantity",
      "Total Valuation (ETB)",
      "Status",
      "IPC Reference",
      "Contractor QS",
      "Consultant Engineer",
      "Consultant Firm",
    ];

    const rows = filteredSheets.map((s) => [
      `"${s.sheetNo || ""}"`,
      `"${s.formCode || "MODEL MS-01"}"`,
      `"${formatDeterministicDate(s.date)}"`,
      `"${s.dateEth || ""}"`,
      `"${s.project?.code || ""}"`,
      `"${(s.project?.name || "").replace(/"/g, '""')}"`,
      `"${(s.subcontractor?.name || "Direct Force Account").replace(/"/g, '""')}"`,
      `"${s.chainageStation || ""}"`,
      `"${(s.structureElement || "").replace(/"/g, '""')}"`,
      `"${s.boqItemRef || ""}"`,
      `"${(s.itemDescription || "").replace(/"/g, '""')}"`,
      `"${s.unitOfMeasure || ""}"`,
      s.contractRate || 0,
      s.totalMeasuredQuantity || 0,
      s.totalValuationEtb || 0,
      `"${s.status || ""}"`,
      `"${s.ipcRef || ""}"`,
      `"${(s.contractorQuantitySurveyor || "").replace(/"/g, '""')}"`,
      `"${(s.consultantEngineerName || "").replace(/"/g, '""')}"`,
      `"${(s.consultantFirm || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Joint_Site_Measurements_TakeOff_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status: string, ipcRef?: string | null) => {
    switch (status) {
      case "INCORPORATED_IN_IPC":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> {ipcRef ? `IN ${ipcRef}` : "IN IPC"}
          </span>
        );
      case "CONSULTANT_APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
            <ShieldCheck className="w-3 h-3" /> CONSULTANT APPROVED
          </span>
        );
      case "JOINT_VERIFICATION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3 h-3" /> JOINT VERIFICATION
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300 border border-red-300 dark:border-red-800">
            <AlertTriangle className="w-3 h-3" /> REJECTED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {status}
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
              FORM MODEL MS-01 • OF/AGA/CON/035
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              የጋራ ልኬት እና የስራ አፈፃፀም ማረጋገጫ ሰነድ
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
            Joint Site Measurement Sheets & Take-Off Certification Engine
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
            FIDIC Pink Book Cl. 12 & 14 and Ethiopian Roads Authority (ERA) physical take-off quantity certification.
            Cross-sectional stationing computations, tri-partite joint sign-offs, and Interim Payment Certificate (IPC) incorporation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/projects/measurements/reports/of-035"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
          >
            <FileText className="w-4 h-4" />
            <span>OF-035 Take-Off Dossier</span>
          </Link>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Measurements CSV</span>
          </button>
          <button
            onClick={() => setIsNewSheetOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Measurement Sheet (MS-01)</span>
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 4 TOP KPI CARDS */}
      {/* ----------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Valuation */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Measured Valuation
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Calculator className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {totalCertifiedValuation.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Across {totalSheets} joint measurement sheets
          </div>
        </div>

        {/* Card 2: Certified for IPC */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Incorporated into IPCs
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {incorporatedIpcValuation.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Directly certified for payment certificates
          </div>
        </div>

        {/* Card 3: Approved Sheets */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Consultant Endorsed
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {approvedSheetsCount} / {totalSheets}
            </span>
            <span className="text-xs text-slate-500">sheets</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {totalSheets > 0 ? `${Math.round((approvedSheetsCount / totalSheets) * 100)}% joint clearance rate` : "No sheets"}
          </div>
        </div>

        {/* Card 4: Pending Joint Verification */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pending Joint Survey
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {pendingVerificationValuation.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Awaiting resident consultant field check
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* FILTER & SEARCH BAR */}
      {/* ----------------------------------------------------------- */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Sheet No, Chainage, Structure Element, BOQ Item, Consultant, or Subcontractor..."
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

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="CONSULTANT_APPROVED">CONSULTANT APPROVED</option>
              <option value="INCORPORATED_IN_IPC">INCORPORATED IN IPC</option>
              <option value="JOINT_VERIFICATION">JOINT VERIFICATION</option>
              <option value="DRAFT">DRAFT</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>

          <select
            value={selectedUom}
            onChange={(e) => setSelectedUom(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Units</option>
            <option value="m³">m³ (Cubic Meters)</option>
            <option value="m²">m² (Square Meters)</option>
            <option value="m">m (Linear Meters)</option>
            <option value="ton">ton (Metric Tons)</option>
            <option value="kg">kg (Kilograms)</option>
            <option value="Nr">Nr (Number)</option>
          </select>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* OPERATIONAL DESKS TABS */}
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
          <Calculator className="w-4 h-4" />
          <span>Measurement Sheets Register ({filteredSheets.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("boq_ledger")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "boq_ledger"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>BOQ Take-Off Valuation Ledger</span>
        </button>

        <button
          onClick={() => setActiveTab("cross_sections")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "cross_sections"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Cross-Section Stationing Grid ({allCrossSections.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("protocol")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "protocol"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>FIDIC Cl. 12 & ERA Measurement Protocol</span>
        </button>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* DESK 1: ALL JOINT MEASUREMENT SHEETS REGISTER */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "all" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Sheet / Form No</th>
                  <th className="px-4 py-3">Date & Eth Date</th>
                  <th className="px-4 py-3">Project & Subcontractor</th>
                  <th className="px-4 py-3">Chainage & Structure</th>
                  <th className="px-4 py-3">BOQ Item Ref</th>
                  <th className="px-4 py-3">Measured Quantity</th>
                  <th className="px-4 py-3">Rate & Valuation (ETB)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Consultant / Firm</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredSheets.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Calculator className="w-8 h-8 text-slate-400 stroke-1" />
                        <p className="font-semibold">No joint measurement sheets found</p>
                        <p className="text-[11px] text-slate-400">
                          Try adjusting filter criteria or register a new Form Model MS-01.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredSheets.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                          {s.sheetNo}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {s.formCode} • {s.docRef}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {formatDeterministicDate(s.date)}
                        </div>
                        {s.dateEth && (
                          <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                            {s.dateEth}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {s.project?.code || "GEN"}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[130px]">
                          {s.project?.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Sub: {s.subcontractor?.name || "Force Account"}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {s.structureElement}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{s.chainageStation}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-blue-700 dark:text-blue-300">
                          {s.boqItemRef}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                          {s.itemDescription}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-mono font-black text-sm text-slate-900 dark:text-white">
                          {Number(s.totalMeasuredQuantity).toLocaleString()}{" "}
                          <span className="text-[11px] font-normal text-slate-500">
                            {s.unitOfMeasure}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {(s.items || []).length} cross-sections
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {Number(s.totalValuationEtb).toLocaleString()} ETB
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          @ {Number(s.contractRate).toLocaleString()} ETB / {s.unitOfMeasure}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div>{getStatusBadge(s.status, s.ipcRef)}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-[11px] font-medium text-slate-900 dark:text-white">
                          {s.consultantEngineerName || "Resident Engineer"}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[130px]">
                          {s.consultantFirm || "Supervising Firm"}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setPrintTarget(s)}
                            title="Print Form Model MS-01 Official Sheet"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setUpdateStatusTarget(s)}
                            title="Certify / Update Status"
                            className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() =>
                              setDeleteTarget({
                                id: s.id,
                                no: s.sheetNo,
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
      {/* DESK 2: BOQ TAKE-OFF VALUATION LEDGER */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "boq_ledger" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex items-start gap-3">
            <Briefcase className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h3 className="font-bold text-blue-950 dark:text-blue-200">
                Bill of Quantities (BOQ) Execution Valuation Ledger
              </h3>
              <p className="text-blue-800 dark:text-blue-300 mt-0.5">
                Summarizes physical site take-off measurements by BOQ pay item.
                Every certified quantity multiplies by the approved contract unit rate to yield the interim gross valuation for Interim Payment Certificate (IPC) submissions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSheets.map((s) => (
              <div
                key={s.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
                      {s.sheetNo} • {s.boqItemRef}
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                      {s.structureElement}
                    </h4>
                    <div className="text-[11px] text-slate-500">
                      {s.project?.name} • Station: {s.chainageStation}
                    </div>
                  </div>
                  <div>{getStatusBadge(s.status, s.ipcRef)}</div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Certified Quantity:</span>
                    <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                      {Number(s.totalMeasuredQuantity).toLocaleString()} {s.unitOfMeasure}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Contract Unit Rate:</span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {Number(s.contractRate).toLocaleString()} ETB / {s.unitOfMeasure}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-700">
                    <span className="font-bold text-slate-900 dark:text-white">Total Interim Valuation:</span>
                    <span className="font-mono font-black text-base text-emerald-600 dark:text-emerald-400">
                      {Number(s.totalValuationEtb).toLocaleString()} ETB
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 italic bg-slate-50/50 dark:bg-slate-800/30 p-2 rounded-lg">
                  "{s.itemDescription}"
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 text-[10px]">
                    Consultant: {s.consultantEngineerName || "Resident Engineer"}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPrintTarget(s)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 transition-colors flex items-center gap-1"
                    >
                      <Printer className="w-3 h-3" /> Form MS-01
                    </button>
                    <button
                      onClick={() => setUpdateStatusTarget(s)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 transition-colors flex items-center gap-1"
                    >
                      <ShieldCheck className="w-3 h-3" /> Status
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* DESK 3: CROSS-SECTION STATIONING GRID */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "cross_sections" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 flex items-start gap-3">
            <Layers className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h3 className="font-bold text-indigo-950 dark:text-indigo-200">
                Cross-Section Stationing & Physical Take-Off Dimension Log
              </h3>
              <p className="text-indigo-800 dark:text-indigo-300 mt-0.5">
                Detailed field survey dimensions (Length, Width, Height/Depth, Deductions) measured at each station or structural gridline.
                Provides an airtight audit trail for both contractor quantities and employer verification.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Station / Location</th>
                  <th className="px-4 py-3">Sheet Ref & BOQ Item</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-center">Times</th>
                  <th className="px-4 py-3 text-right">Length (m)</th>
                  <th className="px-4 py-3 text-right">Width (m)</th>
                  <th className="px-4 py-3 text-right">Height (m)</th>
                  <th className="px-4 py-3 text-right">Deduction</th>
                  <th className="px-4 py-3 text-right">Computed Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {allCrossSections.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                      No cross-section line items registered in active sheets.
                    </td>
                  </tr>
                ) : (
                  allCrossSections.map((it, idx) => (
                    <tr
                      key={it.id || idx}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-blue-700 dark:text-blue-300">
                        {it.locationStation}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-white">
                          {it.sheetNo}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {it.boqItemRef} • {it.structureElement}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-slate-900 dark:text-white font-medium">
                          {it.description}
                        </div>
                        {it.remarks && (
                          <div className="text-[10px] text-slate-400 italic">
                            {it.remarks}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 text-center font-mono">
                        {Number(it.numberOfUnits || 1)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono">
                        {Number(it.lengthM || 0).toFixed(2)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono">
                        {Number(it.widthM || 0).toFixed(2)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono">
                        {Number(it.heightDepthM || 0).toFixed(2)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono text-red-600">
                        {Number(it.deductionQuantity || 0) > 0 ? `-${Number(it.deductionQuantity).toFixed(2)}` : "-"}
                      </td>

                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {Number(it.computedQuantity).toLocaleString()} {it.unit || it.parentUom}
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
      {/* DESK 4: FIDIC CL. 12 & ERA MEASUREMENT PROTOCOL */}
      {/* ----------------------------------------------------------- */}
      {activeTab === "protocol" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white">
                FIDIC MDB PINK BOOK CL. 12 & ERA STANDARD SPECIFICATIONS
              </span>
            </div>
            <h3 className="text-base font-bold">
              Standard Operating Procedure for Joint Site Measurement & Take-Off Certification
            </h3>
            <p className="text-xs text-slate-300">
              In heavy civil construction projects executed under Ethiopian Roads Authority (ERA) and AACRA contracts,
              no interim payment certificate may be issued without signed, verified joint measurement sheets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Stage 1 */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="p-2 w-fit rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 font-bold">
                Stage 1: Notice to Measure
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                Advance Notice for Covered Works
              </h4>
              <p className="text-slate-600 dark:text-slate-400">
                Whenever works are to be covered up (e.g. subgrade before sub-base spreading, reinforcement steel before concrete casting),
                the Contractor must give at least 24 to 48 hours notice to the Resident Engineer to attend joint measurement before concealment.
              </p>
            </div>

            {/* Stage 2 */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="p-2 w-fit rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 font-bold">
                Stage 2: Joint Field Survey
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                Tri-Partite Dimension Verification
              </h4>
              <p className="text-slate-600 dark:text-slate-400">
                Contractor Site QS, Consultant Resident Engineer, and Subcontractor Representative jointly record chainage stations,
                cross-section levels, and dimensional offsets using calibrated total stations and survey levelling equipment.
              </p>
            </div>

            {/* Stage 3 */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="p-2 w-fit rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 font-bold">
                Stage 3: IPC Incorporation
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                Interim Payment Certificate Entry
              </h4>
              <p className="text-slate-600 dark:text-slate-400">
                Approved Form Model MS-01 sheets are compiled into the Monthly Measurement Book (MB) and linked directly
                to Form OF-060 Interim Payment Certificates for financial valuation, statutory deductions (VAT, WHT), and payment.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* MODALS */}
      {/* ----------------------------------------------------------- */}
      <NewMeasurementSheetModal
        isOpen={isNewSheetOpen}
        onClose={() => setIsNewSheetOpen(false)}
        projects={projects}
        subcontractors={subcontractors}
      />

      <UpdateMeasurementStatusModal
        isOpen={Boolean(updateStatusTarget)}
        onClose={() => setUpdateStatusTarget(null)}
        sheet={updateStatusTarget}
      />

      <OfficialMeasurementPrintModal
        isOpen={Boolean(printTarget)}
        onClose={() => setPrintTarget(null)}
        sheet={printTarget}
      />

      {deleteTarget && (
        <DeleteMeasurementModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          sheetId={deleteTarget.id}
          sheetNo={deleteTarget.no}
        />
      )}
    </div>
  );
}
