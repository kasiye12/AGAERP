"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DollarSign,
  TrendingDown,
  ShieldCheck,
  Building2,
  Printer,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  Landmark,
  FileText,
  FileSpreadsheet,
  Calendar,
  Clock,
  ArrowRight,
  ShieldAlert,
  Percent,
  Layers,
  Eye,
  Trash2,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewAdvanceAccountModal,
  RecordRecoveryModal,
  RegisterAdvanceGuaranteeModal,
  OfficialAdvanceRecoveryPrintModal,
  ViewAdvanceAccountModal,
  DeleteAdvanceAccountModal,
  DeleteAmortizationRecoveryModal,
  DeleteAdvanceGuaranteeModal,
  ADVANCE_STATUS_META,
} from "./AdvanceModals";

export function AdvanceClientView({
  accounts,
  recoveries,
  guarantees,
  projects,
  subcontractors,
}: {
  accounts: any[];
  recoveries: any[];
  guarantees: any[];
  projects: any[];
  subcontractors: any[];
}) {
  const [activeTab, setActiveTab] = useState<
    "accounts" | "recoveries" | "guarantees" | "radar"
  >("accounts");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals
  const [isNewAccountOpen, setIsNewAccountOpen] = useState(false);
  const [isRecordRecoveryOpen, setIsRecordRecoveryOpen] = useState(false);
  const [isRegisterBGOpen, setIsRegisterBGOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  // View & Delete modals state
  const [accountToView, setAccountToView] = useState<any>(null);
  const [accountToDelete, setAccountToDelete] = useState<any>(null);
  const [recoveryToDelete, setRecoveryToDelete] = useState<any>(null);
  const [guaranteeToDelete, setGuaranteeToDelete] = useState<any>(null);

  // Selected records
  const [selectedRecovery, setSelectedRecovery] = useState<any>(recoveries[0] || null);

  // Aggregate KPIs
  const totalDisbursedSum = accounts.reduce(
    (acc, a) => acc + Number(a.totalAdvanceDisbursed),
    0
  );
  const totalAmortizedSum = accounts.reduce(
    (acc, a) => acc + Number(a.cumulativeAmortized),
    0
  );
  const totalUnamortizedSum = accounts.reduce(
    (acc, a) => acc + Number(a.unamortizedBalance),
    0
  );
  const activeBGBondsSum = guarantees.reduce(
    (acc, g) => acc + (g.status !== "DISCHARGED" && g.status !== "EXPIRED" ? Number(g.currentGuaranteeAmount) : 0),
    0
  );
  const overallAmortizationPercent =
    totalDisbursedSum > 0 ? (totalAmortizedSum / totalDisbursedSum) * 100 : 0;

  // Filtered Accounts
  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.advanceAccountNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.subContractor?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.project?.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesProject = projectFilter === "ALL" || acc.projectId === projectFilter;
    const matchesStatus = statusFilter === "ALL" || acc.status === statusFilter;
    return matchesSearch && matchesProject && matchesStatus;
  });

  // Export CSV
  function exportCSV() {
    const headers = [
      "Advance Account No",
      "Subcontractor",
      "Project Site",
      "Agreement Ref",
      "Subcontract Sum (ETB)",
      "Advance Rate (%)",
      "Total Disbursed (ETB)",
      "Cumulative Amortized (ETB)",
      "Unamortized Balance (ETB)",
      "Amortization %",
      "Status",
    ];
    const rows = filteredAccounts.map((a) => {
      const pct =
        Number(a.totalAdvanceDisbursed) > 0
          ? ((Number(a.cumulativeAmortized) / Number(a.totalAdvanceDisbursed)) * 100).toFixed(1)
          : "0.0";
      return [
        a.advanceAccountNo,
        `"${a.subContractor?.name}"`,
        `"${a.project?.name}"`,
        a.contractAgreementRef || "N/A",
        a.subcontractSum,
        a.advanceRate,
        a.totalAdvanceDisbursed,
        a.cumulativeAmortized,
        a.unamortizedBalance,
        `${pct}%`,
        a.status,
      ];
    });
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Subcontractor_Advance_Amortization_Ledger_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE COMMAND BANNER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-800 text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                FIDIC Red Book Clause 14.2
              </span>
              <span className="text-xs text-slate-400">
                Mobilization Advance & APG Guarantee Reductions
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Subcontractor Advance Payment Recovery & Amortization Engine
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              የንዑስ ኮንትራክተሮች የቅድመ ክፍያ ማካካሻ እና የዋስትና ቦንድ አስተዳደር — 20% mobilization advance payments, commercial bank guarantee bonds (APG / CPO), progressive Interim Payment Certificate (IPC) amortization recoupment deductions, and bank guarantee reduction certificates.
            </p>
          </div>

          {/* Quick Action Dispatcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/contracts/advance/reports/of-038"
              className="px-3 py-2.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-md transition flex items-center gap-1.5"
              title="Official Form OF/AGA/CON/038 - Advance Payment & Recovery Dossier"
            >
              <FileSpreadsheet className="w-4 h-4 text-white" />
              OF-038 Advance Dossier
            </Link>
            <Link
              href="/contracts/guarantees/reports/of-012"
              className="px-3 py-2.5 text-xs font-bold bg-purple-700/80 hover:bg-purple-600 text-white rounded-xl shadow transition flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-purple-300" />
              OF-012 APG Dossier
            </Link>
            <button
              onClick={() => setIsNewAccountOpen(true)}
              className="px-4 py-2.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-lg transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Open Advance Account
            </button>
            <button
              onClick={() => setIsRecordRecoveryOpen(true)}
              className="px-4 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow transition flex items-center gap-2"
            >
              <TrendingDown className="w-4 h-4" />
              Certify Recovery Deduction
            </button>
            <button
              onClick={() => setIsRegisterBGOpen(true)}
              className="px-4 py-2.5 text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white rounded-xl shadow transition flex items-center gap-2"
            >
              <Landmark className="w-4 h-4" />
              Register APG Bond
            </button>
            <button
              onClick={exportCSV}
              className="px-3 py-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
          </div>
        </div>

        {/* 2. 4 EXECUTIVE KPI SUMMARY CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Total Advance Disbursed</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white">
              {totalDisbursedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>20% Mobilization ceiling across {accounts.length} active accounts</span>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Cumulative Amortized</span>
              <TrendingDown className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-400">
              {totalAmortizedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-emerald-300 mt-1 flex items-center gap-1 font-semibold">
              <span>{overallAmortizationPercent.toFixed(1)}% of total portfolio liquidated</span>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Active Unamortized</span>
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-400">
              {totalUnamortizedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>Progressively recouping via upcoming IPCs</span>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Active APG Bank Bonds</span>
              <ShieldCheck className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-purple-400">
              {activeBGBondsSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>100% secured against CBE, Awash & Dashen bonds</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DESK NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 bg-white px-4 pt-2 rounded-2xl shadow-sm gap-2">
        <button
          onClick={() => setActiveTab("accounts")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "accounts"
              ? "border-amber-600 text-amber-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          Advance Accounts & Amortization ({accounts.length})
        </button>
        <button
          onClick={() => setActiveTab("recoveries")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "recoveries"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          Recovery Deductions Log ({recoveries.length})
        </button>
        <button
          onClick={() => setActiveTab("guarantees")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "guarantees"
              ? "border-purple-600 text-purple-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Landmark className="w-4 h-4" />
          Advance Guarantees & Bonds ({guarantees.length})
        </button>
        <button
          onClick={() => setActiveTab("radar")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "radar"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers className="w-4 h-4" />
          FIDIC Clause 14.2 & Recovery Schedule Radar
        </button>
      </div>

      {/* 4. TAB 1: ADVANCE ACCOUNTS REGISTER */}
      {activeTab === "accounts" && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by account no, subcontractor, or project site..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 text-xs"
                />
              </div>
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 bg-white text-xs font-medium text-slate-700"
              >
                <option value="ALL">All Project Sites</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 bg-white text-xs font-medium text-slate-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE_DISBURSED">Active Disbursed (0% Amortized)</option>
                <option value="AMORTIZING">Amortizing (In Progress)</option>
                <option value="FULLY_RECOVERED">100% Fully Recovered</option>
              </select>
            </div>
          </div>

          {/* Accounts Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Account & Subcontractor</th>
                    <th className="p-3.5">Project Site & Agreement</th>
                    <th className="p-3.5 text-right">Subcontract Sum</th>
                    <th className="p-3.5 text-right">Advance Disbursed</th>
                    <th className="p-3.5 text-right">Cumulative Recovered</th>
                    <th className="p-3.5 text-right">Unamortized Balance</th>
                    <th className="p-3.5 text-center">Amortization Progress</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccounts.map((account) => {
                    const statusMeta =
                      ADVANCE_STATUS_META[account.status] || ADVANCE_STATUS_META.AMORTIZING;
                    const disbursed = Number(account.totalAdvanceDisbursed);
                    const recovered = Number(account.cumulativeAmortized);
                    const unamortized = Number(account.unamortizedBalance);
                    const pct = disbursed > 0 ? Math.min(100, (recovered / disbursed) * 100) : 0;
                    const activeBg = account.bankGuarantees?.find((g: any) => g.status !== "DISCHARGED");

                    return (
                      <tr key={account.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5">
                          <div className="font-mono font-bold text-slate-900">{account.advanceAccountNo}</div>
                          <div className="font-bold text-slate-800 text-xs">{account.subContractor?.name}</div>
                          <div className="text-[10px] text-slate-500">{account.subContractor?.trade}</div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-semibold text-slate-900">{account.project?.name}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {account.contractAgreementRef || "SCA Agreement"}
                          </div>
                          {activeBg && (
                            <div className="text-[10px] text-purple-700 font-mono mt-0.5">
                              🛡️ Bond: {activeBg.guaranteeNo} ({activeBg.issuingBank})
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 text-right font-mono font-semibold text-slate-700">
                          {Number(account.subcontractSum).toLocaleString()} ETB
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="font-mono font-bold text-slate-900">
                            {disbursed.toLocaleString()} ETB
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {Number(account.advanceRate).toFixed(1)}% Rate
                          </div>
                        </td>
                        <td className="p-3.5 text-right font-mono font-bold text-emerald-700">
                          {recovered.toLocaleString()} ETB
                        </td>
                        <td className="p-3.5 text-right font-mono font-black text-amber-900">
                          {unamortized.toLocaleString()} ETB
                        </td>
                        <td className="p-3.5 text-center min-w-[140px]">
                          <div className="flex items-center justify-between text-[11px] font-mono font-bold mb-1">
                            <span className={pct >= 100 ? "text-emerald-700" : "text-amber-700"}>
                              {pct.toFixed(1)}%
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {recovered > 0 ? `${(disbursed - recovered).toLocaleString()} ETB rem.` : "0%"}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                pct >= 100 ? "bg-emerald-500" : "bg-amber-500"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusMeta.color}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setAccountToView(account)}
                              title="View Advance Account Dossier"
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {unamortized > 0 && (
                              <button
                                onClick={() => setIsRecordRecoveryOpen(true)}
                                className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition"
                              >
                                Deduct IPC
                              </button>
                            )}
                            <button
                              onClick={() => setIsRegisterBGOpen(true)}
                              className="px-2 py-1 text-[11px] font-semibold text-purple-700 hover:bg-purple-50 rounded-lg transition"
                            >
                              Bond +
                            </button>
                            <button
                              onClick={() => setAccountToDelete(account)}
                              title="Delete Advance Account"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredAccounts.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500 text-xs">
                        No advance accounts match your search filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. TAB 2: RECOVERY DEDUCTIONS LOG */}
      {activeTab === "recoveries" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-xs">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Official IPC Advance Amortization Deductions Log (Form OF-055)
                </h3>
                <p className="text-xs text-slate-500">
                  Certified recoupment history with bank guarantee reduction certificates.
                </p>
              </div>
              <button
                onClick={() => setIsRecordRecoveryOpen(true)}
                className="px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow transition flex items-center gap-1.5"
              >
                <TrendingDown className="w-4 h-4" />
                Record New Recovery
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Recovery Ref & Date</th>
                    <th className="p-3.5">Subcontractor & Project</th>
                    <th className="p-3.5">Interim Cert (IPC #)</th>
                    <th className="p-3.5 text-right">Gross IPC Value</th>
                    <th className="p-3.5 text-center">Rate</th>
                    <th className="p-3.5 text-right">Recovery Deducted</th>
                    <th className="p-3.5 text-right">Prior vs Remaining</th>
                    <th className="p-3.5">Bank Reduction Ref</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recoveries.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5">
                        <div className="font-mono font-bold text-amber-900">{rec.recoveryRef}</div>
                        <div className="text-[10px] text-slate-500">
                          {formatDeterministicDate(rec.recoveryDate)}
                        </div>
                        <div className="text-[9px] font-mono text-slate-400">OF/AGA/CON/055</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{rec.advanceAccount?.subContractor?.name}</div>
                        <div className="text-[11px] text-slate-500">{rec.advanceAccount?.project?.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {rec.advanceAccount?.advanceAccountNo}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-mono font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {rec.ipcReference}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono font-semibold text-slate-800">
                        {Number(rec.ipcGrossCertified).toLocaleString()} ETB
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold text-slate-700">
                        {Number(rec.amortizationRateApplied).toFixed(1)}%
                      </td>
                      <td className="p-3.5 text-right font-mono font-black text-sm text-emerald-800">
                        {Number(rec.recoveryAmount).toLocaleString()} ETB
                      </td>
                      <td className="p-3.5 text-right font-mono text-[11px]">
                        <span className="text-slate-500 line-through">
                          {Number(rec.balanceBefore).toLocaleString()}
                        </span>
                        <span className="text-slate-400 mx-1">→</span>
                        <span className="font-bold text-amber-900">
                          {Number(rec.balanceAfter).toLocaleString()} ETB
                        </span>
                      </td>
                      <td className="p-3.5">
                        {rec.guaranteeReductionRef ? (
                          <span className="font-mono text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                            {rec.guaranteeReductionRef}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[10px]">None</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedRecovery(rec);
                              setIsPrintOpen(true);
                            }}
                            className="px-3 py-1.5 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg shadow-sm transition flex items-center gap-1.5"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print OF-055
                          </button>
                          <button
                            onClick={() => setRecoveryToDelete(rec)}
                            title="Delete Amortization Recovery"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {recoveries.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500 text-xs">
                        No amortization recoveries certified yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB 3: ADVANCE GUARANTEES & BONDS */}
      {activeTab === "guarantees" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {guarantees.map((bg) => {
              const initial = Number(bg.initialGuaranteeAmount);
              const current = Number(bg.currentGuaranteeAmount);
              const reduced = Number(bg.cumulativeReduction);
              const reductionPct = initial > 0 ? (reduced / initial) * 100 : 0;
              const isDischarged = bg.status === "DISCHARGED";

              return (
                <div
                  key={bg.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm space-y-4 transition ${
                    isDischarged ? "border-slate-200 opacity-75" : "border-purple-200 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-200">
                        <Landmark className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-mono font-bold text-slate-900 text-xs">{bg.guaranteeNo}</h4>
                        <p className="text-[11px] text-slate-500">{bg.issuingBank}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                          isDischarged
                            ? "bg-slate-100 text-slate-600 border-slate-200"
                            : bg.status === "REDUCED"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-purple-50 text-purple-700 border-purple-200"
                        }`}
                      >
                        {bg.status}
                      </span>
                      <button
                        onClick={() => setGuaranteeToDelete(bg)}
                        title="Delete Bank Guarantee"
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-bold text-slate-800">{bg.advanceAccount?.subContractor?.name}</div>
                    <div className="text-[11px] text-slate-500">{bg.advanceAccount?.project?.name}</div>
                    <div className="text-[10px] font-mono text-slate-400">
                      Account: {bg.advanceAccount?.advanceAccountNo}
                    </div>
                  </div>

                  {/* Financial Values Grid */}
                  <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl text-xs border border-slate-200">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase">Initial Face Value</span>
                      <span className="font-mono font-bold text-slate-800">{initial.toLocaleString()} ETB</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase">Current Bond Value</span>
                      <span
                        className={`font-mono font-black ${
                          isDischarged ? "text-slate-500" : "text-purple-800"
                        }`}
                      >
                        {current.toLocaleString()} ETB
                      </span>
                    </div>
                  </div>

                  {/* Progressive Reduction Progress Bar */}
                  <div>
                    <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-1">
                      <span>Progressive Bond Reduction</span>
                      <span>
                        {reduced.toLocaleString()} ETB ({reductionPct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                      <div
                        className="bg-purple-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${reductionPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-1 border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" /> Validity Expiry:
                      </span>
                      <span className="font-mono font-bold text-slate-800">
                        {formatDeterministicDate(bg.expiryDate)}
                      </span>
                    </div>
                    {bg.physicalCopyLocation && (
                      <div className="text-[10px] text-slate-400 truncate">
                        📍 {bg.physicalCopyLocation}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. TAB 4: FIDIC CLAUSE 14.2 & RECOVERY SCHEDULE RADAR */}
      {activeTab === "radar" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Regulatory Grounding Card 1 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    FIDIC Red Book (1999/2017) Clause 14.2 Standard
                  </h3>
                  <p className="text-xs text-slate-500">Advance Payment Disbursal & Amortization Rules</p>
                </div>
              </div>
              <ul className="text-xs text-slate-700 space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Unconditional Guarantee Prerequisite:</strong> No advance payment may be disbursed until the subcontractor submits an unconditional, irrevocable bank guarantee in the approved form (APG / CPO) equal to 100% of the advance payment sum.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Amortization Recoupment Rate:</strong> Amortization deductions shall be made at the contractual rate of 20.00% of the gross certified value of each subsequent Interim Payment Certificate (IPC).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Full Liquidation Before Completion:</strong> The advance payment must be completely amortized prior to the certification of 80% to 90% of the total contract value, or prior to Taking-Over.
                  </span>
                </li>
              </ul>
            </div>

            {/* Regulatory Grounding Card 2 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-200">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Commercial Bank Endorsements & Guarantee Reduction
                  </h3>
                  <p className="text-xs text-slate-500">
                    Proportional APG Discharge & Commercial Code Compliance
                  </p>
                </div>
              </div>
              <ul className="text-xs text-slate-700 space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Proportional Bond Reductions:</strong> Under FIDIC Clause 14.2 second paragraph, the guarantee value is progressively reduced by the cumulative amount amortized, as officially certified by Lead QS and Resident Engineer on Form OF-055.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Commercial Bank Lien Releases:</strong> Issuing banks (CBE, Awash, Dashen) accept the signed Form OF-055 certificate to release locked collateral and reduce bank guarantee commission fees for the subcontractor.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Final Discharge & Return:</strong> Once unamortized balance reaches zero, the original bond instrument is formally returned with an official discharge cover letter.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <NewAdvanceAccountModal
        isOpen={isNewAccountOpen}
        onClose={() => setIsNewAccountOpen(false)}
        projects={projects}
        subcontractors={subcontractors}
      />

      <RecordRecoveryModal
        isOpen={isRecordRecoveryOpen}
        onClose={() => setIsRecordRecoveryOpen(false)}
        accounts={accounts}
      />

      <RegisterAdvanceGuaranteeModal
        isOpen={isRegisterBGOpen}
        onClose={() => setIsRegisterBGOpen(false)}
        accounts={accounts}
      />

      {selectedRecovery && (
        <OfficialAdvanceRecoveryPrintModal
          isOpen={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          recovery={selectedRecovery}
        />
      )}

      <ViewAdvanceAccountModal
        isOpen={!!accountToView}
        onClose={() => setAccountToView(null)}
        account={accountToView}
      />

      <DeleteAdvanceAccountModal
        isOpen={!!accountToDelete}
        onClose={() => setAccountToDelete(null)}
        account={accountToDelete}
      />

      <DeleteAmortizationRecoveryModal
        isOpen={!!recoveryToDelete}
        onClose={() => setRecoveryToDelete(null)}
        recovery={recoveryToDelete}
      />

      <DeleteAdvanceGuaranteeModal
        isOpen={!!guaranteeToDelete}
        onClose={() => setGuaranteeToDelete(null)}
        guarantee={guaranteeToDelete}
      />
    </div>
  );
}
