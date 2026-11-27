"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  HardHat,
  Search,
  Filter,
  Plus,
  Printer,
  Download,
  AlertTriangle,
  Clock,
  DollarSign,
  FileText,
  Building2,
  Calendar,
  CheckCircle2,
  Trash2,
  Edit,
  Eye,
  TrendingUp,
  Scale,
  ShieldCheck,
  ChevronRight,
  Layers,
  Sparkles,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  OfficialSiteInstructionPrintModal,
  NewSiteInstructionModal,
  UpdateInstructionStatusModal,
  DeleteInstructionModal,
  EditSiteInstructionModal,
  ViewSiteInstructionModal,
  DeleteSiteInstructionButton,
  ProjectOption,
} from "./InstructionModals";

export function InstructionsClientView({
  instructions,
  projects,
  initialProjectId,
}: {
  instructions: any[];
  projects: ProjectOption[];
  initialProjectId?: string;
}) {
  const [activeTab, setActiveTab] = useState<"all" | "pending" | "completed" | "variations">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId || "ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedPriority, setSelectedPriority] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Modals state
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<any | null>(null);
  const [statusTarget, setStatusTarget] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; no: string } | null>(null);
  const [editTarget, setEditTarget] = useState<any | null>(null);

  // Filtered dataset
  const filteredInstructions = useMemo(() => {
    return instructions.filter((i) => {
      // Tab filter
      if (activeTab === "pending" && (i.status === "COMPLETED_INSPECTED" || i.status === "DISPUTED_CANCELLED")) {
        return false;
      }
      if (activeTab === "completed" && i.status !== "COMPLETED_INSPECTED") {
        return false;
      }
      if (activeTab === "variations" && !i.linkedVariationOrderRef && !i.linkedClaimRef) {
        return false;
      }

      // Project filter
      if (selectedProjectId !== "ALL" && i.projectId !== selectedProjectId) {
        return false;
      }

      // Type filter
      if (selectedType !== "ALL" && i.instructionType !== selectedType) {
        return false;
      }

      // Priority filter
      if (selectedPriority !== "ALL" && i.priority !== selectedPriority) {
        return false;
      }

      // Status filter
      if (selectedStatus !== "ALL" && i.status !== selectedStatus) {
        return false;
      }

      // Search keyword
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchNo = i.instructionNo?.toLowerCase().includes(q);
        const matchTitle = i.title?.toLowerCase().includes(q);
        const matchLoc = i.locationChainage?.toLowerCase().includes(q);
        const matchElem = i.structureElement?.toLowerCase().includes(q);
        const matchEng = i.issuingEngineer?.toLowerCase().includes(q);
        const matchProj = i.project?.name?.toLowerCase().includes(q);
        if (!matchNo && !matchTitle && !matchLoc && !matchElem && !matchEng && !matchProj) {
          return false;
        }
      }

      return true;
    });
  }, [instructions, activeTab, selectedProjectId, selectedType, selectedPriority, selectedStatus, searchTerm]);

  // Aggregate Metrics
  const totalCount = instructions.length;
  const activeCount = instructions.filter(
    (i) => i.status === "ISSUED" || i.status === "ACKNOWLEDGED" || i.status === "IN_PROGRESS"
  ).length;
  const totalCostImpact = instructions.reduce((acc, i) => acc + Number(i.estimatedCostImpact || 0), 0);
  const totalDelayDays = instructions.reduce((acc, i) => acc + Number(i.estimatedDelayDays || 0), 0);
  const urgentCount = instructions.filter((i) => i.priority === "URGENT_IMMEDIATE").length;

  // Export CSV Ledger
  const handleExportCsv = () => {
    const headers = [
      "Instruction No",
      "Date",
      "Project",
      "Type",
      "Priority",
      "Title",
      "Location Chainage",
      "Structure Element",
      "Cost Impact (ETB)",
      "Time Impact (Days)",
      "Status",
      "Linked VO",
      "Linked Claim",
      "Issuing Engineer",
      "Contractor PM",
    ];

    const rows = filteredInstructions.map((i) => [
      `"${i.instructionNo}"`,
      `"${i.issuanceDate.split("T")[0]}"`,
      `"${i.project?.name || ""}"`,
      `"${i.instructionType}"`,
      `"${i.priority}"`,
      `"${(i.title || "").replace(/"/g, '""')}"`,
      `"${(i.locationChainage || "").replace(/"/g, '""')}"`,
      `"${(i.structureElement || "").replace(/"/g, '""')}"`,
      Number(i.estimatedCostImpact || 0).toFixed(2),
      i.estimatedDelayDays || 0,
      `"${i.status}"`,
      `"${i.linkedVariationOrderRef || ""}"`,
      `"${i.linkedClaimRef || ""}"`,
      `"${i.issuingEngineer || ""}"`,
      `"${i.contractorRepresentative || ""}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `AGA_Site_Instructions_SI01_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Executive Welcome & Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              FIDIC Clause 3.3 Engine
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              Form Model SI-01 • OF/AGA/CON/048
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 tracking-tight flex items-center gap-2">
            <HardHat className="w-6 h-6 text-blue-600" />
            Engineer's Site Instructions & Directives Log
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            የሳይት ትዕዛዝ መዝገብና ክትትል • Formal registry of written site directives, oral confirmations, technical revisions, and cost/schedule variation impact tracking.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/projects/instructions/reports/of-028"
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800 hover:bg-blue-100 transition-all shadow-xs"
          >
            <FileText className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
            Official Dossier OF-028
          </Link>
          <button
            onClick={() => setIsNewOpen(true)}
            className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Issue Site Instruction (SI-01)
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
            Export CSV Ledger
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Registered Instructions */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Registered Instructions
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <HardHat className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {totalCount}
            </span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
              {activeCount} Active / In-Work
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>High / Urgent Directives:</span>
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {urgentCount} Priority Directives
            </span>
          </div>
        </div>

        {/* KPI 2: Potential Cost Variation Impact */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Estimated Cost Impact
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <DollarSign className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              ETB {(totalCostImpact / 1000000).toFixed(2)}M
            </span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
              Cl. 13 Pending
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Variation Order Pipeline:</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              Referred to VO-059
            </span>
          </div>
        </div>

        {/* KPI 3: Schedule Delay Critical Path */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Critical Path Delays
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <Clock className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white font-mono">
              {totalDelayDays}
            </span>
            <span className="text-xs font-medium text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
              Calendar Days
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>EOT Claims Basis:</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              Cl. 20.1 28-Day Notices
            </span>
          </div>
        </div>

        {/* KPI 4: Quality & Compliance Pass Rate */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Resolution Compliance
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
              <ShieldCheck className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {totalCount > 0
                ? Math.round(
                    (instructions.filter((i) => i.status === "COMPLETED_INSPECTED").length / totalCount) *
                      100
                  )
                : 100}
              %
            </span>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-900">
              Inspected & Signed
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>ISO 9001 Audit Trail:</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              100% Traceable
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Tab Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
              activeTab === "all"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            All Instructions ({instructions.length})
          </button>
          <button
            onClick={() => setActiveTab("pending")}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
              activeTab === "pending"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Active & In-Progress ({activeCount})
          </button>
          <button
            onClick={() => setActiveTab("completed")}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
              activeTab === "completed"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Completed & Inspected ({instructions.filter((i) => i.status === "COMPLETED_INSPECTED").length})
          </button>
          <button
            onClick={() => setActiveTab("variations")}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
              activeTab === "variations"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Downstream Variations & Claims ({instructions.filter((i) => i.linkedVariationOrderRef || i.linkedClaimRef).length})
          </button>
        </div>

        {/* Filter Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* Keyword Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by SI code, keyword, location, element..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Project Filter */}
          <div>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Civil Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Instruction Types</option>
              <option value="TECHNICAL_MODIFICATION">Technical Modification</option>
              <option value="WORK_SUSPENSION">Work Suspension</option>
              <option value="VARIATION_DIRECTIVE">Variation Directive</option>
              <option value="DEFECT_RECTIFICATION">Defect Rectification</option>
              <option value="URGENT_SAFETY_HSE">Urgent Safety / HSE</option>
              <option value="METHOD_STATEMENT_REVISION">Method Statement</option>
            </select>
          </div>

          {/* Priority / Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Lifecycle Statuses</option>
              <option value="ISSUED">ISSUED</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="COMPLETED_INSPECTED">COMPLETED_INSPECTED</option>
              <option value="REFERRED_TO_VARIATION">REFERRED_TO_VARIATION</option>
              <option value="REFERRED_TO_CLAIM">REFERRED_TO_CLAIM</option>
              <option value="DISPUTED_CANCELLED">DISPUTED_CANCELLED</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Instructions Register Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Official Site Instructions Register (SI-01)
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
              {filteredInstructions.length} matching
            </span>
          </div>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Click any row item to view, print official Form SI-01, or update status
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left divide-y divide-slate-100 dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-4 py-3.5">Instruction No</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Project & Location</th>
                <th className="px-4 py-3.5">Directive Title & Scope</th>
                <th className="px-4 py-3.5">Type & Priority</th>
                <th className="px-4 py-3.5 text-right">Cost Impact (ETB)</th>
                <th className="px-4 py-3.5 text-center">Delay</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredInstructions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-500 italic">
                    No site instructions matching your criteria. Click "Issue Site Instruction" to register a new directive.
                  </td>
                </tr>
              ) : (
                filteredInstructions.map((inst) => {
                  const costNum = Number(inst.estimatedCostImpact || 0);
                  const isOral = inst.isOralConfirmation;

                  return (
                    <tr
                      key={inst.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* 1. Instruction No */}
                      <td className="px-4 py-3.5 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{inst.instructionNo}</span>
                          {isOral && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9px] font-bold" title="Oral Confirmation">
                              Oral
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 2. Issuance Date */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {inst.issuanceDate.split("T")[0]}
                      </td>

                      {/* 3. Project & Location */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {inst.project?.code} • {inst.project?.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {inst.locationChainage}
                        </div>
                      </td>

                      {/* 4. Directive Title & Element */}
                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                          {inst.title}
                        </div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">
                          {inst.structureElement}
                        </div>
                        {(inst.linkedVariationOrderRef || inst.linkedClaimRef) && (
                          <div className="mt-1 flex items-center gap-1">
                            {inst.linkedVariationOrderRef && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 text-[10px] font-mono font-bold">
                                VO: {inst.linkedVariationOrderRef}
                              </span>
                            )}
                            {inst.linkedClaimRef && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 text-[10px] font-mono font-bold">
                                Claim: {inst.linkedClaimRef}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* 5. Type & Priority */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              inst.priority === "URGENT_IMMEDIATE"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300"
                                : inst.priority === "HIGH"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {inst.priority}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {inst.instructionType.replace(/_/g, " ")}
                        </div>
                      </td>

                      {/* 6. Cost Impact */}
                      <td className="px-4 py-3.5 text-right font-mono font-semibold whitespace-nowrap">
                        {costNum > 0 ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            ETB {costNum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      {/* 7. Delay Days */}
                      <td className="px-4 py-3.5 text-center font-mono font-semibold whitespace-nowrap">
                        {inst.estimatedDelayDays && inst.estimatedDelayDays > 0 ? (
                          <span className="text-amber-600 dark:text-amber-400">
                            +{inst.estimatedDelayDays}d
                          </span>
                        ) : (
                          <span className="text-slate-400">0d</span>
                        )}
                      </td>

                      {/* 8. Status */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            inst.status === "COMPLETED_INSPECTED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : inst.status === "IN_PROGRESS"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                              : inst.status === "ACKNOWLEDGED"
                              ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                              : inst.status === "DISPUTED_CANCELLED"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {inst.status}
                        </span>
                      </td>

                      {/* 9. Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setPrintTarget(inst)}
                            title="View Official Form SI-01 Sheet"
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditTarget(inst)}
                            title="Edit Site Instruction"
                            className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setStatusTarget(inst)}
                            title="Workflow Status & Closeout"
                            className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 hover:bg-amber-100 dark:hover:bg-amber-900 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setPrintTarget(inst)}
                            title="Print Form SI-01 Sheet"
                            className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <DeleteSiteInstructionButton
                            instructionId={inst.id}
                            instructionNo={inst.instructionNo}
                            variant="icon"
                          />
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

      {/* Modals */}
      {isNewOpen && (
        <NewSiteInstructionModal
          projects={projects}
          onClose={() => setIsNewOpen(false)}
          onSuccess={() => {
            setIsNewOpen(false);
            window.location.reload();
          }}
        />
      )}

      {printTarget && (
        <OfficialSiteInstructionPrintModal
          instruction={printTarget}
          onClose={() => setPrintTarget(null)}
        />
      )}

      {editTarget && (
        <EditSiteInstructionModal
          isOpen={true}
          instruction={editTarget}
          projects={projects}
          onClose={() => setEditTarget(null)}
          onSuccess={() => {
            setEditTarget(null);
            window.location.reload();
          }}
        />
      )}

      {statusTarget && (
        <UpdateInstructionStatusModal
          instruction={statusTarget}
          onClose={() => setStatusTarget(null)}
          onSuccess={() => {
            setStatusTarget(null);
            window.location.reload();
          }}
        />
      )}

      {deleteTarget && (
        <DeleteInstructionModal
          instruction={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onSuccess={() => {
            setDeleteTarget(null);
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}
