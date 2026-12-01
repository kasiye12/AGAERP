"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Briefcase,
  DollarSign,
  ShieldCheck,
  Trophy,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  Landmark,
  FileSignature,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF004BidExcelXml,
  downloadStyledExcelFile,
  OF004BidItem,
} from "@/lib/styledExcelExport";

export interface SerializedBidProposal {
  id: string;
  bidCode: string;
  clientName: string;
  projectName: string;
  submissionDate: string;
  status: string;
  boqAmount: number;
  bankGuarantee: boolean;
  technicalPass: boolean;
  siteVisitDone: boolean;
  readinessPct: number;
  createdAt: string;
}

export interface SerializedBidBond {
  id: string;
  guaranteeNo: string;
  issuingBank: string;
  beneficiary: string;
  amount: number;
  issueDate: string;
  expiryDate: string;
  cpoNumber: string | null;
  status: string;
  contractNo: string | null;
  contractTitle: string | null;
}

interface OF004BidClientViewProps {
  bids: SerializedBidProposal[];
  bidBonds: SerializedBidBond[];
}

export function OF004BidClientView({
  bids,
  bidBonds,
}: OF004BidClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "compliance" | "bonds" | "governance"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedReadiness, setSelectedReadiness] = useState<string>("ALL");

  const [inspectBid, setInspectBid] =
    useState<SerializedBidProposal | null>(null);
  const [printBid, setPrintBid] = useState<SerializedBidProposal | null>(null);

  const filteredBids = useMemo(() => {
    return bids.filter((b) => {
      const matchStat =
        selectedStatus === "ALL" || b.status === selectedStatus;
      const matchReady =
        selectedReadiness === "ALL" ||
        (selectedReadiness === "READY" && b.readinessPct === 100) ||
        (selectedReadiness === "INCOMPLETE" && b.readinessPct < 100);
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        b.bidCode.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.projectName.toLowerCase().includes(q);
      return matchStat && matchReady && matchSearch;
    });
  }, [bids, selectedStatus, selectedReadiness, searchTerm]);

  const kpis = useMemo(() => {
    const totalBids = filteredBids.length;
    const totalBoqPortfolio = filteredBids.reduce(
      (sum, b) => sum + b.boqAmount,
      0
    );
    const securedBondsCount = filteredBids.filter((b) => b.bankGuarantee).length;
    const won = filteredBids.filter((b) => b.status === "WON").length;
    const lost = filteredBids.filter((b) => b.status === "LOST").length;
    const winRatePct =
      won + lost > 0
        ? (won / (won + lost)) * 100
        : totalBids > 0
          ? (won / totalBids) * 100
          : 0;

    return {
      totalBids,
      totalBoqPortfolio,
      securedBondsCount,
      won,
      lost,
      winRatePct,
    };
  }, [filteredBids]);

  const handleExportExcel = () => {
    const items: OF004BidItem[] = filteredBids.map((b) => ({
      bidCode: b.bidCode,
      clientName: b.clientName,
      projectName: b.projectName,
      submissionDate: formatDeterministicDate(b.submissionDate),
      boqAmount: b.boqAmount,
      bankGuarantee: b.bankGuarantee,
      technicalPass: b.technicalPass,
      siteVisitDone: b.siteVisitDone,
      readinessPct: b.readinessPct,
      status: b.status,
      createdAt: formatDeterministicDate(b.createdAt),
    }));

    const xml = buildOF004BidExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Contracts & Tendering Commercial Desk",
        totalBids: kpis.totalBids,
        totalBoqPortfolio: kpis.totalBoqPortfolio,
        securedBondsCount: kpis.securedBondsCount,
        winRatePct: kpis.winRatePct,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-004_Tenders_Bids_Dossier_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "WON":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <Trophy className="w-3 h-3" /> Awarded / Won
          </span>
        );
      case "SUBMITTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <CheckCircle2 className="w-3 h-3" /> Submitted
          </span>
        );
      case "LOST":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <XCircle className="w-3 h-3" /> Lost
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="w-3 h-3" /> Preparation
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-slate-700 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/contracts/bids"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Tenders &amp; Bids Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  FORM OF/AGA/CON/004 &bull; MODEL CA-BP
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <FileSignature className="w-7 h-7 text-sky-400 shrink-0" />
                Tender Preparation, Two-Envelope Qualification &amp; Bid Security Dossier
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 font-medium">
                የጨረታ ዝግጅት፣ የቴክኒክ ብቃት እና የጨረታ ዋስትና መዝገብ &bull; Ethiopian PPPA Directive No. 433/2021 &bull; Standard Bidding Documents
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-sky-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Tender Pipeline
                </span>
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalBids}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Active &amp; Archived Tenders &bull; የጨረታዎች ብዛት
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Financial BOQ Portfolio
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalBoqPortfolio.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; ጠቅላላ የፋይናንስ ጨረታ ዋጋ
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Bid Bonds / CPO Secured
                </span>
                <Landmark className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {kpis.securedBondsCount} / {kpis.totalBids}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {bidBonds.length} Bank Guarantee Records Logged
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-purple-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Commercial Win Rate
                </span>
                <Trophy className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {kpis.winRatePct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {kpis.won} Won / {kpis.lost} Lost &bull; የማሸነፍ መጠን
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search bid code, client / employer, or project name..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="ALL">All Outcome Statuses</option>
                <option value="PREPARATION">Preparation</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="WON">Awarded / Won</option>
                <option value="LOST">Lost</option>
              </select>
            </div>

            <select
              value={selectedReadiness}
              onChange={(e) => setSelectedReadiness(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Readiness Gates</option>
              <option value="READY">100% Envelope Ready</option>
              <option value="INCOMPLETE">Pending Compliance Gate</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master Tender Pipeline Register
          </button>
          <button
            onClick={() => setActiveTab("compliance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "compliance"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            2. Two-Envelope Compliance Gates
          </button>
          <button
            onClick={() => setActiveTab("bonds")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "bonds"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Landmark className="w-4 h-4" />
            3. CPO &amp; Bid Bond Securities ({bidBonds.length})
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "governance"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            4. PPPA Dir. 433/2021 &amp; 5-Tier Seal
          </button>
        </div>

        {/* TAB 1: MASTER REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Bid Code</th>
                    <th className="py-3.5 px-4">Project &amp; Employer</th>
                    <th className="py-3.5 px-4">Submission Date</th>
                    <th className="py-3.5 px-4 text-right">BOQ Offer (ETB)</th>
                    <th className="py-3.5 px-4 text-center">Readiness</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredBids.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-12 text-center text-slate-500"
                      >
                        No Tender Bid Proposals match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredBids.map((b) => (
                      <tr
                        key={b.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono font-bold">
                          {b.bidCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">{b.projectName}</div>
                          <div className="text-[11px] text-slate-500">
                            {b.clientName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                          {formatDeterministicDate(b.submissionDate)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold">
                          {b.boqAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                              b.readinessPct === 100
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            }`}
                          >
                            {b.readinessPct}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(b.status)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectBid(b)}
                              title="Inspect Tender Dossier"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintBid(b)}
                              title="Print Tender Clearance Certificate"
                              className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-900/30 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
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
        )}

        {/* TAB 2: TWO-ENVELOPE COMPLIANCE */}
        {activeTab === "compliance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Bid Code &amp; Project</th>
                    <th className="py-3 px-4 text-center">
                      Gate 1: Site Visit
                    </th>
                    <th className="py-3 px-4 text-center">
                      Gate 2: Technical Pass
                    </th>
                    <th className="py-3 px-4 text-center">
                      Gate 3: Bid Bond / CPO
                    </th>
                    <th className="py-3 px-4 text-center">
                      Overall Readiness
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredBids.map((b) => (
                    <tr
                      key={b.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold">{b.bidCode}</div>
                        <div className="text-[11px] text-slate-500">
                          {b.projectName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold">
                        {b.siteVisitDone ? "✓ DONE" : "✗ PENDING"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold">
                        {b.technicalPass ? "✓ QUALIFIED" : "✗ REVIEW"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold">
                        {b.bankGuarantee ? "✓ SECURED" : "✗ MISSING"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">
                        {b.readinessPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: BID BOND SECURITIES */}
        {activeTab === "bonds" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Guarantee # &amp; CPO</th>
                    <th className="py-3 px-4">Issuing Bank</th>
                    <th className="py-3 px-4">Beneficiary &amp; Contract</th>
                    <th className="py-3 px-4 text-right">Face Value (ETB)</th>
                    <th className="py-3 px-4">Validity Expiry</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bidBonds.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-slate-500"
                      >
                        No BID_BOND guarantees logged in BankGuarantee ledger.
                      </td>
                    </tr>
                  ) : (
                    bidBonds.map((g) => (
                      <tr
                        key={g.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4 font-mono font-bold">
                          {g.guaranteeNo}{" "}
                          {g.cpoNumber ? `(CPO: ${g.cpoNumber})` : ""}
                        </td>
                        <td className="py-3 px-4">{g.issuingBank}</td>
                        <td className="py-3 px-4">
                          <div>{g.beneficiary}</div>
                          <div className="text-[11px] text-slate-500">
                            {g.contractNo || "—"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold">
                          {g.amount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {formatDeterministicDate(g.expiryDate)}
                        </td>
                        <td className="py-3 px-4 font-bold">{g.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: GOVERNANCE */}
        {activeTab === "governance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  Ethiopian PPPA Directive No. 433/2021 — 5-Tier Bid Preparation &amp; Submission Seal
                </h3>
                <p className="text-xs text-slate-500">
                  የጨረታ ዝግጅት፣ የዋስትና ማረጋገጫ እና የ5-ደረጃ ማጽደቂያ መዋቅር
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                {
                  tier: "1. Senior QS & Cost Estimator",
                  am: "ያዘጋጀው የዋጋ ግምት መሐንዲስ",
                  desc: "Builds unit-rate BOQ build-up, site visit reconnaissance & haulage assumptions.",
                },
                {
                  tier: "2. Technical & Engineering Head",
                  am: "የቴክኒክ ፕሮፖዛል አረጋጋጭ",
                  desc: "Certifies methodology statement, key personnel CVs, and plant mobilization list.",
                },
                {
                  tier: "3. Treasury & Finance Director",
                  am: "የጨረታ ዋስትና አረጋጋጭ",
                  desc: "Issues CBE/Awash Bid Bond or CPO check & validates cash-flow capacity.",
                },
                {
                  tier: "4. Commercial & Legal Director",
                  am: "የጨረታ ኮሚቴ ገምጋሚ",
                  desc: "Reviews contract deviations, tax clearance, and PPPA eligibility compliance.",
                },
                {
                  tier: "5. Managing Director / CEO",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  desc: "Fixes final commercial markup and seals Technical & Financial Envelopes.",
                },
              ].map((t, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="font-bold">{t.tier}</div>
                  <div className="text-[11px] text-sky-700 dark:text-sky-400">
                    {t.am}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectBid && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono font-bold text-sky-600 dark:text-sky-400">
                  OF/AGA/CON/004 &bull; MODEL CA-BP
                </span>
                <h3 className="text-lg font-black">
                  {inspectBid.bidCode} — {inspectBid.projectName}
                </h3>
              </div>
              <button
                onClick={() => setInspectBid(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div>
                  <div className="text-slate-500">Client / Employer</div>
                  <div className="font-bold">{inspectBid.clientName}</div>
                </div>
                <div>
                  <div className="text-slate-500">BOQ Financial Offer</div>
                  <div className="font-mono font-bold">
                    {inspectBid.boqAmount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Submission Deadline</div>
                  <div className="font-mono font-bold">
                    {formatDeterministicDate(inspectBid.submissionDate)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Envelope Readiness</div>
                  <div className="font-mono font-bold">
                    {inspectBid.readinessPct}% ({inspectBid.status})
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setPrintBid(inspectBid);
                    setInspectBid(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Tender Dossier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printBid && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Certificate
              </button>
              <button
                onClick={() => setPrintBid(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-2 border-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: OF/AGA/CON/004</div>
                  <div>Model: MODEL CA-BP</div>
                  <div>Bid Code: {printBid.bidCode}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  TENDER AUTHORIZATION, QUALIFICATION &amp; BID SECURITY DOSSIER
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የጨረታ ዝግጅት፣ የቴክኒክ ብቃት እና የጨረታ ዋስትና ማረጋገጫ ሰነድ (PPPA Dir. 433/2021)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Project / ፕሮጀክት:</b> {printBid.projectName}
                </div>
                <div>
                  <b>Employer / አሰሪ:</b> {printBid.clientName}
                </div>
                <div>
                  <b>Submission Date / ቀን:</b>{" "}
                  {formatDeterministicDate(printBid.submissionDate)}
                </div>
                <div>
                  <b>BOQ Financial Offer:</b>{" "}
                  {printBid.boqAmount.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  ETB
                </div>
                <div>
                  <b>Technical Qualification:</b>{" "}
                  {printBid.technicalPass ? "PASSED" : "PENDING"} &bull;{" "}
                  <b>Site Visit:</b>{" "}
                  {printBid.siteVisitDone ? "DONE" : "PENDING"}
                </div>
                <div>
                  <b>Bid Bond / CPO:</b>{" "}
                  {printBid.bankGuarantee ? "SECURED" : "NOT ISSUED"} &bull;{" "}
                  <b>Outcome:</b> {printBid.status}
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  { role: "1. Estimator / QS", am: "ያዘጋጀው" },
                  { role: "2. Technical Head", am: "የቴክኒክ አረጋጋጭ" },
                  { role: "3. Finance / CPO", am: "ፋይናንስ ዋስትና" },
                  { role: "4. Legal & Commercial", am: "የጨረታ ኮሚቴ" },
                  { role: "5. Managing Dir.", am: "ዋና ሥራ አስኪያጅ" },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-6 border-t border-slate-400 pt-1 text-slate-500">
                      Sign / Date
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
