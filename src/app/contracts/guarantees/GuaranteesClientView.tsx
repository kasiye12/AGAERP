"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Landmark,
  Plus,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  TrendingUp,
  CreditCard,
  FileText,
  FileSpreadsheet,
  Building2,
  Trash2,
  ExternalLink,
  ChevronRight,
  BadgeCheck,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  IssueGuaranteeModal,
  AmortizeGuaranteeModal,
  ExtendGuaranteeModal,
  ReleaseGuaranteeModal,
  DeleteGuaranteeModal,
} from "./GuaranteeModals";
import {
  BankGuaranteeModal,
  BankGuaranteeData,
} from "@/components/common/BankGuaranteeModal";

export interface ContractOption {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
}

export function GuaranteesClientView({
  guarantees,
  contracts,
}: {
  guarantees: BankGuaranteeData[];
  contracts: ContractOption[];
}) {
  const [activeTab, setActiveTab] = useState<
    "portfolio" | "apg" | "performance" | "banks"
  >("portfolio");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedBank, setSelectedBank] = useState<string>("ALL");

  // Modals state
  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [amortizeTarget, setAmortizeTarget] = useState<BankGuaranteeData | null>(null);
  const [extendTarget, setExtendTarget] = useState<BankGuaranteeData | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<BankGuaranteeData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BankGuaranteeData | null>(null);
  const [viewCertificateTarget, setViewCertificateTarget] = useState<BankGuaranteeData | null>(null);

  // -----------------------------------------------------------
  // KPIs
  // -----------------------------------------------------------
  const totalFaceValue = useMemo(() => {
    return guarantees.reduce((sum, g) => sum + Number(g.amount || 0), 0);
  }, [guarantees]);

  const totalAmortized = useMemo(() => {
    return guarantees.reduce((sum, g) => sum + Number(g.amortizedAmount || 0), 0);
  }, [guarantees]);

  const activeContingentLiability = useMemo(() => {
    return guarantees
      .filter((g) => g.status === "ACTIVE" || g.status === "EXTENDED")
      .reduce(
        (sum, g) =>
          sum + Math.max(0, Number(g.amount || 0) - Number(g.amortizedAmount || 0)),
        0
      );
  }, [guarantees]);

  const expiringSoonCount = useMemo(() => {
    const now = new Date().getTime();
    return guarantees.filter((g) => {
      if (g.status !== "ACTIVE" && g.status !== "EXTENDED") return false;
      const exp = new Date(g.expiryDate).getTime();
      const days = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
      return days <= 60;
    }).length;
  }, [guarantees]);

  // Unique banks
  const issuingBanks = useMemo(() => {
    const set = new Set<string>();
    guarantees.forEach((g) => {
      if (g.issuingBank) set.add(g.issuingBank);
    });
    return Array.from(set).sort();
  }, [guarantees]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredGuarantees = useMemo(() => {
    return guarantees.filter((g) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        g.guaranteeNo?.toLowerCase().includes(q) ||
        g.beneficiary?.toLowerCase().includes(q) ||
        g.issuingBank?.toLowerCase().includes(q) ||
        g.contractNo?.toLowerCase().includes(q) ||
        g.contractTitle?.toLowerCase().includes(q);

      const matchesType =
        selectedType === "ALL" || g.guaranteeType === selectedType;

      const matchesStatus =
        selectedStatus === "ALL" || g.status === selectedStatus;

      const matchesBank =
        selectedBank === "ALL" || g.issuingBank === selectedBank;

      return matchesSearch && matchesType && matchesStatus && matchesBank;
    });
  }, [guarantees, searchTerm, selectedType, selectedStatus, selectedBank]);

  // Bank exposure grouping
  const bankExposures = useMemo(() => {
    const map: Record<
      string,
      { count: number; totalFace: number; totalExposure: number; guarantees: BankGuaranteeData[] }
    > = {};

    guarantees.forEach((g) => {
      const bank = g.issuingBank || "Other Financial Institution";
      if (!map[bank]) {
        map[bank] = { count: 0, totalFace: 0, totalExposure: 0, guarantees: [] };
      }
      map[bank].count += 1;
      map[bank].totalFace += Number(g.amount || 0);
      if (g.status === "ACTIVE" || g.status === "EXTENDED") {
        map[bank].totalExposure += Math.max(
          0,
          Number(g.amount || 0) - Number(g.amortizedAmount || 0)
        );
      }
      map[bank].guarantees.push(g);
    });

    return Object.entries(map).sort((a, b) => b[1].totalExposure - a[1].totalExposure);
  }, [guarantees]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Guarantee No",
      "Type",
      "Issuing Bank",
      "Branch",
      "Beneficiary",
      "Contract Ref",
      "Face Value (ETB)",
      "Amortized Sum (ETB)",
      "Outstanding Exposure (ETB)",
      "Issue Date",
      "Expiry Date",
      "Status",
      "Remarks",
    ];

    const rows = filteredGuarantees.map((g) => [
      g.guaranteeNo,
      g.guaranteeType,
      `"${g.issuingBank}"`,
      `"${g.bankBranch || ""}"`,
      `"${g.beneficiary}"`,
      `"${g.contractNo || ""}"`,
      Number(g.amount).toFixed(2),
      Number(g.amortizedAmount).toFixed(2),
      Math.max(0, Number(g.amount) - Number(g.amortizedAmount)).toFixed(2),
      g.issueDate ? g.issueDate.slice(0, 10) : "",
      g.expiryDate ? g.expiryDate.slice(0, 10) : "",
      g.status,
      `"${g.remarks || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Bank_Guarantees_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "ADVANCE_PAYMENT":
        return { label: "Advance Payment (APG)", bg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
      case "PERFORMANCE_BOND":
        return { label: "Performance Bond (PB)", bg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300" };
      case "RETENTION_MONEY":
        return { label: "Retention Money (RMG)", bg: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
      case "BID_BOND":
        return { label: "Bid Bond / CPO", bg: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300" };
      case "MAINTENANCE_BOND":
        return { label: "Maintenance Warranty", bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
      default:
        return { label: type, bg: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300" };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return { label: "Active", bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
      case "EXTENDED":
        return { label: "Extended", bg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
      case "AMORTIZED":
        return { label: "Fully Amortized", bg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300" };
      case "RELEASED":
        return { label: "Released & Discharged", bg: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" };
      case "INVOKED":
        return { label: "Invoked / Claimed", bg: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" };
      default:
        return { label: status, bg: "bg-slate-100 text-slate-800" };
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link href="/contracts" className="hover:text-blue-600 transition-colors">
              Projects & Contracts
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-medium">
              Bank Guarantees & Bonds (FIDIC Cl. 4.2 & 14.2)
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-purple-600" />
            <span>Bank Guarantees & Security Bonds Portfolio</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Model BG-01 (OF/AGA/CONT/022) • FIDIC Red Book / URDG 758 • Advance Payment, Performance & Retention Bonds
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/contracts/guarantees/reports/of-012"
            className="flex items-center gap-1.5 px-3 py-2 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 rounded-xl text-xs font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Form OF-012 Dossier</span>
          </Link>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors shadow-xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Schedule CSV</span>
          </button>

          <button
            onClick={() => setIsIssueOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>+ Issue Bank Guarantee (BG-01)</span>
          </button>
        </div>
      </div>

      {/* 2. Top Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Portfolio Face Value */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Guarantee Portfolio
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
              ETB {totalFaceValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>{guarantees.length} Total Securities</span>
              <span className="text-purple-600 font-bold">{issuingBanks.length} Banks</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Active Contingent Liability */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Net Active Liability
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-blue-600 dark:text-blue-400 font-mono">
              ETB {activeContingentLiability.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Live corporate balance sheet exposure
            </div>
          </div>
        </div>

        {/* KPI 3: Total Amortized Recovery */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Amortized / Recovered
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ETB {totalAmortized.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Recovered through client interim certificates
            </div>
          </div>
        </div>

        {/* KPI 4: Expiring Soon Alert */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Expiring Within 60 Days
            </span>
            <div className={`p-2 rounded-xl ${
              expiringSoonCount > 0
                ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600"
                : "bg-slate-100 dark:bg-slate-800 text-slate-400"
            }`}>
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className={`text-xl font-black font-mono ${
              expiringSoonCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-900 dark:text-white"
            }`}>
              {expiringSoonCount} Guarantees
            </div>
            <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>{expiringSoonCount > 0 ? "Requires extension rider" : "All valid & secure"}</span>
              <span className="text-blue-600 font-semibold">URDG 758 / 28d</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("portfolio")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "portfolio"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Complete Portfolio ({guarantees.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("apg")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "apg"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Advance Payment Guarantees (FIDIC 14.2)</span>
        </button>

        <button
          onClick={() => setActiveTab("performance")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "performance"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Performance & Retention Bonds</span>
        </button>

        <button
          onClick={() => setActiveTab("banks")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "banks"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Landmark className="w-4 h-4" />
          <span>Bank Institution Exposure ({bankExposures.length})</span>
        </button>
      </div>

      {/* 4. Filter & Search Controls */}
      <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search guarantee no, beneficiary, bank, contract..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500 font-medium">Type:</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white font-medium"
            >
              <option value="ALL">All Guarantee Types</option>
              <option value="ADVANCE_PAYMENT">Advance Payment (APG)</option>
              <option value="PERFORMANCE_BOND">Performance Bond (PB)</option>
              <option value="RETENTION_MONEY">Retention Money (RMG)</option>
              <option value="BID_BOND">Bid Bond / CPO</option>
              <option value="MAINTENANCE_BOND">Maintenance Bond</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Bank:</span>
            <select
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white font-medium"
            >
              <option value="ALL">All Issuing Banks</option>
              {issuingBanks.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="EXTENDED">Extended</option>
              <option value="AMORTIZED">Amortized</option>
              <option value="RELEASED">Released</option>
            </select>
          </div>
        </div>
      </div>

      {/* 5. TAB 1: COMPLETE PORTFOLIO DESK */}
      {(activeTab === "portfolio" || activeTab === "apg" || activeTab === "performance") && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Bank Guarantee Security Registry (Model BG-01)
              </h3>
              <p className="text-xs text-slate-500">
                Official commercial banking securities, bond validity, and IPC recovery progress
              </p>
            </div>
            <span className="text-xs text-slate-500">
              Showing {filteredGuarantees.length} guarantee records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5 font-bold">Guarantee Ref</th>
                  <th className="px-4 py-3.5 font-bold">Type & Beneficiary</th>
                  <th className="px-4 py-3.5 font-bold">Issuing Bank & Branch</th>
                  <th className="px-4 py-3.5 font-bold text-right">Face Value (ETB)</th>
                  <th className="px-4 py-3.5 font-bold text-right text-emerald-600">Amortized Sum</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-blue-700">Remaining Liability</th>
                  <th className="px-4 py-3.5 font-bold text-center">Expiry & Grace</th>
                  <th className="px-4 py-3.5 font-bold text-center">Status</th>
                  <th className="px-4 py-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredGuarantees
                  .filter((g) => {
                    if (activeTab === "apg") return g.guaranteeType === "ADVANCE_PAYMENT";
                    if (activeTab === "performance")
                      return (
                        g.guaranteeType === "PERFORMANCE_BOND" ||
                        g.guaranteeType === "RETENTION_MONEY" ||
                        g.guaranteeType === "MAINTENANCE_BOND"
                      );
                    return true;
                  })
                  .map((g) => {
                    const face = Number(g.amount || 0);
                    const amort = Number(g.amortizedAmount || 0);
                    const liability = Math.max(0, face - amort);
                    const pct = face > 0 ? (amort / face) * 100 : 0;

                    const now = new Date().getTime();
                    const exp = new Date(g.expiryDate).getTime();
                    const daysLeft = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
                    const isUrgent = daysLeft <= 30 && (g.status === "ACTIVE" || g.status === "EXTENDED");

                    const typeBadge = getTypeBadge(g.guaranteeType);
                    const statusBadge = getStatusBadge(g.status);

                    return (
                      <tr
                        key={g.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        {/* Guarantee Ref */}
                        <td className="px-4 py-3.5 font-semibold">
                          <button
                            onClick={() => setViewCertificateTarget(g)}
                            className="font-mono text-purple-700 dark:text-purple-400 font-bold block hover:underline text-left"
                          >
                            {g.guaranteeNo}
                          </button>
                          <span className="text-[11px] text-slate-500 font-normal">
                            Issued: {formatDeterministicDate(g.issueDate)}
                          </span>
                        </td>

                        {/* Type & Beneficiary */}
                        <td className="px-4 py-3.5">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${typeBadge.bg} mb-1`}>
                            {typeBadge.label}
                          </span>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {g.beneficiary}
                          </div>
                          <div className="text-xs text-slate-500">
                            {g.contractNo ? `Contract: ${g.contractNo}` : "Direct Commercial Bond"}
                          </div>
                        </td>

                        {/* Issuing Bank */}
                        <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                          <div className="font-semibold">{g.issuingBank}</div>
                          <div className="text-slate-500">{g.bankBranch || "Main Corporate Branch"}</div>
                          {g.collateralRef && (
                            <span className="text-[10px] text-slate-400 font-mono block">
                              Lien: {g.collateralRef}
                            </span>
                          )}
                        </td>

                        {/* Face Value */}
                        <td className="px-4 py-3.5 text-right font-medium text-slate-900 dark:text-white font-mono">
                          ETB {face.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>

                        {/* Amortized */}
                        <td className="px-4 py-3.5 text-right font-medium text-emerald-600 dark:text-emerald-400 font-mono">
                          <div>ETB {amort.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                          {face > 0 && (
                            <div className="w-24 ml-auto mt-1 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full"
                                style={{ width: `${Math.min(100, pct)}%` }}
                              />
                            </div>
                          )}
                        </td>

                        {/* Remaining Liability */}
                        <td className="px-4 py-3.5 text-right font-extrabold text-blue-700 dark:text-blue-400 font-mono">
                          ETB {liability.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>

                        {/* Expiry */}
                        <td className="px-4 py-3.5 text-center text-xs">
                          <div className={`font-semibold ${isUrgent ? "text-amber-600 font-bold" : "text-slate-800 dark:text-slate-200"}`}>
                            {formatDeterministicDate(g.expiryDate)}
                          </div>
                          <div className={`text-[10px] ${daysLeft < 0 ? "text-red-500 font-bold" : daysLeft <= 30 ? "text-amber-600 font-bold" : "text-slate-500"}`}>
                            {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft} days remaining`}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3.5 text-center">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${statusBadge.bg}`}>
                            {statusBadge.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Certificate */}
                            <button
                              onClick={() => setViewCertificateTarget(g)}
                              title="View & Print Official Certificate"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Printer className="w-4 h-4 text-purple-600" />
                            </button>

                            {/* Amortize */}
                            {g.guaranteeType === "ADVANCE_PAYMENT" && g.status !== "RELEASED" && (
                              <button
                                onClick={() => setAmortizeTarget(g)}
                                title="Amortize via IPC Recovery"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <DollarSign className="w-4 h-4 text-emerald-600" />
                              </button>
                            )}

                            {/* Extend */}
                            {g.status !== "RELEASED" && (
                              <button
                                onClick={() => setExtendTarget(g)}
                                title="Extend Validity Rider"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Clock className="w-4 h-4 text-blue-600" />
                              </button>
                            )}

                            {/* Release */}
                            {g.status !== "RELEASED" && (
                              <button
                                onClick={() => setReleaseTarget(g)}
                                title="Discharge & Release"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <BadgeCheck className="w-4 h-4 text-emerald-700" />
                              </button>
                            )}

                            {/* Delete */}
                            <button
                              onClick={() => setDeleteTarget(g)}
                              title="Delete Record"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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

      {/* 6. TAB 4: BANK INSTITUTION EXPOSURE MATRIX */}
      {activeTab === "banks" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bankExposures.map(([bankName, stats]) => (
            <div
              key={bankName}
              className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600 border border-purple-200 dark:border-purple-900">
                    <Landmark className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {bankName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {stats.count} Active Security Bonds Issued
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 rounded font-mono text-xs font-bold">
                  {stats.count} Bonds
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <div>
                  <span className="text-slate-500 block">Total Issued Value</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                    ETB {stats.totalFace.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Active Liability Exposure</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                    ETB {stats.totalExposure.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Guarantees Issued:
                </span>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {stats.guarantees.map((g) => (
                    <div
                      key={g.id}
                      onClick={() => setViewCertificateTarget(g)}
                      className="p-2 bg-white dark:bg-slate-850 rounded border border-slate-200 dark:border-slate-750 flex items-center justify-between text-xs cursor-pointer hover:border-purple-500 transition-colors"
                    >
                      <div>
                        <span className="font-mono font-bold text-purple-600 block">
                          {g.guaranteeNo}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {g.guaranteeType} • {g.beneficiary}
                        </span>
                      </div>
                      <div className="text-right font-mono font-semibold text-slate-900 dark:text-white">
                        ETB {Number(g.amount).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALS */}
      <IssueGuaranteeModal
        isOpen={isIssueOpen}
        onClose={() => setIsIssueOpen(false)}
        contracts={contracts}
      />

      {amortizeTarget && (
        <AmortizeGuaranteeModal
          isOpen={!!amortizeTarget}
          onClose={() => setAmortizeTarget(null)}
          guarantee={amortizeTarget}
        />
      )}

      {extendTarget && (
        <ExtendGuaranteeModal
          isOpen={!!extendTarget}
          onClose={() => setExtendTarget(null)}
          guarantee={extendTarget}
        />
      )}

      {releaseTarget && (
        <ReleaseGuaranteeModal
          isOpen={!!releaseTarget}
          onClose={() => setReleaseTarget(null)}
          guarantee={releaseTarget}
        />
      )}

      {deleteTarget && (
        <DeleteGuaranteeModal
          isOpen={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          guarantee={deleteTarget}
        />
      )}

      {viewCertificateTarget && (
        <BankGuaranteeModal
          isOpen={!!viewCertificateTarget}
          onClose={() => setViewCertificateTarget(null)}
          guarantee={viewCertificateTarget}
          allGuarantees={guarantees}
          onSelectGuarantee={(g) => setViewCertificateTarget(g)}
        />
      )}
    </div>
  );
}
