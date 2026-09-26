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
} from "lucide-react";
import {
  NewContractModal,
  RecordVariationOrderModal,
  EditContractModal,
  ContractStatusButton,
  DeleteVOButton,
} from "./ContractModals";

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
}: ContractsClientViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedClient, setSelectedClient] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [activeTab, setActiveTab] = useState<
    "contracts" | "variations" | "guarantees" | "governance"
  >("contracts");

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
    link.setAttribute("download", `TNT_COMMERCIAL_CONTRACTS_${today}.csv`);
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
            TNT Construction & Trading • Prime Contracts, Variation Orders (FIDIC 13), Advance Payment Guarantees & Retention Reserves
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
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
                    <div className="flex items-center gap-2">
                      <RecordVariationOrderModal
                        contractId={c.id}
                        contractNo={c.contractNo}
                        currentContractSum={c.effectiveValue}
                      />
                      <EditContractModal contract={c as any} projects={projects} />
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
                            <RecordVariationOrderModal
                              contractId={c.id}
                              contractNo={c.contractNo}
                              currentContractSum={c.effectiveValue}
                            />
                            <EditContractModal contract={c as any} projects={projects} />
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
      {/* TAB 3: GUARANTEES, BONDS & CPO TRACKING */}
      {/* ========================================================================= */}
      {activeTab === "guarantees" && (
        <div className="space-y-4">
          <div className="bg-purple-50 dark:bg-purple-950/40 p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h4 className="font-bold text-purple-900 dark:text-purple-200">
                Commercial Banking Securities & Guarantees Ledger
              </h4>
              <p className="text-purple-700 dark:text-purple-300/90 mt-0.5 leading-relaxed">
                Tracks unconditional bank guarantees for Advance Payments (up to 30% per PPPA Article 160), Performance Bonds (10% under FIDIC Clause 4.2), and statutory 5% Retention Money guarantees (FIDIC Clause 14.9).
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800">
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                Commercial Guarantees & Securities Schedule
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">Contract # & Client</th>
                    <th className="py-3 px-4 text-right font-bold">Advance Payment</th>
                    <th className="py-3 px-4 text-left font-bold">Advance CPO Guarantee</th>
                    <th className="py-3 px-4 text-left font-bold">Performance Bond Ref</th>
                    <th className="py-3 px-4 text-right font-bold">5% Retention Held</th>
                    <th className="py-3 px-4 text-center font-bold">Security Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredContracts.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-blue-600 mr-2">
                          {c.contractNo}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {c.clientName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-purple-600">
                        {c.advancePayment
                          ? Number(c.advancePayment).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            }) + " ETB"
                          : "-"}
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-700 dark:text-gray-300">
                        {c.advancePaymentCpo || "Secured (Bank Letter)"}
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-700 dark:text-gray-300">
                        {c.performanceBondNo || "PB-10-PERCENT-ERA"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                        {c.retentionAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ETB
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                          Active & Secured
                        </span>
                      </td>
                    </tr>
                  ))}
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
                    <strong>Tax Withholding (MoREV):</strong> 2% withholding on local payments and 15% VAT documentation compliance.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
