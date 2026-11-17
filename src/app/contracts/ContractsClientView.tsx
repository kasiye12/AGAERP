"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  FileText,
  FileCheck,
  Building,
  Plus,
  TrendingUp,
  DollarSign,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  ExternalLink,
  ChevronRight,
  Briefcase,
  Layers,
  Sparkles,
  Info,
  Download,
  Printer,
  Search,
  Filter,
  LayoutGrid,
  List,
  Trash2,
  Edit,
  ShieldAlert,
  ArrowUpRight,
  HelpCircle,
  FileSpreadsheet,
  Landmark,
  ClipboardList,
} from "lucide-react";
import {
  NewContractModal,
  RecordVariationOrderModal,
  EditContractModal,
  ContractStatusButton,
  DeleteVOButton,
  ViewContractModal,
  DeleteContractButton,
} from "./ContractModals";
import {
  BankGuaranteeData,
  BankGuaranteeModal,
} from "@/components/common/BankGuaranteeModal";
import {
  IssueGuaranteeModal,
  AmortizeGuaranteeModal,
  ExtendGuaranteeModal,
  ReleaseGuaranteeModal,
} from "./guarantees/GuaranteeModals";

export interface ProjectOption {
  id: string;
  name: string;
  code?: string;
}

export interface VariationOrderData {
  id: string;
  voNumber: string;
  title: string;
  description: string;
  amount: number;
  eotDays: number;
  approvalDate: string;
  approvedBy: string;
  status: string;
  justification: string | null;
  contractId: string;
}

export interface ContractItemData {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  contractType: string;
  contractValue: number;
  revisedValue: number | null;
  advancePayment: number | null;
  advancePaymentCpo: string | null;
  retentionPercent: number;
  performanceBondNo: string | null;
  performanceBondExpiry: string | null;
  status: string;
  signingDate: string | null;
  startDate: string | null;
  completionDate: string | null;
  revisedCompletionDate: string | null;
  clientTin: string | null;
  clientContact: string | null;
  consultantName: string | null;
  scopeDescription: string | null;
  projectId: string | null;
  project: {
    id: string;
    code: string;
    name: string;
  } | null;
  variationOrders: VariationOrderData[];
  bankGuarantees?: BankGuaranteeData[];
  totalVODelta: number;
  totalEotDays: number;
  effectiveValue: number;
  retentionAmount: number;
}

interface ContractsClientViewProps {
  contracts: ContractItemData[];
  projects: ProjectOption[];
  totalContracts: number;
  totalOriginalValue: number;
  totalRevisedValue: number;
  totalVODelta: number;
  totalEotDays: number;
  totalAdvancePayment: number;
  totalRetentionSecured: number;
  allBankGuarantees?: BankGuaranteeData[];
  totalActiveGuaranteesAmount?: number;
  totalAPGAmount?: number;
  totalAPGAmortized?: number;
  totalPBAmount?: number;
  expiringGuaranteesCount?: number;
}

export function ContractsClientView({
  contracts,
  projects,
  totalContracts,
  totalOriginalValue,
  totalRevisedValue,
  totalVODelta,
  totalEotDays,
  totalAdvancePayment,
  totalRetentionSecured,
  allBankGuarantees = [],
  totalActiveGuaranteesAmount = 0,
  totalAPGAmount = 0,
  totalAPGAmortized = 0,
  totalPBAmount = 0,
  expiringGuaranteesCount = 0,
}: ContractsClientViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedClient, setSelectedClient] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [activeTab, setActiveTab] = useState<
    "contracts" | "variations" | "guarantees" | "governance"
  >("contracts");

  // Bank Guarantees State
  const [selectedGuaranteeForDoc, setSelectedGuaranteeForDoc] = useState<BankGuaranteeData | null>(null);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [selectedGuaranteeForAmortize, setSelectedGuaranteeForAmortize] = useState<BankGuaranteeData | null>(null);
  const [selectedGuaranteeForExtend, setSelectedGuaranteeForExtend] = useState<BankGuaranteeData | null>(null);
  const [selectedGuaranteeForRelease, setSelectedGuaranteeForRelease] = useState<BankGuaranteeData | null>(null);

  const [guaranteeFilterType, setGuaranteeFilterType] = useState("ALL");
  const [guaranteeFilterBank, setGuaranteeFilterBank] = useState("ALL");
  const [guaranteeFilterStatus, setGuaranteeFilterStatus] = useState("ALL");
  const [guaranteeSearchQuery, setGuaranteeSearchQuery] = useState("");

  // Extract combined guarantee list
  const guaranteeList: BankGuaranteeData[] =
    allBankGuarantees.length > 0
      ? allBankGuarantees
      : contracts.flatMap((c) => c.bankGuarantees || []);

  const issuingBanks = Array.from(
    new Set(guaranteeList.map((g) => g.issuingBank).filter(Boolean))
  ).sort();

  const filteredGuarantees = guaranteeList.filter((g) => {
    if (guaranteeFilterType !== "ALL" && g.guaranteeType !== guaranteeFilterType) {
      return false;
    }
    if (guaranteeFilterBank !== "ALL" && g.issuingBank !== guaranteeFilterBank) {
      return false;
    }
    if (guaranteeFilterStatus !== "ALL" && g.status !== guaranteeFilterStatus) {
      return false;
    }
    if (guaranteeSearchQuery.trim()) {
      const q = guaranteeSearchQuery.toLowerCase();
      const matchNo = g.guaranteeNo.toLowerCase().includes(q);
      const matchBank = g.issuingBank.toLowerCase().includes(q);
      const matchBene = g.beneficiary.toLowerCase().includes(q);
      const matchCpo = g.cpoNumber?.toLowerCase().includes(q);
      const matchCont = g.contractNo?.toLowerCase().includes(q);
      return matchNo || matchBank || matchBene || matchCpo || matchCont;
    }
    return true;
  });

  // Distinct clients
  const clientNames = Array.from(
    new Set(contracts.map((c) => c.clientName).filter(Boolean))
  ).sort();

  // Filtered contracts
  const filteredContracts = contracts.filter((c) => {
    if (selectedStatus !== "ALL" && c.status !== selectedStatus) {
      return false;
    }
    if (selectedType !== "ALL" && c.contractType !== selectedType) {
      return false;
    }
    if (selectedClient !== "ALL" && c.clientName !== selectedClient) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNo = c.contractNo.toLowerCase().includes(q);
      const matchTitle = c.title.toLowerCase().includes(q);
      const matchClient = c.clientName.toLowerCase().includes(q);
      const matchProject =
        c.project &&
        (c.project.name.toLowerCase().includes(q) ||
          c.project.code.toLowerCase().includes(q));
      const matchTin = c.clientTin && c.clientTin.toLowerCase().includes(q);
      const matchConsultant =
        c.consultantName && c.consultantName.toLowerCase().includes(q);
      if (
        !matchNo &&
        !matchTitle &&
        !matchClient &&
        !matchProject &&
        !matchTin &&
        !matchConsultant
      ) {
        return false;
      }
    }

    return true;
  });

  // All VOs across filtered
  const allFilteredVOs = filteredContracts.flatMap((c) =>
    c.variationOrders.map((vo) => ({
      ...vo,
      contractNo: c.contractNo,
      contractTitle: c.title,
      clientName: c.clientName,
      projectCode: c.project?.code || "N/A",
      projectName: c.project?.name || "Direct Works",
    }))
  );

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Contract Number",
      "Contract Title",
      "Client / Employer",
      "Contract Type",
      "Status",
      "Linked Project Code",
      "Linked Project Name",
      "Base Contract Value (ETB)",
      "Approved VO Delta (ETB)",
      "Revised Contract Value (ETB)",
      "Advance Payment (ETB)",
      "Advance CPO Number",
      "Retention Rate %",
      "Retention Amount (ETB)",
      "Supervising Consultant",
      "Signing Date",
      "Target Completion Date",
      "EOT Days Granted",
    ];

    const rows = filteredContracts.map((c) => [
      `"${c.contractNo}"`,
      `"${c.title.replace(/"/g, '""')}"`,
      `"${c.clientName.replace(/"/g, '""')}"`,
      `"${c.contractType}"`,
      `"${c.status}"`,
      `"${c.project?.code || "N/A"}"`,
      `"${(c.project?.name || "N/A").replace(/"/g, '""')}"`,
      c.contractValue.toFixed(2),
      c.totalVODelta.toFixed(2),
      c.effectiveValue.toFixed(2),
      (c.advancePayment || 0).toFixed(2),
      `"${c.advancePaymentCpo || "N/A"}"`,
      c.retentionPercent,
      c.retentionAmount.toFixed(2),
      `"${(c.consultantName || "N/A").replace(/"/g, '""')}"`,
      `"${c.signingDate || "N/A"}"`,
      `"${c.revisedCompletionDate || c.completionDate || "N/A"}"`,
      c.totalEotDays,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_COMMERCIAL_CONTRACTS_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
                <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
              </span>
              Contract Master Administration (CA-CAM)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              FIDIC Certified
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            AGA Construction ERP • Prime Contracts, Variation Orders (FIDIC 13), Advance Payment Guarantees & Retention Reserves
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <Link
            href="/contracts/cad-followup"
            className="inline-flex items-center justify-center rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 transition-colors shadow-2xs"
          >
            <ClipboardList className="w-3.5 h-3.5 mr-1.5 text-emerald-600 dark:text-emerald-400" />
            Weekly Follow-up (OF/TNT/CAD/01)
          </Link>

          <Link
            href="/contracts/bids"
            className="inline-flex items-center justify-center rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-100 transition-colors shadow-2xs"
          >
            <Briefcase className="w-3.5 h-3.5 mr-1.5" />
            Tenders & Bid Securities
          </Link>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 transition-colors shadow-2xs"
            title="Export CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-slate-700 hover:bg-gray-200 transition-colors shadow-2xs"
            title="Print"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <NewContractModal projects={projects} />
        </div>
      </div>

      {/* 2. Four Executive Commercial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Portfolio Value */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Contract Portfolio
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 font-mono">
              {(totalRevisedValue / 1e6).toFixed(1)}M <span className="text-xs text-gray-400 font-normal">ETB</span>
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
              <span className="text-emerald-600 font-bold">
                {contracts.filter((c) => c.status === "ACTIVE").length} Active
              </span>{" "}
              of {totalContracts} Prime Contracts
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Variation Orders (VO Delta) */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Approved Variations (FIDIC)
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
              +{Number(totalVODelta).toLocaleString()}{" "}
              <span className="text-xs font-normal">ETB</span>
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
              {allFilteredVOs.length} Approved VOs •{" "}
              <span className="font-bold text-gray-800 dark:text-gray-200">
                +{totalEotDays} Days EOT
              </span>
            </p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Advance Payment Guarantees */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Advance Payment Secured
            </p>
            <h3 className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 font-mono">
              {(totalAdvancePayment / 1e6).toFixed(1)}M <span className="text-xs font-normal text-gray-400">ETB</span>
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
              Guaranteed via Bank CPO & Letters
            </p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-950/50 text-purple-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Retention Guarantee Reserve */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Statutory Retention (5%)
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {(totalRetentionSecured / 1e6).toFixed(2)}M <span className="text-xs font-normal text-gray-400">ETB</span>
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
              Double-tranche DLP guarantee fund
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab("contracts")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "contracts"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Contracts Register ({filteredContracts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("variations")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "variations"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <TrendingUp className="w-4 h-4 text-amber-500" />
          <span>Variation Orders (FIDIC 13) ({allFilteredVOs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("guarantees")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "guarantees"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-purple-500" />
          <span>Securities, Bonds & CPO Tracking</span>
        </button>

        <button
          onClick={() => setActiveTab("governance")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "governance"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-indigo-500" />
          <span>FIDIC Red Book & PPPA Governance</span>
        </button>
      </div>

      {/* 4. Multi-Criteria Search & Filter Controls */}
      {activeTab === "contracts" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col gap-3 print:hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search contract #, title, client, TIN, consultant, project..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs font-bold"
                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs font-bold"
                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-slate-800/80">
            {/* Status Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "ALL", label: "All Contracts", count: contracts.length },
                {
                  id: "ACTIVE",
                  label: "Active",
                  count: contracts.filter((c) => c.status === "ACTIVE").length,
                },
                {
                  id: "PENDING_SIGNING",
                  label: "Pending Signing",
                  count: contracts.filter((c) => c.status === "PENDING_SIGNING").length,
                },
                {
                  id: "ON_HOLD",
                  label: "On Hold",
                  count: contracts.filter((c) => c.status === "ON_HOLD").length,
                },
                {
                  id: "COMPLETED",
                  label: "Completed",
                  count: contracts.filter((c) => c.status === "COMPLETED").length,
                },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStatus(s.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                    selectedStatus === s.id
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                  }`}
                >
                  <span>{s.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      selectedStatus === s.id
                        ? "bg-blue-700 text-white"
                        : "bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {s.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">Type:</span>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                >
                  <option value="ALL">All Contract Types</option>
                  <option value="PRIME_CONTRACT">Prime Contract</option>
                  <option value="SUB_CONTRACT">Subcontract</option>
                  <option value="FRAMEWORK">Framework</option>
                  <option value="CONSULTING">Consulting</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">Client:</span>
                <select
                  value={selectedClient}
                  onChange={(e) => setSelectedClient(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium max-w-[180px] truncate"
                >
                  <option value="ALL">All Clients</option>
                  {clientNames.map((cl) => (
                    <option key={cl} value={cl}>
                      {cl}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: MASTER CONTRACTS REGISTER */}
      {/* ========================================================================= */}
      {activeTab === "contracts" && (
        <>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredContracts.map((c) => (
                <div
                  key={c.id}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow p-5 flex flex-col justify-between"
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                            {c.contractNo}
                          </span>
                          <span className="text-[11px] font-semibold text-gray-500">
                            {c.contractType.replace("_", " ")}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1.5 leading-snug">
                          {c.title}
                        </h3>
                      </div>
                      <ContractStatusButton
                        contractId={c.id}
                        currentStatus={c.status}
                      />
                    </div>

                    {/* Client & Project Info */}
                    <div className="mt-3.5 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                      <div className="flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {c.clientName}
                        </span>
                        {c.clientTin && (
                          <span className="text-[10px] text-gray-400 font-mono">
                            (TIN: {c.clientTin})
                          </span>
                        )}
                      </div>

                      {c.project ? (
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span>
                            Linked Site:{" "}
                            <Link
                              href={`/projects/${c.project.id}`}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              [{c.project.code}] {c.project.name}
                            </Link>
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-gray-400 italic">
                          <Briefcase className="w-3.5 h-3.5 shrink-0" />
                          <span>Unassigned Project Site</span>
                        </div>
                      )}

                      {c.consultantName && (
                        <div className="flex items-center gap-1.5 text-gray-500">
                          <Info className="w-3.5 h-3.5 shrink-0" />
                          <span>Supervising Consultant: <strong>{c.consultantName}</strong></span>
                        </div>
                      )}
                    </div>

                    {/* Financial Metrics Strip */}
                    <div className="grid grid-cols-3 gap-2 mt-4 p-2.5 bg-gray-50 dark:bg-slate-850 rounded-lg text-center text-xs">
                      <div>
                        <span className="text-gray-400 text-[10px] block uppercase font-semibold">
                          Contract Value
                        </span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {(c.contractValue / 1e6).toFixed(2)}M ETB
                        </span>
                        {c.revisedValue && (
                          <span className="text-[10px] text-amber-600 block">
                            Rev: {(c.revisedValue / 1e6).toFixed(2)}M
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-gray-400 text-[10px] block uppercase font-semibold">
                          Variations (FIDIC)
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            c.totalVODelta > 0
                              ? "text-emerald-600"
                              : "text-gray-600 dark:text-gray-400"
                          }`}
                        >
                          {c.totalVODelta > 0
                            ? `+${(c.totalVODelta / 1e6).toFixed(2)}M`
                            : "0.00 ETB"}
                        </span>
                        <span className="text-[10px] text-gray-400 block">
                          {c.variationOrders.length} VOs • +{c.totalEotDays}d EOT
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 text-[10px] block uppercase font-semibold">
                          5% Retention
                        </span>
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                          {(c.retentionAmount / 1e6).toFixed(2)}M ETB
                        </span>
                        <span className="text-[10px] text-gray-400 block">
                          DLP Guarantee
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="mt-5 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <ViewContractModal contract={c} />
                      <RecordVariationOrderModal
                        contractId={c.id}
                        contractNo={c.contractNo}
                        currentContractSum={c.effectiveValue}
                      />
                      <EditContractModal contract={c as any} projects={projects} />
                      <DeleteContractButton
                        contractId={c.id}
                        contractNo={c.contractNo}
                        disabled={c.variationOrders.length > 0 || (Boolean(c.bankGuarantees) && (c.bankGuarantees?.length ?? 0) > 0)}
                      />
                    </div>

                    {c.project && (
                      <Link
                        href={`/projects/${c.project.id}`}
                        className="inline-flex items-center font-bold text-blue-600 dark:text-blue-400 hover:underline gap-1 text-[11px]"
                      >
                        Project 360° <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}

              {filteredContracts.length === 0 && (
                <div className="col-span-2 p-12 text-center text-gray-500 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800">
                  <FileText className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                  <p className="font-semibold text-sm">No commercial contracts found.</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Try adjusting your search criteria or register a new contract.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Table View */
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4 text-left font-bold">Contract # & Title</th>
                      <th className="py-3 px-4 text-left font-bold">Client / Employer</th>
                      <th className="py-3 px-4 text-left font-bold">Linked Project</th>
                      <th className="py-3 px-4 text-left font-bold">Status</th>
                      <th className="py-3 px-4 text-right font-bold">Original Value</th>
                      <th className="py-3 px-4 text-right font-bold">Variations Delta</th>
                      <th className="py-3 px-4 text-right font-bold">Revised Total</th>
                      <th className="py-3 px-4 text-right font-bold">Retention (5%)</th>
                      <th className="py-3 px-4 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredContracts.map((c) => (
                      <tr
                        key={c.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900 mr-2">
                            {c.contractNo}
                          </span>
                          <span className="font-bold text-gray-900 dark:text-white">
                            {c.title}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                          {c.clientName}
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                          {c.project ? (
                            <Link
                              href={`/projects/${c.project.id}`}
                              className="text-blue-600 hover:underline font-semibold"
                            >
                              [{c.project.code}] {c.project.name}
                            </Link>
                          ) : (
                            <span className="text-gray-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <ContractStatusButton
                            contractId={c.id}
                            currentStatus={c.status}
                          />
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-gray-800 dark:text-gray-200">
                          {(c.contractValue / 1e6).toFixed(2)}M ETB
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          {c.totalVODelta > 0 ? (
                            <span className="text-emerald-600 font-bold">
                              +{(c.totalVODelta / 1e6).toFixed(2)}M
                            </span>
                          ) : (
                            <span className="text-gray-400">0.00</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {(c.effectiveValue / 1e6).toFixed(2)}M ETB
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                          {(c.retentionAmount / 1e6).toFixed(2)}M ETB
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <ViewContractModal contract={c} />
                            <RecordVariationOrderModal
                              contractId={c.id}
                              contractNo={c.contractNo}
                              currentContractSum={c.effectiveValue}
                            />
                            <EditContractModal contract={c as any} projects={projects} />
                            <DeleteContractButton
                              contractId={c.id}
                              contractNo={c.contractNo}
                              disabled={c.variationOrders.length > 0 || (Boolean(c.bankGuarantees) && (c.bankGuarantees?.length ?? 0) > 0)}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: VARIATION ORDERS & EOT REGISTER */}
      {/* ========================================================================= */}
      {activeTab === "variations" && (
        <div className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h4 className="font-bold text-amber-900 dark:text-amber-200">
                FIDIC Red Book Clause 13 (Variations and Adjustments) Schedule
              </h4>
              <p className="text-amber-700 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                Variations may be initiated by the Engineer prior to Taking-Over Certificate issuance by issuing an instruction or requesting a proposal under Clause 13.1. All approved variation orders extend both the contract financial ceiling and grant official Extension of Time (EOT) days to avert liquidated damages.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                  Approved Variation Orders Register ({allFilteredVOs.length})
                </h3>
                <p className="text-xs text-gray-500">
                  Total Financial Delta:{" "}
                  <strong className="text-emerald-600">
                    +{totalVODelta.toLocaleString()} ETB
                  </strong>{" "}
                  • Cumulative EOT:{" "}
                  <strong className="text-blue-600">+{totalEotDays} Days</strong>
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">VO # & Title</th>
                    <th className="py-3 px-4 text-left font-bold">Contract & Project</th>
                    <th className="py-3 px-4 text-right font-bold">Amount (ETB)</th>
                    <th className="py-3 px-4 text-center font-bold">EOT (Days)</th>
                    <th className="py-3 px-4 text-left font-bold">Approved By</th>
                    <th className="py-3 px-4 text-left font-bold">FIDIC Justification</th>
                    <th className="py-3 px-4 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {allFilteredVOs.map((vo) => (
                    <tr
                      key={vo.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900 mr-1.5">
                          {vo.voNumber}
                        </span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {vo.title}
                        </span>
                        <p className="text-[11px] text-gray-500 mt-0.5">{vo.description}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-blue-600 block">
                          {vo.contractNo}
                        </span>
                        <span className="text-gray-500 text-[11px] block">
                          [{vo.projectCode}] {vo.projectName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                        +{Number(vo.amount).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ETB
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">
                        +{vo.eotDays} d
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                        {vo.approvedBy}
                      </td>
                      <td className="py-3 px-4 text-gray-500 text-[11px] max-w-xs">
                        {vo.justification || "Clause 13.1 Technical Modification"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <DeleteVOButton
                          voId={vo.id}
                          voNumber={vo.voNumber}
                          contractId={vo.contractId}
                        />
                      </td>
                    </tr>
                  ))}

                  {allFilteredVOs.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-400 italic">
                        No variation orders on record for current filter selection.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: BANK GUARANTEES, BONDS & CPO TRACKING                             */}
      {/* ========================================================================= */}
      {activeTab === "guarantees" && (
        <div className="space-y-5">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/40 dark:to-indigo-950/30 p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-purple-600 text-white rounded-xl shadow-xs">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-purple-950 dark:text-purple-100">
                    Commercial Bank Guarantees & CPO Securities Ledger
                  </h4>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/80 text-purple-800 dark:text-purple-200 font-bold border border-purple-200 dark:border-purple-800">
                    MODEL BG-01
                  </span>
                </div>
                <p className="text-xs text-purple-800 dark:text-purple-300/90 mt-0.5 max-w-3xl leading-relaxed">
                  Monitors unconditional bank guarantees across recognized Ethiopian commercial banks for Advance Payment Guarantees (PPPA Art. 160), Performance Bonds (FIDIC Clause 4.2), and Retention Money Bonds (FIDIC Clause 14.9). Features progressive IPC amortization and 60-day expiry alerting.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsIssueModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Issue Bank Guarantee</span>
            </button>
          </div>

          {/* 4 Contextual Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Active Guarantees in Force */}
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                  Guarantees In Force
                </p>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 font-mono">
                  {(totalActiveGuaranteesAmount / 1e6).toFixed(1)}M{" "}
                  <span className="text-xs font-normal text-gray-400">ETB</span>
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {guaranteeList.filter((g) => g.status === "ACTIVE" || g.status === "EXTENDED").length} active commercial guarantees
                </p>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-950/50 text-purple-600 rounded-xl">
                <Landmark className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 2: Advance Payment Guarantees */}
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Advance Payment (APG)
                </p>
                <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
                  {(totalAPGAmount / 1e6).toFixed(1)}M{" "}
                  <span className="text-xs font-normal text-gray-400">ETB</span>
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {(totalAPGAmortized / 1e6).toFixed(1)}M recovered via IPCs (
                  {totalAPGAmount > 0 ? ((totalAPGAmortized / totalAPGAmount) * 100).toFixed(0) : 0}%)
                </p>
              </div>
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 3: Performance Bonds (PB 10%) */}
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Performance Bonds (PB)
                </p>
                <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1 font-mono">
                  {(totalPBAmount / 1e6).toFixed(1)}M{" "}
                  <span className="text-xs font-normal text-gray-400">ETB</span>
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  10% execution bonds under FIDIC 4.2
                </p>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 4: Expiry Radar Alert */}
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                  Expiry Radar (&le; 60 Days)
                </p>
                <h3 className={`text-2xl font-black mt-1 font-mono ${expiringGuaranteesCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-gray-900 dark:text-white"}`}>
                  {expiringGuaranteesCount} <span className="text-xs font-normal text-gray-400">Securities</span>
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {expiringGuaranteesCount > 0 ? "Action required: submit bank rider" : "All guarantees in valid tenor"}
                </p>
              </div>
              <div className={`p-3 rounded-xl ${expiringGuaranteesCount > 0 ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-300"}`}>
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={guaranteeSearchQuery}
                onChange={(e) => setGuaranteeSearchQuery(e.target.value)}
                placeholder="Search by guarantee #, bank, beneficiary, CPO..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-purple-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Type Filter */}
              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">Type:</span>
                <select
                  value={guaranteeFilterType}
                  onChange={(e) => setGuaranteeFilterType(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                >
                  <option value="ALL">All Guarantee Types</option>
                  <option value="ADVANCE_PAYMENT">Advance Payment (APG)</option>
                  <option value="PERFORMANCE_BOND">Performance Bond (PB)</option>
                  <option value="RETENTION_MONEY">Retention Money (RMG)</option>
                  <option value="BID_BOND">Bid Security (CPO)</option>
                  <option value="MAINTENANCE_BOND">Maintenance Bond</option>
                </select>
              </div>

              {/* Bank Filter */}
              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">Bank:</span>
                <select
                  value={guaranteeFilterBank}
                  onChange={(e) => setGuaranteeFilterBank(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium max-w-[160px] truncate"
                >
                  <option value="ALL">All Banks</option>
                  {issuingBanks.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1">
                <span className="text-gray-400 text-[11px] font-semibold">Status:</span>
                <select
                  value={guaranteeFilterStatus}
                  onChange={(e) => setGuaranteeFilterStatus(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="EXTENDED">Extended</option>
                  <option value="AMORTIZED">Amortized</option>
                  <option value="RELEASED">Released</option>
                </select>
              </div>
            </div>
          </div>

          {/* Master Guarantees Ledger Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                  Active Commercial Securities Schedule ({filteredGuarantees.length})
                </h3>
                <p className="text-xs text-gray-500">
                  Showing unconditional bank demand guarantees and CPOs verified with banking institutions
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 text-left font-bold">Guarantee # & Type</th>
                    <th className="py-3 px-3.5 text-left font-bold">Issuing Bank & Branch</th>
                    <th className="py-3 px-3.5 text-left font-bold">Beneficiary & Contract</th>
                    <th className="py-3 px-3.5 text-right font-bold">Face Value (ETB)</th>
                    <th className="py-3 px-3.5 text-right font-bold">Amortized / Recovered</th>
                    <th className="py-3 px-3.5 text-right font-bold">Net Exposure</th>
                    <th className="py-3 px-3.5 text-center font-bold">Expiry & Tenor</th>
                    <th className="py-3 px-3.5 text-center font-bold">Status</th>
                    <th className="py-3 px-3.5 text-center font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredGuarantees.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-gray-400 italic">
                        No bank guarantees found matching the active filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredGuarantees.map((g) => {
                      const face = Number(g.amount);
                      const rec = Number(g.amortizedAmount);
                      const bal = Math.max(0, face - rec);
                      const recPct = face > 0 ? (rec / face) * 100 : 0;
                      const exp = new Date(g.expiryDate);
                      const daysLeft = Math.ceil((exp.getTime() - new Date().getTime()) / (1000 * 3600 * 24));
                      const isExp = daysLeft < 0;
                      const isNear = daysLeft >= 0 && daysLeft <= 60;

                      return (
                        <tr
                          key={g.id}
                          className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* Ref & Type */}
                          <td className="py-3 px-3.5">
                            <button
                              onClick={() => {
                                setSelectedGuaranteeForDoc(g);
                                setIsDocModalOpen(true);
                              }}
                              className="font-mono font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 text-left"
                            >
                              <span>{g.guaranteeNo}</span>
                            </button>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                {g.guaranteeType === "ADVANCE_PAYMENT"
                                  ? "APG"
                                  : g.guaranteeType === "PERFORMANCE_BOND"
                                  ? "PB"
                                  : g.guaranteeType === "RETENTION_MONEY"
                                  ? "RMG"
                                  : g.guaranteeType === "BID_BOND"
                                  ? "BID CPO"
                                  : "MB"}
                              </span>
                              {g.cpoNumber && (
                                <span className="text-[10px] font-mono text-gray-400 truncate max-w-[120px]">
                                  {g.cpoNumber}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Bank & Branch */}
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                              <Landmark className="w-3 h-3 text-gray-400 shrink-0" />
                              <span>{g.issuingBank}</span>
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                              {g.bankBranch || "Main Branch"}
                            </div>
                          </td>

                          {/* Beneficiary & Contract */}
                          <td className="py-3 px-3.5">
                            <div className="font-medium text-gray-900 dark:text-white">
                              {g.beneficiary}
                            </div>
                            <div className="text-[10px] text-blue-600 dark:text-blue-400 font-mono mt-0.5">
                              {g.contractNo || "CON-2023-001"}
                            </div>
                          </td>

                          {/* Face Value */}
                          <td className="py-3 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {face.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>

                          {/* Amortized */}
                          <td className="py-3 px-3.5 text-right">
                            <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              {rec.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                            </div>
                            {face > 0 && rec > 0 && (
                              <div className="text-[9px] text-gray-400 mt-0.5">
                                {recPct.toFixed(0)}% recovered
                              </div>
                            )}
                          </td>

                          {/* Net Exposure */}
                          <td className="py-3 px-3.5 text-right font-mono font-bold text-purple-700 dark:text-purple-300">
                            {bal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>

                          {/* Expiry & Tenor */}
                          <td className="py-3 px-3.5 text-center">
                            <div className="font-mono text-gray-800 dark:text-gray-200">
                              {exp.toISOString().slice(0, 10)}
                            </div>
                            <div className="mt-0.5">
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                                  isExp
                                    ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                    : isNear
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                }`}
                              >
                                {isExp ? "Expired" : `${daysLeft}d left`}
                              </span>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3 px-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                g.status === "ACTIVE"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : g.status === "EXTENDED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                  : g.status === "AMORTIZED"
                                  ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                                  : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                              }`}
                            >
                              {g.status}
                            </span>
                          </td>

                          {/* Action Buttons */}
                          <td className="py-3 px-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedGuaranteeForDoc(g);
                                  setIsDocModalOpen(true);
                                }}
                                className="px-2 py-1 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 text-[10px] font-bold transition-colors"
                                title="Open Model BG-01 Certificate"
                              >
                                BG-01
                              </button>

                              {g.status !== "RELEASED" && g.status !== "AMORTIZED" && bal > 0 && (
                                <button
                                  onClick={() => setSelectedGuaranteeForAmortize(g)}
                                  className="px-1.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-[10px] font-semibold transition-colors"
                                  title="Record IPC recovery"
                                >
                                  Amortize
                                </button>
                              )}

                              {g.status !== "RELEASED" && (
                                <button
                                  onClick={() => setSelectedGuaranteeForExtend(g)}
                                  className="px-1.5 py-1 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 text-[10px] font-semibold transition-colors"
                                  title="Extend validity with bank letter"
                                >
                                  Extend
                                </button>
                              )}

                              {g.status !== "RELEASED" && (
                                <button
                                  onClick={() => setSelectedGuaranteeForRelease(g)}
                                  className="px-1.5 py-1 rounded bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-slate-700 hover:bg-gray-200 text-[10px] font-semibold transition-colors"
                                  title="Discharge and release"
                                >
                                  Release
                                </button>
                              )}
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
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: FIDIC & PPPA GOVERNANCE */}
      {/* ========================================================================= */}
      {activeTab === "governance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <FileCheck className="w-5 h-5 text-blue-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  FIDIC Red Book Conditions of Contract Governance
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>Clause 4.2 (Performance Security):</strong> Contractor shall deliver Performance Security within 28 days after receiving the Letter of Acceptance, typically 10% of Accepted Contract Amount.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>Clause 13.3 (Variation Procedure):</strong> Written proposal breakdown of work, program impact, and evaluation using Bill of Quantities rates or star-rates.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>Clause 14.9 (Payment of Retention Money):</strong> First half certified when Taking-Over Certificate issued; second half certified after Defect Notification Period expires.
                  </span>
                </li>
              </ul>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  PPPA Directive No. 433/2021 Commercial Mandates
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Advance Payment Mobilization (Art. 160):</strong> Up to 30% advance for Grade 1 civil contractors backed by an unconditional, irrevocable bank guarantee from recognized Ethiopian commercial banks.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Price Adjustment & Escalation (Art. 162):</strong> Applicable on major input price volatility (cement, rebar, bitumen, fuel) following NBE official foreign exchange and CSA consumer price indices.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Tax Withholding (MoREV):</strong> 3% withholding on local payments and 15% VAT documentation compliance.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BANK GUARANTEE MODALS                                                    */}
      {/* ========================================================================= */}
      <BankGuaranteeModal
        guarantee={selectedGuaranteeForDoc}
        isOpen={isDocModalOpen}
        onClose={() => {
          setIsDocModalOpen(false);
          setSelectedGuaranteeForDoc(null);
        }}
        allGuarantees={filteredGuarantees}
        onSelectGuarantee={setSelectedGuaranteeForDoc}
      />

      <IssueGuaranteeModal
        contracts={contracts.map((c) => ({
          id: c.id,
          contractNo: c.contractNo,
          title: c.title,
          clientName: c.clientName,
        }))}
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
      />

      <AmortizeGuaranteeModal
        guarantee={selectedGuaranteeForAmortize}
        isOpen={!!selectedGuaranteeForAmortize}
        onClose={() => setSelectedGuaranteeForAmortize(null)}
      />

      <ExtendGuaranteeModal
        guarantee={selectedGuaranteeForExtend}
        isOpen={!!selectedGuaranteeForExtend}
        onClose={() => setSelectedGuaranteeForExtend(null)}
      />

      <ReleaseGuaranteeModal
        guarantee={selectedGuaranteeForRelease}
        isOpen={!!selectedGuaranteeForRelease}
        onClose={() => setSelectedGuaranteeForRelease(null)}
      />
    </div>
  );
}
