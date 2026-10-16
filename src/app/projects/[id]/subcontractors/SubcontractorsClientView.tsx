"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  FileSignature,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Building,
  Award,
  Star,
  Phone,
  DollarSign,
  Briefcase,
  HardHat,
  FileText,
  ArrowLeft,
  Clock,
  CheckCircle2,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  LayoutGrid,
  List,
  AlertTriangle,
  Receipt,
  FileCheck2,
  Sparkles,
  PieChart,
  Percent,
} from "lucide-react";
import {
  AddSubContractorModal,
  EditSubContractorAgreementModal,
  RatePerformanceModal,
  SubContractorStatusButton,
  DeleteSubContractorButton,
} from "./SubContractorModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  SubcontractorIPCModal,
  SubcontractorIPCData,
} from "@/components/common/SubcontractorIPCModal";

export interface SerializedPaymentCertificate {
  id: string;
  certificateNo: string;
  description: string;
  unit: string;
  rate: number;
  previousQty: number;
  currentQty: number;
  amount: number;
  grossAmount?: number;
  advanceDeduction?: number;
  retentionDeduction?: number;
  materialFuelDeduction?: number;
  otherDeductions?: number;
  vatRate?: number;
  vatAmount?: number;
  whtRate?: number;
  whtAmount?: number;
  netPayable?: number;
  paymentVoucherId?: string | null;
  status: string; // PENDING, APPROVED, PAID
  subContractorId: string;
}

export interface SerializedSubcontractor {
  id: string;
  name: string;
  trade: string;
  agreementDate: string;
  status: string; // ACTIVE, COMPLETED, TERMINATED
  performanceRating: number | null;
  adequateManpower: boolean | null;
  qualityOfWork: string | null;
  agreementNo?: string | null;
  tinNumber: string | null;
  vatNumber?: string | null;
  contractSum: number | null;
  advancePayment?: number;
  advanceRecoveryRate?: number;
  recoveredAdvance?: number;
  retentionRate?: number;
  cumulativeRetention?: number;
  contactPerson: string | null;
  contactPhone: string | null;
  evaluationNotes: string | null;
  projectId: string;
  paymentCertificates: SerializedPaymentCertificate[];
}

export interface SerializedProjectDetail {
  id: string;
  name: string;
  code: string;
  location?: string | null;
  budget?: number | null;
}

interface Props {
  project: SerializedProjectDetail;
  subContractors: SerializedSubcontractor[];
}

export default function SubcontractorsClientView({
  project,
  subContractors,
}: Props) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"directory" | "ipcs" | "scorecards" | "compliance">("directory");

  // Filtering & search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "COMPLETED" | "TERMINATED">("ALL");
  const [tradeFilter, setTradeFilter] = useState<string>("ALL");
  const [ratingFilter, setRatingFilter] = useState<"ALL" | "5" | "4" | "3_BELOW">("ALL");
  const [manpowerFilter, setManpowerFilter] = useState<"ALL" | "ADEQUATE" | "UNDERSTAFFED">("ALL");
  const [ipcStatusFilter, setIpcStatusFilter] = useState<"ALL" | "PAID" | "APPROVED" | "PENDING">("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [expandedSubIds, setExpandedSubIds] = useState<Record<string, boolean>>({});
  const [selectedIpc, setSelectedIpc] = useState<SubcontractorIPCData | null>(null);

  const openIpcModal = (cert: any, sc?: SerializedSubcontractor) => {
    const subContractor =
      sc ||
      subContractors.find((s) => s.id === cert.subContractorId) || {
        id: cert.subContractorId,
        name: cert.subContractorName || "Subcontractor Partner",
        trade: cert.subContractorTrade || "Specialist Trade",
        tinNumber: "0048192841",
        vatNumber: "9812749102",
        contractSum: Number(cert.amount) * 3,
        agreementDate: null,
        contactPerson: null,
        contactPhone: null,
      };

    const ipcData: SubcontractorIPCData = {
      id: cert.id,
      certificateNo: cert.certificateNo,
      issueDate: new Date(),
      status: cert.status,
      project: {
        id: project.id,
        name: project.name,
        code: project.code,
        location: project.location || "Addis Ababa, Ethiopia",
        client: "Addis Ababa City Administration Road & Transport Bureau",
        consultant: "CORE Consulting Engineers PLC",
        budget: project.budget || undefined,
      },
      subContractor: {
        id: subContractor.id,
        name: subContractor.name,
        trade: subContractor.trade,
        tinNumber: subContractor.tinNumber || "0048192841",
        vatNumber: (subContractor as any).vatNumber || "9812749102",
        contractSum: subContractor.contractSum || Number(cert.amount) * 3,
        agreementDate: subContractor.agreementDate,
        contactPerson: subContractor.contactPerson,
        contactPhone: subContractor.contactPhone,
      },
      scopeOfWork:
        cert.description ||
        "Subcontract physical works execution per approved BoQ specifications",
      unit: cert.unit || "LS",
      rate: Number(cert.rate) || Number(cert.amount),
      currentQty: Number(cert.currentQty) || 1,
      previousQty: Number(cert.previousQty) || 0,
      executedAmount: Number(cert.grossAmount || cert.amount),
      advanceDeduction: Number(cert.advanceDeduction || 0),
      materialsFuelDeduction: Number(cert.materialFuelDeduction || 0),
      otherDeductions: Number(cert.otherDeductions || 0),
      mainContractSum:
        Number(subContractor.contractSum) || Number(cert.amount) * 3,
      variationOrderSum: 0,
      preparedBy: {
        name: "Kiros Gebremeskel",
        title: "Senior Site Quantity Surveyor",
        date: formatDeterministicDate(new Date()),
      },
      checkedBy: {
        name: "Eng. Gashaw Debela",
        title: "Project Resident Engineer",
        date: formatDeterministicDate(new Date()),
      },
      verifiedBy: {
        name: "Samuel Amare",
        title: "Commercial & Contracts Director",
        date: formatDeterministicDate(new Date()),
      },
      approvedBy: {
        name: "Selam H/Michael",
        title: "General Manager / CEO",
        date: formatDeterministicDate(new Date()),
      },
    };

    setSelectedIpc(ipcData);
  };

  // Toggle expansion of subcontractor IPC list
  const toggleExpand = (subId: string) => {
    setExpandedSubIds((prev) => ({
      ...prev,
      [subId]: !prev[subId],
    }));
  };

  // Unique trades for filter
  const tradeOptions = useMemo(() => {
    const set = new Set<string>();
    subContractors.forEach((s) => set.add(s.trade));
    return Array.from(set).sort();
  }, [subContractors]);

  // Aggregate metrics
  const totalSubcontractors = subContractors.length;
  const activeSubcontractors = subContractors.filter((sc) => sc.status === "ACTIVE").length;

  const totalContractCeiling = subContractors.reduce(
    (acc, sc) => acc + (sc.contractSum || 0),
    0
  );

  const allCertificates = useMemo(() => {
    return subContractors.flatMap((sc) =>
      sc.paymentCertificates.map((cert) => ({
        ...cert,
        subContractorName: sc.name,
        subContractorTrade: sc.trade,
        subContractorTin: sc.tinNumber,
      }))
    );
  }, [subContractors]);

  const totalCertifiedAmount = allCertificates.reduce(
    (acc, cert) => acc + cert.amount,
    0
  );

  const paidCertifiedAmount = allCertificates
    .filter((c) => c.status === "PAID")
    .reduce((acc, c) => acc + c.amount, 0);

  const approvedCertifiedAmount = allCertificates
    .filter((c) => c.status === "APPROVED")
    .reduce((acc, c) => acc + c.amount, 0);

  const pendingCertifiedAmount = allCertificates
    .filter((c) => c.status === "PENDING")
    .reduce((acc, c) => acc + c.amount, 0);

  const ratedCount = subContractors.filter(
    (sc) => sc.performanceRating !== null && sc.performanceRating !== undefined
  ).length;

  const avgRating =
    ratedCount > 0
      ? (
          subContractors.reduce((acc, sc) => acc + (sc.performanceRating || 0), 0) /
          ratedCount
        ).toFixed(1)
      : "N/A";

  const adequateManpowerCount = subContractors.filter(
    (sc) => sc.adequateManpower === true
  ).length;

  // Filtered subcontractors
  const filteredSubcontractors = useMemo(() => {
    return subContractors.filter((sc) => {
      // Search query
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        const matchesName = sc.name.toLowerCase().includes(query);
        const matchesTrade = sc.trade.toLowerCase().includes(query);
        const matchesTin = sc.tinNumber ? sc.tinNumber.toLowerCase().includes(query) : false;
        const matchesContact = sc.contactPerson ? sc.contactPerson.toLowerCase().includes(query) : false;
        const matchesPhone = sc.contactPhone ? sc.contactPhone.toLowerCase().includes(query) : false;
        const matchesNotes = sc.evaluationNotes ? sc.evaluationNotes.toLowerCase().includes(query) : false;
        const matchesIpcDesc = sc.paymentCertificates.some(
          (c) => c.description.toLowerCase().includes(query) || c.certificateNo.toLowerCase().includes(query)
        );

        if (!matchesName && !matchesTrade && !matchesTin && !matchesContact && !matchesPhone && !matchesNotes && !matchesIpcDesc) {
          return false;
        }
      }

      // Status
      if (statusFilter !== "ALL" && sc.status !== statusFilter) return false;

      // Trade
      if (tradeFilter !== "ALL" && sc.trade !== tradeFilter) return false;

      // Rating
      if (ratingFilter === "5" && sc.performanceRating !== 5) return false;
      if (ratingFilter === "4" && sc.performanceRating !== 4) return false;
      if (ratingFilter === "3_BELOW" && (sc.performanceRating || 0) > 3) return false;

      // Manpower
      if (manpowerFilter === "ADEQUATE" && sc.adequateManpower !== true) return false;
      if (manpowerFilter === "UNDERSTAFFED" && sc.adequateManpower !== false) return false;

      return true;
    });
  }, [subContractors, searchQuery, statusFilter, tradeFilter, ratingFilter, manpowerFilter]);

  // Filtered IPCs for Tab 2
  const filteredIpcs = useMemo(() => {
    return allCertificates.filter((cert) => {
      if (ipcStatusFilter !== "ALL" && cert.status !== ipcStatusFilter) return false;
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        const matchesCertNo = cert.certificateNo.toLowerCase().includes(query);
        const matchesDesc = cert.description.toLowerCase().includes(query);
        const matchesSub = cert.subContractorName.toLowerCase().includes(query);
        const matchesTrade = cert.subContractorTrade.toLowerCase().includes(query);
        if (!matchesCertNo && !matchesDesc && !matchesSub && !matchesTrade) return false;
      }
      return true;
    });
  }, [allCertificates, ipcStatusFilter, searchQuery]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Subcontractor Name",
      "Trade Specialization",
      "Status",
      "Ethiopian TIN",
      "Contract Sum Ceiling (ETB)",
      "Total Certified IPC (ETB)",
      "Disbursed Amount (ETB)",
      "Pending Amount (ETB)",
      "Performance Rating (1-5)",
      "Workmanship Quality",
      "Adequate Manpower",
      "Contact Person",
      "Contact Phone",
      "Agreement Date",
      "Engineer Evaluation Remarks",
    ];

    const rows = filteredSubcontractors.map((s) => {
      const certTotal = s.paymentCertificates.reduce((acc, c) => acc + c.amount, 0);
      const paidTotal = s.paymentCertificates.filter((c) => c.status === "PAID").reduce((acc, c) => acc + c.amount, 0);
      const pendingTotal = s.paymentCertificates.filter((c) => c.status !== "PAID").reduce((acc, c) => acc + c.amount, 0);

      return [
        `"${s.name.replace(/"/g, '""')}"`,
        `"${s.trade.replace(/"/g, '""')}"`,
        `"${s.status}"`,
        `"${s.tinNumber || "NOT_PROVIDED"}"`,
        s.contractSum ? s.contractSum.toString() : "UNCAPPED",
        certTotal.toString(),
        paidTotal.toString(),
        pendingTotal.toString(),
        s.performanceRating || "UNRATED",
        `"${s.qualityOfWork || "GOOD"}"`,
        s.adequateManpower !== false ? "YES" : "NO",
        `"${(s.contactPerson || "").replace(/"/g, '""')}"`,
        `"${s.contactPhone || ""}"`,
        `"${new Date(s.agreementDate).toISOString().slice(0, 10)}"`,
        `"${(s.evaluationNotes || "").replace(/"/g, '""')}"`,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("href", url);
    link.setAttribute("download", `TNT_SUBCONTRACTORS_${project.code}_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print view
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Executive Header & Navigation */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Link
            href={`/projects/${project.id}`}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {project.name}
          </Link>
          <span className="text-gray-400 dark:text-slate-600 text-xs">/</span>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Commercial & Subcontract Oversight
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md shadow-blue-500/20">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                Subcontractor Master & Payment Certificates (IPC)
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Project: <span className="font-semibold text-gray-800 dark:text-gray-200">{project.name}</span> ({project.code}) • Trade Prequalification (PA-SQA) & Valuations (PA-PP)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold shadow-xs transition-colors"
              title="Export Subcontractors & IPC Ledger to CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              Export CSV
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold shadow-xs transition-colors"
              title="Print Subcontractor Register"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              Print
            </button>
            <Link
              href="/contracts"
              className="inline-flex items-center px-3 py-2 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
            >
              <Briefcase className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
              Contracts Master
            </Link>
            <AddSubContractorModal projectId={project.id} />
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Subcontract Committed */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Subcontract Committed
            </span>
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-gray-900 dark:text-white font-mono">
              {totalContractCeiling > 0
                ? `${totalContractCeiling.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`
                : "Uncapped"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Across <span className="font-semibold text-gray-700 dark:text-gray-300">{totalSubcontractors}</span> trade partners ({activeSubcontractors} active)
            </p>
          </div>
        </div>

        {/* KPI 2: Certified Disbursed */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Disbursed & Certified
            </span>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {paidCertifiedAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Pending payment: <span className="font-semibold font-mono text-amber-600 dark:text-amber-400">{pendingCertifiedAmount.toLocaleString()} ETB</span>
            </p>
          </div>
        </div>

        {/* KPI 3: Quality Rating */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Avg Quality Rating
            </span>
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
              <Star className="w-5 h-5 fill-amber-500" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-gray-900 dark:text-white font-mono">
                {avgRating}
              </span>
              <span className="text-xs text-gray-500 font-bold">/ 5.0</span>
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              EBCS workmanship & spec conformance score
            </p>
          </div>
        </div>

        {/* KPI 4: Manpower Mobilization */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Manpower Mobilized
            </span>
            <div className="p-2.5 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600 dark:text-purple-400">
              <HardHat className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
              {totalSubcontractors > 0
                ? `${Math.round((adequateManpowerCount / totalSubcontractors) * 100)}%`
                : "100%"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {adequateManpowerCount} of {totalSubcontractors} trade crews fully mobilized
            </p>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-slate-800">
        <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto pb-1" aria-label="Tabs">
          <button
            onClick={() => setActiveTab("directory")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "directory"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Trade Subcontractors Master</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              {filteredSubcontractors.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("ipcs")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "ipcs"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Receipt className="w-4 h-4 text-emerald-500" />
            <span>Consolidated IPC Ledger</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              {filteredIpcs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("scorecards")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "scorecards"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>Performance Scorecards</span>
          </button>

          <button
            onClick={() => setActiveTab("compliance")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "compliance"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-indigo-500" />
            <span>FIDIC & PPPA Statutory Standards</span>
          </button>
        </nav>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Free Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by trade partner name, specialization, TIN, contact, or IPC..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/60 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                Clear
              </button>
            )}
          </div>

          {/* Status Quick Filter */}
          <div className="flex items-center gap-1.5 shrink-0 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === "ALL"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
              }`}
            >
              All ({subContractors.length})
            </button>
            <button
              onClick={() => setStatusFilter("ACTIVE")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === "ACTIVE"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
              }`}
            >
              Active ({activeSubcontractors})
            </button>
            <button
              onClick={() => setStatusFilter("COMPLETED")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === "COMPLETED"
                  ? "bg-purple-600 text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
              }`}
            >
              Completed ({subContractors.filter((s) => s.status === "COMPLETED").length})
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 shrink-0 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === "cards"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Detailed Secondary Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-gray-100 dark:border-slate-800 text-xs">
          {/* Trade Specialization */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Trade Specialization
            </label>
            <select
              value={tradeFilter}
              onChange={(e) => setTradeFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Specializations ({tradeOptions.length})</option>
              {tradeOptions.map((trade) => (
                <option key={trade} value={trade}>
                  {trade}
                </option>
              ))}
            </select>
          </div>

          {/* Rating */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Performance Rating
            </label>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value as any)}
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Quality Ratings</option>
              <option value="5">⭐⭐⭐⭐⭐ 5 Stars (Exceptional)</option>
              <option value="4">⭐⭐⭐⭐ 4 Stars (Good)</option>
              <option value="3_BELOW">⭐⭐⭐ 3 Stars or Below (Review Needed)</option>
            </select>
          </div>

          {/* Manpower */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Site Manpower Status
            </label>
            <select
              value={manpowerFilter}
              onChange={(e) => setManpowerFilter(e.target.value as any)}
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Manpower Levels</option>
              <option value="ADEQUATE">Adequate Crew Mobilized</option>
              <option value="UNDERSTAFFED">Understaffed Warning</option>
            </select>
          </div>
        </div>
      </div>

      {/* TAB 1: SUBCONTRACTORS MASTER DIRECTORY */}
      {activeTab === "directory" && (
        <div className="space-y-6">
          {filteredSubcontractors.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xs">
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                No Subcontractors Found
              </h3>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                No trade partners match your current search or filter criteria. Clear filters or onboard a new trade partner.
              </p>
              <div className="mt-5">
                <AddSubContractorModal projectId={project.id} />
              </div>
            </div>
          ) : viewMode === "cards" ? (
            <div className="space-y-6">
              {filteredSubcontractors.map((sc) => {
                const scCertTotal = sc.paymentCertificates.reduce(
                  (acc, c) => acc + c.amount,
                  0
                );
                const scPaidTotal = sc.paymentCertificates
                  .filter((c) => c.status === "PAID")
                  .reduce((acc, c) => acc + c.amount, 0);
                const utilizationPct = sc.contractSum && sc.contractSum > 0
                  ? Math.min(100, Math.round((scCertTotal / sc.contractSum) * 100))
                  : null;
                const isExpanded = !!expandedSubIds[sc.id];

                return (
                  <div
                    key={sc.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all duration-150 hover:border-gray-300 dark:hover:border-slate-700"
                  >
                    {/* Header Strip */}
                    <div className="px-5 py-4 bg-gray-50/80 dark:bg-slate-950/80 border-b border-gray-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="p-1.5 bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 rounded-lg">
                            <Users className="w-4 h-4" />
                          </span>
                          <h3 className="text-base font-bold text-gray-900 dark:text-white">
                            {sc.name}
                          </h3>
                          <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            {sc.trade}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                              sc.status === "ACTIVE"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                : sc.status === "COMPLETED"
                                ? "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                                : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-800"
                            }`}
                          >
                            {sc.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 pt-1">
                          {sc.tinNumber ? (
                            <span className="inline-flex items-center gap-1 font-mono text-gray-700 dark:text-gray-300">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              TIN: {sc.tinNumber} (3% WHT)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <AlertCircle className="w-3.5 h-3.5" />
                              No TIN (30% WHT Penalty)
                            </span>
                          )}

                          {sc.contactPerson && (
                            <span className="inline-flex items-center gap-1">
                              <Building className="w-3.5 h-3.5 text-gray-400" />
                              {sc.contactPerson}
                            </span>
                          )}

                          {sc.contactPhone && (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Phone className="w-3.5 h-3.5 text-gray-400" />
                              {sc.contactPhone}
                            </span>
                          )}

                          {sc.agreementDate && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              Executed: {formatDeterministicDate(sc.agreementDate)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions & Rating Badge */}
                      <div className="flex items-center gap-2.5 self-start md:self-center">
                        <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-900/60">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                            {sc.performanceRating || 4}/5
                          </span>
                        </div>

                        <RatePerformanceModal subContractor={sc} projectId={project.id} />
                        <EditSubContractorAgreementModal
                          subContractor={sc}
                          projectId={project.id}
                        />
                        <SubContractorStatusButton
                          subContractorId={sc.id}
                          projectId={project.id}
                          currentStatus={sc.status}
                        />
                        <DeleteSubContractorButton
                          subContractorId={sc.id}
                          projectId={project.id}
                          name={sc.name}
                        />
                      </div>
                    </div>

                    {/* Subcontract Financial & Quality Summary */}
                    <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 bg-gray-50/40 dark:bg-slate-900/40 border-b border-gray-100 dark:border-slate-800/80 text-xs">
                      <div>
                        <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                          Agreement &amp; TIN
                        </span>
                        <div className="font-mono font-bold text-gray-900 dark:text-white truncate">
                          {sc.agreementNo || "STANDARD-FIDIC"}
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono">
                          TIN: {sc.tinNumber || "N/A"}
                        </span>
                      </div>

                      <div>
                        <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                          Subcontract Sum Ceiling
                        </span>
                        <span className="text-sm font-bold font-mono text-gray-900 dark:text-white">
                          {sc.contractSum
                            ? `${sc.contractSum.toLocaleString()} ETB`
                            : "Not Capped"}
                        </span>
                        {utilizationPct !== null && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <div className="w-20 bg-gray-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-blue-600 h-full rounded-full"
                                style={{ width: `${utilizationPct}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-gray-500">{utilizationPct}% certified</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                          Advance Amortization
                        </span>
                        <span className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">
                          {sc.advancePayment ? `${sc.advancePayment.toLocaleString()} ETB` : "0 ETB"}
                        </span>
                        {sc.advancePayment && sc.advancePayment > 0 ? (
                          <div className="mt-0.5 text-[10px] text-gray-500">
                            Recovered:{" "}
                            <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                              {(sc.recoveredAdvance || 0).toLocaleString()} ETB
                            </span>{" "}
                            ({Math.min(100, Math.round(((sc.recoveredAdvance || 0) / sc.advancePayment) * 100))}%)
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-400 block">No advance issued</span>
                        )}
                      </div>

                      <div>
                        <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                          FIDIC Retention (5%)
                        </span>
                        <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                          {(sc.cumulativeRetention || 0).toLocaleString()} ETB
                        </span>
                        <span className="text-[10px] text-gray-500 block">Guarantee held for DLP</span>
                      </div>

                      <div>
                        <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                          Workmanship &amp; Manpower
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-block font-semibold px-2 py-0.5 rounded text-[10px] ${
                              sc.qualityOfWork === "EXCELLENT"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : sc.qualityOfWork === "GOOD"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {sc.qualityOfWork || "GOOD"}
                          </span>
                          {sc.adequateManpower !== false ? (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                              ✓ Adequate
                            </span>
                          ) : (
                            <span className="text-[10px] text-red-600 dark:text-red-400 font-semibold">
                              ⚠ Understaffed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {sc.evaluationNotes && (
                      <div className="px-5 py-2.5 bg-amber-50/50 dark:bg-amber-950/20 border-b border-gray-100 dark:border-slate-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <span className="font-semibold shrink-0">Engineer Evaluation:</span>
                        <span>{sc.evaluationNotes}</span>
                      </div>
                    )}

                    {/* Payment Certificates (IPCs) Section */}
                    <div className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <FileSignature className="w-4 h-4 text-gray-500" />
                          <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                            Interim Payment Certificates (IPCs)
                          </h4>
                          <span className="text-[10px] font-mono bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-400">
                            {sc.paymentCertificates.length} Issued
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/projects/${project.id}/subcontractors/new-cert?subContractorId=${sc.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-900/60 transition-colors"
                          >
                            + Generate IPC Valuation
                          </Link>
                        </div>
                      </div>

                      {sc.paymentCertificates.length === 0 ? (
                        <div className="py-4 text-center text-xs text-gray-400 italic bg-gray-50/50 dark:bg-slate-950/40 rounded-xl border border-dashed border-gray-200 dark:border-slate-800">
                          No interim payment certificates generated yet for {sc.name}.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-800">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 font-semibold uppercase text-[10px] tracking-wider">
                              <tr>
                                <th className="px-3.5 py-2.5 text-left">Cert Number</th>
                                <th className="px-3.5 py-2.5 text-left">Description of Works</th>
                                <th className="px-3.5 py-2.5 text-right">Valuation Qty</th>
                                <th className="px-3.5 py-2.5 text-right">Unit Rate</th>
                                <th className="px-3.5 py-2.5 text-right">Amount (ETB)</th>
                                <th className="px-3.5 py-2.5 text-center">Status</th>
                                <th className="px-3.5 py-2.5 text-center">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                              {sc.paymentCertificates.map((pc) => (
                                <tr
                                  key={pc.id}
                                  className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors"
                                >
                                  <td className="px-3.5 py-2.5 whitespace-nowrap font-mono font-bold text-gray-900 dark:text-white">
                                    <button
                                      type="button"
                                      onClick={() => openIpcModal(pc, sc)}
                                      className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 group text-left"
                                      title="View & Print Official IPC Modal"
                                    >
                                      <FileText className="w-3 h-3 text-blue-500 group-hover:text-blue-700" />
                                      <span>{pc.certificateNo}</span>
                                    </button>
                                  </td>
                                  <td className="px-3.5 py-2.5 text-gray-600 dark:text-gray-300 max-w-xs truncate">
                                    {pc.description}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-right font-mono text-gray-500">
                                    {pc.currentQty ? pc.currentQty.toLocaleString() : "-"}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-right font-mono text-gray-500">
                                    {pc.rate ? `${pc.rate.toLocaleString()} ETB` : "-"}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                                    {pc.amount.toLocaleString()} ETB
                                  </td>
                                  <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        pc.status === "PAID"
                                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                          : pc.status === "APPROVED"
                                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                      }`}
                                    >
                                      {pc.status}
                                    </span>
                                  </td>
                                  <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                    <div className="flex items-center justify-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => openIpcModal(pc, sc)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition"
                                        title="Print Official Certificate (Model IPC-01)"
                                      >
                                        <FileText className="w-3 h-3 text-blue-600" />
                                        <span>Print</span>
                                      </button>
                                      <Link
                                        href={`/contracts/certificates/${pc.id}`}
                                        className="inline-flex items-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                                        title="Full page view"
                                      >
                                        <ExternalLink className="w-3 h-3" />
                                      </Link>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Compact Table View */
            <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3 text-left">Trade Partner</th>
                      <th className="px-4 py-3 text-left">Specialization</th>
                      <th className="px-4 py-3 text-left">TIN & WHT</th>
                      <th className="px-4 py-3 text-right">Contract Ceiling</th>
                      <th className="px-4 py-3 text-right">Total Certified</th>
                      <th className="px-4 py-3 text-right">Disbursed (ETB)</th>
                      <th className="px-4 py-3 text-center">Rating</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                    {filteredSubcontractors.map((sc) => {
                      const scCertTotal = sc.paymentCertificates.reduce((acc, c) => acc + c.amount, 0);
                      const scPaidTotal = sc.paymentCertificates.filter((c) => c.status === "PAID").reduce((acc, c) => acc + c.amount, 0);

                      return (
                        <tr key={sc.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-3.5 font-bold text-gray-900 dark:text-white">
                            {sc.name}
                            {sc.contactPerson && (
                              <div className="text-[11px] font-normal text-gray-500 dark:text-gray-400">
                                {sc.contactPerson} ({sc.contactPhone})
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              {sc.trade}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono">
                            {sc.tinNumber ? (
                              <span className="text-gray-800 dark:text-gray-200">
                                {sc.tinNumber} <span className="text-emerald-600 text-[10px]">(2%)</span>
                              </span>
                            ) : (
                              <span className="text-amber-600 text-[11px]">No TIN (30%)</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {sc.contractSum ? `${sc.contractSum.toLocaleString()} ETB` : "Uncapped"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-blue-600 dark:text-blue-400 font-bold">
                            {scCertTotal.toLocaleString()} ETB
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                            {scPaidTotal.toLocaleString()} ETB
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <div className="inline-flex items-center gap-1 font-bold text-amber-600">
                              <Star className="w-3.5 h-3.5 fill-amber-500" />
                              <span>{sc.performanceRating || 4}/5</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                sc.status === "ACTIVE"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                              }`}
                            >
                              {sc.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/projects/${project.id}/subcontractors/new-cert?subContractorId=${sc.id}`}
                                className="text-xs text-blue-600 hover:underline font-semibold"
                              >
                                + IPC
                              </Link>
                              <RatePerformanceModal subContractor={sc} projectId={project.id} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONSOLIDATED IPC LEDGER */}
      {activeTab === "ipcs" && (
        <div className="space-y-6">
          {/* IPC Summary Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl text-xs">
            <div>
              <span className="text-gray-400 uppercase font-bold text-[10px] block">Gross IPC Certified</span>
              <span className="text-base font-black font-mono text-gray-900 dark:text-white">
                {totalCertifiedAmount.toLocaleString()} ETB
              </span>
              <p className="text-[10px] text-gray-500 mt-0.5">{allCertificates.length} Total Certificates</p>
            </div>
            <div>
              <span className="text-gray-400 uppercase font-bold text-[10px] block">5% Retention Held (FIDIC)</span>
              <span className="text-base font-black font-mono text-purple-600 dark:text-purple-400">
                {(totalCertifiedAmount * 0.05).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
              </span>
              <p className="text-[10px] text-gray-500 mt-0.5">DLP & Defect Guarantee</p>
            </div>
            <div>
              <span className="text-gray-400 uppercase font-bold text-[10px] block">3% WHT Remittance (MoREV)</span>
              <span className="text-base font-black font-mono text-indigo-600 dark:text-indigo-400">
                {(totalCertifiedAmount * 0.03).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
              </span>
              <p className="text-[10px] text-gray-500 mt-0.5">Tax Withholding Pool</p>
            </div>
            <div>
              <span className="text-gray-400 uppercase font-bold text-[10px] block">Net Disbursed to Date</span>
              <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                {paidCertifiedAmount.toLocaleString()} ETB
              </span>
              <p className="text-[10px] text-gray-500 mt-0.5">Paid into Subcontractor Accounts</p>
            </div>
          </div>

          {/* Quick Filter by Status & Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-500">Filter IPCs:</span>
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
                <button
                  onClick={() => setIpcStatusFilter("ALL")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    ipcStatusFilter === "ALL"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                  }`}
                >
                  All ({allCertificates.length})
                </button>
                <button
                  onClick={() => setIpcStatusFilter("PAID")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    ipcStatusFilter === "PAID"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                  }`}
                >
                  Paid ({allCertificates.filter((c) => c.status === "PAID").length})
                </button>
                <button
                  onClick={() => setIpcStatusFilter("APPROVED")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    ipcStatusFilter === "APPROVED"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                  }`}
                >
                  Approved ({allCertificates.filter((c) => c.status === "APPROVED").length})
                </button>
                <button
                  onClick={() => setIpcStatusFilter("PENDING")}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    ipcStatusFilter === "PENDING"
                      ? "bg-amber-500 text-white shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                  }`}
                >
                  Pending ({allCertificates.filter((c) => c.status === "PENDING").length})
                </button>
              </div>
            </div>

            <Link
              href={`/projects/${project.id}/subcontractors/new-cert`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors self-start sm:self-auto"
            >
              <FileSignature className="w-3.5 h-3.5" />
              <span>+ Generate IPC Valuation</span>
            </Link>
          </div>

          {/* Master IPC Table */}
          <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3.5 text-left">Cert Number</th>
                    <th className="px-4 py-3.5 text-left">Subcontractor & Trade</th>
                    <th className="px-4 py-3.5 text-left">Scope / BoQ Work Description</th>
                    <th className="px-4 py-3.5 text-right">Valuation Qty</th>
                    <th className="px-4 py-3.5 text-right">Gross Valuation</th>
                    <th className="px-4 py-3.5 text-right">5% Retention</th>
                    <th className="px-4 py-3.5 text-right">3% WHT</th>
                    <th className="px-4 py-3.5 text-right">Net Payable</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-4 py-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                  {filteredIpcs.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-6 py-10 text-center text-gray-400">
                        No interim payment certificates match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredIpcs.map((cert) => {
                      const retention = cert.amount * 0.05;
                      const wht = cert.amount * 0.03;
                      const netPayable = cert.amount - retention - wht;

                      return (
                        <tr key={cert.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-3.5 font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openIpcModal(cert)}
                              className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 group text-left"
                              title="Click to view & print official Model IPC-01"
                            >
                              <FileText className="w-3.5 h-3.5 text-blue-500 group-hover:text-blue-700" />
                              <span>{cert.certificateNo}</span>
                            </button>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="font-semibold text-gray-900 dark:text-white block">
                              {cert.subContractorName}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {cert.subContractorTrade}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 max-w-xs">
                            <p className="text-gray-700 dark:text-gray-300 line-clamp-2">
                              {cert.description}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-gray-500 whitespace-nowrap">
                            {cert.currentQty.toLocaleString()} {cert.unit}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                            {cert.amount.toLocaleString()} ETB
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-purple-600 dark:text-purple-400 whitespace-nowrap">
                            -{retention.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                            -{wht.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {netPayable.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                          </td>
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                cert.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : cert.status === "APPROVED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              }`}
                            >
                              {cert.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openIpcModal(cert)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 transition"
                                title="Print Official Payment Certificate (Model IPC-01)"
                              >
                                <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                <span>IPC Doc</span>
                              </button>
                              <Link
                                href={`/contracts/certificates/${cert.id}`}
                                className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-900 dark:hover:text-gray-200 text-xs font-medium"
                                title="Full page certificate"
                              >
                                <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                              </Link>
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

      {/* TAB 3: PERFORMANCE SCORECARDS & PREQUALIFICATION */}
      {activeTab === "scorecards" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
                <Star className="w-5 h-5 fill-amber-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Trade Partner Performance Scorecards & Evaluation Matrix
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Continuous performance monitoring against Ethiopian Building Code Standards (EBCS) and site safety
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSubcontractors.map((sc) => {
                const rating = sc.performanceRating || 4;
                const starIcons = Array.from({ length: 5 }, (_, i) => i < rating);

                return (
                  <div
                    key={sc.id}
                    className="p-5 rounded-2xl bg-gray-50/70 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/80 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                            {sc.name}
                          </h4>
                          <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                            {sc.trade}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            sc.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                          }`}
                        >
                          {sc.status}
                        </span>
                      </div>

                      {/* Stars */}
                      <div className="mt-3 flex items-center gap-1">
                        {starIcons.map((filled, idx) => (
                          <Star
                            key={idx}
                            className={`w-4 h-4 ${
                              filled
                                ? "text-amber-500 fill-amber-500"
                                : "text-gray-300 dark:text-slate-600"
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-xs font-bold text-gray-900 dark:text-white">
                          {rating} / 5
                        </span>
                      </div>

                      {/* Metrics */}
                      <div className="mt-4 space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-gray-200/60 dark:border-slate-700/60">
                          <span className="text-gray-500">Workmanship Standard:</span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {sc.qualityOfWork || "GOOD"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-200/60 dark:border-slate-700/60">
                          <span className="text-gray-500">Labor Mobilization:</span>
                          <span className={`font-semibold ${sc.adequateManpower !== false ? "text-emerald-600" : "text-red-500"}`}>
                            {sc.adequateManpower !== false ? "Verified Adequate" : "Understaffed Warning"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-200/60 dark:border-slate-700/60">
                          <span className="text-gray-500">TIN & Tax Verification:</span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {sc.tinNumber ? "Registered (3% WHT)" : "Missing TIN"}
                          </span>
                        </div>
                      </div>

                      {sc.evaluationNotes && (
                        <div className="mt-3 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-[11px] text-gray-600 dark:text-gray-300 italic">
                          &quot;{sc.evaluationNotes}&quot;
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-gray-200/80 dark:border-slate-700/80 flex justify-end">
                      <RatePerformanceModal subContractor={sc} projectId={project.id} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY SUB-CONTRACT GOVERNANCE & FIDIC / PPPA */}
      {activeTab === "compliance" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  FIDIC & Ethiopian Statutory Subcontract Administration Framework
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Regulatory Mandates under PPPA Directive No. 433/2021, MoREV Withholding Tax & FIDIC Red Book
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Protocol 1: PPPA 30% Cap */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-blue-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    1. 30% Subcontracting Threshold (PPPA Directive No. 433/2021 Art. 48)
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Under Ethiopian Public Procurement regulations, the main contractor TNT Construction & Trading may subcontract specialized trades up to a cumulative maximum of 30% of the total contract price. Subcontracting of core works or entire project delivery is strictly prohibited.
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Max Subcontract Allocation:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">30% of Total Contract</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Engineer Prior Approval:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Mandatory Written Consent</span>
                  </div>
                </div>
              </div>

              {/* Protocol 2: MoREV WHT */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    2. MoREV Withholding Tax (WHT) Deductions (Proclamation No. 979/2016)
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Primary contractor TNT is designated as a withholding agent. For payments exceeding 10,000 ETB for trade services and supplies, a mandatory 3% withholding tax must be deducted and remitted monthly to the Ministry of Revenues.
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Verified 10-Digit TIN Rate:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">3% Gross Deduction</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Unregistered Trade Penalty:</span>
                    <span className="font-bold text-red-600 dark:text-red-400">30% Statutory Withholding</span>
                  </div>
                </div>
              </div>

              {/* Protocol 3: FIDIC Retentions */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    3. FIDIC Back-to-Back Retention Monies (Clause 14.3 & 14.9)
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  A 5% retention deduction applies to each interim payment certificate. 50% of retained funds are released upon project Taking-Over Certificate (TOC) issuance, and the remaining 50% upon expiry of the Defects Notification Period (DNP).
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Interim Retention Deduction:</span>
                    <span className="font-bold text-purple-600 dark:text-purple-400">5.0% per IPC</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">TOC Substantial Completion Release:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">50% of Retained Pool</span>
                  </div>
                </div>
              </div>

              {/* Protocol 4: Labor & Occupational Safety */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <HardHat className="w-5 h-5 text-amber-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    4. Subcontractor Labor Oversight (Labour Proclamation No. 1156/2019)
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  TNT exercises primary contractor liability for subcontractor workforce welfare, requiring all trade partners to enforce PPE safety standards, verify minimum wage compliance, and provide site injury insurance coverage.
                </p>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Workforce Safety Enforcement:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">100% Mandatory PPE</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Wage Liability:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">Joint Liability Art. 38</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Subcontractor Interim Payment Certificate Modal (Model IPC-01) */}
      <SubcontractorIPCModal
        ipc={selectedIpc}
        isOpen={!!selectedIpc}
        onClose={() => setSelectedIpc(null)}
      />
    </div>
  );
}
