"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileSignature,
  ShieldCheck,
  Trophy,
  XCircle,
  Clock,
  Send,
  Building,
  DollarSign,
  Briefcase,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  FileSpreadsheet,
  ArrowLeft,
  BadgeCheck,
  Download,
  Printer,
  Search,
  Filter,
  LayoutGrid,
  List,
  Calculator,
  ShieldAlert,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import {
  DraftBidModal,
  EditBidModal,
  QuickStatusButton,
  MilestoneToggle,
  ViewBidModal,
  DeleteBidButton,
} from "./BidModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface BidItemData {
  id: string;
  bidCode: string;
  clientName: string;
  projectName: string;
  submissionDate: string;
  status: string;
  boqAmount: number | null;
  bankGuarantee: boolean;
  technicalPass: boolean;
  siteVisitDone: boolean;
  createdAt: string;
}

interface BidsClientViewProps {
  bids: BidItemData[];
  totalBids: number;
  inPrep: number;
  submitted: number;
  won: number;
  lost: number;
  totalBOQ: number;
  securedGuarantees: number;
  winRate: number;
}

export function BidsClientView({
  bids,
  totalBids,
  inPrep,
  submitted,
  won,
  lost,
  totalBOQ,
  securedGuarantees,
  winRate,
}: BidsClientViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedMilestone, setSelectedMilestone] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [activeTab, setActiveTab] = useState<
    "tenders" | "simulator" | "bonds" | "governance"
  >("tenders");

  // Simulator State (PPPA 80/20 Two-Envelope Scoring)
  const [simTechnicalScore, setSimTechnicalScore] = useState<number>(84.5);
  const [simOurOffer, setSimOurOffer] = useState<number>(245000000);
  const [simLowestOffer, setSimLowestOffer] = useState<number>(238000000);
  const [simTechWeight, setSimTechWeight] = useState<number>(80);
  const [simFinWeight, setSimFinWeight] = useState<number>(20);

  // Financial Score formula: 100 * (Fmin / Factual)
  const simFinancialScore =
    simOurOffer > 0 ? (simLowestOffer / simOurOffer) * 100 : 0;
  const simCombinedScore =
    (simTechWeight / 100) * simTechnicalScore +
    (simFinWeight / 100) * simFinancialScore;

  // Filter bids
  const filteredBids = bids.filter((b) => {
    if (selectedStatus !== "ALL" && b.status !== selectedStatus) {
      return false;
    }
    if (selectedMilestone === "CPO" && !b.bankGuarantee) {
      return false;
    }
    if (selectedMilestone === "TECH" && !b.technicalPass) {
      return false;
    }
    if (selectedMilestone === "SITE" && !b.siteVisitDone) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchCode = b.bidCode.toLowerCase().includes(q);
      const matchProj = b.projectName.toLowerCase().includes(q);
      const matchClient = b.clientName.toLowerCase().includes(q);
      if (!matchCode && !matchProj && !matchClient) {
        return false;
      }
    }

    return true;
  });

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Bid Code",
      "Project Tender Title",
      "Client / Employer",
      "Submission Date",
      "BOQ Financial Offer (ETB)",
      "Status",
      "Bank Guarantee (CPO)",
      "Technical Pass (>=70%)",
      "Site Visit Done",
    ];

    const rows = filteredBids.map((b) => [
      `"${b.bidCode}"`,
      `"${b.projectName.replace(/"/g, '""')}"`,
      `"${b.clientName.replace(/"/g, '""')}"`,
      `"${b.submissionDate}"`,
      (b.boqAmount || 0).toFixed(2),
      `"${b.status}"`,
      b.bankGuarantee ? "YES" : "NO",
      b.technicalPass ? "PASSED" : "PENDING/FAILED",
      b.siteVisitDone ? "COMPLETED" : "PENDING",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_TENDER_BIDS_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Executive Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <Link
            href="/contracts"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Contracts Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              CA-BP • Tender & Bid Engine
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              PPPA Directive No. 433/2021
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Bid Preparation, Tenders & Securities Hub
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Commercial tender estimation, two-envelope technical qualification, CPO bid bonds, and contract awards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <Link
            href="/contracts/bids/reports/of-004"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-800 hover:bg-sky-100 transition-colors shadow-2xs"
            title="Official Dossier (OF-004)"
          >
            <FileSignature className="w-3.5 h-3.5" />
            <span>Official Dossier (OF-004)</span>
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

          <DraftBidModal />
        </div>
      </div>

      {/* 2. Four Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Pipeline count */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400">
              Tenders Pipeline
            </span>
            <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalBids} <span className="text-xs font-normal text-gray-500">Tenders</span>
          </div>
          <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Prep: <strong className="text-amber-600">{inPrep}</strong></span>
            <span>Submitted: <strong className="text-blue-600">{submitted}</strong></span>
          </div>
        </div>

        {/* KPI 2: Total BOQ Value */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400">
              Total BOQ Portfolio
            </span>
            <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {(totalBOQ / 1e6).toFixed(1)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Cumulative Estimate</span>
            <span className="font-mono font-bold text-gray-700 dark:text-gray-300">
              {totalBids} Work Packages
            </span>
          </div>
        </div>

        {/* KPI 3: Win Rate */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400">
              Win Rate & Awards
            </span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-500">
            {won} Won{" "}
            <span className="text-xs font-normal text-gray-500">
              ({winRate.toFixed(0)}% Win Rate)
            </span>
          </div>
          <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Lost: <strong className="text-rose-600">{lost}</strong></span>
            <span>Decided: <strong>{won + lost}</strong></span>
          </div>
        </div>

        {/* KPI 4: Bid Bonds (CPO) */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400">
              Secured Bid Bonds (CPO)
            </span>
            <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {securedGuarantees} / {totalBids}
          </div>
          <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>
              Compliance:{" "}
              <strong>
                {totalBids > 0
                  ? Math.round((securedGuarantees / totalBids) * 100)
                  : 0}
                %
              </strong>
            </span>
            <span>Unconditional CPO</span>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab("tenders")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "tenders"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Active Tenders & Bids ({filteredBids.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("simulator")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "simulator"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <Calculator className="w-4 h-4 text-amber-500" />
          <span>Two-Envelope Scoring Simulator (PPPA 80/20)</span>
        </button>

        <button
          onClick={() => setActiveTab("bonds")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "bonds"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-purple-500" />
          <span>CPO Bid Bonds & Bank Securities</span>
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
          <span>PPPA Directive No. 433/2021 Rules</span>
        </button>
      </div>

      {/* 4. Filter Console (for Tenders tab) */}
      {activeTab === "tenders" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col gap-3 print:hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search tender code, project title, procuring client..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-lg">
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
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs font-bold"
                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                }`}
                title="Grid Cards View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-slate-800/80">
            {/* Status Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "ALL", label: "All Tenders", count: bids.length },
                {
                  id: "PREPARATION",
                  label: "In Preparation",
                  count: bids.filter((b) => b.status === "PREPARATION").length,
                },
                {
                  id: "SUBMITTED",
                  label: "Submitted",
                  count: bids.filter((b) => b.status === "SUBMITTED").length,
                },
                {
                  id: "WON",
                  label: "Awarded (Won)",
                  count: bids.filter((b) => b.status === "WON").length,
                },
                {
                  id: "LOST",
                  label: "Lost",
                  count: bids.filter((b) => b.status === "LOST").length,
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

            {/* Milestone Filter */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-gray-400 text-[11px] font-semibold">Milestone:</span>
              <select
                value={selectedMilestone}
                onChange={(e) => setSelectedMilestone(e.target.value)}
                className="px-2 py-1 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
              >
                <option value="ALL">All Milestones</option>
                <option value="CPO">Bank Guarantee Secured</option>
                <option value="TECH">Technical Pass (≥70%)</option>
                <option value="SITE">Site Visit Completed</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: TENDERS & BIDS REGISTER */}
      {/* ========================================================================= */}
      {activeTab === "tenders" && (
        <>
          {viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 shadow-xs rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                    Public Works Tenders & Proposals Schedule
                  </h3>
                  <p className="text-xs text-gray-500">
                    Click on compliance icons to toggle Bank Guarantee, Technical Pass, or Site Visit status
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> CPO Bond
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <FileSignature className="w-3.5 h-3.5 text-emerald-600" /> Technical Pass (≥70%)
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Site Visit
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4 font-bold">Tender Code & Title</th>
                      <th className="py-3 px-4 font-bold">Client / Employer</th>
                      <th className="py-3 px-4 font-bold">Submission Deadline</th>
                      <th className="py-3 px-4 text-right font-bold">BOQ Financial Offer</th>
                      <th className="py-3 px-4 text-center font-bold">Compliance Milestones</th>
                      <th className="py-3 px-4 text-center font-bold">Status</th>
                      <th className="py-3 px-4 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredBids.map((bid) => {
                      const deadline = new Date(bid.submissionDate);
                      const isUpcoming = deadline > new Date();
                      const daysDiff = Math.ceil(
                        (deadline.getTime() - Date.now()) / (1000 * 3600 * 24)
                      );

                      return (
                        <tr
                          key={bid.id}
                          className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900 mr-2">
                              {bid.bidCode}
                            </span>
                            <span className="font-bold text-gray-900 dark:text-white">
                              {bid.projectName}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                            {bid.clientName}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-semibold text-gray-900 dark:text-white block">
                              {formatDeterministicDate(deadline)}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {bid.status === "WON" || bid.status === "LOST" ? (
                                "Tender Closed"
                              ) : isUpcoming ? (
                                <span className="text-amber-600 font-semibold">
                                  {daysDiff} days remaining
                                </span>
                              ) : (
                                <span className="text-rose-600 font-semibold">
                                  Deadline elapsed
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {bid.boqAmount ? (
                              <span>
                                {Number(bid.boqAmount).toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                })}{" "}
                                <span className="text-[10px] text-gray-400">ETB</span>
                              </span>
                            ) : (
                              <span className="text-gray-400 italic">BOQ Under Prep</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <MilestoneToggle
                                bidId={bid.id}
                                field="bankGuarantee"
                                value={bid.bankGuarantee}
                                label="Bank Guarantee (CPO)"
                              />
                              <MilestoneToggle
                                bidId={bid.id}
                                field="technicalPass"
                                value={bid.technicalPass}
                                label="Technical Pass (≥70%)"
                              />
                              <MilestoneToggle
                                bidId={bid.id}
                                field="siteVisitDone"
                                value={bid.siteVisitDone}
                                label="Site Visit Done"
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <QuickStatusButton
                              bidId={bid.id}
                              currentStatus={bid.status}
                            />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <ViewBidModal bid={bid as any} />
                              <EditBidModal bid={bid as any} />
                              <DeleteBidButton
                                bidId={bid.id}
                                bidCode={bid.bidCode}
                                status={bid.status}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredBids.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-12 text-center text-gray-400 italic"
                        >
                          No tender bids match the selected filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBids.map((bid) => {
                const deadline = new Date(bid.submissionDate);
                const daysDiff = Math.ceil(
                  (deadline.getTime() - Date.now()) / (1000 * 3600 * 24)
                );

                return (
                  <div
                    key={bid.id}
                    className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                            {bid.bidCode}
                          </span>
                          <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1.5 leading-snug">
                            {bid.projectName}
                          </h3>
                        </div>
                        <QuickStatusButton
                          bidId={bid.id}
                          currentStatus={bid.status}
                        />
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-gray-600 dark:text-gray-400">
                        <div className="flex items-center gap-1.5 font-medium text-gray-900 dark:text-white">
                          <Building className="w-3.5 h-3.5 text-gray-400" />
                          <span>{bid.clientName}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          <span>Deadline: {formatDeterministicDate(deadline)}</span>
                          <span className="text-[10px] text-amber-600 font-semibold ml-1">
                            ({daysDiff > 0 ? `${daysDiff}d left` : "Elapsed"})
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 p-3 bg-gray-50 dark:bg-slate-850 rounded-lg flex items-center justify-between">
                        <div>
                          <span className="text-gray-400 text-[10px] uppercase font-semibold block">
                            BOQ Offer
                          </span>
                          <span className="font-mono font-bold text-sm text-gray-900 dark:text-white">
                            {bid.boqAmount
                              ? `${(Number(bid.boqAmount) / 1e6).toFixed(2)}M ETB`
                              : "Under Prep"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <MilestoneToggle
                            bidId={bid.id}
                            field="bankGuarantee"
                            value={bid.bankGuarantee}
                            label="Bank Guarantee"
                          />
                          <MilestoneToggle
                            bidId={bid.id}
                            field="technicalPass"
                            value={bid.technicalPass}
                            label="Technical Pass"
                          />
                          <MilestoneToggle
                            bidId={bid.id}
                            field="siteVisitDone"
                            value={bid.siteVisitDone}
                            label="Site Visit"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-gray-400 font-mono">
                        {bid.bidCode}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <ViewBidModal bid={bid as any} />
                        <EditBidModal bid={bid as any} />
                        <DeleteBidButton
                          bidId={bid.id}
                          bidCode={bid.bidCode}
                          status={bid.status}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: TWO-ENVELOPE SCORING SIMULATOR */}
      {/* ========================================================================= */}
      {activeTab === "simulator" && (
        <div className="space-y-5">
          <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
            <Calculator className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h4 className="font-bold text-amber-900 dark:text-amber-200">
                PPPA Directive No. 433/2021 Article 145 Evaluation Formula
              </h4>
              <p className="text-amber-700 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                Under Ethiopian public procurement rules for complex civil works, evaluation uses the Two-Envelope QCBS method: 80% Technical Score + 20% Financial Score. Financial score is inverted against the lowest responsive bid: <em>Financial Score = 100 × (F_min / F_our)</em>. Combined Score = (0.80 × Technical) + (0.20 × Financial).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Input Controls */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-600" />
                Tender Evaluation Parameters
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                    Our Technical Score (T ≥ 70)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={simTechnicalScore}
                    onChange={(e) => setSimTechnicalScore(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold"
                  />
                  <span className="text-[11px] text-gray-400 mt-0.5 block">
                    Passing threshold is 70 points out of 100.
                  </span>
                </div>

                <div>
                  <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                    Our Financial Offer (F_our in ETB)
                  </label>
                  <input
                    type="number"
                    step="100000"
                    value={simOurOffer}
                    onChange={(e) => setSimOurOffer(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold"
                  />
                  <span className="text-[11px] text-gray-400 mt-0.5 block">
                    {(simOurOffer / 1e6).toFixed(2)}M ETB
                  </span>
                </div>

                <div>
                  <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                    Lowest Evaluated Competitor Offer (F_min in ETB)
                  </label>
                  <input
                    type="number"
                    step="100000"
                    value={simLowestOffer}
                    onChange={(e) => setSimLowestOffer(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold"
                  />
                  <span className="text-[11px] text-gray-400 mt-0.5 block">
                    {(simLowestOffer / 1e6).toFixed(2)}M ETB
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                      Tech Weight (%)
                    </label>
                    <input
                      type="number"
                      value={simTechWeight}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setSimTechWeight(val);
                        setSimFinWeight(100 - val);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                      Fin Weight (%)
                    </label>
                    <input
                      type="number"
                      value={simFinWeight}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setSimFinWeight(val);
                        setSimTechWeight(100 - val);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Simulation Results Card */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3">
                  Evaluation Outcome
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500">Technical Score (T)</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {simTechnicalScore.toFixed(1)} / 100
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500">Financial Score (F)</span>
                    <span className="font-mono font-bold text-blue-600">
                      {simFinancialScore.toFixed(2)} / 100
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500">Price Differential</span>
                    <span className="font-mono font-bold text-amber-600">
                      +{((simOurOffer - simLowestOffer) / 1e6).toFixed(2)}M ETB (
                      {(((simOurOffer - simLowestOffer) / simLowestOffer) * 100).toFixed(1)}%)
                    </span>
                  </div>

                  <div className="pt-2">
                    <span className="text-gray-500 text-[11px] block uppercase font-semibold">
                      Total Combined Score (S)
                    </span>
                    <div className="text-3xl font-black font-mono text-emerald-600 mt-1">
                      {simCombinedScore.toFixed(2)}
                      <span className="text-xs text-gray-400 font-normal"> / 100</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
                {simCombinedScore >= 80 ? (
                  <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Highly Competitive: Strong Candidate for Contract Award</span>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Moderate Score: Review BOQ Margins or Equipment Allocation</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: BID BONDS & CPO TRACKING */}
      {/* ========================================================================= */}
      {activeTab === "bonds" && (
        <div className="space-y-4">
          <div className="bg-purple-50 dark:bg-purple-950/40 p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h4 className="font-bold text-purple-900 dark:text-purple-200">
                Bid Security (CPO / Bank Guarantee) Exposure Register
              </h4>
              <p className="text-purple-700 dark:text-purple-300/90 mt-0.5 leading-relaxed">
                Tender security in Ethiopia is governed by PPPA Directive No. 433/2021 Article 140. Bidders must submit an unconditional bank guarantee or CPO (typically 1% to 2% of the estimated tender sum) valid for at least 28 days beyond the bid validity period (normally 90-120 days total).
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800">
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                Active Tender CPO Securities
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">Tender Code & Title</th>
                    <th className="py-3 px-4 text-left font-bold">Client / Procuring Entity</th>
                    <th className="py-3 px-4 text-right font-bold">Estimated BOQ Value</th>
                    <th className="py-3 px-4 text-right font-bold">Estimated CPO Value (2%)</th>
                    <th className="py-3 px-4 text-center font-bold">CPO Status</th>
                    <th className="py-3 px-4 text-left font-bold">Issuing Bank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {bids.map((b) => {
                    const boq = b.boqAmount ? Number(b.boqAmount) : 0;
                    const cpoEst = boq * 0.02;

                    return (
                      <tr
                        key={b.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-600 mr-2">
                            {b.bidCode}
                          </span>
                          <span className="font-bold text-gray-900 dark:text-white">
                            {b.projectName}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                          {b.clientName}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-gray-800 dark:text-gray-200">
                          {boq > 0 ? `${(boq / 1e6).toFixed(2)}M ETB` : "Under Prep"}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-purple-600">
                          {cpoEst > 0 ? `${(cpoEst / 1e6).toFixed(2)}M ETB` : "-"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {b.bankGuarantee ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                              Secured & Verified
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                              Pending CPO Issuance
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-400 font-medium">
                          Commercial Bank of Ethiopia (CBE)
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

      {/* ========================================================================= */}
      {/* TAB 4: GOVERNANCE & PPPA DIRECTIVE */}
      {/* ========================================================================= */}
      {activeTab === "governance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <ShieldAlert className="w-5 h-5 text-blue-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  PPPA Directive No. 433/2021 Tendering Protocols
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>Two-Envelope System (Art. 135):</strong> Technical and financial offers submitted in separate sealed envelopes. Only bidders passing technical threshold (≥70%) proceed to public financial opening.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>
                    <strong>Bid Bond Forfeiture (Art. 142):</strong> CPO may only be forfeited if bidder withdraws during validity period or fails to sign contract / provide 10% performance bond within 28 days of notification.
                  </span>
                </li>
              </ul>
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                <BadgeCheck className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                  Mandatory Prequalification Documents
                </h4>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Statutory Documents:</strong> Valid Trade License renewed for current Ethiopian Fiscal Year, Tax Clearance Certificate, VAT Registration Certificate, and Grade 1 General Contractor (GC-1) Certificate.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>
                    <strong>Technical Capability:</strong> Curriculum Vitae (CV) of key personnel (Project Manager, Senior Resident Engineer, QA/QC Inspector) and proof of equipment ownership or lease agreements.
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
