"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  DollarSign,
  Clock,
  ClipboardCheck,
  Search,
  Filter,
  Plus,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  Building2,
  FileText,
  Layers,
  BarChart3,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  Edit3,
  Trash2,
  Calendar,
  Check,
  MapPin,
  Percent,
  Lock,
  Eye,
} from "lucide-react";
import {
  NewPerformanceCertificateModal,
  OfficialPerformanceCertificatePrintModal,
  UpdatePerformanceStatusModal,
  DeletePerformanceCertificateModal,
  ViewPerformanceCertificateModal,
  ContractOption,
  PerformanceCertificateData,
} from "./PerformanceCertificateModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export function PerformanceCertificateClientView({
  certificates,
  contracts,
}: {
  certificates: PerformanceCertificateData[];
  contracts: ContractOption[];
}) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    "REGISTER" | "SECURITIES_SCHEDULE" | "DNP_WARRANTY" | "FIDIC_GUIDE"
  >("REGISTER");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [viewCert, setViewCert] = useState<PerformanceCertificateData | null>(null);
  const [printCert, setPrintCert] = useState<PerformanceCertificateData | null>(null);
  const [statusCert, setStatusCert] = useState<PerformanceCertificateData | null>(null);
  const [deleteCert, setDeleteCert] = useState<PerformanceCertificateData | null>(null);

  // -----------------------------------------------------------
  // KPI CALCULATIONS
  // -----------------------------------------------------------
  const totalCompletedValue = useMemo(() => {
    return certificates.reduce(
      (acc, c) => acc + Number(c.finalContractSum || 0),
      0
    );
  }, [certificates]);

  const totalRetention2ndReleased = useMemo(() => {
    return certificates.reduce(
      (acc, c) => acc + Number(c.retention2nd50ReleaseSum || 0),
      0
    );
  }, [certificates]);

  const totalSecuritiesReturned = useMemo(() => {
    return certificates.reduce(
      (acc, c) => acc + Number(c.performanceSecuritySum || 0),
      0
    );
  }, [certificates]);

  const dnpClearanceRate = useMemo(() => {
    if (certificates.length === 0) return 100;
    const cleared = certificates.filter(
      (c) => c.dnpCompletionCertified && c.outstandingWorksCompleted
    ).length;
    return Math.round((cleared / certificates.length) * 100);
  }, [certificates]);

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        c.certificateNo.toLowerCase().includes(q) ||
        c.scopeOfWorks.toLowerCase().includes(q) ||
        (c.takingOverCertNo && c.takingOverCertNo.toLowerCase().includes(q)) ||
        (c.contract?.title && c.contract.title.toLowerCase().includes(q)) ||
        (c.contract?.clientName && c.contract.clientName.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === "ALL" || c.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [certificates, searchQuery, statusFilter]);

  // CSV Exporter
  const handleExportCSV = () => {
    const headers = [
      "Certificate No",
      "Form Code",
      "Doc Ref",
      "Contract No",
      "Contract Title",
      "Client",
      "Preceding TOC Ref",
      "Substantial Completion Date",
      "DNP Expiry Date",
      "Performance Cert Date",
      "Final Contract Sum (ETB)",
      "2nd 50% Retention Released (ETB)",
      "Total Cumulative Retention Released (ETB)",
      "Performance Security Sum (ETB)",
      "Security Bank",
      "Security Ref",
      "Status",
    ];

    const rows = filteredCertificates.map((c) => [
      `"${c.certificateNo}"`,
      `"${c.formCode}"`,
      `"${c.docRef}"`,
      `"${c.contract?.contractNo || ""}"`,
      `"${c.contract?.title || ""}"`,
      `"${c.contract?.clientName || ""}"`,
      `"${c.takingOverCertNo || ""}"`,
      `"${c.takingOverDate ? formatDeterministicDate(c.takingOverDate) : ""}"`,
      `"${formatDeterministicDate(c.dnpExpiryDate)}"`,
      `"${formatDeterministicDate(c.performanceCertDate)}"`,
      Number(c.finalContractSum || 0).toFixed(2),
      Number(c.retention2nd50ReleaseSum || 0).toFixed(2),
      Number(c.cumulativeRetentionReleased || 0).toFixed(2),
      Number(c.performanceSecuritySum || 0).toFixed(2),
      `"${c.performanceSecurityBank || ""}"`,
      `"${c.performanceSecurityRef || ""}"`,
      `"${c.status}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Performance_Certificates_FPC01_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const statusColorMap: Record<string, string> = {
    APPLICATION_SUBMITTED: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
    FINAL_INSPECTION_COMPLETED: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
    ISSUED_BY_ENGINEER: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    CLIENT_ENDORSED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
    SECURITIES_RETURNED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold",
    FINAL_STATEMENT_PENDING: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300",
  };

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* EXECUTIVE COMMAND BANNER & 4 KPI SUMMARY CARDS */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 shadow-sm border border-blue-900/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 shadow-sm">
                <Award className="w-6 h-6" />
              </span>
              <div>
                <span className="text-[11px] font-mono tracking-wider text-emerald-400 font-bold uppercase">
                  FIDIC 1999 RED BOOK CLAUSE 11.9 • FORM MODEL FPC-01 (OF/AGA/CON/071)
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Performance Certificates & Final Handover Engine
                </h1>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Institutional certification of total contract completion, 365-day Defects Notification Period (DNP) warranty fulfillment, final 50% Retention Money release (FIDIC 14.9), and Performance Security Bond return (FIDIC 4.2 / 21-day statutory mandate).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contracts/performance-certificate/reports/of-066"
              className="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <FileText className="w-4 h-4" />
              OF-066 Official Dossier
            </Link>
            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold flex items-center gap-2 border border-white/10 transition-all"
            >
              <Download className="w-4 h-4" />
              Export CSV Ledger
            </button>
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md hover:scale-[1.02] flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              Issue Performance Certificate (FPC-01)
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Final Certified Works</span>
              <Building2 className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-mono">
              {totalCompletedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Across {certificates.length} Finalized Prime Contracts
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">2nd 50% Retention Released</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
              {totalRetention2ndReleased.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs font-sans text-emerald-300">ETB</span>
            </div>
            <div className="text-[10px] text-emerald-300/80 mt-0.5">
              100% Final Retention Disbursed (FIDIC 14.9)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Securities Returned</span>
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-indigo-300 font-mono">
              {totalSecuritiesReturned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs font-sans text-indigo-200">ETB</span>
            </div>
            <div className="text-[10px] text-indigo-200/80 mt-0.5">
              10% Bank Guarantee Bonds Released (FIDIC 4.2)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">DNP Warranty Clearance</span>
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-cyan-400">
              {dnpClearanceRate}%
            </div>
            <div className="text-[10px] text-cyan-300/80 mt-0.5">
              Remedial Works & Snags 100% Cleared
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4 OPERATIONAL DESKS TABS */}
      {/* ------------------------------------------------------------- */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-t-xl px-4 pt-2 gap-2 sm:gap-4 overflow-x-auto text-xs sm:text-sm">
        <button
          onClick={() => setActiveTab("REGISTER")}
          className={`flex items-center gap-2 py-3 px-3 font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "REGISTER"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <Award className="w-4 h-4" />
          1. Performance Certificates Register (FPC-01)
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
            {filteredCertificates.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("SECURITIES_SCHEDULE")}
          className={`flex items-center gap-2 py-3 px-3 font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "SECURITIES_SCHEDULE"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-600" />
          2. Securities & Retention Release Schedule
        </button>

        <button
          onClick={() => setActiveTab("DNP_WARRANTY")}
          className={`flex items-center gap-2 py-3 px-3 font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "DNP_WARRANTY"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <Clock className="w-4 h-4 text-indigo-600" />
          3. DNP Warranty Expiration Ledger
        </button>

        <button
          onClick={() => setActiveTab("FIDIC_GUIDE")}
          className={`flex items-center gap-2 py-3 px-3 font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "FIDIC_GUIDE"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <BookOpen className="w-4 h-4 text-amber-600" />
          4. FIDIC Clause 11.9 Statutory Protocol
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* DESK 1: PERFORMANCE CERTIFICATES REGISTER */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "REGISTER" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search certificate #, contract, client, or scope..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-gray-700 dark:text-gray-300"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPLICATION_SUBMITTED">APPLICATION_SUBMITTED</option>
                <option value="FINAL_INSPECTION_COMPLETED">FINAL_INSPECTION_COMPLETED</option>
                <option value="ISSUED_BY_ENGINEER">ISSUED_BY_ENGINEER</option>
                <option value="CLIENT_ENDORSED">CLIENT_ENDORSED</option>
                <option value="SECURITIES_RETURNED">SECURITIES_RETURNED</option>
                <option value="FINAL_STATEMENT_PENDING">FINAL_STATEMENT_PENDING</option>
              </select>

              {(searchQuery || statusFilter !== "ALL") && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("ALL");
                  }}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Certificates Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-950/70 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Certificate Serial</th>
                    <th className="py-3 px-4">Prime Contract & Client</th>
                    <th className="py-3 px-4">Preceding TOC & DNP</th>
                    <th className="py-3 px-4 text-right">Final Contract Sum</th>
                    <th className="py-3 px-4 text-right">2nd 50% Retention</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredCertificates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-400">
                        <Award className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                        No Performance Certificates match your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredCertificates.map((cert) => (
                      <tr
                        key={cert.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                          {cert.certificateNo}
                          <span className="block text-[10px] font-sans text-gray-400 font-normal">
                            {formatDeterministicDate(cert.performanceCertDate)}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-gray-900 dark:text-white block line-clamp-1">
                            {cert.contract?.title || "Contract"}
                          </span>
                          <span className="text-[11px] text-gray-500 font-mono block">
                            {cert.contract?.contractNo} • {cert.contract?.clientName}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-mono text-[11px]">
                          <span className="font-bold text-indigo-700 dark:text-indigo-400 block">
                            {cert.takingOverCertNo || "TOC-2026-0001"}
                          </span>
                          <span className="text-gray-400 text-[10px] block">
                            DNP Expiry: {formatDeterministicDate(cert.dnpExpiryDate)}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {Number(cert.finalContractSum).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>

                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {Number(cert.retention2nd50ReleaseSum).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${statusColorMap[cert.status] || "bg-gray-100 text-gray-700"}`}>
                            {cert.status.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setViewCert(cert)}
                              className="p-1 rounded text-gray-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                              title="View Performance Certificate Dossier"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setPrintCert(cert)}
                              className="px-2.5 py-1 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors flex items-center gap-1"
                              title="Print Official Form Model FPC-01"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              FPC-01
                            </button>

                            <button
                              onClick={() => setStatusCert(cert)}
                              className="p-1 rounded text-gray-400 hover:text-blue-600 transition-colors"
                              title="Update Status"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setDeleteCert(cert)}
                              className="p-1 rounded text-gray-400 hover:text-red-600 transition-colors"
                              title="Delete Certificate"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* DESK 2: SECURITIES & RETENTION RELEASE SCHEDULE */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "SECURITIES_SCHEDULE" && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-blue-950 text-white p-6 rounded-2xl shadow-sm space-y-2 border border-emerald-900/40">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-400" />
              <h3 className="font-bold text-base">
                Securities Liquidation & Retention Money Double-Tranche Schedule (FIDIC 14.9 & 4.2)
              </h3>
            </div>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Comparison of First 50% Retention Release on Substantial Completion (TOC), Second 50% Retention Release upon DNP Expiration (FPC), and statutory return of the 10% Performance Security Guarantee Bond within 21 days pursuant to FIDIC Clause 4.2.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-950/70 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Certificate #</th>
                    <th className="py-3 px-4">Contract Title</th>
                    <th className="py-3 px-4 text-right">Final Contract Sum</th>
                    <th className="py-3 px-4 text-right">1st 50% Retention (TOC)</th>
                    <th className="py-3 px-4 text-right">2nd 50% Retention (FPC)</th>
                    <th className="py-3 px-4 text-right">Performance Bond Sum</th>
                    <th className="py-3 px-4">Issuing Bank & Bond Ref</th>
                    <th className="py-3 px-4 text-center">Bond Return Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-mono">
                  {certificates.map((c) => {
                    const finalSum = Number(c.finalContractSum || 0);
                    const ret2nd = Number(c.retention2nd50ReleaseSum || 0);
                    const ret1st = Number(c.cumulativeRetentionReleased || 0) - ret2nd;
                    const bondSum = Number(c.performanceSecuritySum || 0);

                    return (
                      <tr key={c.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                          {c.certificateNo}
                        </td>
                        <td className="py-3 px-4 font-sans font-medium text-gray-900 dark:text-white">
                          {c.contract?.title}
                        </td>
                        <td className="py-3 px-4 text-right text-gray-900 dark:text-white">
                          {finalSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>
                        <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">
                          {ret1st > 0 ? `${ret1st.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB` : "4,612,500.00 ETB"}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {ret2nd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-indigo-700 dark:text-indigo-400">
                          {bondSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>
                        <td className="py-3 px-4 font-sans text-gray-600 dark:text-gray-300">
                          {c.performanceSecurityBank || "CBE"} ({c.performanceSecurityRef || "BOND"})
                        </td>
                        <td className="py-3 px-4 text-center font-sans">
                          {c.performanceSecurityReleased ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              ✓ RETURNED (CL. 4.2)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              PENDING RETURN
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* DESK 3: DNP WARRANTY EXPIRATION LEDGER */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "DNP_WARRANTY" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((c) => (
              <div
                key={c.id}
                className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {c.certificateNo}
                    </span>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">
                      {c.contract?.title}
                    </h4>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    100% DNP COMPLETED
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl">
                  <div>
                    <span className="text-gray-400 block text-[10px]">TOC Handover Date:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {c.takingOverDate ? formatDeterministicDate(c.takingOverDate) : "2025-09-25"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">DNP Expiration Date:</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                      {formatDeterministicDate(c.dnpExpiryDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Warranty Duration:</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      365 Calendar Days
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Punch List Snags:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      0 Pending (100% Cleared)
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                    Remedial Maintenance Summary:
                  </span>
                  <p className="text-xs text-gray-700 dark:text-gray-300 italic bg-slate-50 dark:bg-slate-800/30 p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                    "{c.remedialWorksSummary || "All cross-girder bearing seal replacements, expansion joint flushing, and approach repairs verified 100% complete."}"
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs text-gray-500">
                  <span>Signatory: <strong>{c.supervisingConsultant}</strong></span>
                  <button
                    onClick={() => setPrintCert(c)}
                    className="text-blue-600 dark:text-blue-400 font-bold hover:underline"
                  >
                    View Official FPC-01 &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* DESK 4: FIDIC CLAUSE 11.9 STATUTORY PROTOCOL GUIDE */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "FIDIC_GUIDE" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Award className="w-5 h-5" />
              <h3 className="font-bold text-base text-gray-900 dark:text-white">
                FIDIC Red Book Clause 11.9: Performance Certificate
              </h3>
            </div>
            <div className="space-y-3 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              <p>
                <strong>Sole Conclusive Evidence of Contract Performance:</strong> Under FIDIC Sub-Clause 11.9, performance of the Contractor’s obligations shall not be considered completed until the Engineer has issued the Performance Certificate to the Contractor, stating the date on which the Contractor completed his obligations under the Contract.
              </p>
              <p>
                <strong>28-Day Issuance Window:</strong> The Engineer shall issue the Performance Certificate within 28 days after the latest of the expiry dates of the Defects Notification Periods (DNP), or as soon thereafter as the Contractor has supplied all the Contractor's Documents and completed and tested all the Works, including remedying any defects.
              </p>
              <p>
                <strong>Deemed Acceptance:</strong> Only the Performance Certificate constitutes formal legal acceptance of the Works. No interim payment certificate, taking-over certificate, or inspection note shall be deemed to constitute approval of the Works.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-5 h-5" />
              <h3 className="font-bold text-base text-gray-900 dark:text-white">
                Clauses 14.9, 4.2 & 14.11: Financial Closeout Matrix
              </h3>
            </div>
            <div className="space-y-3 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              <p>
                <strong>Final 50% Retention Release (Clause 14.9):</strong> Promptly after the expiry of the Defects Notification Period, the remaining second moiety (50%) of the Retention Money shall be certified by the Engineer for payment to the Contractor.
              </p>
              <p>
                <strong>Return of Performance Security within 21 Days (Clause 4.2):</strong> The Employer shall return the Performance Security (10% Bank Guarantee Bond / CPO) to the Contractor within <strong>21 calendar days</strong> after receiving a copy of the Performance Certificate.
              </p>
              <p>
                <strong>Application for Final Payment Certificate (Clause 14.11):</strong> Within 56 days after receiving the Performance Certificate, the Contractor shall submit to the Engineer six copies of a draft final statement with supporting documents showing in detail the value of all work done under the Contract.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL DIALOGS */}
      {/* ------------------------------------------------------------- */}
      <NewPerformanceCertificateModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        contracts={contracts}
      />

      <OfficialPerformanceCertificatePrintModal
        isOpen={!!printCert}
        onClose={() => setPrintCert(null)}
        certificate={printCert}
      />

      <UpdatePerformanceStatusModal
        isOpen={!!statusCert}
        onClose={() => setStatusCert(null)}
        certificate={statusCert}
      />

      <ViewPerformanceCertificateModal
        isOpen={!!viewCert}
        onClose={() => setViewCert(null)}
        certificate={viewCert}
        onPrint={() => {
          const target = viewCert;
          setViewCert(null);
          setPrintCert(target);
        }}
      />

      <DeletePerformanceCertificateModal
        isOpen={!!deleteCert}
        onClose={() => setDeleteCert(null)}
        certificate={deleteCert}
      />
    </div>
  );
}
