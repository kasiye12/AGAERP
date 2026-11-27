"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Scale,
  Award,
  Calculator,
  Search,
  Filter,
  Plus,
  Printer,
  Download,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  FileText,
  FileSpreadsheet,
  DollarSign,
  Layers,
  BarChart3,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  MoreVertical,
  Edit3,
  Trash2,
  Eye,
} from "lucide-react";
import {
  NewEscalationModal,
  OfficialEscalationPrintModal,
  UpdateEscalationStatusModal,
  NewPriceIndexBulletinModal,
  DeleteEscalationModal,
  ViewEscalationModal,
  ContractOption,
  BulletinOption,
} from "./EscalationModals";
import { deletePriceIndexBulletin } from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";

interface EscalationCertificate {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  ipcRef: string;
  billingMonth: string;
  billingMonthEth: string | null;
  issueDate: Date | string;
  executedWorkValuation: any;
  adjustmentFactorPn: any;
  escalationRatePercent: any;
  netEscalationAmount: any;
  cumulativePrevious: any;
  cumulativeToDate: any;
  status: string;
  engineerRemarks: string | null;
  contractorQS: string;
  residentEngineer: string;
  employerRep: string;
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
  weightFixed: any;
  weightLabor: any;
  weightFuel: any;
  weightCement: any;
  weightBitumen: any;
  weightSteel: any;
  weightEquipment: any;
  baseIndexLabor: any;
  baseIndexFuel: any;
  baseIndexCement: any;
  baseIndexBitumen: any;
  baseIndexSteel: any;
  baseIndexEquipment: any;
  currentIndexLabor: any;
  currentIndexFuel: any;
  currentIndexCement: any;
  currentIndexBitumen: any;
  currentIndexSteel: any;
  currentIndexEquipment: any;
}

interface PriceIndexBulletinRecord {
  id: string;
  bulletinCode: string;
  periodMonth: string;
  periodYear: number;
  sourceAgency: string;
  publishedDate: Date | string;
  indexLabor: any;
  indexFuel: any;
  indexCement: any;
  indexBitumen: any;
  indexSteel: any;
  indexEquipment: any;
  consumerPriceIndex: any;
  remarks: string | null;
}

export function EscalationClientView({
  certificates,
  bulletins,
  contracts,
}: {
  certificates: EscalationCertificate[];
  bulletins: PriceIndexBulletinRecord[];
  contracts: ContractOption[];
}) {
  // Navigation & Filter State
  const [activeTab, setActiveTab] = useState<"certificates" | "bulletins" | "weights" | "legal">("certificates");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [contractFilter, setContractFilter] = useState("ALL");

  // Modal States
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isBulletinModalOpen, setIsBulletinModalOpen] = useState(false);
  const [viewCert, setViewCert] = useState<EscalationCertificate | null>(null);
  const [printCert, setPrintCert] = useState<EscalationCertificate | null>(null);
  const [updateStatusCert, setUpdateStatusCert] = useState<EscalationCertificate | null>(null);
  const [deleteCert, setDeleteCert] = useState<EscalationCertificate | null>(null);
  const [deleteBulletinCode, setDeleteBulletinCode] = useState<string | null>(null);
  const [isDeletingBulletin, setIsDeletingBulletin] = useState(false);

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const matchSearch =
        c.certificateNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.ipcRef.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.billingMonth.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.contract?.title || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.project?.name || "").toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === "ALL" || c.status === statusFilter;
      const matchContract = contractFilter === "ALL" || c.contractId === contractFilter;

      return matchSearch && matchStatus && matchContract;
    });
  }, [certificates, searchTerm, statusFilter, contractFilter]);

  // Executive KPI Aggregations
  const totalEscalationClaimed = useMemo(() => {
    return certificates.reduce((sum, c) => sum + Number(c.netEscalationAmount || 0), 0);
  }, [certificates]);

  const totalEscalationCertified = useMemo(() => {
    return certificates
      .filter((c) => c.status === "ENGINEER_CERTIFIED" || c.status === "EMPLOYER_APPROVED" || c.status === "PAID")
      .reduce((sum, c) => sum + Number(c.netEscalationAmount || 0), 0);
  }, [certificates]);

  const avgMultiplierPn = useMemo(() => {
    if (certificates.length === 0) return 1.0;
    const sum = certificates.reduce((s, c) => s + Number(c.adjustmentFactorPn || 1), 0);
    return sum / certificates.length;
  }, [certificates]);

  const latestBulletin = bulletins[0];

  // CSV Export Handler
  const exportToCSV = () => {
    const headers = [
      "Certificate No",
      "Contract",
      "IPC Ref",
      "Billing Month",
      "Executed Valuation (Vn)",
      "Multiplier (Pn)",
      "Escalation %",
      "Net Escalation (ETB)",
      "Cumulative to Date (ETB)",
      "Status",
      "Issue Date",
    ];

    const rows = filteredCertificates.map((c) => [
      c.certificateNo,
      `"${c.contract?.contractNo || ""} - ${c.contract?.title || ""}"`,
      c.ipcRef,
      `"${c.billingMonth}"`,
      Number(c.executedWorkValuation || 0),
      Number(c.adjustmentFactorPn || 0).toFixed(5),
      Number(c.escalationRatePercent || 0).toFixed(3),
      Number(c.netEscalationAmount || 0),
      Number(c.cumulativeToDate || 0),
      c.status,
      formatDeterministicDate(c.issueDate),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Price_Adjustment_Certificates_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-400/30">
              Form Model PA-01 • OF/AGA/CON/068
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              FIDIC Cl. 13.8 Engine
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2.5">
            <TrendingUp className="w-6 h-6 text-blue-400" />
            <span>Price Adjustment & Escalation Engine</span>
            <span className="text-sm font-normal text-slate-400 hidden sm:inline">
              (የዋጋ ማስተካከያ እና ማካካሻ ሰነድ)
            </span>
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            Contractual price fluctuation management in accordance with FIDIC Red/Pink Book Sub-Clause 13.8 and ERA Standard Specifications, utilizing certified monthly cost indices from the Ethiopian Statistics Service (ESS / CSA).
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/contracts/escalation/reports/of-068"
            className="px-3.5 py-2.5 rounded-xl bg-teal-700/80 hover:bg-teal-600 text-xs font-bold text-white border border-teal-600 shadow-sm flex items-center gap-1.5 transition-all"
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-300" />
            <span>Form OF-068 Dossier</span>
          </Link>

          <button
            onClick={() => setIsBulletinModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-bold text-white border border-slate-700 shadow-sm flex items-center gap-1.5 transition-all"
          >
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            <span>Publish Index Bulletin</span>
          </button>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-black text-white shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4" />
            <span>New Price Adjustment (PA-01)</span>
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Total Escalation Claimed
            </span>
            <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
              {totalEscalationClaimed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
              <span className="text-xs font-bold text-slate-400">ETB</span>
            </div>
            <span className="text-[10px] text-slate-500">Across {certificates.length} monthly certificates</span>
          </div>
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Certified & Endorsed
            </span>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {totalEscalationCertified.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
              <span className="text-xs font-bold text-slate-400">ETB</span>
            </div>
            <span className="text-[10px] text-slate-500">Approved by Supervising Consultant</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Average Multiplier Pn
            </span>
            <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
              {avgMultiplierPn.toFixed(5)}
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
              +{( (avgMultiplierPn - 1) * 100 ).toFixed(2)}% net contractual inflation
            </span>
          </div>
          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Latest Bulletin (ESS / CSA)
            </span>
            <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
              {latestBulletin ? `${latestBulletin.bulletinCode}` : "No Bulletins"}
            </div>
            <span className="text-[10px] text-slate-500">
              {latestBulletin ? `${latestBulletin.periodMonth} ${latestBulletin.periodYear}` : "Pending ESS release"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <BarChart3 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 4 Tabbed Work Desks */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 pt-3 overflow-x-auto">
          <button
            onClick={() => setActiveTab("certificates")}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === "certificates"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Escalation Certificates Register ({certificates.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("bulletins")}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === "bulletins"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>National Cost Indices Feed ({bulletins.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("weights")}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === "weights"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Contract Weighting Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab("legal")}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === "legal"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>FIDIC Cl. 13.8 Protocol & Legal Rules</span>
          </button>
        </div>

        {/* Tab 1: Escalation Certificates Register */}
        {activeTab === "certificates" && (
          <div className="p-6 space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-3 pb-2">
              <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                <div className="relative min-w-[240px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search cert no, IPC ref, billing month, project..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="SUBMITTED">SUBMITTED</option>
                  <option value="ENGINEER_CERTIFIED">ENGINEER_CERTIFIED</option>
                  <option value="EMPLOYER_APPROVED">EMPLOYER_APPROVED</option>
                  <option value="PAID">PAID</option>
                  <option value="DISPUTED">DISPUTED</option>
                </select>

                <select
                  value={contractFilter}
                  onChange={(e) => setContractFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  <option value="ALL">All Contracts</option>
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNo} ({c.title.slice(0, 24)}...)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 self-end md:self-auto">
                <button
                  onClick={exportToCSV}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 text-[11px] uppercase font-bold">
                  <tr>
                    <th className="px-4 py-3">Certificate Ref</th>
                    <th className="px-4 py-3">Contract & Project</th>
                    <th className="px-4 py-3">Billing Month</th>
                    <th className="px-4 py-3 text-right">Executed Vn</th>
                    <th className="px-4 py-3 text-center">Factor Pn</th>
                    <th className="px-4 py-3 text-right">Net Escalation (ETB)</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filteredCertificates.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                        No price adjustment certificates found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredCertificates.map((cert) => {
                      const pN = Number(cert.adjustmentFactorPn || 1);
                      const rate = Number(cert.escalationRatePercent || 0);
                      const net = Number(cert.netEscalationAmount || 0);
                      const vn = Number(cert.executedWorkValuation || 0);

                      return (
                        <tr key={cert.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-mono font-bold text-slate-900 dark:text-white">
                              {cert.certificateNo}
                            </div>
                            <div className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">
                              Ref: {cert.ipcRef}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                              {cert.contract?.title || "Contract"}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {cert.project?.name || "Project"} • {cert.contract?.contractNo}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900 dark:text-white">
                              {cert.billingMonth}
                            </div>
                            {cert.billingMonthEth && (
                              <div className="text-[10px] text-slate-400">{cert.billingMonthEth}</div>
                            )}
                          </td>

                          <td className="px-4 py-3 text-right font-mono font-medium">
                            {vn.toLocaleString()} ETB
                          </td>

                          <td className="px-4 py-3 text-center">
                            <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-900">
                              {pN.toFixed(5)}
                            </span>
                            <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                              +{rate.toFixed(2)}%
                            </div>
                          </td>

                          <td className="px-4 py-3 text-right">
                            <div className="font-mono font-black text-slate-900 dark:text-white">
                              {net.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              Cum: {Number(cert.cumulativeToDate || 0).toLocaleString()}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                cert.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : cert.status === "EMPLOYER_APPROVED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                  : cert.status === "ENGINEER_CERTIFIED"
                                  ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                                  : cert.status === "DISPUTED"
                                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              }`}
                            >
                              {cert.status}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewCert(cert)}
                                title="View Price Adjustment Dossier"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setPrintCert(cert)}
                                title="Print Official Form Model PA-01"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setUpdateStatusCert(cert)}
                                title="Update Status & Endorsements"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeleteCert(cert)}
                                title="Delete Certificate"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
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
        )}

        {/* Tab 2: National Cost Indices Feed */}
        {activeTab === "bulletins" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Ethiopian Statistics Service (ESS / CSA) Monthly Construction Indices
                </h3>
                <p className="text-xs text-slate-500">
                  Official statistical inputs for adjusting price fluctuations under public and FIDIC contracts in Ethiopia.
                </p>
              </div>
              <button
                onClick={() => setIsBulletinModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Monthly Bulletin</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 text-[11px] uppercase font-bold">
                  <tr>
                    <th className="px-4 py-3">Bulletin Code</th>
                    <th className="px-4 py-3">Period</th>
                    <th className="px-3 py-3 text-right">Labor (Lo/Ln)</th>
                    <th className="px-3 py-3 text-right">Fuel (Fo/Fn)</th>
                    <th className="px-3 py-3 text-right">Cement (Co/Cn)</th>
                    <th className="px-3 py-3 text-right">Bitumen (Bo/Bn)</th>
                    <th className="px-3 py-3 text-right">Steel (So/Sn)</th>
                    <th className="px-3 py-3 text-right">Equipment (Eo/En)</th>
                    <th className="px-3 py-3 text-right">CPI</th>
                    <th className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {bulletins.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                        {b.bulletinCode}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {b.periodMonth} {b.periodYear}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold">{Number(b.indexLabor).toFixed(1)}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-rose-600">{Number(b.indexFuel).toFixed(1)}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold">{Number(b.indexCement).toFixed(1)}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-amber-600">{Number(b.indexBitumen).toFixed(1)}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-blue-600">{Number(b.indexSteel).toFixed(1)}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold">{Number(b.indexEquipment).toFixed(1)}</td>
                      <td className="px-3 py-3 text-right font-mono text-slate-400">
                        {b.consumerPriceIndex ? Number(b.consumerPriceIndex).toFixed(1) : "-"}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          onClick={() => setDeleteBulletinCode(b.bulletinCode)}
                          title="Delete Bulletin"
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Contract Weighting Matrix */}
        {activeTab === "weights" && (
          <div className="p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Contractual Weighting Coefficients Schedule (FIDIC Schedule of Cost Index Data)
              </h3>
              <p className="text-xs text-slate-500">
                Fixed non-adjustable portion $a$ and material/plant proportions agreed during contract tender signing.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {contracts.map((contract) => {
                const sampleCert = certificates.find((c) => c.contractId === contract.id);
                const wA = sampleCert ? Number(sampleCert.weightFixed) : 0.15;
                const wB = sampleCert ? Number(sampleCert.weightLabor) : 0.20;
                const wC = sampleCert ? Number(sampleCert.weightFuel) : 0.25;
                const wD = sampleCert ? Number(sampleCert.weightCement) : 0.15;
                const wE = sampleCert ? Number(sampleCert.weightBitumen) : 0.10;
                const wF = sampleCert ? Number(sampleCert.weightSteel) : 0.10;
                const wG = sampleCert ? Number(sampleCert.weightEquipment) : 0.05;

                return (
                  <div key={contract.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
                          {contract.contractNo}
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                          {contract.title}
                        </h4>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Sum = 1.00
                      </span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500">Fixed Non-Adjustable (a):</span>
                        <span className="font-mono font-bold">{(wA * 100).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500">Site Labor (b):</span>
                        <span className="font-mono font-bold">{(wB * 100).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500">Diesel / Fuel (c):</span>
                        <span className="font-mono font-bold text-rose-600">{(wC * 100).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500">Portland Cement (d):</span>
                        <span className="font-mono font-bold">{(wD * 100).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500">Bitumen (e):</span>
                        <span className="font-mono font-bold text-amber-600">{(wE * 100).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500">Reinforcing Steel (f):</span>
                        <span className="font-mono font-bold text-blue-600">{(wF * 100).toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500">Equipment Spares (g):</span>
                        <span className="font-mono font-bold">{(wG * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 4: FIDIC Legal Protocol */}
        {activeTab === "legal" && (
          <div className="p-6 space-y-5 text-xs text-slate-700 dark:text-slate-300">
            <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-2">
              <h3 className="font-bold text-sm text-blue-900 dark:text-blue-300 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>FIDIC 1999 Red/Pink Book Sub-Clause 13.8 (Adjustments for Changes in Cost)</span>
              </h3>
              <p>
                In contracts where price fluctuations are compensable, amounts payable to the Contractor shall be adjusted for rises or falls in the cost of labor, Goods, and other inputs to the Works, by the addition or deduction of amounts determined by the formula prescribed in this Sub-Clause.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white">1. The 28-Day Lag Rule</h4>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Base cost indices (Io) are those prevailing 28 days prior to the latest date for submission of Bids. Current cost indices (In) are those prevailing 28 days prior to the last day of the period to which a particular Interim Payment Certificate relates.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white">2. Proportions & Weightings Stability</h4>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  The weighting coefficients (a, b, c, d, e, f, g) established in the Appendix to Tender remain fixed throughout the life of the project unless mutually varied under a formal Addendum endorsed by the Employer and Supervising Engineer.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white">3. Provisional Calculations & Adjustments</h4>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  If the currency or current index is not available at the time of payment certificate submission, a provisional adjustment is made using the most recently available bulletin, and a subsequent reconciliation is performed once official ESS/CSA data is gazetted.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white">4. Delay Liability Under Cl. 8.4</h4>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  If the Contractor fails to complete the Works within the Time for Completion, adjustment of prices thereafter is made using either (i) each index or price applicable on the date 49 days prior to the expiry of the Time for Completion, or (ii) the current index or price, whichever is more favorable to the Employer.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals Suite */}
      <NewEscalationModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        contracts={contracts}
        bulletins={bulletins.map((b) => ({
          ...b,
          indexLabor: Number(b.indexLabor),
          indexFuel: Number(b.indexFuel),
          indexCement: Number(b.indexCement),
          indexBitumen: Number(b.indexBitumen),
          indexSteel: Number(b.indexSteel),
          indexEquipment: Number(b.indexEquipment),
        }))}
      />

      <NewPriceIndexBulletinModal
        isOpen={isBulletinModalOpen}
        onClose={() => setIsBulletinModalOpen(false)}
      />

      {viewCert && (
        <ViewEscalationModal
          isOpen={!!viewCert}
          onClose={() => setViewCert(null)}
          certificate={viewCert}
          onEdit={() => {
            const c = viewCert;
            setViewCert(null);
            setUpdateStatusCert(c);
          }}
          onPrint={() => {
            const c = viewCert;
            setViewCert(null);
            setPrintCert(c);
          }}
        />
      )}

      <OfficialEscalationPrintModal
        isOpen={!!printCert}
        onClose={() => setPrintCert(null)}
        certificate={printCert}
      />

      <UpdateEscalationStatusModal
        isOpen={!!updateStatusCert}
        onClose={() => setUpdateStatusCert(null)}
        certificate={updateStatusCert}
      />

      <DeleteEscalationModal
        isOpen={!!deleteCert}
        onClose={() => setDeleteCert(null)}
        certificate={deleteCert}
      />

      {deleteBulletinCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <Trash2 className="w-6 h-6" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Delete Price Index Bulletin</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Are you sure you want to delete monthly bulletin <span className="font-mono font-bold text-slate-900 dark:text-white">{deleteBulletinCode}</span>? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteBulletinCode(null)}
                className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsDeletingBulletin(true);
                  await deletePriceIndexBulletin(deleteBulletinCode);
                  setIsDeletingBulletin(false);
                  setDeleteBulletinCode(null);
                }}
                disabled={isDeletingBulletin}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm disabled:opacity-50"
              >
                {isDeletingBulletin ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
