"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Gavel,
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
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Award,
  Eye,
} from "lucide-react";
import {
  NewDisputeModal,
  OfficialDisputePrintModal,
  UpdateDisputeStatusModal,
  DeleteDisputeModal,
  ViewDisputeModal,
  ContractOption,
  DisputeAdjudicationData,
} from "./DisputeModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export function DisputeClientView({
  disputes,
  contracts,
}: {
  disputes: DisputeAdjudicationData[];
  contracts: ContractOption[];
}) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    "REGISTER" | "TIMELINE_SCHEDULE" | "NOD_AMICABLE" | "FIDIC_GUIDE"
  >("REGISTER");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [viewDispute, setViewDispute] = useState<DisputeAdjudicationData | null>(null);
  const [printDispute, setPrintDispute] = useState<DisputeAdjudicationData | null>(null);
  const [statusDispute, setStatusDispute] = useState<DisputeAdjudicationData | null>(null);
  const [deleteDispute, setDeleteDispute] = useState<DisputeAdjudicationData | null>(null);

  // -----------------------------------------------------------
  // KPI CALCULATIONS
  // -----------------------------------------------------------
  const totalClaimedSum = useMemo(() => {
    return disputes.reduce(
      (acc, d) => acc + Number(d.claimedAmount || 0),
      0
    );
  }, [disputes]);

  const totalAwardedSum = useMemo(() => {
    return disputes.reduce(
      (acc, d) => acc + Number(d.awardedAmount || 0),
      0
    );
  }, [disputes]);

  const totalAwardedEotDays = useMemo(() => {
    return disputes.reduce(
      (acc, d) => acc + (d.awardedEotDays || 0),
      0
    );
  }, [disputes]);

  const bindingResolutionRate = useMemo(() => {
    if (disputes.length === 0) return 100;
    const settledOrBinding = disputes.filter(
      (d) =>
        d.status === "DECISION_ISSUED_BINDING" ||
        d.status === "AMICABLE_SETTLEMENT" ||
        d.status === "SETTLED_AND_CLOSED"
    ).length;
    return Math.round((settledOrBinding / disputes.length) * 100);
  }, [disputes]);

  // Filtered Disputes
  const filteredDisputes = useMemo(() => {
    return disputes.filter((d) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        d.disputeNo.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.chairmanName.toLowerCase().includes(q) ||
        (d.contract?.contractNo && d.contract.contractNo.toLowerCase().includes(q)) ||
        (d.contract?.title && d.contract.title.toLowerCase().includes(q)) ||
        (d.contract?.clientName && d.contract.clientName.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === "ALL" || d.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [disputes, searchQuery, statusFilter]);

  // CSV Exporter
  const handleExportCSV = () => {
    const headers = [
      "Dispute No",
      "Form Code",
      "Doc Ref",
      "Contract No",
      "Contract Title",
      "Client",
      "Dispute Title",
      "Category",
      "Referring Party",
      "Referral Date",
      "Statutory 84-Day Deadline",
      "DAB Chairman",
      "Claimed Amount (ETB)",
      "Claimed EOT (Days)",
      "Engineer Certified (ETB)",
      "Engineer EOT (Days)",
      "DAB Awarded Amount (ETB)",
      "DAB Awarded EOT (Days)",
      "Decision Date",
      "NOD Submitted",
      "NOD Date",
      "Status",
    ];

    const rows = filteredDisputes.map((d) => [
      `"${d.disputeNo}"`,
      `"${d.formCode}"`,
      `"${d.docRef}"`,
      `"${d.contract?.contractNo || ""}"`,
      `"${d.contract?.title || ""}"`,
      `"${d.contract?.clientName || ""}"`,
      `"${d.title.replace(/"/g, '""')}"`,
      `"${d.disputeType}"`,
      `"${d.referralParty}"`,
      `"${formatDeterministicDate(d.referralDate)}"`,
      `"${formatDeterministicDate(d.statutoryDeadline84)}"`,
      `"${d.chairmanName}"`,
      Number(d.claimedAmount || 0).toFixed(2),
      d.claimedEotDays,
      Number(d.engineerDeterminationAmount || 0).toFixed(2),
      d.engineerDeterminationEot,
      Number(d.awardedAmount || 0).toFixed(2),
      d.awardedEotDays,
      `"${d.dabDecisionDate ? formatDeterministicDate(d.dabDecisionDate) : ""}"`,
      `"${d.nodSubmitted ? "YES" : "NO"}"`,
      `"${d.nodDate ? formatDeterministicDate(d.nodDate) : ""}"`,
      `"${d.status}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Dispute_Adjudications_DAB01_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const statusColorMap: Record<string, string> = {
    IN_ADJUDICATION:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
    PENDING_HEARING:
      "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
    DECISION_ISSUED_BINDING:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold",
    NOD_SUBMITTED:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    AMICABLE_SETTLEMENT:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
    REFERRED_TO_ARBITRATION:
      "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
    SETTLED_AND_CLOSED:
      "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300 font-bold",
  };

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* EXECUTIVE COMMAND BANNER & 4 KPI SUMMARY CARDS */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 shadow-sm border border-amber-900/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 shadow-sm">
                <Gavel className="w-6 h-6" />
              </span>
              <div>
                <span className="text-[11px] font-mono tracking-wider text-amber-400 font-bold uppercase">
                  FIDIC 1999 CLAUSES 20.2 – 20.8 • FORM MODEL DAB-01 (OF/AGA/CON/073)
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Dispute Adjudication Board (DAB) & Arbitration Engine
                </h1>
                <p className="text-xs text-amber-300 font-medium">
                  የሙግትና የግልግል ዳኝነት ቦርድ አስተዳደር እና ይፋዊ ውሳኔዎች
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed mt-2">
              Statutory dispute management closing contract impasses: formal DAB appointment (Cl. 20.2), 84-day binding decisions (Cl. 20.4), Notice of Dissatisfaction (NOD Cl. 20.5), 56-day amicable settlement protocols, and international / domestic commercial arbitration tribunals under Ethiopian Proclamation No. 1237/2021.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contracts/disputes/reports/of-073"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md hover:scale-[1.02] flex items-center gap-2 transition-all"
            >
              <FileText className="w-4 h-4" />
              <span>OF-073 DAB Dossier</span>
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
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-md hover:scale-[1.02] flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              Register DAB Referral (DAB-01)
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Total Disputed Quantum
              </span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-mono">
              {totalClaimedSum.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Across {disputes.length} Referred Disputes
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                DAB Binding Awards
              </span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
              {totalAwardedSum.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-sans text-emerald-300">ETB</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Certified Financial Relief
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Awarded Time Relief
              </span>
              <Clock className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-blue-400 font-mono">
              {totalAwardedEotDays} <span className="text-xs font-sans text-blue-300">Days</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Cumulative Extension of Time
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Binding Resolution Rate
              </span>
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-cyan-400 font-mono">
              {bindingResolutionRate}%
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Enforceable Decisions & Amicable Agreements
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
              ? "bg-amber-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Gavel className="w-4 h-4" />
          Dispute Adjudication Register (DAB-01)
          <span className="ml-1.5 px-2 py-0.5 text-[10px] rounded-full bg-white/20 text-white">
            {disputes.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("TIMELINE_SCHEDULE")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === "TIMELINE_SCHEDULE"
              ? "bg-amber-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Calendar className="w-4 h-4" />
          84-Day Statutory Timeline & Hearings
        </button>

        <button
          onClick={() => setActiveTab("NOD_AMICABLE")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === "NOD_AMICABLE"
              ? "bg-amber-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Scale className="w-4 h-4" />
          Notice of Dissatisfaction & Amicable Ledger (Cl. 20.5)
        </button>

        <button
          onClick={() => setActiveTab("FIDIC_GUIDE")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === "FIDIC_GUIDE"
              ? "bg-amber-600 text-white shadow-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          FIDIC 20.2 - 20.8 Statutory Framework
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: MASTER DISPUTE REGISTER (DAB-01) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "REGISTER" && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search dispute ref, subject, chairman..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-amber-500 outline-none"
              >
                <option value="ALL">All Statuses ({disputes.length})</option>
                <option value="IN_ADJUDICATION">In Adjudication</option>
                <option value="PENDING_HEARING">Pending Hearing</option>
                <option value="DECISION_ISSUED_BINDING">Decision Issued (Binding)</option>
                <option value="NOD_SUBMITTED">NOD Submitted</option>
                <option value="AMICABLE_SETTLEMENT">In Amicable Settlement</option>
                <option value="REFERRED_TO_ARBITRATION">Referred to Arbitration</option>
                <option value="SETTLED_AND_CLOSED">Settled & Closed</option>
              </select>
            </div>
          </div>

          {/* Master Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3.5">Dispute Ref</th>
                    <th className="px-4 py-3.5">Contract & Subject</th>
                    <th className="px-4 py-3.5">Referral Date</th>
                    <th className="px-4 py-3.5">DAB Panel</th>
                    <th className="px-4 py-3.5 text-right">Claimed Sum</th>
                    <th className="px-4 py-3.5 text-right font-black text-amber-600">
                      Awarded (Cl. 20.4)
                    </th>
                    <th className="px-4 py-3.5 text-center">Awarded EOT</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filteredDisputes.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                        <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No Dispute Adjudication records match the specified criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredDisputes.map((disp) => (
                      <tr
                        key={disp.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-white font-mono flex items-center gap-1.5">
                            <Gavel className="w-3.5 h-3.5 text-amber-500" />
                            {disp.disputeNo}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {disp.formCode} • {disp.docRef}
                          </div>
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                            By: {disp.referralParty}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 max-w-[260px]">
                          <div className="font-bold text-slate-800 dark:text-slate-100 line-clamp-1">
                            {disp.title}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {disp.contract?.title || "Prime Contract"}
                          </div>
                          <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                            {disp.disputeType.replace(/_/g, " ")}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="text-slate-800 dark:text-slate-200">
                            {formatDeterministicDate(disp.referralDate)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Due: {formatDeterministicDate(disp.statutoryDeadline84)}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 max-w-[200px]">
                          <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                            {disp.chairmanName}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {disp.dabBoardType === "THREE_PERSON_BOARD"
                              ? "3-Person Panel"
                              : "Sole Adjudicator"}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono text-slate-900 dark:text-white whitespace-nowrap">
                          <div>
                            {Number(disp.claimedAmount || 0).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}{" "}
                            <span className="text-[10px] font-sans text-slate-400">ETB</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Claimed: {disp.claimedEotDays} d
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          <div>
                            {Number(disp.awardedAmount || 0).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}{" "}
                            <span className="text-[10px] font-sans text-slate-400">ETB</span>
                          </div>
                          {disp.dabDecisionDate && (
                            <div className="text-[10px] text-slate-400 font-sans">
                              {formatDeterministicDate(disp.dabDecisionDate)}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-center whitespace-nowrap font-mono font-bold text-blue-600">
                          {disp.awardedEotDays > 0 ? (
                            <span>+{disp.awardedEotDays} Days</span>
                          ) : (
                            <span className="text-slate-400">0 Days</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              statusColorMap[disp.status] ||
                              "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {disp.status.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setViewDispute(disp)}
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50 transition-colors"
                              title="View Dispute Dossier"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintDispute(disp)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                              title="Print Official Sheet (DAB-01)"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setStatusDispute(disp)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                              title="Update Status / Decision"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteDispute(disp)}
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
      {/* TAB 2: 84-DAY STATUTORY TIMELINE & HEARINGS SCHEDULE */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "TIMELINE_SCHEDULE" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                <Calendar className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  FIDIC Clause 20.4 Statutory 84-Day Decision Countdown & Hearings
                </h3>
                <p className="text-xs text-slate-500">
                  Monitoring mandatory 84 calendar day statutory period within which the DAB must deliver its binding written decision.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {disputes.map((disp) => {
                const referralDate = new Date(disp.referralDate);
                const deadline84 = new Date(disp.statutoryDeadline84);
                const now = new Date();
                const totalDays = 84;
                const elapsedDays = Math.max(
                  0,
                  Math.min(
                    84,
                    Math.round(
                      (now.getTime() - referralDate.getTime()) /
                        (1000 * 60 * 60 * 24)
                    )
                  )
                );
                const remainingDays = Math.max(
                  0,
                  Math.round(
                    (deadline84.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                  )
                );
                const progressPct = Math.round((elapsedDays / totalDays) * 100);

                return (
                  <div
                    key={disp.id}
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-amber-600">
                          {disp.disputeNo}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                          {disp.title}
                        </h4>
                        <p className="text-xs text-slate-500">
                          Panel: {disp.chairmanName}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          statusColorMap[disp.status]
                        }`}
                      >
                        {disp.status.replace(/_/g, " ")}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-500">
                          Referred: {formatDeterministicDate(disp.referralDate)}
                        </span>
                        <span className="font-bold text-blue-600">
                          Deadline: {formatDeterministicDate(disp.statutoryDeadline84)}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            disp.dabDecisionDate
                              ? "bg-emerald-500"
                              : progressPct > 80
                              ? "bg-rose-500"
                              : "bg-amber-500"
                          }`}
                          style={{
                            width: `${disp.dabDecisionDate ? 100 : progressPct}%`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>
                          {disp.dabDecisionDate
                            ? "Decision Delivered"
                            : `${elapsedDays} of 84 days elapsed`}
                        </span>
                        <span className="font-bold">
                          {disp.dabDecisionDate
                            ? `Awarded: ${Number(disp.awardedAmount).toLocaleString()} ETB`
                            : `${remainingDays} days remaining`}
                        </span>
                      </div>
                    </div>

                    {/* Hearing Details */}
                    {disp.hearingDate && (
                      <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Oral Hearing:</span>
                          <span className="font-bold">
                            {formatDeterministicDate(disp.hearingDate)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Venue:</span>
                          <span className="text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
                            {disp.hearingLocation || "Addis Ababa"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: NOTICE OF DISSATISFACTION (NOD) & AMICABLE SETTLEMENT */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "NOD_AMICABLE" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <Scale className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  FIDIC Clause 20.5 Notice of Dissatisfaction & Amicable Settlement Schedule
                </h3>
                <p className="text-xs text-slate-500">
                  Tracking 28-day statutory limitation for Notices of Dissatisfaction (NOD) and the mandatory 56-day amicable settlement period before arbitration commencement.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {disputes.map((disp) => (
                <div
                  key={disp.id}
                  className={`p-5 rounded-xl border transition-all ${
                    disp.nodSubmitted
                      ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50"
                      : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                        {disp.disputeNo}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                        {disp.title}
                      </h4>
                      <p className="text-xs text-slate-500">
                        Contract: {disp.contract?.contractNo}
                      </p>
                    </div>

                    {disp.nodSubmitted ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                        NOD Filed
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                        Accepted Binding
                      </span>
                    )}
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>DAB Decision Date:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {disp.dabDecisionDate
                          ? formatDeterministicDate(disp.dabDecisionDate)
                          : "Pending"}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>28-Day NOD Limitation:</span>
                      <span className="font-mono text-slate-900 dark:text-white">
                        {disp.statutoryNodDeadline28
                          ? formatDeterministicDate(disp.statutoryNodDeadline28)
                          : "N/A"}
                      </span>
                    </div>

                    {disp.nodSubmitted && (
                      <>
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>NOD Filing Party & Ref:</span>
                          <span className="font-bold text-amber-600">
                            {disp.nodParty} ({disp.nodRef || "NOD-01"})
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                          <span>56-Day Amicable Expiry:</span>
                          <span className="font-mono font-bold text-indigo-600">
                            {disp.amicableSettlementExpiry
                              ? formatDeterministicDate(disp.amicableSettlementExpiry)
                              : "N/A"}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400">
                      {disp.nodSubmitted
                        ? "Mandatory 56-day conciliation before arbitration"
                        : "Decision is final and unappealable"}
                    </span>
                    <button
                      onClick={() => setPrintDispute(disp)}
                      className="text-amber-600 hover:text-amber-700 font-bold flex items-center gap-1"
                    >
                      Certificate <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: FIDIC 20.2 - 20.8 STATUTORY FRAMEWORK & ROADMAP */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "FIDIC_GUIDE" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <span className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400">
                <BookOpen className="w-6 h-6" />
              </span>
              <div>
                <span className="text-[11px] font-mono tracking-wider text-amber-600 dark:text-amber-400 font-bold uppercase">
                  CONTRACTUAL & STATUTORY WORKFLOW • FIDIC 1999 RED / PINK BOOK
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  FIDIC Clauses 20.2 to 20.8 Dispute Adjudication Roadmap
                </h3>
                <p className="text-xs text-slate-500">
                  የሙግትና የግልግል ዳኝነት ቦርድ ህጋዊ የአሰራር ሰንሰለት እና ደረጃዎች
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Step 1 */}
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs font-bold">
                    1
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Cl. 20.2 & 20.3
                  </h4>
                </div>
                <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-2">
                  Appointment of DAB
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  DAB appointed within 28 days of commencement date (standing) or upon dispute emergence (ad-hoc):
                </p>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                  <li>Sole adjudicator or 3-person board.</li>
                  <li>Independent & qualified professionals.</li>
                  <li>Equal sharing of fees by both parties.</li>
                </ul>
              </div>

              {/* Step 2 */}
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                    2
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Cl. 20.4
                  </h4>
                </div>
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-2">
                  DAB Binding Decision (84 Days)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  Within 84 days after receiving referral, DAB conducts hearings and gives its written reasoned decision:
                </p>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                  <li>Immediately binding on both parties.</li>
                  <li>Parties must promptly give effect to it.</li>
                  <li>Award included in next IPC.</li>
                </ul>
              </div>

              {/* Step 3 */}
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                    3
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Cl. 20.5
                  </h4>
                </div>
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-2">
                  NOD & Amicable Settlement (56 Days)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  If dissatisfied, a party must serve a Notice of Dissatisfaction within 28 days of decision:
                </p>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                  <li>No NOD = Decision becomes final & binding.</li>
                  <li>NOD triggers 56-day amicable period.</li>
                  <li>Direct executive negotiation.</li>
                </ul>
              </div>

              {/* Step 4 */}
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
                    4
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Cl. 20.6
                  </h4>
                </div>
                <div className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-2">
                  Commercial Arbitration
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  If dispute unresolved after 56 days amicable period, referred to final arbitration:
                </p>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                  <li>Addis Ababa (AACCSA / Proc. 1237/2021).</li>
                  <li>Or ICC International Arbitration.</li>
                  <li>Arbitral award is final & enforceable.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODALS SUITE */}
      {/* ------------------------------------------------------------- */}
      {isNewModalOpen && (
        <NewDisputeModal
          isOpen={isNewModalOpen}
          onClose={() => setIsNewModalOpen(false)}
          contracts={contracts}
        />
      )}

      {viewDispute && (
        <ViewDisputeModal
          isOpen={!!viewDispute}
          onClose={() => setViewDispute(null)}
          dispute={viewDispute}
          onEdit={() => {
            const d = viewDispute;
            setViewDispute(null);
            setStatusDispute(d);
          }}
          onPrint={() => {
            const d = viewDispute;
            setViewDispute(null);
            setPrintDispute(d);
          }}
        />
      )}

      {printDispute && (
        <OfficialDisputePrintModal
          isOpen={!!printDispute}
          onClose={() => setPrintDispute(null)}
          dispute={printDispute}
        />
      )}

      {statusDispute && (
        <UpdateDisputeStatusModal
          isOpen={!!statusDispute}
          onClose={() => setStatusDispute(null)}
          dispute={statusDispute}
        />
      )}

      {deleteDispute && (
        <DeleteDisputeModal
          isOpen={!!deleteDispute}
          onClose={() => setDeleteDispute(null)}
          dispute={deleteDispute}
        />
      )}
    </div>
  );
}
