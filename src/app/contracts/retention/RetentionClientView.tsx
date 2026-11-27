"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Lock,
  Unlock,
  ShieldCheck,
  Building2,
  DollarSign,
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
  Calendar,
  Clock,
  ArrowRight,
  ShieldAlert,
  Eye,
  Trash2,
  Award,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewRetentionAccountModal,
  RecordWithholdingModal,
  IssueRetentionReleaseModal,
  RegisterBankGuaranteeModal,
  OfficialRetentionReleasePrintModal,
  ViewRetentionAccountModal,
  DeleteRetentionAccountModal,
  DeleteRetentionCertificateModal,
  DeleteRetentionGuaranteeModal,
  RETENTION_RELEASE_TYPES,
} from "./RetentionModals";

export function RetentionClientView({
  accounts,
  certificates,
  guarantees,
  projects,
  subcontractors,
}: {
  accounts: any[];
  certificates: any[];
  guarantees: any[];
  projects: any[];
  subcontractors: any[];
}) {
  const [activeTab, setActiveTab] = useState<
    "accounts" | "certificates" | "guarantees" | "dlp"
  >("accounts");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals
  const [isNewAccountOpen, setIsNewAccountOpen] = useState(false);
  const [isWithholdOpen, setIsWithholdOpen] = useState(false);
  const [isReleaseOpen, setIsReleaseOpen] = useState(false);
  const [isRegisterBGOpen, setIsRegisterBGOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  // View & Delete modals state
  const [accountToView, setAccountToView] = useState<any>(null);
  const [accountToDelete, setAccountToDelete] = useState<any>(null);
  const [certToDelete, setCertToDelete] = useState<any>(null);
  const [guaranteeToDelete, setGuaranteeToDelete] = useState<any>(null);

  // Selected records
  const [selectedAccount, setSelectedAccount] = useState<any>(accounts[0] || null);
  const [selectedCertificate, setSelectedCertificate] = useState<any>(null);

  // Aggregate KPIs
  const totalWithheldSum = accounts.reduce(
    (acc, a) => acc + Number(a.totalWithheld),
    0
  );
  const totalReleasedSum = accounts.reduce(
    (acc, a) => acc + Number(a.totalReleased),
    0
  );
  const currentEscrowSum = accounts.reduce(
    (acc, a) => acc + Number(a.currentBalance),
    0
  );
  const totalBGSecuredSum = guarantees.reduce(
    (acc, g) => acc + (g.status === "ACTIVE" ? Number(g.guaranteeAmount) : 0),
    0
  );

  // Filtered Accounts
  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.accountNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.subContractor?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.project?.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesProject = projectFilter === "ALL" || acc.projectId === projectFilter;
    const matchesStatus = statusFilter === "ALL" || acc.status === statusFilter;
    return matchesSearch && matchesProject && matchesStatus;
  });

  // Export CSV
  function exportCSV() {
    const headers = [
      "Account No",
      "Subcontractor",
      "Project Site",
      "Subcontract Sum (ETB)",
      "Ceiling (5%)",
      "Total Withheld",
      "Total Released",
      "Escrow Balance",
      "BG Secured",
      "DLP Status",
      "Account Status",
    ];
    const rows = filteredAccounts.map((a) => [
      a.accountNo,
      `"${a.subContractor?.name}"`,
      `"${a.project?.name}"`,
      a.subcontractSum,
      a.retentionCeiling,
      a.totalWithheld,
      a.totalReleased,
      a.currentBalance,
      a.bankGuaranteeSecured,
      a.dlpStatus,
      a.status,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Subcontractor_Retention_Ledger_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE COMMAND BANNER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-800 text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                FIDIC Red Book Clause 14.9
              </span>
              <span className="text-xs text-slate-400">
                Commercial Contracts & Warranty Escrow
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Subcontractor Retention Money & Bank Guarantee Hub
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              የንዑስ ኮንትራክተሮች የማቆያ ገንዘብ እና የባንክ ዋስትና አስተዳደር — 5% progressive IPC withholdings, Defects Liability Period (DLP) warranty escrow, Tranche 1 Taking-Over (TOC) & Tranche 2 Final Acceptance (DLC) releases, and Bank Guarantee replacement bonds.
            </p>
          </div>

          {/* Quick Action Dispatcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/contracts/retention/reports/of-065"
              className="px-4 py-2.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-lg transition flex items-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Official OF-065 Dossier
            </Link>
            <button
              onClick={() => setIsNewAccountOpen(true)}
              className="px-4 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Open Retention Account
            </button>
            <button
              onClick={() => {
                setSelectedAccount(accounts[0] || null);
                setIsReleaseOpen(true);
              }}
              className="px-4 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow transition flex items-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              Issue Release (OF-054)
            </button>
            <button
              onClick={() => setIsRegisterBGOpen(true)}
              className="px-3.5 py-2.5 text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white rounded-xl transition flex items-center gap-2"
            >
              <Landmark className="w-4 h-4" />
              Register Bank Bond
            </button>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Total Withheld (IPCs)</span>
              <Lock className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white">
              {totalWithheldSum.toLocaleString()}{" "}
              <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Across {accounts.length} Active Subcontract Agreements
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Released to Subcontractors</span>
              <Unlock className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-400">
              {totalReleasedSum.toLocaleString()}{" "}
              <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Tranche 1 TOC & BG Substitutions
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Active Escrow Holding</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-400">
              {currentEscrowSum.toLocaleString()}{" "}
              <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Held in Bank Guarantee / DLP Escrow
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Secured Bank Guarantees</span>
              <Landmark className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-purple-400">
              {totalBGSecuredSum.toLocaleString()}{" "}
              <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <p className="text-[11px] text-purple-300 mt-1">
              {guarantees.length} Commercial Bank Bonds on File
            </p>
          </div>
        </div>
      </div>

      {/* 2. OPERATIONAL DESKS TABS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tab Headers */}
        <div className="border-b border-slate-200 bg-slate-50/50 p-2 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab("accounts")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "accounts"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Lock className="w-4 h-4 text-blue-600" />
            Retention Escrow Accounts
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700">
              {accounts.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("certificates")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "certificates"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="w-4 h-4 text-emerald-600" />
            Release Certificates (OF-054)
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700">
              {certificates.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("guarantees")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "guarantees"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Landmark className="w-4 h-4 text-purple-600" />
            Bank Guarantees & Bonds
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700">
              {guarantees.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("dlp")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "dlp"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Calendar className="w-4 h-4 text-amber-600" />
            FIDIC Clause 14.9 & DLP Warranty Radar
          </button>
        </div>

        {/* TAB 1: RETENTION ESCROW ACCOUNTS */}
        {activeTab === "accounts" && (
          <div className="p-6 space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search account, subcontractor..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 font-medium"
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
                  className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="ALL">All Escrow Statuses</option>
                  <option value="HOLDING">HOLDING (Active Deductions)</option>
                  <option value="TRANCHE_1_RELEASED">TRANCHE 1 RELEASED</option>
                  <option value="BG_SUBSTITUTED">BG SUBSTITUTED</option>
                  <option value="FULLY_RELEASED">FULLY RELEASED</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={exportCSV}
                  className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Accounts Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="p-3">Account No</th>
                    <th className="p-3">Subcontractor</th>
                    <th className="p-3">Project Site</th>
                    <th className="p-3 text-right">Subcontract Sum</th>
                    <th className="p-3 text-right">Ceiling (5%)</th>
                    <th className="p-3 text-right">Withheld (ETB)</th>
                    <th className="p-3 text-right">Released (ETB)</th>
                    <th className="p-3 text-right">Escrow Balance</th>
                    <th className="p-3 text-center">DLP Status</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-slate-400 italic">
                        No retention escrow accounts match the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((acc) => {
                      const balance = Number(acc.currentBalance);
                      const ceiling = Number(acc.retentionCeiling);
                      return (
                        <tr key={acc.id} className="hover:bg-slate-50/80 transition">
                          <td className="p-3 font-mono font-bold text-slate-900">
                            {acc.accountNo}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900">
                              {acc.subContractor?.name}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {acc.subContractor?.trade}
                            </div>
                          </td>
                          <td className="p-3 font-medium text-slate-800">
                            {acc.project?.name}
                          </td>
                          <td className="p-3 text-right font-mono font-semibold text-slate-900">
                            {Number(acc.subcontractSum).toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">
                            {ceiling.toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono font-semibold text-slate-900">
                            {Number(acc.totalWithheld).toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-700">
                            {Number(acc.totalReleased).toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono font-black text-amber-900">
                            {balance.toLocaleString()} ETB
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                acc.dlpStatus === "DLP_IN_PROGRESS"
                                  ? "bg-blue-100 text-blue-800"
                                  : acc.dlpStatus === "DLP_EXPIRED_CLEARED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {acc.dlpStatus === "DLP_IN_PROGRESS"
                                ? "DLP ACTIVE"
                                : acc.dlpStatus === "DLP_EXPIRED_CLEARED"
                                ? "DLP CLEARED"
                                : "ACTIVE WORKS"}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                acc.status === "FULLY_RELEASED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : acc.status === "BG_SUBSTITUTED"
                                  ? "bg-purple-100 text-purple-800"
                                  : acc.status === "TRANCHE_1_RELEASED"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {acc.status}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => setAccountToView(acc)}
                                title="View Account Dossier"
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedAccount(acc);
                                  setIsWithholdOpen(true);
                                }}
                                title="Add IPC Retention Deduction"
                                className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded font-bold text-[10px]"
                              >
                                + Deduct
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedAccount(acc);
                                  setIsReleaseOpen(true);
                                }}
                                title="Issue Release Certificate"
                                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]"
                              >
                                Release
                              </button>
                              <button
                                onClick={() => setAccountToDelete(acc)}
                                title="Delete Retention Account"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
        )}

        {/* TAB 2: RELEASE CERTIFICATES */}
        {activeTab === "certificates" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Retention Money Release Certificates (Form OF-054)
                </h3>
                <p className="text-xs text-slate-500">
                  Approved commercial release certificates under FIDIC Clause 14.9, linking to Head Office Payment Vouchers (PV-01).
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedAccount(accounts[0] || null);
                  setIsReleaseOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Issue Release Certificate
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="p-3">Release Cert Ref</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Subcontractor</th>
                    <th className="p-3">Release Category</th>
                    <th className="p-3 text-right">Amount (ETB)</th>
                    <th className="p-3">Completion Ref</th>
                    <th className="p-3">Linked PV-01</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {certificates.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400 italic">
                        No retention release certificates registered yet.
                      </td>
                    </tr>
                  ) : (
                    certificates.map((cert) => {
                      const typeMeta =
                        RETENTION_RELEASE_TYPES[cert.releaseType] ||
                        RETENTION_RELEASE_TYPES.TRANCHE_1_TOC;
                      return (
                        <tr key={cert.id} className="hover:bg-slate-50/80 transition">
                          <td className="p-3 font-mono font-bold text-slate-900">
                            {cert.releaseCertNo}
                          </td>
                          <td className="p-3 text-slate-500">
                            {formatDeterministicDate(cert.releaseDate)}
                          </td>
                          <td className="p-3 font-bold text-slate-900">
                            {cert.retentionAccount?.subContractor?.name}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeMeta.color}`}
                            >
                              {typeMeta.label}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono font-black text-emerald-800 whitespace-nowrap">
                            {Number(cert.amountReleased).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}{" "}
                            ETB
                          </td>
                          <td className="p-3 font-mono text-slate-600">
                            {cert.completionCertRef || "N/A"}
                          </td>
                          <td className="p-3 font-mono">
                            {cert.linkedPaymentVoucherNo ? (
                              <span className="font-bold text-blue-700">
                                {cert.linkedPaymentVoucherNo}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Direct Cash</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              {cert.status}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedCertificate(cert);
                                  setIsPrintOpen(true);
                                }}
                                title="Print OF-054 Certificate"
                                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1 transition"
                              >
                                <Printer className="w-3 h-3 text-amber-600" />
                                OF-054
                              </button>
                              <button
                                onClick={() => setCertToDelete(cert)}
                                title="Delete Release Certificate"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
        )}

        {/* TAB 3: BANK GUARANTEES & BONDS */}
        {activeTab === "guarantees" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Retention Replacement Bank Guarantee Bonds (CPO / BG)
                </h3>
                <p className="text-xs text-slate-500">
                  Commercial bank security instruments deposited in lieu of cash retention deductions.
                </p>
              </div>
              <button
                onClick={() => setIsRegisterBGOpen(true)}
                className="px-3.5 py-2 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Register Bank Guarantee
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="p-3">Guarantee Bond No</th>
                    <th className="p-3">Subcontractor</th>
                    <th className="p-3">Issuing Bank & Branch</th>
                    <th className="p-3 text-right">Secured Amount (ETB)</th>
                    <th className="p-3">Issue Date</th>
                    <th className="p-3">Expiry Date</th>
                    <th className="p-3 text-center">Grace (Days)</th>
                    <th className="p-3">Safe Custody Location</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {guarantees.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400 italic">
                        No retention bank guarantee bonds registered.
                      </td>
                    </tr>
                  ) : (
                    guarantees.map((bg) => (
                      <tr key={bg.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-mono font-bold text-slate-900">
                          {bg.guaranteeNo}
                        </td>
                        <td className="p-3 font-bold text-slate-900">
                          {bg.retentionAccount?.subContractor?.name}
                        </td>
                        <td className="p-3 text-slate-800">
                          <div>{bg.issuingBank}</div>
                          <div className="text-[10px] text-slate-500">{bg.branchName}</div>
                        </td>
                        <td className="p-3 text-right font-mono font-black text-purple-900 whitespace-nowrap">
                          {Number(bg.guaranteeAmount).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </td>
                        <td className="p-3 font-mono text-slate-600">
                          {formatDeterministicDate(bg.issueDate)}
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-800">
                          {formatDeterministicDate(bg.expiryDate)}
                        </td>
                        <td className="p-3 text-center font-mono">{bg.claimPeriodDays}</td>
                        <td className="p-3 text-slate-600 text-[11px]">
                          {bg.physicalCopyLocation}
                        </td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {bg.status}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => setGuaranteeToDelete(bg)}
                            title="Delete Bank Guarantee"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: FIDIC CLAUSE 14.9 & DLP WARRANTY TIMELINE */}
        {activeTab === "dlp" && (
          <div className="p-6 space-y-6">
            <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                FIDIC Red Book Clause 14.9 (Payment of Retention Money) Legal & Operational Framework
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                Under Clause 14.9 of the FIDIC Conditions of Contract for Construction (Red Book) and Ethiopian Public Procurement & Property Administration (PPPA) standard directives, the Employer holds 5% of all certified gross payments until substantial completion. The retention money is released in two equal halves:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1 text-xs">
                  <span className="font-bold text-blue-950 uppercase block">
                    1. First Half (50% Release upon TOC):
                  </span>
                  <p className="text-blue-800 text-[11px] leading-relaxed">
                    When the Taking-Over Certificate (TOC) has been issued for the Works, the Contractor certifies the first half of the Retention Money to be paid to the Subcontractor.
                  </p>
                </div>
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1 text-xs">
                  <span className="font-bold text-emerald-950 uppercase block">
                    2. Second Half (50% Final Release upon DLC):
                  </span>
                  <p className="text-emerald-800 text-[11px] leading-relaxed">
                    Promptly after the latest of the expiry dates of the Defects Notification Periods (typically 12 months / 365 days), the outstanding balance of Retention Money is released upon issuance of the Defects Liability Certificate.
                  </p>
                </div>
              </div>
            </div>

            {/* Active DLP Accounts Radar */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-sm">
                Active Defects Liability Periods (DLP Tracking Radar)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {accounts.map((acc) => {
                  const hasDLP = acc.dlpStartDate && acc.dlpEndDate;
                  return (
                    <div
                      key={acc.id}
                      className="p-4 border border-slate-200 rounded-xl bg-white shadow-sm space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-mono font-bold text-slate-900">
                            {acc.accountNo}
                          </div>
                          <div className="font-bold text-slate-800 text-sm">
                            {acc.subContractor?.name}
                          </div>
                          <div className="text-[11px] text-slate-500">{acc.project?.name}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          {acc.dlpStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                            DLP Commencement
                          </span>
                          <span className="font-bold text-slate-800">
                            {acc.dlpStartDate ? formatDeterministicDate(acc.dlpStartDate) : "TOC Pending"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                            DLP Warranty Expiry
                          </span>
                          <span className="font-bold text-slate-800">
                            {acc.dlpEndDate ? formatDeterministicDate(acc.dlpEndDate) : "12 Mos from TOC"}
                          </span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-100">
                        <span className="text-slate-600">Escrow Held for Final Tranche 2:</span>
                        <span className="font-mono font-black text-amber-900">
                          {Number(acc.currentBalance).toLocaleString()} ETB
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      <NewRetentionAccountModal
        isOpen={isNewAccountOpen}
        onClose={() => setIsNewAccountOpen(false)}
        projects={projects}
        subcontractors={subcontractors}
      />

      <RecordWithholdingModal
        isOpen={isWithholdOpen}
        onClose={() => setIsWithholdOpen(false)}
        account={selectedAccount}
      />

      <IssueRetentionReleaseModal
        isOpen={isReleaseOpen}
        onClose={() => setIsReleaseOpen(false)}
        account={selectedAccount}
      />

      <RegisterBankGuaranteeModal
        isOpen={isRegisterBGOpen}
        onClose={() => setIsRegisterBGOpen(false)}
        accounts={accounts}
      />

      <OfficialRetentionReleasePrintModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        certificate={selectedCertificate}
      />

      <ViewRetentionAccountModal
        isOpen={!!accountToView}
        onClose={() => setAccountToView(null)}
        account={accountToView}
      />

      <DeleteRetentionAccountModal
        isOpen={!!accountToDelete}
        onClose={() => setAccountToDelete(null)}
        account={accountToDelete}
      />

      <DeleteRetentionCertificateModal
        isOpen={!!certToDelete}
        onClose={() => setCertToDelete(null)}
        certificate={certToDelete}
      />

      <DeleteRetentionGuaranteeModal
        isOpen={!!guaranteeToDelete}
        onClose={() => setGuaranteeToDelete(null)}
        guarantee={guaranteeToDelete}
      />
    </div>
  );
}
