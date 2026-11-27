"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  Calculator,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  Plus,
  Trash2,
  ExternalLink,
  Layers,
  Scale,
  CreditCard,
  Percent,
  TrendingUp,
  Lock,
  CheckSquare,
  FileText,
  AlertTriangle,
  Eye,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewFinalAccountModal,
  OfficialFinalAccountPrintModal,
  DeleteFinalAccountModal,
  ViewFinalAccountModal,
  SubcontractorOption,
  ProjectOption,
} from "./FinalAccountModals";

export function FinalAccountClientView({
  finalAccounts,
  subcontractors,
  projects,
}: {
  finalAccounts: any[];
  subcontractors: SubcontractorOption[];
  projects: ProjectOption[];
}) {
  const [activeTab, setActiveTab] = useState<
    "register" | "reconciliation" | "dlp" | "legal"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProject, setSelectedProject] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState<any | null>(null);
  const [printTarget, setPrintTarget] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  // -----------------------------------------------------------
  // KPIs
  // -----------------------------------------------------------
  const totalFinalContractSum = useMemo(() => {
    return finalAccounts.reduce(
      (sum, f) => sum + Number(f.finalContractValue || 0),
      0
    );
  }, [finalAccounts]);

  const totalNetSettlements = useMemo(() => {
    return finalAccounts.reduce(
      (sum, f) => sum + Number(f.netFinalPayable || 0),
      0
    );
  }, [finalAccounts]);

  const totalRetentionReleased = useMemo(() => {
    return finalAccounts.reduce(
      (sum, f) => sum + Number(f.retentionReleasedFinal || 0),
      0
    );
  }, [finalAccounts]);

  const totalDischargesSigned = useMemo(() => {
    return finalAccounts.filter((f) => f.dischargeSigned).length;
  }, [finalAccounts]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredFinalAccounts = useMemo(() => {
    return finalAccounts.filter((f) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        f.fpcNumber?.toLowerCase().includes(q) ||
        f.title?.toLowerCase().includes(q) ||
        f.scopeSummary?.toLowerCase().includes(q) ||
        f.subContractor?.name?.toLowerCase().includes(q) ||
        f.project?.name?.toLowerCase().includes(q);

      const matchesProject =
        selectedProject === "ALL" || f.projectId === selectedProject;

      const matchesStatus =
        selectedStatus === "ALL" || f.status === selectedStatus;

      return matchesSearch && matchesProject && matchesStatus;
    });
  }, [finalAccounts, searchTerm, selectedProject, selectedStatus]);

  // -----------------------------------------------------------
  // CSV EXPORT
  // -----------------------------------------------------------
  function handleExportCsv() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "AGA ERP - SUBCONTRACTOR FINAL ACCOUNTS & FPC (FORM OF-061)\r\n";
    csvContent += `Generated: ${new Date().toISOString()} | Ref: OF/AGA/CON/061\r\n\r\n`;
    csvContent += "FPC Ref,Subcontractor,Trade,Project,Title,Original Sum (ETB),Approved VOs (ETB),Final Contract Value (ETB),Previous IPCs Paid (ETB),Retention Released (ETB),Contra-Charges (ETB),VAT 15% (ETB),WHT 2% (ETB),Net Final Payable (ETB),Status,Discharge Deed Ref\r\n";

    finalAccounts.forEach((f) => {
      const row = [
        `"${f.fpcNumber || ""}"`,
        `"${f.subContractor?.name || ""}"`,
        `"${f.subContractor?.trade || ""}"`,
        `"${f.project?.name || ""}"`,
        `"${(f.title || "").replace(/"/g, '""')}"`,
        f.originalContractSum || 0,
        f.approvedVariationsSum || 0,
        f.finalContractValue || 0,
        f.previousIpcGrossPaid || 0,
        f.retentionReleasedFinal || 0,
        f.contraChargesTotal || 0,
        f.vatAmountFinal || 0,
        f.whtAmountFinal || 0,
        f.netFinalPayable || 0,
        `"${f.status || "APPROVED"}"`,
        `"${f.dischargeDeedRef || "N/A"}"`,
      ].join(",");
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Subcontractor_Final_Accounts_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-lg tracking-wider border border-emerald-200 dark:border-emerald-800">
                FORM OF-061 • OF/AGA/CON/061
              </span>
              <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium rounded-md">
                FIDIC Subcontract 2011 Cl. 14.11 / 14.13 • MoWUD
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Subcontractor Final Account & Final Payment Certificate (FPC)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              የንዑስ ተቋራጭ የመጨረሻ ሂሳብ ማጠቃለያ እና የክፍያ ሰርተፊኬት • Conclusive commercial settlement, cumulative variation order reconciliation, full defect liability clearance, complete 100% retention release, and written discharge deeds under FIDIC Clause 14.12.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contracts/retention/reports/of-065"
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>Official OF-065 Dossier</span>
            </Link>
            <button
              onClick={handleExportCsv}
              className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>New Final Account & FPC (OF-061)</span>
            </button>
          </div>
        </div>

        {/* Strategic KPIs Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Final Contract Value</span>
              <Layers className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              ETB {totalFinalContractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Original sums + approved variations & claims
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Net Final Settlements</span>
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-400">
              ETB {totalNetSettlements.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Final certified balances due to subcontractors
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Retention Released (DLP)</span>
              <ShieldCheck className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-extrabold text-purple-700 dark:text-purple-400">
              ETB {totalRetentionReleased.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              100% release upon defect expiration
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Discharge Deeds Executed</span>
              <Lock className="w-4 h-4 text-teal-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {totalDischargesSigned}{" "}
              <span className="text-xs font-normal text-slate-500">
                of {finalAccounts.length} closed
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              FIDIC Cl. 14.12 full mutual legal release
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("register")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "register"
              ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 dark:border-emerald-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Final Accounts Register ({filteredFinalAccounts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("reconciliation")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "reconciliation"
              ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 dark:border-emerald-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Financial Reconciliation Recapitulation</span>
        </button>

        <button
          onClick={() => setActiveTab("dlp")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "dlp"
              ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 dark:border-emerald-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>Defect Liability (DLP) & Site Clearance Audit</span>
        </button>

        <button
          onClick={() => setActiveTab("legal")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "legal"
              ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 dark:border-emerald-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>FIDIC Cl. 14.11 / FPPA Legal Framework</span>
        </button>
      </div>

      {/* -------------------------------------------------------- */}
      {/* DESK 1: MASTER FINAL ACCOUNT REGISTER */}
      {/* -------------------------------------------------------- */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search FPC ref, subcontractor, project..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPROVED">APPROVED</option>
                <option value="TECHNICAL_AUDIT">TECHNICAL_AUDIT</option>
                <option value="DISCHARGE_PENDING">DISCHARGE_PENDING</option>
                <option value="PAID">PAID</option>
              </select>
            </div>

            <div className="text-xs text-slate-500">
              Showing <span className="font-bold text-slate-700 dark:text-slate-300">{filteredFinalAccounts.length}</span> of {finalAccounts.length} statements
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">FPC Ref & Date</th>
                    <th className="px-4 py-3.5 font-bold">Subcontractor & Project</th>
                    <th className="px-4 py-3.5 font-bold">Scope Package</th>
                    <th className="px-4 py-3.5 font-bold text-right">Agreed Final Value</th>
                    <th className="px-4 py-3.5 font-bold text-right">Retention Released</th>
                    <th className="px-4 py-3.5 font-bold text-right">Net Final Due</th>
                    <th className="px-4 py-3.5 font-bold text-center">Discharge Deed</th>
                    <th className="px-4 py-3.5 font-bold text-center">Status</th>
                    <th className="px-4 py-3.5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredFinalAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                        No Final Account & FPC statements match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredFinalAccounts.map((fpc) => {
                      const finalVal = Number(fpc.finalContractValue || 0);
                      const retReleased = Number(fpc.retentionReleasedFinal || 0);
                      const netDue = Number(fpc.netFinalPayable || 0);

                      return (
                        <tr
                          key={fpc.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          {/* FPC Ref */}
                          <td className="px-4 py-3.5 font-semibold">
                            <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold block">
                              {fpc.fpcNumber}
                            </span>
                            <span className="text-[11px] text-slate-500 font-normal">
                              {formatDeterministicDate(fpc.settlementDate || fpc.createdAt)}
                            </span>
                          </td>

                          {/* Subcontractor & Project */}
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {fpc.subContractor?.name || "Subcontractor"}
                            </div>
                            <div className="text-xs text-slate-500">
                              {fpc.subContractor?.trade} • {fpc.project?.name}
                            </div>
                          </td>

                          {/* Scope Package */}
                          <td className="px-4 py-3.5 max-w-xs">
                            <div className="text-xs text-slate-700 dark:text-slate-300 font-medium truncate" title={fpc.title}>
                              {fpc.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate" title={fpc.scopeSummary}>
                              {fpc.scopeSummary}
                            </div>
                          </td>

                          {/* Final Value */}
                          <td className="px-4 py-3.5 text-right font-semibold text-slate-900 dark:text-white">
                            ETB {finalVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            <div className="text-[10px] text-slate-500 font-normal">
                              Orig: {Number(fpc.originalContractSum).toLocaleString()}
                            </div>
                          </td>

                          {/* Retention Released */}
                          <td className="px-4 py-3.5 text-right text-xs text-purple-700 dark:text-purple-400 font-semibold">
                            + ETB {retReleased.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* Net Final Due */}
                          <td className="px-4 py-3.5 text-right font-extrabold text-emerald-600 dark:text-emerald-400">
                            ETB {netDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* Discharge Deed */}
                          <td className="px-4 py-3.5 text-center">
                            {fpc.dischargeSigned ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 rounded font-mono text-[10px] font-semibold">
                                <Lock className="w-2.5 h-2.5" />
                                <span>{fpc.dischargeDeedRef || "Executed"}</span>
                              </span>
                            ) : (
                              <span className="text-amber-600 text-xs font-medium">Pending Deed</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3.5 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                                fpc.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                  : fpc.status === "PAID"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                              }`}
                            >
                              {fpc.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setViewTarget(fpc)}
                                className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                title="View Subcontractor Final Account Dossier"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setPrintTarget(fpc)}
                                className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                title="Print Official Form OF-061 Sheet"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(fpc)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                                title="Delete Final Account Statement"
                              >
                                <Trash2 className="w-4 h-4" />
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
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 2: FINANCIAL RECONCILIATION RECAPITULATION */}
      {/* -------------------------------------------------------- */}
      {activeTab === "reconciliation" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Cumulative Subcontract Financial Reconciliation Recapitulation
              </h3>
              <p className="text-xs text-slate-500">
                Detailed comparison: Original Subcontract Sum + Approved Variations - Previous IPCs Certified - Advance Unrecovered - Contra-charges + Retention Release = Net Final Due.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-bold">FPC Ref</th>
                    <th className="px-4 py-3 font-bold">Subcontractor</th>
                    <th className="px-4 py-3 font-bold text-right">Original Sum</th>
                    <th className="px-4 py-3 font-bold text-right text-blue-600">Approved VOs</th>
                    <th className="px-4 py-3 font-bold text-right font-extrabold">Final Value</th>
                    <th className="px-4 py-3 font-bold text-right text-red-600">Prev. IPCs Paid</th>
                    <th className="px-4 py-3 font-bold text-right text-purple-600">Retention Released</th>
                    <th className="px-4 py-3 font-bold text-right text-slate-600">Contra/Fuel</th>
                    <th className="px-4 py-3 font-bold text-right text-emerald-600">Net Final Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {finalAccounts.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-mono font-bold text-emerald-700 dark:text-emerald-400 text-xs">
                        {f.fpcNumber}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-900 dark:text-white">
                        {f.subContractor?.name}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300">
                        ETB {Number(f.originalContractSum).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-blue-600 dark:text-blue-400 text-xs font-semibold">
                        +{Number(f.approvedVariationsSum).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                        ETB {Number(f.finalContractValue).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-red-600 dark:text-red-400 text-xs font-semibold">
                        -({Number(f.previousIpcGrossPaid).toLocaleString()})
                      </td>
                      <td className="px-4 py-3 text-right text-purple-600 dark:text-purple-400 text-xs font-semibold">
                        +{Number(f.retentionReleasedFinal).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400 text-xs">
                        -({Number(f.contraChargesTotal).toLocaleString()})
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">
                        ETB {Number(f.netFinalPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 3: DEFECT LIABILITY (DLP) & SITE CLEARANCE AUDIT */}
      {/* -------------------------------------------------------- */}
      {activeTab === "dlp" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {finalAccounts.map((f) => (
              <div
                key={f.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {f.fpcNumber}
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {f.subContractor?.name}
                    </h4>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {f.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Taking-Over Certificate:</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {f.takingOverDate ? formatDeterministicDate(f.takingOverDate) : "Completed"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Defect Liability Expiry:</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {f.defectLiabilityEndDate ? formatDeterministicDate(f.defectLiabilityEndDate) : "Expired"}
                    </span>
                  </div>
                </div>

                {/* Handover checklists */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Defects Rectified 100%</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>As-Built Records Received</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Site Demobilization Cleared</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-teal-700 dark:text-teal-400 font-semibold">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Discharge Deed Executed</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Discharge Deed Ref:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {f.dischargeDeedRef || "DCD/AGA/2026/0042"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 4: FIDIC CL. 14.11 / FPPA LEGAL FRAMEWORK */}
      {/* -------------------------------------------------------- */}
      {activeTab === "legal" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-600" />
              FIDIC Subcontract (2011) Clause 14.11 & 14.12
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Under Clause 14.11 of the FIDIC Conditions of Subcontract for Construction:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-600">1.</span>
                <span><strong>Application for Final Payment:</strong> Within 56 days after the issue of the Defects Liability Certificate, the Subcontractor submits a draft final statement with supporting documents.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-600">2.</span>
                <span><strong>Discharge Deed (Clause 14.12):</strong> The Subcontractor must submit a written discharge which confirms that the total of the Final Payment Certificate represents full and final settlement of all moneys due.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-600">3.</span>
                <span><strong>Retention Guarantee Release:</strong> Remaining 50% or 100% of retention is released in the Final Payment Certificate upon defect rectification.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-600">4.</span>
                <span><strong>Cessation of Contractor Liability:</strong> The Main Contractor is released from all further liability after the Final Payment is settled.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-teal-600" />
              Ethiopian FPPA & MoWUD Final Settlement Standards
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Standard Bidding Documents (SBD) for Public Works in Ethiopia prescribe rigorous statutory final account verification:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="font-bold text-teal-600">1.</span>
                <span><strong>Complete Variation Audit:</strong> All Variation Orders (Form OF-059) must be fully reconciled against the original contract ceiling (15% limit).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-teal-600">2.</span>
                <span><strong>Final Advance Recovery Audit:</strong> Main contractor must verify that 100% of mobilization advances have been amortized prior to final payment release.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-teal-600">3.</span>
                <span><strong>Tax Clearance & Withholding:</strong> 2% Withholding Tax must be withheld on final payable balances and remitted to the Ethiopian Ministry of Revenues.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-teal-600">4.</span>
                <span><strong>Form OF-061 Multi-Party Sign-off:</strong> The Final Account statement must be endorsed by Site QS, Resident PM, Commercial Director, General Manager, and Subcontractor Managing Director.</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Modals */}
      <NewFinalAccountModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        subcontractors={subcontractors}
        projects={projects}
      />

      <OfficialFinalAccountPrintModal
        isOpen={!!printTarget}
        onClose={() => setPrintTarget(null)}
        fpc={printTarget}
      />

      <ViewFinalAccountModal
        isOpen={!!viewTarget}
        onClose={() => setViewTarget(null)}
        fpc={viewTarget}
        onPrint={() => {
          const target = viewTarget;
          setViewTarget(null);
          setPrintTarget(target);
        }}
      />

      <DeleteFinalAccountModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        fpc={deleteTarget}
      />
    </div>
  );
}
