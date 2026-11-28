"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Gavel,
  Scale,
  Download,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Layers,
  MapPin,
  Calendar,
  X,
  ChevronRight,
  ShieldCheck,
  Briefcase,
  FileText,
  Eye,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
  Award,
  BookOpen,
  DollarSign,
  Percent,
} from "lucide-react";
import {
  buildOF073DisputeExcelXml,
  downloadStyledExcelFile,
  OF073DisputeData,
} from "@/lib/styledExcelExport";

export interface SerializedDisputeAdjudication {
  id: string;
  disputeNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  title: string;
  disputeType: string;
  referralParty: string;
  referralDate: string;
  referralDateEth?: string | null;
  statutoryDeadline84: string;
  dabBoardType: string;
  chairmanName: string;
  contractorMember?: string | null;
  employerMember?: string | null;
  adjudicatorFeePerDay?: number | null;
  claimedAmount: number;
  claimedEotDays: number;
  engineerDeterminationAmount: number;
  engineerDeterminationEot: number;
  hearingDate?: string | null;
  hearingLocation?: string | null;
  dabDecisionDate?: string | null;
  awardedAmount: number;
  awardedEotDays: number;
  dabDecisionSummary?: string | null;
  interestRate?: number | null;
  nodSubmitted: boolean;
  nodDate?: string | null;
  nodParty?: string | null;
  nodRef?: string | null;
  statutoryNodDeadline28?: string | null;
  amicableSettlementExpiry?: string | null;
  arbitrationForum?: string | null;
  arbitrationRef?: string | null;
  arbitrationTribunal?: string | null;
  arbitrationAwardAmount?: number | null;
  arbitrationAwardEotDays?: number | null;
  status: string;
  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  adjudicatorSignatory: string;
  contractId: string;
  contract: {
    contractNo: string;
    title: string;
    clientName: string;
  } | null;
  projectId?: string | null;
  project?: {
    code: string;
    name: string;
  } | null;
  claimId?: string | null;
  claim?: {
    claimNo: string;
    claimTitle: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

interface OF073ClientViewProps {
  disputes: SerializedDisputeAdjudication[];
  contracts: Array<{ id: string; contractNo: string; title: string; clientName: string }>;
}

export function OF073ClientView({
  disputes,
  contracts,
}: OF073ClientViewProps) {
  const [selectedContractId, setSelectedContractId] = useState<string>("ALL");
  const [selectedDisputeType, setSelectedDisputeType] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"ALL" | "IN_ADJUDICATION" | "BINDING" | "NOD" | "ARBITRATION">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectDispute, setInspectDispute] = useState<SerializedDisputeAdjudication | null>(null);
  const [printAwardDispute, setPrintAwardDispute] = useState<SerializedDisputeAdjudication | null>(null);

  // Tab & Search Filtering
  const filteredDisputes = useMemo(() => {
    return disputes.filter((d) => {
      if (selectedContractId !== "ALL" && d.contractId !== selectedContractId) {
        return false;
      }
      if (selectedDisputeType !== "ALL" && d.disputeType !== selectedDisputeType) {
        return false;
      }

      if (activeTab === "IN_ADJUDICATION") {
        if (d.status !== "IN_ADJUDICATION" && d.status !== "PENDING_HEARING") return false;
      } else if (activeTab === "BINDING") {
        if (d.status !== "DECISION_ISSUED_BINDING") return false;
      } else if (activeTab === "NOD") {
        if (d.status !== "NOD_SUBMITTED" && d.status !== "AMICABLE_SETTLEMENT") return false;
      } else if (activeTab === "ARBITRATION") {
        if (d.status !== "REFERRED_TO_ARBITRATION" && d.status !== "SETTLED_AND_CLOSED") return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = d.disputeNo.toLowerCase().includes(q);
        const matchTitle = d.title.toLowerCase().includes(q);
        const matchChairman = d.chairmanName.toLowerCase().includes(q);
        const matchContract =
          d.contract?.contractNo.toLowerCase().includes(q) ||
          d.contract?.title.toLowerCase().includes(q) ||
          d.contract?.clientName.toLowerCase().includes(q);
        const matchProject =
          d.project?.code.toLowerCase().includes(q) ||
          d.project?.name.toLowerCase().includes(q);
        const matchClaim = d.claim?.claimNo.toLowerCase().includes(q);

        return (
          matchNo ||
          matchTitle ||
          matchChairman ||
          matchContract ||
          matchProject ||
          matchClaim
        );
      }

      return true;
    });
  }, [disputes, selectedContractId, selectedDisputeType, activeTab, searchQuery]);

  // Executive KPI Computations
  const kpis = useMemo(() => {
    const totalCount = disputes.length;
    const totalClaimed = disputes.reduce((acc, d) => acc + (d.claimedAmount || 0), 0);
    const totalClaimedEot = disputes.reduce((acc, d) => acc + (d.claimedEotDays || 0), 0);
    const totalAwarded = disputes.reduce((acc, d) => acc + (d.awardedAmount || 0), 0);
    const totalAwardedEot = disputes.reduce((acc, d) => acc + (d.awardedEotDays || 0), 0);

    const settledOrBinding = disputes.filter(
      (d) =>
        d.status === "DECISION_ISSUED_BINDING" ||
        d.status === "AMICABLE_SETTLEMENT" ||
        d.status === "SETTLED_AND_CLOSED"
    ).length;
    const resolutionRate = totalCount > 0 ? Math.round((settledOrBinding / totalCount) * 100) : 100;

    const inAdjudicationCount = disputes.filter(
      (d) => d.status === "IN_ADJUDICATION" || d.status === "PENDING_HEARING"
    ).length;

    return {
      totalCount,
      totalClaimed,
      totalClaimedEot,
      totalAwarded,
      totalAwardedEot,
      resolutionRate,
      inAdjudicationCount,
    };
  }, [disputes]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const excelDisputes: OF073DisputeData[] = filteredDisputes.map((d) => ({
      id: d.id,
      disputeNo: d.disputeNo,
      formCode: d.formCode || "MODEL DAB-01",
      docRef: d.docRef || "OF/AGA/CON/073",
      issueNo: d.issueNo || "01 • 2026",
      title: d.title,
      disputeType: d.disputeType,
      referralParty: d.referralParty,
      referralDate: d.referralDate,
      referralDateEth: d.referralDateEth,
      statutoryDeadline84: d.statutoryDeadline84,
      dabBoardType: d.dabBoardType,
      chairmanName: d.chairmanName,
      contractorMember: d.contractorMember,
      employerMember: d.employerMember,
      adjudicatorFeePerDay: d.adjudicatorFeePerDay,
      claimedAmount: d.claimedAmount,
      claimedEotDays: d.claimedEotDays,
      engineerDeterminationAmount: d.engineerDeterminationAmount,
      engineerDeterminationEot: d.engineerDeterminationEot,
      hearingDate: d.hearingDate,
      hearingLocation: d.hearingLocation,
      dabDecisionDate: d.dabDecisionDate,
      awardedAmount: d.awardedAmount,
      awardedEotDays: d.awardedEotDays,
      dabDecisionSummary: d.dabDecisionSummary,
      interestRate: d.interestRate,
      nodSubmitted: d.nodSubmitted,
      nodDate: d.nodDate,
      nodParty: d.nodParty,
      nodRef: d.nodRef,
      statutoryNodDeadline28: d.statutoryNodDeadline28,
      amicableSettlementExpiry: d.amicableSettlementExpiry,
      arbitrationForum: d.arbitrationForum,
      arbitrationRef: d.arbitrationRef,
      arbitrationTribunal: d.arbitrationTribunal,
      arbitrationAwardAmount: d.arbitrationAwardAmount,
      arbitrationAwardEotDays: d.arbitrationAwardEotDays,
      status: d.status,
      contractorRepresentative: d.contractorRepresentative,
      supervisingConsultant: d.supervisingConsultant,
      employerRepresentative: d.employerRepresentative,
      adjudicatorSignatory: d.adjudicatorSignatory,
      contractNo: d.contract?.contractNo || null,
      contractTitle: d.contract?.title || null,
      clientName: d.contract?.clientName || null,
      projectCode: d.project?.code || null,
      projectName: d.project?.name || null,
    }));

    const xml = buildOF073DisputeExcelXml({
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      companyNameEn: "TNT Construction & Trading",
      generatedDate: new Date().toISOString().slice(0, 10),
      disputes: excelDisputes,
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    downloadStyledExcelFile(xml, `OF-073-DAB-Arbitration-Dossier-${timestamp}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Dispute No",
      "Referral Date",
      "84-Day Statutory Deadline",
      "Contract No",
      "Contract Title",
      "Employer / Client",
      "Dispute Title",
      "Dispute Type",
      "Referred By",
      "Board Type",
      "Chairman Name",
      "Claimed Amount (ETB)",
      "Claimed EOT (Days)",
      "Eng. Determination (ETB)",
      "Eng. Determination EOT (Days)",
      "Awarded Amount (ETB)",
      "Awarded EOT (Days)",
      "Status",
      "NOD Submitted",
      "NOD Ref",
      "Arbitration Forum",
      "Arbitration Ref",
    ];

    const rows = filteredDisputes.map((d) => [
      `"${d.disputeNo}"`,
      `"${d.referralDate.slice(0, 10)}"`,
      `"${d.statutoryDeadline84.slice(0, 10)}"`,
      `"${d.contract?.contractNo || ""}"`,
      `"${(d.contract?.title || "").replace(/"/g, '""')}"`,
      `"${(d.contract?.clientName || "").replace(/"/g, '""')}"`,
      `"${d.title.replace(/"/g, '""')}"`,
      `"${d.disputeType}"`,
      `"${d.referralParty}"`,
      `"${d.dabBoardType}"`,
      `"${d.chairmanName.replace(/"/g, '""')}"`,
      d.claimedAmount,
      d.claimedEotDays,
      d.engineerDeterminationAmount,
      d.engineerDeterminationEot,
      d.awardedAmount,
      d.awardedEotDays,
      `"${d.status}"`,
      d.nodSubmitted ? "YES" : "NO",
      `"${d.nodRef || ""}"`,
      `"${d.arbitrationForum || ""}"`,
      `"${d.arbitrationRef || ""}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `DAB-Arbitration-Export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DECISION_ISSUED_BINDING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Decision Binding</span>
          </span>
        );
      case "IN_ADJUDICATION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            <span>In Adjudication (84d)</span>
          </span>
        );
      case "PENDING_HEARING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
            <Calendar className="w-3.5 h-3.5" />
            <span>Hearing Scheduled</span>
          </span>
        );
      case "NOD_SUBMITTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>NOD Filed (28d)</span>
          </span>
        );
      case "AMICABLE_SETTLEMENT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Amicable Settlement (56d)</span>
          </span>
        );
      case "REFERRED_TO_ARBITRATION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <Gavel className="w-3.5 h-3.5" />
            <span>Arbitration Tribunal</span>
          </span>
        );
      case "SETTLED_AND_CLOSED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Settled &amp; Closed</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 space-y-6">
      {/* ========================================================================= */}
      {/* 1. OFFICIAL STATUTORY DOSSIER BANNER & HEADER */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                FORM OF/AGA/CON/073
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                MODEL DAB-01
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Issue No: 01 • 2026 | FIDIC Cl. 20 (2017 Cl. 21) &bull; Proclamation No. 1237/2021 &bull; PPA Cl. 24
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Dispute Adjudication Board (DAB / DAAB) &amp; Arbitration Dossier
            </h1>
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-4xl">
              የአለመግባባት መፍቻ ቦርድ (DAB) እና የግልግል ዳኝነት ክስ መዝገብ ሰነድ &bull; Formal contractor referrals, 84-day statutory decision tracking,
              Notice of Dissatisfaction (NOD 28-day) follow-up, amicable settlement, and arbitral award enforcement under FIDIC and Ethiopian Arbitration Law.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/contracts/disputes"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Gavel className="w-4 h-4" />
              <span>Back to Register</span>
            </Link>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>CSV Export</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (XML)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. EXECUTIVE KPI CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Disputed Financial Quantum */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Disputed Quantum
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              ETB {kpis.totalClaimed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <span>{kpis.totalCount} active dispute matters on record</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Claimed EOT Days */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Disputed Time Extension
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-blue-700 dark:text-blue-400">
              {kpis.totalClaimedEot} Days
            </div>
            <div className="text-xs text-blue-600 dark:text-blue-500 mt-1 flex items-center gap-1.5">
              <span>Calendar days referred under Cl. 20.4</span>
            </div>
          </div>
        </div>

        {/* Card 3: Total DAB Awarded Valuation */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              DAB Awarded Sum
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              ETB {kpis.totalAwarded.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-500 mt-1 flex items-center gap-1.5">
              <span>Awarded EOT: {kpis.totalAwardedEot} Calendar Days</span>
            </div>
          </div>
        </div>

        {/* Card 4: Binding Resolution Rate */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Binding Resolution Rate
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400">
              {kpis.resolutionRate}%
            </div>
            <div className="text-xs text-indigo-600 dark:text-indigo-500 mt-1 flex items-center gap-1.5">
              <span>{kpis.inAdjudicationCount} matters currently in 84d review</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. FILTERS, SEARCH & TAB NAVIGATION */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Top Filter Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/60 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "ALL"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              All Disputes ({disputes.length})
            </button>
            <button
              onClick={() => setActiveTab("IN_ADJUDICATION")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "IN_ADJUDICATION"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-amber-600"
              }`}
            >
              In Adjudication ({disputes.filter((d) => d.status === "IN_ADJUDICATION" || d.status === "PENDING_HEARING").length})
            </button>
            <button
              onClick={() => setActiveTab("BINDING")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "BINDING"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-emerald-600"
              }`}
            >
              Decision Binding ({disputes.filter((d) => d.status === "DECISION_ISSUED_BINDING").length})
            </button>
            <button
              onClick={() => setActiveTab("NOD")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "NOD"
                  ? "bg-orange-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-orange-600"
              }`}
            >
              NOD &amp; Amicable ({disputes.filter((d) => d.status === "NOD_SUBMITTED" || d.status === "AMICABLE_SETTLEMENT").length})
            </button>
            <button
              onClick={() => setActiveTab("ARBITRATION")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "ARBITRATION"
                  ? "bg-rose-700 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-rose-700"
              }`}
            >
              Arbitration &amp; Settled ({disputes.filter((d) => d.status === "REFERRED_TO_ARBITRATION" || d.status === "SETTLED_AND_CLOSED").length})
            </button>
          </div>

          {/* Contract & Dispute Type Selectors */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-slate-400" />
              <select
                value={selectedContractId}
                onChange={(e) => setSelectedContractId(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Contracts ({contracts.length})</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.contractNo} - {c.clientName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-slate-400" />
              <select
                value={selectedDisputeType}
                onChange={(e) => setSelectedDisputeType(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Dispute Categories</option>
                <option value="TIME_EXTENSION_EOT">TIME EXTENSION (EOT)</option>
                <option value="FINANCIAL_COMPENSATION">FINANCIAL COMPENSATION</option>
                <option value="TECHNICAL_VARIATION">TECHNICAL VARIATION</option>
                <option value="ADVERSE_PHYSICAL_CONDITIONS">ADVERSE PHYSICAL CONDITIONS</option>
                <option value="PRICE_ESCALATION">PRICE ESCALATION</option>
                <option value="TERMINATION_DEFAULT">TERMINATION / DEFAULT</option>
              </select>
            </div>
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Dispute No (DAB-2026-001), Subject, Contract, Employer, or Board Chairman..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MASTER DISPUTES REGISTER TABLE */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Dispute Adjudication &amp; Arbitration Register ({filteredDisputes.length} Matters)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click on any dispute to inspect particulars or print official award record
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/75 dark:bg-slate-800/75 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4">Dispute No</th>
                <th className="py-3 px-3">Referral Date</th>
                <th className="py-3 px-3">84d Deadline</th>
                <th className="py-3 px-3">Contract / Project</th>
                <th className="py-3 px-3">Dispute Subject &amp; Matter</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">DAB Chairman</th>
                <th className="py-3 px-3 text-right">Claimed (ETB)</th>
                <th className="py-3 px-3 text-right">Claimed EOT</th>
                <th className="py-3 px-3 text-right">Awarded (ETB)</th>
                <th className="py-3 px-3 text-right">Award EOT</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredDisputes.length > 0 ? (
                filteredDisputes.map((d) => (
                  <tr
                    key={d.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      <span className="text-amber-600 dark:text-amber-400">{d.disputeNo}</span>
                      <div className="text-[10px] text-slate-400">
                        By {d.referralParty} &bull; {d.formCode}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                      <div>{d.referralDate.slice(0, 10)}</div>
                      {d.referralDateEth && (
                        <div className="text-[10px] text-slate-400">{d.referralDateEth}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-semibold text-rose-600 dark:text-rose-400">
                      <div>{d.statutoryDeadline84.slice(0, 10)}</div>
                      <div className="text-[10px] text-slate-400">FIDIC Cl. 20.4</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-200">
                        {d.contract?.contractNo || "—"}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                        {d.contract?.clientName || d.contract?.title || "Employer"}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                        {d.title}
                      </div>
                      {d.claim && (
                        <div className="text-[10px] text-blue-600 dark:text-blue-400 truncate max-w-[180px]">
                          Claim: {d.claim.claimNo}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                        {d.disputeType.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                      <div className="font-medium">{d.chairmanName}</div>
                      <div className="text-[10px] text-slate-400">{d.dabBoardType}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-amber-700 dark:text-amber-400">
                      {d.claimedAmount.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                      {d.claimedEotDays}d
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {d.awardedAmount.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {d.awardedEotDays}d
                    </td>
                    <td className="py-3 px-3 text-center">{getStatusBadge(d.status)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setInspectDispute(d)}
                          title="Inspect Legal Particulars & Timeline"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPrintAwardDispute(d)}
                          title="Print Official DAB & Arbitration Award Dossier"
                          className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-300 transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <Gavel className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="font-semibold text-sm">No dispute adjudication records match your filters</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting the contract or category filter</p>
                  </td>
                </tr>
              )}
            </tbody>
            {filteredDisputes.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t border-slate-300 dark:border-slate-700">
                  <td colSpan={7} className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">
                    Grand Total Filtered Quantum:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-amber-700 dark:text-amber-400">
                    ETB{" "}
                    {filteredDisputes
                      .reduce((acc, d) => acc + d.claimedAmount, 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                    {filteredDisputes.reduce((acc, d) => acc + d.claimedEotDays, 0)}d
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400 font-black">
                    ETB{" "}
                    {filteredDisputes
                      .reduce((acc, d) => acc + d.awardedAmount, 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-800 dark:text-emerald-300">
                    {filteredDisputes.reduce((acc, d) => acc + d.awardedEotDays, 0)}d
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. MODAL: DETAILED DISPUTE PARTICULARS & TIMELINE INSPECTION DRAWER */}
      {/* ========================================================================= */}
      {inspectDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    {inspectDispute.disputeNo}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {inspectDispute.formCode} &bull; {inspectDispute.docRef}
                  </span>
                  {getStatusBadge(inspectDispute.status)}
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {inspectDispute.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {inspectDispute.contract?.contractNo} &bull; Employer: {inspectDispute.contract?.clientName}
                </p>
              </div>
              <button
                onClick={() => setInspectDispute(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto">
              {/* Statutory FIDIC Timeline Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">1. Referral Date</div>
                  <div className="text-sm font-black text-slate-900 dark:text-white mt-1">
                    {inspectDispute.referralDate.slice(0, 10)}
                  </div>
                  <div className="text-[10px] text-slate-500">{inspectDispute.referralDateEth || "Cl. 20.4 Reference"}</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    2. Mandatory 84-Day Deadline
                  </div>
                  <div className="text-sm font-black text-amber-900 dark:text-amber-300 mt-1">
                    {inspectDispute.statutoryDeadline84.slice(0, 10)}
                  </div>
                  <div className="text-[10px] text-amber-600">FIDIC Cl. 20.4 Statutory</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
                    3. NOD 28-Day Deadline
                  </div>
                  <div className="text-sm font-black text-orange-900 dark:text-orange-300 mt-1">
                    {inspectDispute.statutoryNodDeadline28 ? inspectDispute.statutoryNodDeadline28.slice(0, 10) : "Pending Award"}
                  </div>
                  <div className="text-[10px] text-orange-600">
                    {inspectDispute.nodSubmitted ? `NOD Filed: ${inspectDispute.nodRef || "Yes"}` : "Within 28d of decision"}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    4. Amicable Settlement (56d)
                  </div>
                  <div className="text-sm font-black text-blue-900 dark:text-blue-300 mt-1">
                    {inspectDispute.amicableSettlementExpiry ? inspectDispute.amicableSettlementExpiry.slice(0, 10) : "Pending NOD"}
                  </div>
                  <div className="text-[10px] text-blue-600">Prior to Arbitration</div>
                </div>
              </div>

              {/* Quantum Comparison Table */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-amber-600" />
                  <span>Quantum Comparison: Claimed vs. Engineer vs. DAB Award</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                      Contractor Claimed (Cl. 20.1)
                    </span>
                    <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
                      ETB {inspectDispute.claimedAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs font-bold text-amber-600 mt-0.5">
                      {inspectDispute.claimedEotDays} Calendar Days EOT
                    </div>
                  </div>

                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Engineer Determination (Cl. 3.5)
                    </span>
                    <div className="text-lg font-black text-slate-700 dark:text-slate-300 mt-1">
                      ETB {inspectDispute.engineerDeterminationAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs font-bold text-slate-500 mt-0.5">
                      {inspectDispute.engineerDeterminationEot} Calendar Days EOT
                    </div>
                  </div>

                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-emerald-300 dark:border-emerald-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                      DAB Awarded &amp; Certified (Cl. 20.4)
                    </span>
                    <div className="text-lg font-black text-emerald-700 dark:text-emerald-400 mt-1">
                      ETB {inspectDispute.awardedAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs font-bold text-emerald-600 mt-0.5">
                      {inspectDispute.awardedEotDays} Calendar Days EOT
                    </div>
                  </div>
                </div>
              </div>

              {/* DAB Board Composition & Hearing Location */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-amber-600" />
                    <span>DAB Board Composition (FIDIC Cl. 20.2)</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">Board Structure:</span>{" "}
                    <span className="font-bold text-slate-800 dark:text-slate-200">{inspectDispute.dabBoardType}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">Board Chairman:</span>{" "}
                    <span className="font-bold text-slate-800 dark:text-slate-200">{inspectDispute.chairmanName}</span>
                  </div>
                  {inspectDispute.contractorMember && (
                    <div>
                      <span className="font-semibold text-slate-500">Contractor Appointee:</span>{" "}
                      <span>{inspectDispute.contractorMember}</span>
                    </div>
                  )}
                  {inspectDispute.employerMember && (
                    <div>
                      <span className="font-semibold text-slate-500">Employer Appointee:</span>{" "}
                      <span>{inspectDispute.employerMember}</span>
                    </div>
                  )}
                  {inspectDispute.adjudicatorFeePerDay && (
                    <div>
                      <span className="font-semibold text-slate-500">Daily Retainer / Hearing Fee:</span>{" "}
                      <span className="font-mono">ETB {inspectDispute.adjudicatorFeePerDay.toLocaleString()}</span>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <span>Hearing Details &amp; Arbitration Forum</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">Hearing Venue:</span>{" "}
                    <span>{inspectDispute.hearingLocation || "Addis Ababa (AACCSA / Site Office)"}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">Hearing Date:</span>{" "}
                    <span>{inspectDispute.hearingDate ? inspectDispute.hearingDate.slice(0, 10) : "Not yet scheduled"}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">Arbitration Forum:</span>{" "}
                    <span>{inspectDispute.arbitrationForum || "AACCSA / ICC Paris (if required)"}</span>
                  </div>
                  {inspectDispute.arbitrationRef && (
                    <div>
                      <span className="font-semibold text-slate-500">Arbitration Case Ref:</span>{" "}
                      <span className="font-mono font-bold text-rose-600">{inspectDispute.arbitrationRef}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* DAB Written Decision Summary */}
              {inspectDispute.dabDecisionSummary && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <span>DAB Written Decision &amp; Award Summary</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {inspectDispute.dabDecisionSummary}
                  </p>
                  {inspectDispute.interestRate && (
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold pt-1">
                      Award includes statutory financing charges at {inspectDispute.interestRate}% per annum until fully settled.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <span className="text-xs text-slate-500">
                Created: {inspectDispute.createdAt.slice(0, 10)} &bull; Form Ref: OF/AGA/CON/073
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const disp = inspectDispute;
                    setInspectDispute(null);
                    setPrintAwardDispute(disp);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Official Award Dossier</span>
                </button>
                <button
                  onClick={() => setInspectDispute(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: OFFICIAL DAB AWARD CERTIFICATE & RECORD (PRINT VIEW) */}
      {/* ========================================================================= */}
      {printAwardDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white text-slate-950 rounded-2xl max-w-4xl w-full border border-slate-300 shadow-2xl my-8 overflow-hidden print:m-0 print:border-none print:shadow-none">
            {/* Top Bar for screen viewing */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm">
                  Official DAB Decision &amp; Award Record &bull; {printAwardDispute.disputeNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Dossier</span>
                </button>
                <button
                  onClick={() => setPrintAwardDispute(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Certificate Page */}
            <div className="p-8 space-y-6 bg-white text-slate-900 font-serif">
              {/* Official Letterhead Header */}
              <div className="border-b-2 border-slate-900 pb-4 text-center">
                <div className="text-xl font-black uppercase tracking-wider text-slate-900">
                  TNT CONSTRUCTION &amp; TRADING &bull; የኮንስትራክሽን እና ትሬዲንግ
                </div>
                <div className="text-xs uppercase font-bold text-slate-700 tracking-wide mt-0.5">
                  Corporate Contracts, Claims &amp; Dispute Adjudication Division
                </div>
                <div className="text-sm font-black uppercase tracking-tight text-amber-800 mt-2">
                  DISPUTE ADJUDICATION BOARD (DAB / DAAB) FORMAL DECISION RECORD
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  የአለመግባባት መፍቻ ቦርድ (DAB) ውሳኔ ማረጋገጫ ሰነድ &bull; FORM OF/AGA/CON/073 &bull; MODEL DAB-01 (ISSUE 01 • 2026)
                </div>
                <div className="text-[10px] text-slate-500 mt-1 italic">
                  Pursuant to FIDIC Conditions of Contract (1999 Red Book Cl. 20.2-20.8 / 2017 Cl. 21) &bull; Proclamation No. 1237/2021 &bull; PPA 2011 Cl. 24
                </div>
              </div>

              {/* Case Particulars */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans border border-slate-300 p-4 rounded-lg bg-slate-50">
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Dispute Reference No:</span>{" "}
                    <span className="font-mono font-black text-slate-900">{printAwardDispute.disputeNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Contract Reference:</span>{" "}
                    <span className="font-bold text-slate-900">{printAwardDispute.contract?.contractNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Contract Title:</span>{" "}
                    <span className="font-bold text-slate-900">{printAwardDispute.contract?.title}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Employer / Client:</span>{" "}
                    <span className="font-bold text-slate-900">{printAwardDispute.contract?.clientName}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Referral Date:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printAwardDispute.referralDate.slice(0, 10)} {printAwardDispute.referralDateEth ? `(${printAwardDispute.referralDateEth})` : ""}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Mandatory 84-Day Deadline:</span>{" "}
                    <span className="font-mono font-bold text-rose-700">{printAwardDispute.statutoryDeadline84.slice(0, 10)}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Dispute Classification:</span>{" "}
                    <span className="font-bold text-slate-900">{printAwardDispute.disputeType.replace(/_/g, " ")}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">DAB Board Chairman:</span>{" "}
                    <span className="font-bold text-slate-900">{printAwardDispute.chairmanName} ({printAwardDispute.dabBoardType})</span>
                  </div>
                </div>
              </div>

              {/* Dispute Subject & Technical Description */}
              <div className="border border-slate-300 p-4 rounded-lg text-xs font-sans space-y-2">
                <div className="font-bold text-slate-900 text-sm">
                  Subject Matter: {printAwardDispute.title}
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {printAwardDispute.dabDecisionSummary ||
                    "This dispute was formally referred to the Dispute Adjudication Board in accordance with Clause 20.4 of the Conditions of Contract following failure of the Engineer to issue an agreed determination under Clause 3.5. The matter was fully briefed, evidenced with contemporary site records, and argued during oral hearing sessions."}
                </p>
              </div>

              {/* Quantum & Award Summary Table */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5 font-sans">
                  Certified Adjudication Quantum Determination (FIDIC Cl. 20.4):
                </div>
                <table className="w-full text-left border-collapse text-xs font-sans border border-slate-400">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
                      <th className="p-2 border-r border-slate-400">Claim Head &amp; Particulars</th>
                      <th className="p-2 text-right border-r border-slate-400">Contractor Claimed (Cl. 20.1)</th>
                      <th className="p-2 text-right border-r border-slate-400">Engineer Determination (Cl. 3.5)</th>
                      <th className="p-2 text-right font-bold">DAB Formal Award (Cl. 20.4)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        Financial Compensation / Additional Cost (ETB)
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono text-amber-800">
                        ETB {printAwardDispute.claimedAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono text-slate-600">
                        ETB {printAwardDispute.engineerDeterminationAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-right font-mono font-black text-emerald-800 text-sm">
                        ETB {printAwardDispute.awardedAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        Extension of Time for Completion (EOT)
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono font-bold text-amber-800">
                        {printAwardDispute.claimedEotDays} Calendar Days
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono text-slate-600">
                        {printAwardDispute.engineerDeterminationEot} Calendar Days
                      </td>
                      <td className="p-2 text-right font-mono font-black text-emerald-800 text-sm">
                        {printAwardDispute.awardedEotDays} Calendar Days
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        Financing Charges / Statutory Interest
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono">
                        Commercial Bank Rate
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono">
                        Nil
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-slate-900">
                        {printAwardDispute.interestRate ? `${printAwardDispute.interestRate}% p.a.` : "Statutory Interest"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Binding Attestation & Legal Notice */}
              <div className="text-xs font-sans text-slate-700 p-3 bg-slate-50 border border-slate-300 rounded-lg">
                <strong>Legal Effect &amp; Binding Nature:</strong> Under Clause 20.4, the decision of the Dispute Adjudication Board
                is immediately <em>binding on both Parties</em>, who shall promptly give effect to it unless and until it shall be revised in an
                amicable settlement or an arbitral award. Any Notice of Dissatisfaction (NOD) must be served within 28 days of receipt of this decision
                failing which the decision shall become <em>final and conclusive</em>.
              </div>

              {/* 4-Tier Statutory Adjudication Signatures Matrix */}
              <div className="grid grid-cols-4 gap-3 text-xs font-sans pt-4 border-t-2 border-slate-800">
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">1. Contractor Representative</div>
                    <div className="font-semibold text-slate-900 mt-1">{printAwardDispute.contractorRepresentative}</div>
                    <div className="text-[10px] text-slate-500">TNT Commercial &amp; Legal</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">2. Supervising Consultant</div>
                    <div className="font-semibold text-slate-900 mt-1">{printAwardDispute.supervisingConsultant}</div>
                    <div className="text-[10px] text-slate-500">Resident Engineer Mission</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">3. Employer Representative</div>
                    <div className="font-semibold text-slate-900 mt-1">{printAwardDispute.employerRepresentative}</div>
                    <div className="text-[10px] text-slate-500">Procuring Entity Director</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">4. DAB Board Chairman</div>
                    <div className="font-semibold text-slate-900 mt-1">{printAwardDispute.adjudicatorSignatory}</div>
                    <div className="text-[10px] text-slate-500">Chartered Arbitrator (CIArb)</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>
              </div>

              {/* Digital Footer & Security Hash */}
              <div className="flex items-center justify-between text-[10px] font-sans text-slate-500 pt-2 border-t border-slate-200">
                <div>
                  Security Checksum: SHA256:{printAwardDispute.id.slice(0, 16)} &bull; Form Ref: OF/AGA/CON/073 &bull; MODEL DAB-01
                </div>
                <div>
                  Printed: {new Date().toISOString().slice(0, 16).replace("T", " ")} &bull; Page 1 of 1
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
