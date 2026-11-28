"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Gavel,
  Scale,
  Calendar,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Building2,
  Trash2,
  ExternalLink,
  ChevronRight,
  Award,
  Layers,
  TrendingUp,
  Plus,
  Edit,
  ClipboardList,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewClaimModal,
  AddCostItemModal,
  EngineerDeterminationModal,
  OfficialClaimPrintModal,
  DeleteClaimModal,
  EditClaimModal,
  ContractOption,
  ProjectOption,
} from "./ClaimModals";
import { updateClaimStatus } from "./actions";

export function ClaimsClientView({
  claims,
  contracts,
  projects,
}: {
  claims: any[];
  contracts: ContractOption[];
  projects: ProjectOption[];
}) {
  const [activeTab, setActiveTab] = useState<
    "portfolio" | "timeline" | "costs" | "disputes"
  >("portfolio");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedContractId, setSelectedContractId] = useState<string>("ALL");

  // Modals state
  const [isNewClaimOpen, setIsNewClaimOpen] = useState(false);
  const [addCostTarget, setAddCostTarget] = useState<any | null>(null);
  const [determinationTarget, setDeterminationTarget] = useState<any | null>(null);
  const [printClaimTarget, setPrintClaimTarget] = useState<any | null>(null);
  const [editClaimTarget, setEditClaimTarget] = useState<any | null>(null);
  const [deleteClaimTarget, setDeleteClaimTarget] = useState<any | null>(null);

  // -----------------------------------------------------------
  // KPIs
  // -----------------------------------------------------------
  const totalFinancialClaimed = useMemo(() => {
    return claims.reduce((sum, c) => sum + Number(c.financialAmountClaimed || 0), 0);
  }, [claims]);

  const totalEotDaysClaimed = useMemo(() => {
    return claims.reduce((sum, c) => sum + Number(c.eotDaysClaimed || 0), 0);
  }, [claims]);

  const totalFinancialApproved = useMemo(() => {
    return claims.reduce((sum, c) => sum + Number(c.financialAmountApproved || 0), 0);
  }, [claims]);

  const totalEotDaysApproved = useMemo(() => {
    return claims.reduce((sum, c) => sum + Number(c.eotDaysApproved || 0), 0);
  }, [claims]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        c.claimNo?.toLowerCase().includes(q) ||
        c.claimTitle?.toLowerCase().includes(q) ||
        c.contract?.contractNo?.toLowerCase().includes(q) ||
        c.project?.name?.toLowerCase().includes(q);

      const matchesCat =
        selectedCategory === "ALL" || c.claimCategory === selectedCategory;

      const matchesStatus =
        selectedStatus === "ALL" || c.status === selectedStatus;

      const matchesContract =
        selectedContractId === "ALL" || c.contractId === selectedContractId;

      return matchesSearch && matchesCat && matchesStatus && matchesContract;
    });
  }, [claims, searchTerm, selectedCategory, selectedStatus, selectedContractId]);

  // Flattened cost items
  const allCosts = useMemo(() => {
    const list: any[] = [];
    claims.forEach((c) => {
      c.costs?.forEach((item: any) => {
        list.push({
          ...item,
          claimNo: c.claimNo,
          claimTitle: c.claimTitle,
          contractNo: c.contract?.contractNo,
        });
      });
    });
    return list;
  }, [claims]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Claim No",
      "Contract Ref",
      "Project",
      "Title",
      "Category",
      "Notice Date",
      "EOT Claimed (Days)",
      "Financial Claimed (ETB)",
      "EOT Approved (Days)",
      "Financial Approved (ETB)",
      "Status",
      "Engineer Determination Ref",
    ];

    const rows = filteredClaims.map((c) => [
      c.claimNo,
      `"${c.contract?.contractNo || ""}"`,
      `"${c.project?.name || ""}"`,
      `"${c.claimTitle}"`,
      c.claimCategory,
      c.noticeDate ? c.noticeDate.slice(0, 10) : "",
      c.eotDaysClaimed,
      Number(c.financialAmountClaimed).toFixed(2),
      c.eotDaysApproved,
      Number(c.financialAmountApproved).toFixed(2),
      c.status,
      `"${c.engineerDeterminationRef || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Contractor_Claims_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case "RIGHT_OF_WAY_DELAY":
        return { label: "Right of Way (RoW)", bg: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" };
      case "ADVERSE_WEATHER":
        return { label: "Adverse Weather", bg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
      case "LATE_DRAWINGS_INSTRUCTIONS":
        return { label: "Late Drawings/Consultant", bg: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
      case "EMPLOYER_SUSPENSION":
        return { label: "Employer Suspension", bg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300" };
      case "PRICE_ADJUSTMENT":
        return { label: "Material Escalation", bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
      case "VARIATION_IMPACT":
        return { label: "Variation Impact", bg: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300" };
      default:
        return { label: cat, bg: "bg-slate-100 text-slate-800" };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "NOTICE_SUBMITTED":
        return { label: "28-Day Notice Served", bg: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
      case "DETAILED_CLAIM_FILED":
        return { label: "Detailed 42-Day Particulars Filed", bg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
      case "UNDER_ENGINEER_REVIEW":
        return { label: "Under Engineer Review", bg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300" };
      case "DETERMINED_PARTIAL":
        return { label: "Partially Determined (Cl. 3.5)", bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
      case "DETERMINED_FULL":
        return { label: "Fully Approved as Claimed", bg: "bg-emerald-200 text-emerald-950 font-black" };
      case "REJECTED":
        return { label: "Engineer Rejected", bg: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" };
      case "REFERRED_TO_DAB":
        return { label: "Referred to DAB (Cl. 20.2)", bg: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300" };
      case "SETTLED":
        return { label: "Amicably Settled / In IPC", bg: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300" };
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
              Contractor Claims & EOT (FIDIC Cl. 20.1)
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Gavel className="w-7 h-7 text-amber-600" />
            <span>Contractor Claims & Extension of Time (EOT)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Form Model CL-01 (OF/AGA/CONT/025) • FIDIC Red Book Sub-Clause 20.1 & 8.4 • Statutory delay compensation & prolongation recovery
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/contracts/claims/reports/of-045"
            className="flex items-center gap-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded-xl text-xs font-bold transition-colors shadow-xs"
          >
            <Gavel className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Official Dossier OF-045</span>
          </Link>

          <Link
            href="/contracts/cad-followup"
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <ClipboardList className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Weekly Follow-up (OF/TNT/CAD/01)</span>
          </Link>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors shadow-xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Schedule CSV</span>
          </button>

          <button
            onClick={() => setIsNewClaimOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>+ File Notice of Claim (CL-01)</span>
          </button>
        </div>
      </div>

      {/* 2. Top Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Financial Quantum Claimed */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Financial Claimed
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono">
              ETB {totalFinancialClaimed.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>{claims.length} Total Claims Filed</span>
              <span className="text-amber-600 font-bold">FIDIC 20.1</span>
            </div>
          </div>
        </div>

        {/* KPI 2: EOT Days Requested */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              EOT Days Requested
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-blue-600 dark:text-blue-400 font-mono">
              {totalEotDaysClaimed} Calendar Days
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Time for Completion extensions applied
            </div>
          </div>
        </div>

        {/* KPI 3: Certified Compensation Approved */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Approved Compensation
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ETB {totalFinancialApproved.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Supervising Engineer certified under Cl. 3.5
            </div>
          </div>
        </div>

        {/* KPI 4: Approved EOT Days */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Approved EOT Days
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono">
              {totalEotDaysApproved} Calendar Days
            </div>
            <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>Relieves Liquidated Damages</span>
              <span className="text-emerald-600 font-semibold">Protected</span>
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
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Gavel className="w-4 h-4" />
          <span>Claims Portfolio ({claims.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("timeline")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "timeline"
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Delay Events & Statutory Notices</span>
        </button>

        <button
          onClick={() => setActiveTab("costs")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "costs"
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Prolongation Cost Schedule ({allCosts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("disputes")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "disputes"
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Disputes & DAB Escalation</span>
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
            placeholder="Search claim no, title, contract ref..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500 font-medium">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white font-medium"
            >
              <option value="ALL">All Categories</option>
              <option value="RIGHT_OF_WAY_DELAY">Right of Way (RoW)</option>
              <option value="ADVERSE_WEATHER">Adverse Weather</option>
              <option value="LATE_DRAWINGS_INSTRUCTIONS">Late Drawings/Consultant</option>
              <option value="EMPLOYER_SUSPENSION">Employer Suspension</option>
              <option value="PRICE_ADJUSTMENT">Material Escalation</option>
              <option value="VARIATION_IMPACT">Variation Disruption</option>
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
              <option value="NOTICE_SUBMITTED">28-Day Notice Served</option>
              <option value="DETAILED_CLAIM_FILED">Detailed Claim Filed</option>
              <option value="UNDER_ENGINEER_REVIEW">Under Engineer Review</option>
              <option value="DETERMINED_PARTIAL">Partially Approved</option>
              <option value="DETERMINED_FULL">Fully Approved</option>
              <option value="REFERRED_TO_DAB">Referred to DAB</option>
            </select>
          </div>
        </div>
      </div>

      {/* 5. TAB 1: CLAIMS PORTFOLIO DESK */}
      {activeTab === "portfolio" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Contractor Claims & EOT Registry (Form Model CL-01)
              </h3>
              <p className="text-xs text-slate-500">
                Statutory contractual notices, quantum justifications, and Engineer's Clause 3.5 determinations
              </p>
            </div>
            <span className="text-xs text-slate-500">
              Showing {filteredClaims.length} claims
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5 font-bold">Claim Ref</th>
                  <th className="px-4 py-3.5 font-bold">Contract & Project</th>
                  <th className="px-4 py-3.5 font-bold">Category & Clause</th>
                  <th className="px-4 py-3.5 font-bold text-center">EOT (Claimed / Appr)</th>
                  <th className="px-4 py-3.5 font-bold text-right">Claimed Cost (ETB)</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-emerald-600">Approved Cost</th>
                  <th className="px-4 py-3.5 font-bold text-center">Status</th>
                  <th className="px-4 py-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredClaims.map((c) => {
                  const catBadge = getCategoryBadge(c.claimCategory);
                  const statusBadge = getStatusBadge(c.status);

                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      {/* Claim Ref */}
                      <td className="px-4 py-3.5 font-semibold">
                        <span className="font-mono text-amber-700 dark:text-amber-400 font-bold block">
                          {c.claimNo}
                        </span>
                        <span className="text-[11px] text-slate-500 font-normal">
                          Notice: {formatDeterministicDate(c.noticeDate)}
                        </span>
                      </td>

                      {/* Contract & Project */}
                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                          {c.claimTitle}
                        </div>
                        <div className="text-xs text-slate-500">
                          {c.contract?.contractNo} • {c.project?.name}
                        </div>
                        {c.cadWeeklyReports && c.cadWeeklyReports.length > 0 && (
                          <div className="mt-1 flex items-center gap-1">
                            <Link
                              href={`/contracts/cad-followup?search=${encodeURIComponent(c.cadWeeklyReports[0].reportNo)}`}
                              className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded font-mono hover:bg-emerald-100 transition-colors"
                              title="View Linked Weekly Contemporary Records Form (OF/TNT/CAD/01)"
                            >
                              <ClipboardList className="w-3 h-3 text-emerald-600" />
                              <span>{c.cadWeeklyReports[0].reportNo}</span>
                            </Link>
                          </div>
                        )}
                      </td>

                      {/* Category & Clause */}
                      <td className="px-4 py-3.5">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${catBadge.bg} mb-1`}>
                          {catBadge.label}
                        </span>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {c.clauseReference}
                        </div>
                      </td>

                      {/* EOT Days */}
                      <td className="px-4 py-3.5 text-center font-mono">
                        <span className="font-bold text-amber-700 dark:text-amber-400">
                          {c.eotDaysClaimed}d
                        </span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {c.eotDaysApproved}d
                        </span>
                      </td>

                      {/* Claimed Cost */}
                      <td className="px-4 py-3.5 text-right font-medium text-slate-900 dark:text-white font-mono">
                        ETB {Number(c.financialAmountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      {/* Approved Cost */}
                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                        ETB {Number(c.financialAmountApproved).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
                          {/* Print Form Model CL-01 */}
                          <button
                            onClick={() => setPrintClaimTarget(c)}
                            title="Print Model CL-01"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Printer className="w-4 h-4 text-amber-600" />
                          </button>

                          {/* Edit Particulars */}
                          <button
                            onClick={() => setEditClaimTarget(c)}
                            title="Edit Claim Particulars"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit className="w-4 h-4 text-blue-600" />
                          </button>

                          {/* Add Cost Item */}
                          <button
                            onClick={() => setAddCostTarget(c)}
                            title="Add Prolongation Cost Line"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Plus className="w-4 h-4 text-emerald-600" />
                          </button>

                          {/* Engineer Determination */}
                          <button
                            onClick={() => setDeterminationTarget(c)}
                            title="Record Engineer Determination (Cl. 3.5)"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Award className="w-4 h-4 text-emerald-600" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteClaimTarget(c)}
                            title="Delete"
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

      {/* 6. TAB 2: DELAY EVENTS & TIMELINE DESK */}
      {activeTab === "timeline" && (
        <div className="space-y-4">
          {filteredClaims.map((c) => (
            <div
              key={c.id}
              className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="font-mono text-xs font-bold text-amber-600 block">
                    {c.claimNo} • {c.formCode}
                  </span>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    {c.claimTitle}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Contract: {c.contract?.contractNo} • Project: [{c.project?.code}] {c.project?.name}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 block">
                    ETB {Number(c.financialAmountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-xs text-slate-500">EOT: {c.eotDaysClaimed} Days</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                <div>
                  <span className="text-slate-500 block">Event Commencement:</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">
                    {formatDeterministicDate(c.eventStartDate)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">28-Day Notice Served:</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">
                    {formatDeterministicDate(c.noticeDate)} {c.noticeRef ? `(${c.noticeRef})` : ""}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Detailed 42-Day Particulars:</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">
                    {c.detailedSubmissionDate ? formatDeterministicDate(c.detailedSubmissionDate) : "In Preparation"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Statutory Status:</span>
                  <span className="font-bold text-emerald-600">Within 28d Bar Window ✓</span>
                </div>
              </div>

              <div className="text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Justification & Causation:
                </span>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed bg-white dark:bg-slate-850 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  {c.justification}
                </p>
              </div>

              {c.contemporaryRecords && (
                <div className="text-xs text-slate-500">
                  <strong className="text-slate-700 dark:text-slate-300">Contemporary Proof:</strong> {c.contemporaryRecords}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 7. TAB 3: PROLONGATION COST SCHEDULE DESK */}
      {activeTab === "costs" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Consolidated Prolongation & Standby Cost Items
              </h3>
              <p className="text-xs text-slate-500">
                Itemized equipment idling, extended preliminaries, labor standby, and price escalations
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400">
              Total: ETB {allCosts.reduce((s, c) => s + Number(c.claimedTotal), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5 font-bold">Claim Ref</th>
                  <th className="px-4 py-3.5 font-bold">Category</th>
                  <th className="px-4 py-3.5 font-bold">Description</th>
                  <th className="px-4 py-3.5 font-bold text-center">Qty / Unit</th>
                  <th className="px-4 py-3.5 font-bold text-right">Unit Rate (ETB)</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-amber-700">Claimed (ETB)</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-emerald-600">Approved (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {allCosts.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3.5 font-mono font-bold text-amber-700 dark:text-amber-400">
                      {item.claimNo}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {item.costCategory}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                      {item.description}
                      {item.remarks && <span className="block text-[11px] text-slate-500 italic">{item.remarks}</span>}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-xs">
                      {Number(item.quantity)} {item.unit}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs">
                      {Number(item.unitRate).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-amber-700 dark:text-amber-400">
                      ETB {Number(item.claimedTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      ETB {Number(item.approvedTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. TAB 4: DISPUTES & DAB ESCALATION DESK */}
      {activeTab === "disputes" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="p-3 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Dispute Adjudication Board (DAB) & Amicable Settlement (FIDIC 20.2)
              </h3>
              <p className="text-xs text-slate-500">
                Dispute escalation framework when Engineer's determination under Clause 3.5 is disputed by either party
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>Step 1: Notice of Dissatisfaction</span>
              </h4>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Either party may give a Notice of Dissatisfaction within 28 days of receiving the Engineer's determination. If no notice is given, the determination becomes final and binding.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-purple-600" />
                <span>Step 2: DAB Referral & 84-Day Hearing</span>
              </h4>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                The dispute is formally referred to the one-person or three-person Dispute Adjudication Board. The DAB conducts hearings and gives its written decision within 84 days.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>Step 3: Amicable Settlement & Arbitration</span>
              </h4>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Parties attempt 56-day amicable settlement under Sub-Clause 20.5. Unresolved claims proceed to international or Ethiopian ICC/Addis Ababa Chamber of Commerce Arbitration.
              </p>
            </div>
          </div>

          <div className="pt-3">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
              Claims Escalated to Dispute Review:
            </span>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {claims
                .filter((c) => c.status === "REFERRED_TO_DAB" || c.status === "REJECTED")
                .map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-amber-600">{c.claimNo}</span> — {c.claimTitle}
                      <span className="text-slate-500 block text-[11px]">{c.contract?.contractNo}</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                      {c.status}
                    </span>
                  </div>
                ))}
              {claims.filter((c) => c.status === "REFERRED_TO_DAB" || c.status === "REJECTED").length === 0 && (
                <div className="text-xs text-slate-500 py-3 text-center italic">
                  No claims currently in active DAB dispute or formal rejection. All claims progressing through normal Engineer review.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <NewClaimModal
        isOpen={isNewClaimOpen}
        onClose={() => setIsNewClaimOpen(false)}
        contracts={contracts}
        projects={projects}
      />

      {addCostTarget && (
        <AddCostItemModal
          isOpen={!!addCostTarget}
          onClose={() => setAddCostTarget(null)}
          claimId={addCostTarget.id}
          claimNo={addCostTarget.claimNo}
        />
      )}

      {determinationTarget && (
        <EngineerDeterminationModal
          isOpen={!!determinationTarget}
          onClose={() => setDeterminationTarget(null)}
          claim={determinationTarget}
        />
      )}

      {printClaimTarget && (
        <OfficialClaimPrintModal
          isOpen={!!printClaimTarget}
          onClose={() => setPrintClaimTarget(null)}
          claim={printClaimTarget}
        />
      )}

      {editClaimTarget && (
        <EditClaimModal
          isOpen={!!editClaimTarget}
          onClose={() => setEditClaimTarget(null)}
          claim={editClaimTarget}
        />
      )}

      {deleteClaimTarget && (
        <DeleteClaimModal
          isOpen={!!deleteClaimTarget}
          onClose={() => setDeleteClaimTarget(null)}
          claimId={deleteClaimTarget.id}
          claimNo={deleteClaimTarget.claimNo}
        />
      )}
    </div>
  );
}
