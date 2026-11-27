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
  FileSpreadsheet,
  Layers,
  BarChart3,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  MoreVertical,
  Edit3,
  Trash2,
  Calendar,
  Check,
  MapPin,
  Wrench,
  Percent,
  Eye,
} from "lucide-react";
import {
  NewTakingOverModal,
  OfficialTakingOverPrintModal,
  SnagListModal,
  UpdateTakingOverStatusModal,
  DeleteTakingOverModal,
  ViewTakingOverModal,
  ContractOption,
} from "./TakingOverModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

interface SnagItemRecord {
  id: string;
  itemNo: number;
  description: string;
  location: string;
  responsibleTrade: string;
  targetRectificationDate: Date | string;
  status: string;
  verifiedBy: string | null;
  verifiedAt: Date | string | null;
  remarks: string | null;
}

interface TakingOverCertificateRecord {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  takingOverScope: string;
  scopeDescription: string;
  sectionChainage: string | null;
  substantialCompletionDate: Date | string;
  completionDateEth: string | null;
  dnpDays: number;
  dnpExpiryDate: Date | string;
  dnpExpiryDateEth: string | null;
  totalCertifiedContractValue: any;
  retentionTotalWithheld: any;
  retention50ReleaseSum: any;
  retentionBalanceRemaining: any;
  status: string;
  handoverNotes: string | null;
  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  authorityRepresentative: string | null;
  securityHash: string | null;
  contractId: string;
  projectId: string | null;
  contract?: {
    id: string;
    contractNo: string;
    title: string;
    clientName: string;
  };
  project?: {
    id: string;
    code: string;
    name: string;
  } | null;
  snagListItems: SnagItemRecord[];
}

export function TakingOverClientView({
  certificates,
  contracts,
}: {
  certificates: TakingOverCertificateRecord[];
  contracts: ContractOption[];
}) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    "REGISTER" | "SNAG_MATRIX" | "DNP_TRACKER" | "FIDIC_GUIDE"
  >("REGISTER");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [tradeFilter, setTradeFilter] = useState("ALL");

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [viewCert, setViewCert] = useState<TakingOverCertificateRecord | null>(null);
  const [printCert, setPrintCert] = useState<TakingOverCertificateRecord | null>(null);
  const [snagCert, setSnagCert] = useState<TakingOverCertificateRecord | null>(null);
  const [statusCert, setStatusCert] = useState<TakingOverCertificateRecord | null>(null);
  const [deleteCert, setDeleteCert] = useState<TakingOverCertificateRecord | null>(null);

  // -----------------------------------------------------------
  // KPI CALCULATIONS
  // -----------------------------------------------------------
  const kpis = useMemo(() => {
    let totalValue = 0;
    let total50Release = 0;
    let activeDnpCount = 0;
    let totalPendingSnags = 0;

    const now = new Date();

    certificates.forEach((cert) => {
      totalValue += Number(cert.totalCertifiedContractValue) || 0;
      total50Release += Number(cert.retention50ReleaseSum) || 0;

      const expiry = new Date(cert.dnpExpiryDate);
      if (cert.status === "DNP_ACTIVE" || (expiry > now && cert.status !== "FINAL_HANDOVER_COMPLETE")) {
        activeDnpCount++;
      }

      if (cert.snagListItems) {
        cert.snagListItems.forEach((s) => {
          if (s.status !== "VERIFIED_BY_ENGINEER") {
            totalPendingSnags++;
          }
        });
      }
    });

    return {
      totalValue,
      total50Release,
      activeDnpCount,
      totalPendingSnags,
    };
  }, [certificates]);

  // -----------------------------------------------------------
  // FILTERED CERTIFICATES
  // -----------------------------------------------------------
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        c.certificateNo.toLowerCase().includes(q) ||
        c.scopeDescription.toLowerCase().includes(q) ||
        (c.contract?.contractNo || "").toLowerCase().includes(q) ||
        (c.contract?.title || "").toLowerCase().includes(q) ||
        (c.contract?.clientName || "").toLowerCase().includes(q) ||
        (c.project?.name || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "ALL" || c.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [certificates, searchQuery, statusFilter]);

  // -----------------------------------------------------------
  // AGGREGATED ALL SNAG ITEMS
  // -----------------------------------------------------------
  const allSnags = useMemo(() => {
    const list: Array<
      SnagItemRecord & {
        certNo: string;
        projectName: string;
        certStatus: string;
        certId: string;
      }
    > = [];

    certificates.forEach((c) => {
      if (c.snagListItems) {
        c.snagListItems.forEach((s) => {
          list.push({
            ...s,
            certNo: c.certificateNo,
            projectName: c.project?.name || c.contract?.title || "Site Works",
            certStatus: c.status,
            certId: c.id,
          });
        });
      }
    });

    return list.filter((s) => {
      const matchesTrade = tradeFilter === "ALL" || s.responsibleTrade === tradeFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        s.description.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q) ||
        s.certNo.toLowerCase().includes(q) ||
        s.projectName.toLowerCase().includes(q);
      return matchesTrade && matchesSearch;
    });
  }, [certificates, tradeFilter, searchQuery]);

  // -----------------------------------------------------------
  // CSV EXPORT
  // -----------------------------------------------------------
  const handleExportCSV = () => {
    const headers = [
      "Certificate No",
      "Form Code",
      "Doc Ref",
      "Project Code",
      "Project Title",
      "Contract No",
      "Client",
      "Scope Type",
      "Scope Description",
      "Section Chainage",
      "Substantial Completion Date",
      "Date (Eth)",
      "DNP Days",
      "DNP Expiry Date",
      "Certified Value (ETB)",
      "Accumulated Retention (ETB)",
      "50% Released Retention (ETB)",
      "Retention Remaining (ETB)",
      "Status",
      "Contractor PM",
      "Resident Consultant",
      "Employer Director",
      "Authority Inspector",
      "Total Snags",
      "Pending Snags",
    ];

    const rows = certificates.map((c) => {
      const totalSnags = c.snagListItems?.length || 0;
      const pendingSnags =
        c.snagListItems?.filter((s) => s.status !== "VERIFIED_BY_ENGINEER").length || 0;

      return [
        `"${c.certificateNo}"`,
        `"${c.formCode}"`,
        `"${c.docRef}"`,
        `"${c.project?.code || ""}"`,
        `"${c.project?.name || c.contract?.title || ""}"`,
        `"${c.contract?.contractNo || ""}"`,
        `"${c.contract?.clientName || ""}"`,
        `"${c.takingOverScope}"`,
        `"${c.scopeDescription.replace(/"/g, '""')}"`,
        `"${c.sectionChainage || ""}"`,
        `"${formatDeterministicDate(c.substantialCompletionDate)}"`,
        `"${c.completionDateEth || ""}"`,
        c.dnpDays,
        `"${formatDeterministicDate(c.dnpExpiryDate)}"`,
        Number(c.totalCertifiedContractValue).toFixed(2),
        Number(c.retentionTotalWithheld).toFixed(2),
        Number(c.retention50ReleaseSum).toFixed(2),
        Number(c.retentionBalanceRemaining).toFixed(2),
        `"${c.status}"`,
        `"${c.contractorRepresentative}"`,
        `"${c.supervisingConsultant}"`,
        `"${c.employerRepresentative}"`,
        `"${c.authorityRepresentative || ""}"`,
        totalSnags,
        pendingSnags,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Taking_Over_Certificates_TOC01_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. HERO HEADER                                                 */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-gradient-to-r from-blue-950 via-indigo-900 to-slate-900 rounded-2xl p-6 md:p-8 text-white shadow-xl border border-blue-800/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-radial from-blue-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950">
                Form Model TOC-01 • OF/AGA/CON/070
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/30 text-blue-200 border border-blue-400/30">
                FIDIC 1999 Cl. 10 / ERA Specifications
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black tracking-tight">
              Taking-Over Certificates & Substantial Completion Handover Engine
            </h1>
            <p className="text-xs md:text-sm text-blue-200 max-w-3xl leading-relaxed">
              የጊዜያዊ ርክክብ እና ስራ ማጠናቀቂያ ሰነድ • Multi-partite Joint Inspection Committee sign-offs, punch list & snagging matrix, 365-day Defects Notification Period (DNP) warranty tracking, and automatic 1st 50% Retention Money moiety release (FIDIC Cl. 14.9).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contracts/taking-over/reports/of-054"
              className="px-4 py-2.5 bg-blue-700/80 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all border border-blue-500/40 flex items-center gap-2 shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-200" />
              <span>Form OF-054 Dossier</span>
            </Link>
            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/10 flex items-center gap-2 shadow-xs"
            >
              <Download className="w-4 h-4 text-blue-300" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
            >
              <Award className="w-4 h-4" />
              <span>Issue Taking-Over (TOC-01)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. FOUR KPI CARDS                                              */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Substantially Completed Works</span>
            <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 font-mono">
            {kpis.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
            <span className="text-xs font-bold text-slate-500">ETB</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Across {certificates.length} Handover Certificates</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">1st 50% Retention Released</span>
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-emerald-700 font-mono">
            {kpis.total50Release.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
            <span className="text-xs font-bold text-slate-500">ETB</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>FIDIC Cl. 14.9 Moiety Cashflow</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Active DNP Warranties</span>
            <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-amber-700 font-mono">
            {kpis.activeDnpCount}{" "}
            <span className="text-xs font-bold text-slate-500">Projects Running</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-amber-600" />
            <span>365-Day Defects Liability</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Outstanding Snag Items</span>
            <div className="p-2 bg-rose-50 rounded-lg text-rose-600">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-rose-700 font-mono">
            {kpis.totalPendingSnags}{" "}
            <span className="text-xs font-bold text-slate-500">Unverified Punch Items</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>Awaiting Consultant Clearance</span>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. DESK NAVIGATION TABS                                        */}
      {/* ------------------------------------------------------------- */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab("REGISTER")}
          className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all ${
            activeTab === "REGISTER"
              ? "border-blue-700 text-blue-900 bg-blue-50/50 rounded-t-lg"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Taking-Over Register ({certificates.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("SNAG_MATRIX")}
          className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all ${
            activeTab === "SNAG_MATRIX"
              ? "border-blue-700 text-blue-900 bg-blue-50/50 rounded-t-lg"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Punch List & Snagging Matrix ({allSnags.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("DNP_TRACKER")}
          className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all ${
            activeTab === "DNP_TRACKER"
              ? "border-blue-700 text-blue-900 bg-blue-50/50 rounded-t-lg"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>DNP 365-Day Countdown Tracker</span>
        </button>

        <button
          onClick={() => setActiveTab("FIDIC_GUIDE")}
          className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all ${
            activeTab === "FIDIC_GUIDE"
              ? "border-blue-700 text-blue-900 bg-blue-50/50 rounded-t-lg"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>FIDIC Cl. 10 & Handover Protocol</span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. TAB 1: TAKING-OVER CERTIFICATES REGISTER                     */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "REGISTER" && (
        <div className="space-y-4">
          {/* Controls: Search and Status Filter */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search certificate, project, contract or scope..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPLICATION_SUBMITTED">Application Submitted</option>
                <option value="COMMITTEE_INSPECTED">Committee Inspected</option>
                <option value="ENGINEER_CERTIFIED">Engineer Certified</option>
                <option value="CLIENT_ACCEPTED">Client Accepted</option>
                <option value="DNP_ACTIVE">DNP Active (Warranty)</option>
                <option value="FINAL_HANDOVER_COMPLETE">Final Handover Complete</option>
              </select>
            </div>
          </div>

          {/* Certificate Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Certificate No / Ref</th>
                    <th className="py-3 px-4">Project & Contract</th>
                    <th className="py-3 px-4">Scope & Extent</th>
                    <th className="py-3 px-4">Substantial Date</th>
                    <th className="py-3 px-4 text-right">Valuation (ETB)</th>
                    <th className="py-3 px-4 text-right">50% Retention Released</th>
                    <th className="py-3 px-4 text-center">Snag Progress</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCertificates.length > 0 ? (
                    filteredCertificates.map((cert) => {
                      const totalSnags = cert.snagListItems?.length || 0;
                      const verifiedSnags =
                        cert.snagListItems?.filter((s) => s.status === "VERIFIED_BY_ENGINEER").length || 0;

                      return (
                        <tr key={cert.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* Certificate No */}
                          <td className="py-3.5 px-4 font-mono font-bold text-blue-900">
                            <div>{cert.certificateNo}</div>
                            <div className="text-[10px] text-slate-400 font-normal">
                              {cert.docRef} • {cert.formCode}
                            </div>
                          </td>

                          {/* Project & Contract */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">
                              {cert.project?.name || cert.contract?.title}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {cert.contract?.contractNo} • {cert.contract?.clientName}
                            </div>
                          </td>

                          {/* Scope & Extent */}
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800 line-clamp-1">
                              {cert.scopeDescription}
                            </div>
                            <div className="text-[10px] text-blue-700 font-medium">
                              {cert.takingOverScope.replace(/_/g, " ")}{" "}
                              {cert.sectionChainage && `(${cert.sectionChainage})`}
                            </div>
                          </td>

                          {/* Substantial Date */}
                          <td className="py-3.5 px-4 font-mono text-slate-700">
                            <div>{formatDeterministicDate(cert.substantialCompletionDate)}</div>
                            {cert.completionDateEth && (
                              <div className="text-[10px] text-slate-500 font-sans">
                                {cert.completionDateEth}
                              </div>
                            )}
                          </td>

                          {/* Valuation */}
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                            {Number(cert.totalCertifiedContractValue).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </td>

                          {/* 50% Retention Released */}
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700">
                            {Number(cert.retention50ReleaseSum).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </td>

                          {/* Snags Progress */}
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => setSnagCert(cert)}
                              className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <ClipboardCheck className="w-3 h-3 text-amber-600" />
                              <span>
                                {verifiedSnags}/{totalSnags} Cleared
                              </span>
                            </button>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                cert.status === "DNP_ACTIVE"
                                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                                  : cert.status === "ENGINEER_CERTIFIED" || cert.status === "CLIENT_ACCEPTED"
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                  : cert.status === "FINAL_HANDOVER_COMPLETE"
                                  ? "bg-purple-100 text-purple-800 border border-purple-200"
                                  : "bg-blue-100 text-blue-800 border border-blue-200"
                              }`}
                            >
                              {cert.status.replace(/_/g, " ")}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setViewCert(cert)}
                                title="View Taking-Over Dossier (Model TOC-01)"
                                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg transition-colors"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setPrintCert(cert)}
                                title="Print Official Taking-Over Sheet (Model TOC-01)"
                                className="p-1.5 hover:bg-slate-100 text-blue-700 rounded-lg transition-colors"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setSnagCert(cert)}
                                title="Manage Punch List"
                                className="p-1.5 hover:bg-slate-100 text-amber-700 rounded-lg transition-colors"
                              >
                                <ClipboardCheck className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setStatusCert(cert)}
                                title="Update Status & Remarks"
                                className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeleteCert(cert)}
                                title="Delete Certificate"
                                className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <Award className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <div>No Taking-Over Certificates match the current filters.</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. TAB 2: PUNCH LIST & SNAGGING MATRIX                         */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "SNAG_MATRIX" && (
        <div className="space-y-4">
          {/* Controls: Search and Trade Filter */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search defect, location, certificate or project..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={tradeFilter}
                onChange={(e) => setTradeFilter(e.target.value)}
                className="text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
              >
                <option value="ALL">All Responsible Trades</option>
                <option value="STRUCTURAL">Structural Concrete & Steel</option>
                <option value="DRAINAGE">Culverts & Drainage Works</option>
                <option value="ROAD_MARKING">Road Markings & Signage</option>
                <option value="ELECTRICAL">Lighting & Electrical</option>
                <option value="FINISHING">Finishing & Landscaping</option>
              </select>
            </div>
          </div>

          {/* Aggregated Punch Items Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Certificate & Project</th>
                    <th className="py-3 px-4">Item #</th>
                    <th className="py-3 px-4">Defect Description</th>
                    <th className="py-3 px-4">Location / Chainage</th>
                    <th className="py-3 px-4 text-center">Trade</th>
                    <th className="py-3 px-4 text-center">Target Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4">Verification Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allSnags.length > 0 ? (
                    allSnags.map((snag) => (
                      <tr key={snag.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-blue-900">{snag.certNo}</div>
                          <div className="text-[10px] text-slate-500">{snag.projectName}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                          #{snag.itemNo}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900 max-w-md">
                          {snag.description}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            {snag.location}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-700">
                            {snag.responsibleTrade}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-slate-600">
                          {formatDeterministicDate(snag.targetRectificationDate)}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] ${
                              snag.status === "VERIFIED_BY_ENGINEER"
                                ? "bg-emerald-100 text-emerald-800"
                                : snag.status === "RECTIFIED"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {snag.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                          {snag.verifiedBy ? (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              {snag.verifiedBy}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Pending inspection</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <ClipboardCheck className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <div>No punch list items found.</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. TAB 3: DNP 365-DAY COUNTDOWN TRACKER                        */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "DNP_TRACKER" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {certificates.map((cert) => {
              const startDate = new Date(cert.substantialCompletionDate);
              const endDate = new Date(cert.dnpExpiryDate);
              const now = new Date();

              const totalMs = endDate.getTime() - startDate.getTime();
              const elapsedMs = Math.max(0, now.getTime() - startDate.getTime());
              const percentElapsed = Math.min(100, Math.round((elapsedMs / (totalMs || 1)) * 100));
              const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / 86400000));

              return (
                <div
                  key={cert.id}
                  className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4 relative overflow-hidden"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {cert.certificateNo}
                      </span>
                      <h3 className="font-bold text-sm text-slate-900 mt-1">
                        {cert.project?.name || cert.contract?.title}
                      </h3>
                      <p className="text-[11px] text-slate-500">{cert.contract?.clientName}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        daysRemaining === 0
                          ? "bg-purple-100 text-purple-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {daysRemaining === 0 ? "DNP Concluded" : `${daysRemaining} Days Left`}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                      <span>DNP Progress (365 Days)</span>
                      <span>{percentElapsed}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          daysRemaining === 0
                            ? "bg-purple-600"
                            : percentElapsed > 75
                            ? "bg-emerald-500"
                            : "bg-amber-500"
                        }`}
                        style={{ width: `${percentElapsed}%` }}
                      />
                    </div>
                  </div>

                  {/* Dates breakdown */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-400 block">Commencement</span>
                      <span className="font-mono font-bold text-slate-800">
                        {formatDeterministicDate(cert.substantialCompletionDate)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Warranty Expiry</span>
                      <span className="font-mono font-bold text-amber-800">
                        {formatDeterministicDate(cert.dnpExpiryDate)}
                      </span>
                    </div>
                  </div>

                  {/* Financial Retained Balance */}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="text-slate-500 font-medium">2nd 50% Held until FPC:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {Number(cert.retentionBalanceRemaining).toLocaleString()} ETB
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 7. TAB 4: FIDIC CL. 10 & ERA TAKING-OVER LEGAL PROTOCOL        */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "FIDIC_GUIDE" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-blue-900">
              <Award className="w-5 h-5 text-amber-500" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                FIDIC 1999 Red/Pink Book Clause 10 Taking-Over Framework
              </h2>
            </div>

            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200/60 space-y-1">
                <div className="font-bold text-blue-950">1. Clause 10.1: Taking Over of the Works and Sections</div>
                <p>
                  The Contractor may apply by notice to the Engineer for a Taking-Over Certificate not earlier than 14 days before the Works will, in the Contractor's opinion, be complete and ready for taking over.
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">2. Quadripartite Joint Inspection Committee</div>
                <p>
                  Under Ethiopian public works practices (ERA & AACRA), inspection is conducted jointly by the Contractor Project Manager, Resident Consultant Engineer, Employer Director, and Regional Infrastructure Bureau.
                </p>
              </div>

              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/60 space-y-1">
                <div className="font-bold text-emerald-950">3. Clause 14.9: First 50% Retention Money Release</div>
                <p>
                  Upon issuance of the Taking-Over Certificate for the Works, the first half (50%) of the Retention Money shall be certified by the Engineer and paid to the Contractor, enhancing project liquidity.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-indigo-900">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Defects Notification Period (Clause 11) & Snag Lists
              </h2>
            </div>

            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/60 space-y-1">
                <div className="font-bold text-amber-950">4. Clause 11.1: Completion of Outstanding Work and Remedying Defects</div>
                <p>
                  The Contractor shall complete any work outstanding on the date stated in a Taking-Over Certificate within reasonable time specified by the Engineer (typically 14-21 calendar days).
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">5. 365-Day Defects Notification Period (DNP)</div>
                <p>
                  The Employer is protected by a 12-month warranty period against patent defects. The second 50% moiety of Retention Money is held until the Final Performance Certificate (FIDIC Cl. 11.9) is issued.
                </p>
              </div>

              <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-200/60 space-y-1">
                <div className="font-bold text-purple-950">6. Form Model TOC-01 (OF/AGA/CON/070) Compliance</div>
                <p>
                  Standard AGA ERP operational form certifying statutory compliance under Ethiopian Construction Law and ISO 9001:2015 Quality Management standards.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 8. ACTIVE MODALS                                              */}
      {/* ------------------------------------------------------------- */}
      {isNewModalOpen && (
        <NewTakingOverModal
          isOpen={isNewModalOpen}
          onClose={() => setIsNewModalOpen(false)}
          contracts={contracts}
        />
      )}

      {printCert && (
        <OfficialTakingOverPrintModal
          isOpen={Boolean(printCert)}
          onClose={() => setPrintCert(null)}
          certificate={printCert}
        />
      )}

      {snagCert && (
        <SnagListModal
          isOpen={Boolean(snagCert)}
          onClose={() => setSnagCert(null)}
          certificate={snagCert}
        />
      )}

      {statusCert && (
        <UpdateTakingOverStatusModal
          isOpen={Boolean(statusCert)}
          onClose={() => setStatusCert(null)}
          certificate={statusCert}
        />
      )}

      {viewCert && (
        <ViewTakingOverModal
          isOpen={Boolean(viewCert)}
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
        <DeleteTakingOverModal
          isOpen={Boolean(deleteCert)}
          onClose={() => setDeleteCert(null)}
          certificate={deleteCert}
        />
      )}
    </div>
  );
}
