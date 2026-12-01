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
  Scale,
  Receipt,
  ArrowRight,
  UserCheck,
  Coins,
  AlertCircle,
  Eye,
} from "lucide-react";
import {
  NewFinalPaymentModal,
  OfficialFinalPaymentPrintModal,
  UpdateFinalPaymentStatusModal,
  DeleteFinalPaymentModal,
  ViewFinalPaymentModal,
  ContractOption,
  FinalPaymentCertificateData,
} from "./FinalPaymentModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export function FinalPaymentClientView({
  certificates,
  contracts,
}: {
  certificates: FinalPaymentCertificateData[];
  contracts: ContractOption[];
}) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    "REGISTER" | "FINANCIAL_STATEMENT" | "DISCHARGE_SCHEDULE" | "FIDIC_GUIDE"
  >("REGISTER");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [viewCert, setViewCert] = useState<FinalPaymentCertificateData | null>(null);
  const [printCert, setPrintCert] = useState<FinalPaymentCertificateData | null>(null);
  const [statusCert, setStatusCert] = useState<FinalPaymentCertificateData | null>(null);
  const [deleteCert, setDeleteCert] = useState<FinalPaymentCertificateData | null>(null);

  // -----------------------------------------------------------
  // KPI CALCULATIONS
  // -----------------------------------------------------------
  const totalGrossCertified = useMemo(() => {
    return certificates.reduce(
      (acc, c) => acc + Number(c.finalGrossContractSum || 0),
      0
    );
  }, [certificates]);

  const totalPreviousIPCs = useMemo(() => {
    return certificates.reduce(
      (acc, c) => acc + Number(c.previousInterimPayments || 0),
      0
    );
  }, [certificates]);

  const totalNetBalanceDue = useMemo(() => {
    return certificates.reduce(
      (acc, c) => acc + Number(c.finalBalanceDue || 0),
      0
    );
  }, [certificates]);

  const dischargeExecutionRate = useMemo(() => {
    if (certificates.length === 0) return 100;
    const signedCount = certificates.filter((c) => c.dischargeSigned).length;
    return Math.round((signedCount / certificates.length) * 100);
  }, [certificates]);

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        c.certificateNo.toLowerCase().includes(q) ||
        c.contractScope.toLowerCase().includes(q) ||
        (c.statementRef && c.statementRef.toLowerCase().includes(q)) ||
        (c.contract?.contractNo && c.contract.contractNo.toLowerCase().includes(q)) ||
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
      "Draft Statement Ref",
      "Certification Date",
      "Original Contract Sum (ETB)",
      "Executed Works (ETB)",
      "Approved Variations (ETB)",
      "Price Escalation Pn (ETB)",
      "Claims Awarded (ETB)",
      "Final Gross Contract Sum (ETB)",
      "Total Retention Withheld (ETB)",
      "Retention Released At FPC (ETB)",
      "Net Retention in Final (ETB)",
      "Historical Interim Payments IPC (ETB)",
      "Advance Payment Recovered (ETB)",
      "Liquidated Damages Deduction (ETB)",
      "Final Net Balance Due (ETB)",
      "Payable To",
      "Discharge Signed",
      "Discharge Ref",
      "Status",
    ];

    const rows = filteredCertificates.map((c) => [
      `"${c.certificateNo}"`,
      `"${c.formCode}"`,
      `"${c.docRef}"`,
      `"${c.contract?.contractNo || ""}"`,
      `"${c.contract?.title || ""}"`,
      `"${c.contract?.clientName || ""}"`,
      `"${c.statementRef || ""}"`,
      `"${formatDeterministicDate(c.certificationDate)}"`,
      Number(c.originalContractSum || 0).toFixed(2),
      Number(c.executedWorksValuation || 0).toFixed(2),
      Number(c.approvedVariationsValuation || 0).toFixed(2),
      Number(c.priceAdjustmentValuation || 0).toFixed(2),
      Number(c.approvedClaimsValuation || 0).toFixed(2),
      Number(c.finalGrossContractSum || 0).toFixed(2),
      Number(c.totalRetentionWithheld || 0).toFixed(2),
      Number(c.retentionReleasedAtFPC || 0).toFixed(2),
      Number(c.netRetentionDueInFinal || 0).toFixed(2),
      Number(c.previousInterimPayments || 0).toFixed(2),
      Number(c.advancePaymentRecovered || 0).toFixed(2),
      Number(c.liquidatedDamagesDeduction || 0).toFixed(2),
      Number(c.finalBalanceDue || 0).toFixed(2),
      `"${c.balancePayableTo}"`,
      `"${c.dischargeSigned ? "YES" : "NO"}"`,
      `"${c.dischargeRef || ""}"`,
      `"${c.status}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Final_Payment_Certificates_FPC02_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const statusColorMap: Record<string, string> = {
    DRAFT_STATEMENT_SUBMITTED:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
    AUDIT_VERIFICATION:
      "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
    ENGINEER_CERTIFIED:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    DISCHARGE_EXECUTED:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
    SETTLED_AND_CLOSED:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold",
    DISPUTED: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  };

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* EXECUTIVE COMMAND BANNER & 4 KPI SUMMARY CARDS */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 shadow-sm border border-blue-900/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 shadow-sm">
                <Receipt className="w-6 h-6" />
              </span>
              <div>
                <span className="text-[11px] font-mono tracking-wider text-emerald-400 font-bold uppercase">
                  FIDIC 1999 CLAUSES 14.11, 14.12, 14.13 • FORM MODEL FPC-02 (OF/AGA/CON/072)
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Draft Final Statement & Final Payment Certificate Engine
                </h1>
                <p className="text-xs text-blue-300 font-medium">
                  የኮንትራት የመጨረሻ ሂሳብ እና የመጨረሻ የክፍያ ማረጋገጫ ሰነድ
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed mt-2">
              Statutory financial reconciliation closing out the contract lifecycle: complete works valuation, approved variations, price escalation multiplier \(P_n\), claims awards, historical IPC disbursements credit, 100% advance recovery, retention liquidation, and formal written discharge execution under FIDIC Clause 14.12.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contracts/final-payment/reports/of-072"
              className="px-4 py-2.5 bg-blue-600/80 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 border border-blue-400/30 transition-all"
            >
              <FileText className="w-4 h-4" />
              Official Dossier (OF-072)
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
              Issue Final Payment Certificate (FPC-02)
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Total Final Certified Gross
              </span>
              <Building2 className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-mono">
              {totalGrossCertified.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Across {certificates.length} Final Certified Contracts
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Historical IPC Disbursements
              </span>
              <Coins className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
              {totalPreviousIPCs.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-sans text-amber-300">ETB</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Interim Certificates 1 through N Credited
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Net Balance Payable Due
              </span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
              {totalNetBalanceDue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-sans text-emerald-300">ETB</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Net Statutory Liquidation Sum
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Discharge Execution Rate
              </span>
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-cyan-400 font-mono">
              {dischargeExecutionRate}%
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              FIDIC Cl. 14.12 Written Discharge Rate
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4 OPERATIONAL DESKS NAVIGATION BAR */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("REGISTER")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === "REGISTER"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Receipt className="w-4 h-4" />
          Final Payment Register (FPC-02)
          <span className="ml-1.5 px-2 py-0.5 text-[10px] rounded-full bg-white/20 text-white">
            {certificates.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("FINANCIAL_STATEMENT")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === "FINANCIAL_STATEMENT"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Scale className="w-4 h-4" />
          Draft Final Statement Ledger (Cl. 14.11)
        </button>

        <button
          onClick={() => setActiveTab("DISCHARGE_SCHEDULE")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === "DISCHARGE_SCHEDULE"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Statutory Written Discharge (Cl. 14.12)
        </button>

        <button
          onClick={() => setActiveTab("FIDIC_GUIDE")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === "FIDIC_GUIDE"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          FIDIC 14.11 - 14.13 Legal Framework
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: FINAL PAYMENT REGISTER (FPC-02) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "REGISTER" && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search certificate, contract, client..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="ALL">All Statuses ({certificates.length})</option>
                <option value="DRAFT_STATEMENT_SUBMITTED">Draft Statement Submitted</option>
                <option value="AUDIT_VERIFICATION">Audit Verification</option>
                <option value="ENGINEER_CERTIFIED">Engineer Certified</option>
                <option value="DISCHARGE_EXECUTED">Discharge Executed</option>
                <option value="SETTLED_AND_CLOSED">Settled & Closed</option>
                <option value="DISPUTED">Disputed</option>
              </select>
            </div>
          </div>

          {/* Master Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3.5">Certificate Ref</th>
                    <th className="px-4 py-3.5">Contract & Client</th>
                    <th className="px-4 py-3.5">Certification Date</th>
                    <th className="px-4 py-3.5 text-right">Final Gross Sum</th>
                    <th className="px-4 py-3.5 text-right">Interim Payments</th>
                    <th className="px-4 py-3.5 text-right">Net Balance Due</th>
                    <th className="px-4 py-3.5 text-center">Discharge (14.12)</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filteredCertificates.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                        <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No Final Payment Certificates match the specified criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredCertificates.map((cert) => (
                      <tr
                        key={cert.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-900 dark:text-white font-mono flex items-center gap-1.5">
                            <Receipt className="w-3.5 h-3.5 text-blue-500" />
                            {cert.certificateNo}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {cert.formCode} • {cert.docRef}
                          </div>
                          {cert.statementRef && (
                            <div className="text-[10px] text-indigo-500 dark:text-indigo-400">
                              Statement: {cert.statementRef}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 max-w-[240px]">
                          <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                            {cert.contract?.title || cert.contractScope}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {cert.contract?.clientName || "Prime Employer"}
                          </div>
                          <div className="text-[10px] text-blue-500 font-mono">
                            {cert.contract?.contractNo}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="text-slate-800 dark:text-slate-200">
                            {formatDeterministicDate(cert.certificationDate)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Sub: {formatDeterministicDate(cert.submissionDate)}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {Number(cert.finalGrossContractSum || 0).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                          )}{" "}
                          <span className="text-[10px] font-sans text-slate-400">ETB</span>
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono text-amber-600 dark:text-amber-400 whitespace-nowrap">
                          {Number(cert.previousInterimPayments || 0).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                          )}{" "}
                          <span className="text-[10px] font-sans text-slate-400">ETB</span>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                            {Number(cert.finalBalanceDue || 0).toLocaleString(
                              undefined,
                              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                            )}{" "}
                            <span className="text-[10px] font-sans text-slate-400">ETB</span>
                          </div>
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              cert.balancePayableTo === "CONTRACTOR"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                            }`}
                          >
                            To: {cert.balancePayableTo}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          {cert.dischargeSigned ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              <ShieldCheck className="w-3 h-3 text-indigo-500" />
                              Executed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              <Clock className="w-3 h-3 text-amber-500" />
                              Pending
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              statusColorMap[cert.status] ||
                              "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {cert.status.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setViewCert(cert)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                              title="View Final Payment Certificate Dossier (FPC-02)"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintCert(cert)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 transition-colors"
                              title="Print Official Sheet (FPC-02)"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setStatusCert(cert)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                              title="Update Status"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteCert(cert)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-300 dark:hover:bg-rose-900/50 transition-colors"
                              title="Delete Record"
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
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: DRAFT FINAL STATEMENT LEDGER (CLAUSE 14.11) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "FINANCIAL_STATEMENT" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                <Scale className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  FIDIC Clause 14.11 Draft Final Statement Breakdown Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  Comprehensive audit reconciliation showing the additive buildup of the Final Gross Contract Sum and all cumulative deductions.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Certificate / Contract</th>
                    <th className="px-4 py-3 text-right">Executed Works</th>
                    <th className="px-4 py-3 text-right">Variations (13.3)</th>
                    <th className="px-4 py-3 text-right">Price Escalation (13.8)</th>
                    <th className="px-4 py-3 text-right">Claims (20.1)</th>
                    <th className="px-4 py-3 text-right font-black text-blue-600 dark:text-blue-400">
                      Final Gross Sum
                    </th>
                    <th className="px-4 py-3 text-right text-amber-600">Previous IPCs</th>
                    <th className="px-4 py-3 text-right text-purple-600">Advance Recovery</th>
                    <th className="px-4 py-3 text-right font-black text-emerald-600">Net Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {certificates.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-sans">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {c.certificateNo}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {c.contract?.title || c.contractScope}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {Number(c.executedWorksValuation || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right text-blue-600 dark:text-blue-400">
                        +{Number(c.approvedVariationsValuation || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right text-indigo-600 dark:text-indigo-400">
                        +{Number(c.priceAdjustmentValuation || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">
                        +{Number(c.approvedClaimsValuation || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right font-black text-slate-900 dark:text-white bg-blue-50/40 dark:bg-blue-950/20">
                        {Number(c.finalGrossContractSum || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400">
                        -{Number(c.previousInterimPayments || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right text-purple-600 dark:text-purple-400">
                        -{Number(c.advancePaymentRecovered || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20">
                        {Number(c.finalBalanceDue || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: STATUTORY WRITTEN DISCHARGE SCHEDULE (CLAUSE 14.12) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "DISCHARGE_SCHEDULE" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  FIDIC Clause 14.12 Written Discharge Execution Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  Tracking Prime Contractor statutory discharge compliance: full and final satisfaction of all claims under or in connection with the Contract.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((c) => (
                <div
                  key={c.id}
                  className={`p-5 rounded-xl border transition-all ${
                    c.dischargeSigned
                      ? "bg-slate-50/50 dark:bg-slate-800/40 border-indigo-200 dark:border-indigo-900/50"
                      : "bg-amber-50/30 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                        {c.certificateNo}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {c.contract?.title || c.contractScope}
                      </h4>
                      <p className="text-xs text-slate-500">
                        Client: {c.contract?.clientName || "Prime Employer"}
                      </p>
                    </div>
                    {c.dischargeSigned ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300 flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                        Discharge Signed
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 flex items-center gap-1 shrink-0">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Pending Discharge
                      </span>
                    )}
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Discharge Reference:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {c.dischargeRef || "N/A (Pending Execution)"}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Execution Date:</span>
                      <span className="text-slate-900 dark:text-white">
                        {c.dischargeDate
                          ? formatDeterministicDate(c.dischargeDate)
                          : "Pending"}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Final Net Liquidation:</span>
                      <span className="font-mono font-bold text-emerald-600">
                        {Number(c.finalBalanceDue || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ETB
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Signatory:</span>
                      <span className="text-slate-900 dark:text-white">
                        {c.contractorRepresentative}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400">
                      Legal Condition: Effective only upon receipt of Final Balance
                    </span>
                    <button
                      onClick={() => setPrintCert(c)}
                      className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1"
                    >
                      View Sheet <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: FIDIC 14.11 - 14.13 LEGAL FRAMEWORK & PROTOCOL GUIDE */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "FIDIC_GUIDE" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
                <BookOpen className="w-6 h-6" />
              </span>
              <div>
                <span className="text-[11px] font-mono tracking-wider text-blue-600 dark:text-blue-400 font-bold uppercase">
                  CONTRACTUAL & STATUTORY WORKFLOW • FIDIC 1999 RED / PINK BOOK
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  FIDIC Clauses 14.11, 14.12 & 14.13 Final Payment Protocol
                </h3>
                <p className="text-xs text-slate-500">
                  የኮንትራት የመጨረሻ ክፍያ እና የሂሳብ ማጠቃለያ ህጋዊ የአሰራር ሰንሰለት
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Step 1 */}
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                    1
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    FIDIC Clause 14.11
                  </h4>
                </div>
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-2">
                  Application for Draft Final Statement (56 Days)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  Within 56 days after receiving the Performance Certificate (FIDIC 11.9), the Prime Contractor submits six copies of a draft final statement with supporting documents showing:
                </p>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                  <li>Value of all work done in accordance with the Contract.</li>
                  <li>Any further sums which the Contractor considers due.</li>
                  <li>Reconciliation of price adjustments & variation orders.</li>
                </ul>
              </div>

              {/* Step 2 */}
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                    2
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    FIDIC Clause 14.12
                  </h4>
                </div>
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-2">
                  Contractor Written Discharge (የመጨረሻ ይቅርታ)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  When submitting the Final Statement, the Contractor submits a written discharge confirming that the total of the Final Statement represents full and final settlement of all monies due:
                </p>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                  <li>Discharge takes effect only upon receipt of payment.</li>
                  <li>Performance security must be returned under Cl. 4.2.</li>
                  <li>Disputed claims preserved only if explicitly recorded.</li>
                </ul>
              </div>

              {/* Step 3 */}
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                    3
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    FIDIC Clause 14.13
                  </h4>
                </div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-2">
                  Issue of Final Payment Certificate (28 Days)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  Within 28 days after receiving the Final Statement and written discharge, the Supervising Engineer issues to the Employer the Final Payment Certificate stating:
                </p>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                  <li>The amount finally due to the Contractor or Employer.</li>
                  <li>Credit for all previous payments and sums entitled.</li>
                  <li>Employer pays within 56 days (FIDIC Clause 14.7).</li>
                </ul>
              </div>
            </div>

            {/* Statutory Seal & Ethiopian Audit Authority Note */}
            <div className="mt-6 p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  Ethiopian Public Procurement & Property Authority (PPA) / ERA Compliance Note:
                </span>
                <p>
                  Form Model FPC-02 (`OF/AGA/CON/072`) is the mandatory closeout instrument for public civil works contracts in Ethiopia. All final payments require dual sign-off from the Supervising Consultant and the Employer Representative, backed by SHA-256 cryptographic security verification before financial disbursement in the General Ledger.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODALS SUITE */}
      {/* ------------------------------------------------------------- */}
      {isNewModalOpen && (
        <NewFinalPaymentModal
          isOpen={isNewModalOpen}
          onClose={() => setIsNewModalOpen(false)}
          contracts={contracts}
        />
      )}

      {printCert && (
        <OfficialFinalPaymentPrintModal
          isOpen={!!printCert}
          onClose={() => setPrintCert(null)}
          certificate={printCert}
        />
      )}

      {statusCert && (
        <UpdateFinalPaymentStatusModal
          isOpen={!!statusCert}
          onClose={() => setStatusCert(null)}
          certificate={statusCert}
        />
      )}

      {viewCert && (
        <ViewFinalPaymentModal
          isOpen={!!viewCert}
          onClose={() => setViewCert(null)}
          certificate={viewCert}
          onPrint={() => {
            const target = viewCert;
            setViewCert(null);
            setPrintCert(target);
          }}
        />
      )}

      {deleteCert && (
        <DeleteFinalPaymentModal
          isOpen={!!deleteCert}
          onClose={() => setDeleteCert(null)}
          certificate={deleteCert}
        />
      )}
    </div>
  );
}
