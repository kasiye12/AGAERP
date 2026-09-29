"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Flag,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck,
  Building,
  DollarSign,
  Truck,
  FileText,
  ExternalLink,
  ChevronRight,
  HardHat,
  Calendar,
  Layers,
  Sparkles,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  LayoutGrid,
  Table as TableIcon,
  Check,
  AlertCircle,
  Award,
  ArrowLeft,
  CircleDollarSign,
  Shield,
  FileBadge,
  UserCheck,
} from "lucide-react";
import {
  InitiateClosureModal,
  IssueSubstantialCompletionModal,
  AddSnagModal,
  SnagStatusActions,
  ReleaseRetentionButton,
  FinalAcceptanceModal,
  DemobilizationModal,
} from "./ClosureModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  TakingOverCertificateModal,
  TakingOverCertificateData,
} from "@/components/common/TakingOverCertificateModal";

export interface SerializedSnagItem {
  id: string;
  itemNo: number;
  description: string;
  location: string;
  tradeCategory: string;
  priority: string;
  status: string;
  responsibleParty: string | null;
  dueDate: string | null;
  rectifiedDate: string | null;
  engineerNotes: string | null;
  createdAt: string;
}

export interface SerializedClosure {
  id: string;
  handoverDate: string | null;
  asBuiltDrawingUrl: string | null;
  clientAcceptance: boolean;
  demobilizationStatus: string;
  takingOverCertNo: string | null;
  substantialDate: string | null;
  finalAcceptanceDate: string | null;
  dlpDurationMonths: number;
  engineerSignOff: string | null;
  clientSignOff: string | null;
  contractorSignOff: string | null;
  retentionTotalAmount: number;
  retentionFirstHalf: boolean;
  retentionSecondHalf: boolean;
  closureStatus: string;
  snagRemarks: string | null;
  snagItems: SerializedSnagItem[];
}

export interface SerializedQualityInspection {
  id: string;
  inspectionType: string;
  inspector: string;
  date: string;
  result: string;
  remarks: string | null;
}

export interface SerializedContract {
  id: string;
  contractNo: string;
  title?: string;
  clientName: string;
  consultantName?: string | null;
  contractValue?: number | null;
  signingDate: string | null;
  startDate?: string | null;
  completionDate?: string | null;
  revisedValue?: number | null;
  revisedCompletionDate?: string | null;
  advancePaymentCpo?: string | null;
  performanceBondNo?: string | null;
  variationOrders?: {
    id: string;
    voNumber: string;
    title: string;
    amount: number;
  }[];
}

export interface SerializedProjectForClosure {
  id: string;
  code: string;
  name: string;
  location?: string | null;
  budget: number | null;
  contracts: SerializedContract[];
  qualityInspections: SerializedQualityInspection[];
  closure: SerializedClosure | null;
}

interface ClosureClientViewProps {
  project: SerializedProjectForClosure;
}

export function ClosureClientView({ project }: ClosureClientViewProps) {
  const closure = project.closure;
  const snagItems = closure?.snagItems || [];
  const activeContract = project.contracts[0] || null;

  // Tabs state
  const [activeTab, setActiveTab] = useState<
    "lifecycle" | "snags" | "retention" | "standards"
  >("lifecycle");

  // View mode state for snags
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Filters state
  const [searchTerm, setSearchTerm] = useState("");
  const [tradeFilter, setTradeFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [partyFilter, setPartyFilter] = useState("ALL");

  // Calculations & KPIs
  const projectBudget = project.budget || 0;
  const retentionTotal = closure?.retentionTotalAmount
    ? closure.retentionTotalAmount
    : Math.round(projectBudget * 0.05);

  const tranche1Amount = retentionTotal * 0.5;
  const tranche2Amount = retentionTotal * 0.5;
  const tranche1Released = closure?.retentionFirstHalf || false;
  const tranche2Released = closure?.retentionSecondHalf || false;

  const totalReleasedRetention =
    (tranche1Released ? tranche1Amount : 0) +
    (tranche2Released ? tranche2Amount : 0);
  const remainingRetentionHeld = retentionTotal - totalReleasedRetention;

  const totalSnags = snagItems.length;
  const verifiedSnags = snagItems.filter((s) => s.status === "VERIFIED").length;
  const rectifiedSnags = snagItems.filter((s) => s.status === "RECTIFIED").length;
  const inProgressSnags = snagItems.filter((s) => s.status === "IN_PROGRESS").length;
  const openSnags = snagItems.filter((s) => s.status === "OPEN").length;
  const unresolvedSnags = openSnags + inProgressSnags;

  const snagClearanceRate =
    totalSnags > 0 ? Math.round((verifiedSnags / totalSnags) * 100) : 100;

  const closureStatus = closure?.closureStatus || "DRAFT";
  const isSubstantialIssued = !!closure?.takingOverCertNo;
  const isFinalAccepted =
    closure?.clientAcceptance || closureStatus === "CLOSED";

  // Certificate Modal State (Model TOC-01 / TOC-02)
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [certModalMode, setCertModalMode] = useState<"TOC-01" | "TOC-02">("TOC-01");

  const openCertModal = (mode: "TOC-01" | "TOC-02") => {
    setCertModalMode(mode);
    setIsCertModalOpen(true);
  };

  // Memoized Data for Official Certificate Modal
  const takingOverCertData = useMemo<TakingOverCertificateData>(() => {
    return {
      project: {
        id: project.id,
        code: project.code,
        name: project.name,
        location: project.location,
        budget: project.budget,
      },
      contract: activeContract,
      closure: {
        id: closure?.id,
        takingOverCertNo: closure?.takingOverCertNo,
        substantialDate: closure?.substantialDate,
        finalAcceptanceDate: closure?.finalAcceptanceDate,
        dlpDurationMonths: closure?.dlpDurationMonths,
        retentionTotalAmount: retentionTotal,
        retentionFirstHalf: tranche1Released,
        retentionSecondHalf: tranche2Released,
        demobilizationStatus: closure?.demobilizationStatus,
        asBuiltDrawingUrl: closure?.asBuiltDrawingUrl,
        snagRemarks: closure?.snagRemarks,
        engineerSignOff: closure?.engineerSignOff,
        clientSignOff: closure?.clientSignOff,
        contractorSignOff: closure?.contractorSignOff,
        closureStatus: closureStatus,
      },
      snagStats: {
        total: totalSnags,
        verified: verifiedSnags,
        rectified: rectifiedSnags,
        open: unresolvedSnags,
        clearanceRate: snagClearanceRate,
      },
      qaStats: {
        totalInspections: project.qualityInspections.length,
        passCount: project.qualityInspections.filter((q) => q.result === "PASS").length,
      },
    };
  }, [
    project,
    activeContract,
    closure,
    retentionTotal,
    tranche1Released,
    tranche2Released,
    closureStatus,
    totalSnags,
    verifiedSnags,
    rectifiedSnags,
    unresolvedSnags,
    snagClearanceRate,
  ]);

  // Unique parties for filter
  const uniqueParties = useMemo(() => {
    const set = new Set<string>();
    snagItems.forEach((s) => {
      if (s.responsibleParty) set.add(s.responsibleParty);
    });
    return Array.from(set).sort();
  }, [snagItems]);

  // Unique trades for filter
  const uniqueTrades = useMemo(() => {
    const set = new Set<string>();
    snagItems.forEach((s) => {
      if (s.tradeCategory) set.add(s.tradeCategory);
    });
    return Array.from(set).sort();
  }, [snagItems]);

  // Filtered snags
  const filteredSnags = useMemo(() => {
    return snagItems.filter((s) => {
      if (tradeFilter !== "ALL" && s.tradeCategory !== tradeFilter) return false;
      if (priorityFilter !== "ALL" && s.priority !== priorityFilter) return false;
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (partyFilter !== "ALL" && s.responsibleParty !== partyFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inDesc = s.description.toLowerCase().includes(q);
        const inLoc = s.location.toLowerCase().includes(q);
        const inTrade = s.tradeCategory.toLowerCase().includes(q);
        const inParty = s.responsibleParty
          ? s.responsibleParty.toLowerCase().includes(q)
          : false;
        const inNotes = s.engineerNotes
          ? s.engineerNotes.toLowerCase().includes(q)
          : false;
        return inDesc || inLoc || inTrade || inParty || inNotes;
      }
      return true;
    });
  }, [
    snagItems,
    tradeFilter,
    priorityFilter,
    statusFilter,
    partyFilter,
    searchTerm,
  ]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Item No",
      "Trade Category",
      "Description",
      "Location",
      "Priority",
      "Status",
      "Responsible Party",
      "Due Date",
      "Rectified Date",
      "Engineer Notes",
    ];

    const rows = snagItems.map((s) => [
      String(s.itemNo),
      `"${s.tradeCategory}"`,
      `"${s.description.replace(/"/g, '""')}"`,
      `"${s.location.replace(/"/g, '""')}"`,
      s.priority,
      s.status,
      s.responsibleParty ? `"${s.responsibleParty.replace(/"/g, '""')}"` : "",
      s.dueDate ? s.dueDate.split("T")[0] : "",
      s.rectifiedDate ? s.rectifiedDate.split("T")[0] : "",
      s.engineerNotes ? `"${s.engineerNotes.replace(/"/g, '""')}"` : "",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute(
      "download",
      `TNT_PROJECT_CLOSURE_${project.code}_${dateStr}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header & Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
            <Link
              href="/projects"
              className="hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Projects
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link
              href={`/projects/${project.id}`}
              className="hover:text-blue-600 dark:hover:text-blue-400"
            >
              {project.name}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-gray-800 dark:text-gray-200">
              Contract Closure & Handover
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-600 text-white rounded-xl shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                Project Handover, Snag List & Contract Closure
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Project:{" "}
                <strong className="text-gray-700 dark:text-gray-300">
                  {project.name}
                </strong>{" "}
                ({project.code}) • Client:{" "}
                <span className="text-gray-700 dark:text-gray-300">
                  {activeContract?.clientName || "Public Works Authority"}
                </span>{" "}
                • Value:{" "}
                <span className="font-mono text-gray-700 dark:text-gray-300">
                  ETB {projectBudget.toLocaleString()}
                </span>
              </p>
            </div>
            <span
              className={`px-2.5 py-1 text-xs font-black uppercase rounded-full self-start mt-1 ${
                isFinalAccepted
                  ? "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-300 dark:border-purple-700"
                  : isSubstantialIssued
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-300 dark:border-blue-700"
              }`}
            >
              {closureStatus.replace(/_/g, " ")}
            </span>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Official Certificates Quick Preview */}
          <button
            type="button"
            onClick={() => openCertModal("TOC-01")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 shadow-xs transition-colors"
            title="View & Print Official Taking-Over Certificate (Model TOC-01)"
          >
            <FileCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Taking-Over (TOC-01)</span>
          </button>
          <button
            type="button"
            onClick={() => openCertModal("TOC-02")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-purple-800 dark:text-purple-200 bg-purple-50 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-800 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/60 shadow-xs transition-colors"
            title="View & Print Official Final Acceptance Certificate (Model TOC-02)"
          >
            <Award className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Final Acceptance (TOC-02)</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Export Snag CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500" />
            Print Report
          </button>

          <InitiateClosureModal
            projectId={project.id}
            projectBudget={projectBudget}
            existingClosure={
              closure
                ? {
                    retentionTotalAmount: closure.retentionTotalAmount,
                    dlpDurationMonths: closure.dlpDurationMonths,
                    engineerSignOff: closure.engineerSignOff,
                    clientSignOff: closure.clientSignOff,
                    contractorSignOff: closure.contractorSignOff,
                    snagRemarks: closure.snagRemarks,
                    takingOverCertNo: closure.takingOverCertNo,
                    substantialDate: closure.substantialDate,
                    asBuiltDrawingUrl: closure.asBuiltDrawingUrl,
                    demobilizationStatus: closure.demobilizationStatus,
                    retentionFirstHalf: closure.retentionFirstHalf,
                    retentionSecondHalf: closure.retentionSecondHalf,
                    clientAcceptance: closure.clientAcceptance,
                    closureStatus: closure.closureStatus,
                  }
                : null
            }
          />

          <IssueSubstantialCompletionModal
            projectId={project.id}
            existingClosure={
              closure
                ? {
                    retentionTotalAmount: closure.retentionTotalAmount,
                    dlpDurationMonths: closure.dlpDurationMonths,
                    engineerSignOff: closure.engineerSignOff,
                    clientSignOff: closure.clientSignOff,
                    contractorSignOff: closure.contractorSignOff,
                    snagRemarks: closure.snagRemarks,
                    takingOverCertNo: closure.takingOverCertNo,
                    substantialDate: closure.substantialDate,
                    asBuiltDrawingUrl: closure.asBuiltDrawingUrl,
                    demobilizationStatus: closure.demobilizationStatus,
                    retentionFirstHalf: closure.retentionFirstHalf,
                    retentionSecondHalf: closure.retentionSecondHalf,
                    clientAcceptance: closure.clientAcceptance,
                    closureStatus: closure.closureStatus,
                  }
                : null
            }
          />

          {closure && (
            <FinalAcceptanceModal
              closureId={closure.id}
              projectId={project.id}
              unresolvedSnagCount={unresolvedSnags}
              existingClosure={{
                retentionTotalAmount: closure.retentionTotalAmount,
                dlpDurationMonths: closure.dlpDurationMonths,
                engineerSignOff: closure.engineerSignOff,
                clientSignOff: closure.clientSignOff,
                contractorSignOff: closure.contractorSignOff,
                snagRemarks: closure.snagRemarks,
                takingOverCertNo: closure.takingOverCertNo,
                substantialDate: closure.substantialDate,
                asBuiltDrawingUrl: closure.asBuiltDrawingUrl,
                demobilizationStatus: closure.demobilizationStatus,
                retentionFirstHalf: closure.retentionFirstHalf,
                retentionSecondHalf: closure.retentionSecondHalf,
                clientAcceptance: closure.clientAcceptance,
                closureStatus: closure.closureStatus,
              }}
            />
          )}
        </div>
      </div>

      {/* 4-Stage Handover Milestone Stepper Banner */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Step 1 */}
          <div className="flex items-center space-x-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-200/60 dark:border-slate-800">
            <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
              ✓
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">
                1. Physical Execution
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                100% Substantial Works Complete
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div
            className={`flex items-center justify-between p-3 rounded-xl border ${
              isSubstantialIssued
                ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200/60 dark:border-slate-800"
            }`}
          >
            <div className="flex items-center space-x-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs ${
                  isSubstantialIssued
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-300 dark:bg-slate-700 text-gray-600 dark:text-gray-300"
                }`}
              >
                2
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">
                  2. Taking-Over (TOC)
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {isSubstantialIssued
                    ? `Cert: ${closure?.takingOverCertNo}`
                    : "FIDIC Clause 10.1 Handover"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openCertModal("TOC-01")}
              className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline px-2 py-1 rounded bg-emerald-100/60 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800"
              title="Preview Taking-Over Certificate (Model TOC-01)"
            >
              TOC-01
            </button>
          </div>

          {/* Step 3 */}
          <div
            className={`flex items-center space-x-3 p-3 rounded-xl border ${
              isSubstantialIssued && !isFinalAccepted
                ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800"
                : isFinalAccepted
                ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200/60 dark:border-slate-800"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs ${
                isFinalAccepted
                  ? "bg-emerald-600 text-white"
                  : isSubstantialIssued
                  ? "bg-amber-500 text-white"
                  : "bg-gray-300 dark:bg-slate-700 text-gray-600 dark:text-gray-300"
              }`}
            >
              3
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">
                3. Defects Liability (DLP)
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {closure?.dlpDurationMonths || 12}-Month Warranty & Snags
              </p>
            </div>
          </div>

          {/* Step 4 */}
          <div
            className={`flex items-center justify-between p-3 rounded-xl border ${
              isFinalAccepted
                ? "bg-purple-50/50 dark:bg-purple-950/20 border-purple-300 dark:border-purple-800"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200/60 dark:border-slate-800"
            }`}
          >
            <div className="flex items-center space-x-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs ${
                  isFinalAccepted
                    ? "bg-purple-600 text-white"
                    : "bg-gray-300 dark:bg-slate-700 text-gray-600 dark:text-gray-300"
                }`}
              >
                4
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">
                  4. Final Acceptance (DLC)
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {isFinalAccepted
                    ? "Performance Cert Released"
                    : "FIDIC Clause 11.9 Closure"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openCertModal("TOC-02")}
              className="text-[10px] font-bold text-purple-700 dark:text-purple-300 hover:underline px-2 py-1 rounded bg-purple-100/60 dark:bg-purple-900/40 border border-purple-200 dark:border-purple-800"
              title="Preview Final Acceptance Certificate (Model TOC-02)"
            >
              TOC-02
            </button>
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Lifecycle Stage */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Handover Milestone
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
              <Flag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl font-black text-gray-900 dark:text-white">
              {isFinalAccepted
                ? "Final Handover Complete"
                : isSubstantialIssued
                ? "Defects Liability (DLP)"
                : "Closure In Progress"}
            </p>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <span>Taking-Over Cert:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">
                {closure?.takingOverCertNo || "Not Issued"}
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: Retention Guarantee Account */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Retention Guarantee (5%)
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl font-black text-gray-900 dark:text-white font-mono">
              ETB {retentionTotal.toLocaleString()}
            </p>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <span>Released / Held:</span>
              <span className="font-mono">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  ETB {totalReleasedRetention.toLocaleString()}
                </span>{" "}
                /{" "}
                <span className="text-gray-700 dark:text-gray-300">
                  ETB {remainingRetentionHeld.toLocaleString()}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Snag List Defect Clearance */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Snag List Clearance
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline justify-between">
              <p className="text-xl font-black text-gray-900 dark:text-white">
                {snagClearanceRate}% Cleared
              </p>
              <span className="text-xs font-bold text-gray-500">
                {verifiedSnags}/{totalSnags} Items
              </span>
            </div>
            {/* Multi-tier progress bar */}
            <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{
                  width: `${
                    totalSnags > 0 ? (verifiedSnags / totalSnags) * 100 : 100
                  }%`,
                }}
                title="Verified"
              />
              <div
                className="bg-blue-500 h-full transition-all duration-300"
                style={{
                  width: `${
                    totalSnags > 0 ? (rectifiedSnags / totalSnags) * 100 : 0
                  }%`,
                }}
                title="Rectified"
              />
              <div
                className="bg-amber-500 h-full transition-all duration-300"
                style={{
                  width: `${
                    totalSnags > 0 ? (inProgressSnags / totalSnags) * 100 : 0
                  }%`,
                }}
                title="In Progress"
              />
              <div
                className="bg-rose-500 h-full transition-all duration-300"
                style={{
                  width: `${
                    totalSnags > 0 ? (openSnags / totalSnags) * 100 : 0
                  }%`,
                }}
                title="Open"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 mt-2">
              <span className="text-rose-600 dark:text-rose-400 font-bold">
                {unresolvedSnags} Pending
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {verifiedSnags} Verified
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Site Demobilization & As-Built */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Site Clearance & As-Built
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl font-black text-gray-900 dark:text-white">
              {closure?.demobilizationStatus || "PENDING"}
            </p>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <span>As-Built Archive:</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200 truncate max-w-[120px]">
                {closure?.asBuiltDrawingUrl ? "✅ Archived" : "❌ Pending"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2 border-b border-gray-200 dark:border-slate-800 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("lifecycle")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === "lifecycle"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Handover Lifecycle & Milestones
          </button>
          <button
            onClick={() => setActiveTab("snags")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === "snags"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Snag List & Defect Register ({totalSnags})
          </button>
          <button
            onClick={() => setActiveTab("retention")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === "retention"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
            }`}
          >
            <CircleDollarSign className="w-3.5 h-3.5" />
            Retention Guarantee (FIDIC 14.9)
          </button>
          <button
            onClick={() => setActiveTab("standards")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === "standards"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            FIDIC Clauses 10, 11 & PPPA Matrix
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: 4-STAGE HANDOVER LIFECYCLE & MILESTONES */}
      {/* ========================================================= */}
      {activeTab === "lifecycle" && (
        <div className="space-y-6">
          {/* Substantial Completion & Taking-Over Milestone (FIDIC Clause 10.1) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Substantial Completion & Taking-Over Milestone (FIDIC Clause 10.1)
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Formal issuance of Taking-Over Certificate and transfer of care of Works to Employer
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => openCertModal("TOC-01")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition shadow-xs"
                  title="View Official Taking-Over Certificate (Model TOC-01)"
                >
                  <FileCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Taking-Over Doc (TOC-01)</span>
                </button>

                <button
                  type="button"
                  onClick={() => openCertModal("TOC-02")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-purple-800 dark:text-purple-200 bg-purple-50 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-800 hover:bg-purple-100 dark:hover:bg-purple-900/60 transition shadow-xs"
                  title="View Official Final Acceptance Certificate (Model TOC-02)"
                >
                  <Award className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Final Acceptance Doc (TOC-02)</span>
                </button>

                {closure && (
                  <DemobilizationModal
                    closureId={closure.id}
                    projectId={project.id}
                    currentStatus={closure.demobilizationStatus}
                    asBuiltUrl={closure.asBuiltDrawingUrl}
                  />
                )}
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
              <div className="space-y-3">
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    Taking-Over Certificate (TOC):
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <button
                      type="button"
                      onClick={() => openCertModal("TOC-01")}
                      className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 text-left"
                      title="Click to preview official Model TOC-01 certificate"
                    >
                      <FileCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{closure?.takingOverCertNo || "Pending Issuance"}</span>
                    </button>
                    {closure?.takingOverCertNo && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold uppercase">
                        TOC-01
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    Substantial Completion Date:
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {closure?.substantialDate
                      ? formatDeterministicDate(closure.substantialDate)
                      : "Not Certified"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    As-Built Documentation:
                  </span>
                  {closure?.asBuiltDrawingUrl ? (
                    <a
                      href={closure.asBuiltDrawingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 hover:underline font-mono inline-flex items-center gap-1 mt-0.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View As-Built Drawings
                      <ExternalLink className="w-3 h-3 ml-0.5" />
                    </a>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400 font-medium">
                      Drawing Package Pending Upload
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t md:border-t-0 md:border-l border-gray-100 dark:border-slate-800 md:pl-6">
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    Defects Liability Period (DLP):
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    {closure?.dlpDurationMonths || 12} Months (365 Days)
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    Engineer Sign-Off:
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {closure?.engineerSignOff || "Pending Supervising Engineer Sign-Off"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    Contractor Sign-Off:
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {closure?.contractorSignOff || "Pending TNT Construction Sign-Off"}
                  </span>
                </div>
              </div>

              <div className="space-y-3 border-t md:border-t-0 md:border-l border-gray-100 dark:border-slate-800 md:pl-6">
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    Client Representative Acceptance:
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {closure?.clientSignOff || "Pending Client Acceptance Signature"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block font-medium">
                    Handover Status Summary:
                  </span>
                  <p className="text-gray-600 dark:text-gray-400 italic mt-0.5">
                    "{closure?.snagRemarks || "No handover observations logged."}"
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* QA/QC Pre-Handover Inspections Ledger */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Quality Assurance & Pre-Handover Verification
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Material tests, concrete compressive strength, and structural integrity reports
                  </p>
                </div>
              </div>
              <Link
                href={`/projects/${project.id}/progress`}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <span>View Full QA/QC Hub</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-6">
              {project.qualityInspections.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400 text-center py-4">
                  No quality assurance inspections recorded. Log QA tests via Project Progress tracking.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {project.qualityInspections.slice(0, 4).map((qa) => (
                    <div
                      key={qa.id}
                      className="border border-gray-200 dark:border-slate-800 rounded-xl p-4 bg-gray-50/30 dark:bg-slate-800/30"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-xs font-bold uppercase text-gray-900 dark:text-white">
                            {qa.inspectionType.replace(/_/g, " ")}
                          </span>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            Inspector: <strong>{qa.inspector}</strong> •{" "}
                            {formatDeterministicDate(qa.date)}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                            qa.result === "PASS"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                          }`}
                        >
                          {qa.result}
                        </span>
                      </div>
                      {qa.remarks && (
                        <p className="text-xs text-gray-600 dark:text-gray-300 mt-2 bg-white dark:bg-slate-900 p-2 rounded-lg border border-gray-100 dark:border-slate-800 italic">
                          "{qa.remarks}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: SNAG LIST & DEFECT REGISTER */}
      {/* ========================================================= */}
      {activeTab === "snags" && (
        <div className="space-y-6">
          {/* Snags Controls & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search snags by description, location, trade, subcontractor, or engineer note..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Trade Filter */}
              <select
                value={tradeFilter}
                onChange={(e) => setTradeFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Trade Categories</option>
                {uniqueTrades.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              {/* Priority Filter */}
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RECTIFIED">Rectified</option>
                <option value="VERIFIED">Verified</option>
              </select>

              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200 dark:border-slate-700">
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Table View"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode("cards")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "cards"
                      ? "bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Cards View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>

              {closure && (
                <AddSnagModal closureId={closure.id} projectId={project.id} />
              )}
            </div>
          </div>

          {/* Trade Category Breakdown Badges */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="text-gray-500 dark:text-gray-400 font-semibold">
              Trade Breakdown:
            </span>
            {uniqueTrades.map((t) => {
              const count = snagItems.filter((s) => s.tradeCategory === t).length;
              const openCount = snagItems.filter(
                (s) => s.tradeCategory === t && s.status !== "VERIFIED"
              ).length;
              return (
                <button
                  key={t}
                  onClick={() => setTradeFilter(tradeFilter === t ? "ALL" : t)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                    tradeFilter === t
                      ? "bg-purple-600 text-white border-purple-600"
                      : "bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-50"
                  }`}
                >
                  {t}: <strong>{count}</strong> ({openCount} open)
                </button>
              );
            })}
          </div>

          {/* Snags Content */}
          {filteredSnags.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <Wrench className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No Snag Items Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No defect punch list items matched your search criteria.
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Item #</th>
                      <th className="py-3 px-4">Discipline / Trade</th>
                      <th className="py-3 px-4">Defect Description</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Responsible Crew</th>
                      <th className="py-3 px-4">Target Date</th>
                      <th className="py-3 px-4">Priority</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                    {filteredSnags.map((snag) => (
                      <tr
                        key={snag.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white">
                          #{snag.itemNo}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                            {snag.tradeCategory}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-gray-900 dark:text-white block">
                            {snag.description}
                          </span>
                          {snag.engineerNotes && (
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 italic block mt-0.5">
                              Eng Note: {snag.engineerNotes}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                          {snag.location}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-800 dark:text-gray-200">
                          {snag.responsibleParty || "TNT Site Crew"}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                          {snag.dueDate
                            ? formatDeterministicDate(snag.dueDate)
                            : "—"}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              snag.priority === "CRITICAL"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-900"
                                : snag.priority === "HIGH"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-900"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                            }`}
                          >
                            {snag.priority}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              snag.status === "VERIFIED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : snag.status === "RECTIFIED"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                : snag.status === "IN_PROGRESS"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                                : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                            }`}
                          >
                            {snag.status === "VERIFIED" && (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            {snag.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <SnagStatusActions
                            snagId={snag.id}
                            currentStatus={snag.status}
                            projectId={project.id}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSnags.map((snag) => (
                <div
                  key={snag.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-gray-300 dark:hover:border-slate-700 transition-all"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-gray-500">
                        Snag #{snag.itemNo}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          snag.priority === "CRITICAL"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                            : snag.priority === "HIGH"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                        }`}
                      >
                        {snag.priority}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
                      {snag.description}
                    </h4>

                    <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1 pt-1">
                      <p>
                        <strong>Location:</strong> {snag.location}
                      </p>
                      <p>
                        <strong>Trade:</strong> {snag.tradeCategory}
                      </p>
                      <p>
                        <strong>Crew:</strong>{" "}
                        {snag.responsibleParty || "TNT Site Crew"}
                      </p>
                      {snag.dueDate && (
                        <p>
                          <strong>Due:</strong>{" "}
                          {formatDeterministicDate(snag.dueDate)}
                        </p>
                      )}
                    </div>

                    {snag.engineerNotes && (
                      <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 text-[11px] text-gray-600 dark:text-gray-400 italic">
                        "{snag.engineerNotes}"
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        snag.status === "VERIFIED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                          : snag.status === "RECTIFIED"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                          : snag.status === "IN_PROGRESS"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                      }`}
                    >
                      {snag.status}
                    </span>

                    <SnagStatusActions
                      snagId={snag.id}
                      currentStatus={snag.status}
                      projectId={project.id}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: RETENTION GUARANTEE RELEASE (FIDIC 14.9) */}
      {/* ========================================================= */}
      {activeTab === "retention" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-emerald-600 dark:text-emerald-400">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    FIDIC Red Book Clause 14.9 Retention Guarantee Release Ledger
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Two-stage statutory release of the 5% contract retention guarantee
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-500 block">Total 5% Retention:</span>
                <span className="font-mono text-lg font-bold text-gray-900 dark:text-white">
                  ETB {retentionTotal.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              {/* Tranche 1: 50% on Taking-Over Certificate */}
              <div className="border border-gray-200 dark:border-slate-800 rounded-2xl p-5 bg-gray-50/50 dark:bg-slate-800/20 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold uppercase text-gray-500">
                      Tranche 1 (50% Release)
                    </span>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Taking-Over Certificate Issuance
                    </h3>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                      tranche1Released
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                    }`}
                  >
                    {tranche1Released ? "Released" : "Pending Release"}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-gray-500 block">Tranche Value:</span>
                  <span className="font-mono text-xl font-black text-gray-900 dark:text-white">
                    ETB {tranche1Amount.toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  Triggered upon the issuance of the Taking-Over Certificate (TOC) by the Engineer under FIDIC Clause 10.1. Reimburses 50% of the cumulative retention held across all Interim Payment Certificates (IPCs).
                </p>

                <div className="flex items-center gap-2 pt-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openCertModal("TOC-01")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100/70 dark:bg-emerald-950/70 hover:bg-emerald-200 border border-emerald-300 dark:border-emerald-800 transition shadow-xs"
                    title="View & Print Model TOC-01 Taking-Over Certificate"
                  >
                    <FileCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>View TOC-01 Doc</span>
                  </button>
                  {closure && (
                    <ReleaseRetentionButton
                      closureId={closure.id}
                      half={1}
                      projectId={project.id}
                      amount={tranche1Amount}
                      disabled={tranche1Released || !isSubstantialIssued}
                    />
                  )}
                </div>
              </div>

              {/* Tranche 2: 50% on Final Acceptance Certificate */}
              <div className="border border-gray-200 dark:border-slate-800 rounded-2xl p-5 bg-gray-50/50 dark:bg-slate-800/20 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold uppercase text-gray-500">
                      Tranche 2 (Final 50% Release)
                    </span>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Performance Certificate / DLC Issuance
                    </h3>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                      tranche2Released
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                    }`}
                  >
                    {tranche2Released ? "Released" : "Held in Retention"}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-gray-500 block">Tranche Value:</span>
                  <span className="font-mono text-xl font-black text-gray-900 dark:text-white">
                    ETB {tranche2Amount.toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  Released upon the expiration of the Defects Liability Period (DLP) and issuance of the Performance Certificate (Clause 11.9) once all snag list defects are 100% verified.
                </p>

                <div className="flex items-center gap-2 pt-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openCertModal("TOC-02")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-purple-800 dark:text-purple-200 bg-purple-100/70 dark:bg-purple-950/70 hover:bg-purple-200 border border-purple-300 dark:border-purple-800 transition shadow-xs"
                    title="View & Print Model TOC-02 Final Acceptance Certificate"
                  >
                    <Award className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                    <span>View TOC-02 Doc</span>
                  </button>
                  {closure && (
                    <ReleaseRetentionButton
                      closureId={closure.id}
                      half={2}
                      projectId={project.id}
                      amount={tranche2Amount}
                      disabled={tranche2Released || !isFinalAccepted}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: FIDIC CLAUSES & PPPA MATRIX */}
      {/* ========================================================= */}
      {activeTab === "standards" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2.5 bg-purple-50 dark:bg-purple-900/30 rounded-xl text-purple-600 dark:text-purple-400">
                <Building className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  FIDIC Red Book (Clauses 10, 11 & 14.9) & PPPA Project Handover Matrix
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Statutory protocols for Substantial Completion, Defect Rectification, and Retention Release
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600 dark:text-gray-400">
              <div className="space-y-2 border-l-2 border-emerald-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  FIDIC Red Book Clause 10: Employer's Taking Over
                </h4>
                <p>
                  When the Works have been substantially completed and passed the Tests on Completion, the Engineer shall issue the Taking-Over Certificate (TOC) within 28 days of application.
                </p>
                <p className="text-gray-500">
                  The Contractor remains entitled to receive 50% of the retention guarantee upon TOC issuance (Clause 14.9 Tranche 1).
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-amber-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  FIDIC Clause 11: Defects Liability Period (DLP)
                </h4>
                <p>
                  Standard 12-month (365 days) period from Taking-Over Date. Contractor is obligated to execute all punch list rectification works specified in the snag list.
                </p>
                <p className="text-gray-500">
                  If the Contractor fails to remedy any defect within a reasonable time, the Employer may perform the work at the Contractor's cost deducted from retention.
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-purple-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  Clause 11.9 & PPPA Art. 165: Final Acceptance
                </h4>
                <p>
                  Performance Certificate / Defects Liability Certificate (DLC) issued by Engineer within 28 days after DLP expiration and 100% snag clearance.
                </p>
                <p className="text-gray-500">
                  Triggers release of the final 50% retention tranche, return of Performance Security CPO, and official closure of the construction contract.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Taking-Over (TOC-01) & Final Acceptance (TOC-02) Certificate Print Modal */}
      <TakingOverCertificateModal
        data={takingOverCertData}
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        defaultMode={certModalMode}
      />
    </div>
  );
}
