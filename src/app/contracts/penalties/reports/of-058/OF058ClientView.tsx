"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileSpreadsheet,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building2,
  Layers,
  Calendar,
  Scale,
  ShieldAlert,
  Percent,
  TrendingDown,
  Info,
  Eye,
  X,
  FileText,
  DollarSign,
  AlertOctagon,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  buildOF058LDExcelXml,
  downloadStyledExcelFile,
  OF058LDData,
  OF058LDReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF058Penalty {
  id: string;
  penaltyRef: string;
  formCode: string;
  subContractorId: string;
  subcontractorName: string;
  subcontractorTrade: string;
  subcontractorAgreementNo: string;
  subcontractorTin: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  milestoneTitle: string;
  milestoneCode: string;
  scheduledDate: string;
  actualDate: string;
  scheduledDateEth: string;
  actualDateEth: string;
  extensionOfTimeDays: number;
  netDelayDays: number;
  dailyRatePercent: number;
  subcontractSum: number;
  calculatedLdAmount: number;
  maxLdCapPercent: number;
  maxLdCapAmount: number;
  assessedLdAmount: number;
  currency: string;
  status: string;
  deductedIpcRef: string | null;
  deductionDate: string | null;
  delayJustification: string;
  waivedReason: string | null;
  disputeNotes: string | null;
  preparedBy: string;
  siteManagerApprovedBy: string;
  commercialDirectorBy: string;
  subcontractorRepresentative: string;
  createdAt: string;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location: string | null;
}

interface SubcontractorOption {
  id: string;
  name: string;
  agreementNo: string | null;
  trade: string | null;
  contractSum: number;
}

interface CompanySettings {
  companyNameEn: string;
  companyNameAm: string;
  tinNumber: string;
  vatNumber: string;
  address: string;
  phone: string;
  email: string;
  logoUrl?: string | null;
}

interface OF058ClientViewProps {
  initialPenalties: SerializedOF058Penalty[];
  projects: ProjectOption[];
  subcontractors: SubcontractorOption[];
  companySettings: CompanySettings;
  selectedId?: string;
}

export function OF058ClientView({
  initialPenalties,
  projects,
  subcontractors,
  companySettings,
  selectedId,
}: OF058ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "certificate" | "offsets">("register");
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [subFilter, setSubFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedPenalty, setSelectedPenalty] = useState<SerializedOF058Penalty | null>(() => {
    if (selectedId) {
      return initialPenalties.find((p) => p.id === selectedId) || initialPenalties[0] || null;
    }
    return initialPenalties[0] || null;
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filtered penalties
  const filteredPenalties = useMemo(() => {
    return initialPenalties.filter((p) => {
      if (projectFilter !== "ALL" && p.projectId !== projectFilter) return false;
      if (subFilter !== "ALL" && p.subContractorId !== subFilter) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesRef = p.penaltyRef.toLowerCase().includes(q);
        const matchesSub = p.subcontractorName.toLowerCase().includes(q);
        const matchesProject = p.projectName.toLowerCase().includes(q);
        const matchesMilestone =
          p.milestoneTitle.toLowerCase().includes(q) || p.milestoneCode.toLowerCase().includes(q);
        const matchesJustification = p.delayJustification.toLowerCase().includes(q);
        if (!matchesRef && !matchesSub && !matchesProject && !matchesMilestone && !matchesJustification) {
          return false;
        }
      }
      return true;
    });
  }, [initialPenalties, projectFilter, subFilter, statusFilter, search]);

  // Executive Metrics
  const metrics = useMemo(() => {
    let totalAssessed = 0;
    let totalDeducted = 0;
    let totalEot = 0;
    let activeDelaysCount = 0;

    filteredPenalties.forEach((p) => {
      if (p.status !== "CANCELLED" && p.status !== "WAIVED_WITH_EOT") {
        totalAssessed += p.assessedLdAmount;
        activeDelaysCount++;
      }
      if (p.status === "DEDUCTED_FROM_IPC") {
        totalDeducted += p.assessedLdAmount;
      }
      totalEot += p.extensionOfTimeDays;
    });

    return {
      totalNotices: filteredPenalties.length,
      activeDelaysCount,
      totalAssessed,
      totalDeducted,
      totalEot,
    };
  }, [filteredPenalties]);

  // Excel XML export
  const handleExportExcel = () => {
    const reportData: OF058LDReportData = {
      companyName: companySettings.companyNameEn,
      reportTitle: "Liquidated Damages Assessment & Subcontractor Delay Penalty Register",
      formRef: "OF/AGA/CON/058",
      modelCode: "MODEL LD-01",
      generatedDate: new Date().toISOString().split("T")[0],
      filterProject: projectFilter === "ALL" ? "All Construction Projects" : projects.find((p) => p.id === projectFilter)?.name || projectFilter,
      filterSubcontractor: subFilter === "ALL" ? "All Subcontractors" : subcontractors.find((s) => s.id === subFilter)?.name || subFilter,
      filterStatus: statusFilter,
      totalNotices: metrics.totalNotices,
      totalAssessedLd: metrics.totalAssessed,
      totalDeductedIpc: metrics.totalDeducted,
      totalEotDays: metrics.totalEot,
      records: filteredPenalties.map((p): OF058LDData => ({
        penaltyRef: p.penaltyRef,
        formCode: p.formCode,
        subcontractorName: p.subcontractorName,
        subcontractorAgreementNo: p.subcontractorAgreementNo,
        projectName: p.projectName,
        projectCode: p.projectCode,
        milestoneCode: p.milestoneCode,
        milestoneTitle: p.milestoneTitle,
        scheduledDate: p.scheduledDate,
        actualDate: p.actualDate,
        extensionOfTimeDays: p.extensionOfTimeDays,
        netDelayDays: p.netDelayDays,
        dailyRatePercent: p.dailyRatePercent,
        subcontractSum: p.subcontractSum,
        calculatedLdAmount: p.calculatedLdAmount,
        maxLdCapAmount: p.maxLdCapAmount,
        assessedLdAmount: p.assessedLdAmount,
        status: p.status,
        deductedIpcRef: p.deductedIpcRef || "",
        delayJustification: p.delayJustification,
        preparedBy: p.preparedBy,
        siteManagerApprovedBy: p.siteManagerApprovedBy,
        commercialDirectorBy: p.commercialDirectorBy,
      })),
    };

    const xml = buildOF058LDExcelXml(reportData);
    downloadStyledExcelFile(
      xml,
      `OF-058-Liquidated-Damages-Register-${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const openInspectionDrawer = (penalty: SerializedOF058Penalty) => {
    setSelectedPenalty(penalty);
    setDrawerOpen(true);
  };

  const openCertificateView = (penalty: SerializedOF058Penalty) => {
    setSelectedPenalty(penalty);
    setActiveTab("certificate");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6 print:p-0 print:bg-white print:text-black">
      {/* Top Header & Breadcrumbs (Screen only) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/contracts/penalties"
            className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500 transition-colors shadow-xs"
            title="Return to Penalties Hub"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-mono font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 rounded border border-rose-200 dark:border-rose-800">
                OF/AGA/CON/058
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                MODEL LD-01 • FIDIC Subcontract 2011 Clause 8.7
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 mt-0.5">
              <Clock className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              Liquidated Damages &amp; Delay Penalty Deduction Dossier
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የቅጣት ማዘዣና የውል ማካካሻ ሰነድ • Daily Delay Damages (0.1%/day) &amp; Statutory 10% Subcontract Cap
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Styled Excel (.xls)
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Form OF-058
          </button>
        </div>
      </div>

      {/* Navigation Desks */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 print:hidden overflow-x-auto">
        <button
          onClick={() => setActiveTab("register")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "register"
              ? "border-rose-600 text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Delay Penalties Register &amp; Calculus</span>
          <span className="ml-1 px-1.5 py-0.2 bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 rounded text-[10px] font-mono">
            {filteredPenalties.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("certificate")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "certificate"
              ? "border-rose-600 text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Official Form OF-058 Certificate</span>
          {selectedPenalty && (
            <span className="ml-1 px-1.5 py-0.2 bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 rounded text-[10px] font-mono">
              {selectedPenalty.penaltyRef}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("offsets")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "offsets"
              ? "border-rose-600 text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Scale className="w-4 h-4 text-emerald-600" />
          <span>IPC Contra-Charge Offsets</span>
        </button>
      </div>

      {/* KPI Cards Row (Screen only) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {/* Card 1: Total Delay Notices */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Delay Notices Issued</span>
            <Clock className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {metrics.totalNotices} Notices
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {metrics.activeDelaysCount} actively assessed for deduction
          </div>
        </div>

        {/* Card 2: Assessed Liquidated Damages */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-950/60 shadow-xs">
          <div className="flex items-center justify-between text-rose-700 dark:text-rose-400 text-xs font-medium">
            <span>Assessed Liquidated Damages</span>
            <TrendingDown className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1 font-mono">
            {formatETB(metrics.totalAssessed)}
          </div>
          <div className="text-[11px] text-rose-600 dark:text-rose-500 mt-1">
            Enforceable against subcontractor IPC claims
          </div>
        </div>

        {/* Card 3: Recovered / Offset from IPC */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-950/60 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-medium">
            <span>Offset &amp; Recovered via IPC</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 font-mono">
            {formatETB(metrics.totalDeducted)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-500 mt-1">
            Deducted via approved interim payment certificates
          </div>
        </div>

        {/* Card 4: EoT Relief Granted */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-950/60 shadow-xs">
          <div className="flex items-center justify-between text-amber-700 dark:text-amber-400 text-xs font-medium">
            <span>Approved EoT Relief</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1 font-mono">
            {metrics.totalEot} Days
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-500 mt-1">
            Contractual time extensions mitigated
          </div>
        </div>
      </div>

      {/* TAB 1: DELAY PENALTIES REGISTER */}
      {activeTab === "register" && (
        <div className="space-y-4 print:hidden">
          {/* Filters Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search penalty ref, subcontractor name, project, milestone title..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <select
                value={subFilter}
                onChange={(e) => setSubFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Subcontractors</option>
                {subcontractors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="ASSESSED">Assessed</option>
                <option value="DEDUCTED_FROM_IPC">Deducted from IPC</option>
                <option value="WAIVED_WITH_EOT">Waived with EoT</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              {(search || projectFilter !== "ALL" || subFilter !== "ALL" || statusFilter !== "ALL") && (
                <button
                  onClick={() => {
                    setSearch("");
                    setProjectFilter("ALL");
                    setSubFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="px-2.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Tabular Register */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Notice Ref</th>
                    <th className="py-3 px-3.5 text-left">Subcontractor Firm</th>
                    <th className="py-3 px-3.5 text-left">Project Site</th>
                    <th className="py-3 px-3.5 text-left">Milestone Obligation</th>
                    <th className="py-3 px-3.5 text-center">Net Delay</th>
                    <th className="py-3 px-3.5 text-right">Contract Sum</th>
                    <th className="py-3 px-3.5 text-right text-rose-600 font-bold">Assessed LD (ETB)</th>
                    <th className="py-3 px-3.5 text-center">Recovery Status</th>
                    <th className="py-3 px-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPenalties.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400">
                        No delay penalty records found matching the applied criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredPenalties.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3 px-3.5 font-mono font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          {p.penaltyRef}
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900 dark:text-white">{p.subcontractorName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{p.subcontractorAgreementNo}</div>
                        </td>
                        <td className="py-3 px-3.5 text-slate-700 dark:text-slate-300 font-medium">
                          {p.projectName}
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-slate-900 dark:text-white">{p.milestoneTitle}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Scheduled: {p.scheduledDate} &bull; Actual: {p.actualDate}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                            {p.netDelayDays} Days
                          </span>
                          {p.extensionOfTimeDays > 0 && (
                            <span className="text-[10px] text-amber-600 block">
                              +{p.extensionOfTimeDays}d EoT
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatETB(p.subcontractSum)}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono font-bold text-rose-600 whitespace-nowrap">
                          {formatETB(p.assessedLdAmount)}
                        </td>
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              p.status === "DEDUCTED_FROM_IPC"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800"
                                : p.status === "ASSESSED"
                                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800"
                                : p.status === "WAIVED_WITH_EOT"
                                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800"
                                : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openInspectionDrawer(p)}
                              className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-[10px] font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Inspect Delay Calculus"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Details</span>
                            </button>
                            <button
                              onClick={() => openCertificateView(p)}
                              className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950 dark:hover:bg-rose-900 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[10px] font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Print Form OF-058 Certificate"
                            >
                              <FileText className="w-3 h-3" />
                              <span>OF-058</span>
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

      {/* TAB 2: OFFICIAL FORM OF-058 CERTIFICATE */}
      {activeTab === "certificate" && selectedPenalty && (
        <div className="space-y-4">
          {/* Certificate Selector & Controls (Screen only) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs print:hidden">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Select Penalty for Certificate Display:
              </span>
              <select
                value={selectedPenalty.id}
                onChange={(e) => {
                  const found = initialPenalties.find((p) => p.id === e.target.value);
                  if (found) setSelectedPenalty(found);
                }}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono font-bold text-rose-600 dark:text-rose-400 focus:outline-none cursor-pointer"
              >
                {initialPenalties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.penaltyRef} • {p.subcontractorName} ({formatETB(p.assessedLdAmount)})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("register")}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Back to Register
              </button>
              <button
                onClick={handlePrint}
                className="px-4 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Print Certificate (OF-058)
              </button>
            </div>
          </div>

          {/* MAIN PRINTABLE OF-058 CONTAINER */}
          <div className="bg-white text-black p-6 sm:p-10 rounded-xl shadow-lg border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6 max-w-4xl mx-auto">
            {/* ISO 3-Column Corporate Header */}
            <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
              {/* Logo / Company Identity */}
              <div className="p-3 w-full sm:w-48 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
                <div className="w-12 h-12 rounded-xl bg-rose-900 text-white font-extrabold flex items-center justify-center text-lg mb-1 shadow-xs">
                  TNT
                </div>
                <div className="font-extrabold text-[11px] tracking-wider text-black leading-tight">
                  {companySettings.companyNameEn}
                </div>
                <div className="text-[9px] text-slate-600 font-medium">
                  Contracts Administration &amp; Claims Dept.
                </div>
              </div>

              {/* Bilingual Corporate Title & Legal Basis */}
              <div className="flex-1 p-3 text-center flex flex-col justify-center">
                <div className="text-base sm:text-lg font-bold font-serif text-black leading-snug">
                  {companySettings.companyNameAm}
                </div>
                <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
                  {companySettings.companyNameEn}
                </div>
                <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-rose-950 mt-1 border-t border-b border-black/30 py-0.5">
                  የቅጣት ማዘዣና የውል ማካካሻ ሰነድ • LIQUIDATED DAMAGES ASSESSMENT
                </div>
                <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
                  FIDIC Subcontract 2011 Clause 8.7 &bull; PPA SBD Standard Conditions Art. 26 (10% Statutory Cap)
                </div>
              </div>

              {/* Document Reference Block */}
              <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
                <div className="p-2">
                  <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
                  <span className="font-mono font-extrabold text-sm text-black">OF/AGA/CON/058</span>
                </div>
                <div className="p-2 flex justify-between bg-slate-50">
                  <div>
                    <span className="text-[9px] text-slate-600 font-bold uppercase block">Standard Form:</span>
                    <span className="font-bold text-[10px] text-black">MODEL LD-01</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-600 font-bold uppercase block">Revision:</span>
                    <span className="font-mono font-bold text-[10px] text-black">02/2026</span>
                  </div>
                </div>
                <div className="p-2">
                  <span className="text-[9px] text-slate-600 font-bold uppercase block">Notice Serial №:</span>
                  <span className="font-mono font-extrabold text-xs text-rose-900">{selectedPenalty.penaltyRef}</span>
                </div>
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="border border-black grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-black text-xs">
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">ፕሮጀክት / Project:</span>
                <span className="font-bold text-black">{selectedPenalty.projectName}</span>
                <span className="text-[10px] text-slate-600 block mt-0.5 font-mono">{selectedPenalty.projectCode}</span>
              </div>
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">ንዑስ ተቋራጭ / Subcontractor:</span>
                <span className="font-bold text-black">{selectedPenalty.subcontractorName}</span>
                <span className="text-[10px] text-slate-600 block mt-0.5 font-mono">Agmt: {selectedPenalty.subcontractorAgreementNo}</span>
              </div>
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">የውል ዋጋ / Subcontract Sum:</span>
                <span className="font-mono font-bold text-black">{formatETB(selectedPenalty.subcontractSum)}</span>
                <span className="text-[10px] text-slate-600 block mt-0.5">TIN: {selectedPenalty.subcontractorTin}</span>
              </div>
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">ቀን / Date of Notice:</span>
                <span className="font-bold text-black">{selectedPenalty.createdAt}</span>
                <span className="text-[10px] text-slate-600 block mt-0.5">Status: {selectedPenalty.status}</span>
              </div>
            </div>

            {/* Delay & Liquidated Damages Calculus Table */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1 flex items-center justify-between">
                <span>የመዘግየት ቀናት ስሌትና የቅጣት መጠን • Delay Timeline &amp; Liquidated Damages Calculus</span>
                <span className="text-[10px] text-slate-500 font-mono">Milestone: {selectedPenalty.milestoneCode}</span>
              </div>
              <table className="min-w-full border-2 border-black text-xs">
                <thead className="bg-slate-100 text-black border-b-2 border-black font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-2 text-left border-r border-black">የሥራው ዝርዝር / Milestone Obligation</th>
                    <th className="p-2 text-center border-r border-black w-24">የተወሰነበት ቀን / Scheduled</th>
                    <th className="p-2 text-center border-r border-black w-24">የተጠናቀቀበት / Actual</th>
                    <th className="p-2 text-center border-r border-black w-20">የጊዜ ማራዘሚያ / EoT Days</th>
                    <th className="p-2 text-center border-r border-black w-20">የዘገየበት / Net Delay</th>
                    <th className="p-2 text-right w-36">የቅጣት ድምር / Assessed LD (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b-2 border-black">
                  <tr>
                    <td className="p-2.5 border-r border-black">
                      <div className="font-bold text-black text-sm">{selectedPenalty.milestoneTitle}</div>
                      <div className="text-[10px] text-slate-600 mt-1">
                        <strong>የመዘግየት ምክንያት / Engineering Cause:</strong> {selectedPenalty.delayJustification}
                      </div>
                      {selectedPenalty.deductedIpcRef && (
                        <div className="text-[10px] text-emerald-800 font-mono font-bold mt-0.5">
                          Offset Applied Against: {selectedPenalty.deductedIpcRef}
                        </div>
                      )}
                    </td>
                    <td className="p-2.5 text-center font-mono border-r border-black">
                      {selectedPenalty.scheduledDate}
                      <span className="text-[9px] text-slate-500 block">{selectedPenalty.scheduledDateEth}</span>
                    </td>
                    <td className="p-2.5 text-center font-mono border-r border-black">
                      {selectedPenalty.actualDate}
                      <span className="text-[9px] text-slate-500 block">{selectedPenalty.actualDateEth}</span>
                    </td>
                    <td className="p-2.5 text-center font-mono font-bold text-amber-700 border-r border-black">
                      {selectedPenalty.extensionOfTimeDays > 0 ? `+${selectedPenalty.extensionOfTimeDays} Days` : "0"}
                    </td>
                    <td className="p-2.5 text-center font-mono font-extrabold text-rose-700 border-r border-black">
                      {selectedPenalty.netDelayDays} Calendar Days
                    </td>
                    <td className="p-2.5 text-right font-mono font-extrabold text-sm text-rose-900">
                      ETB {selectedPenalty.assessedLdAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-50 text-xs">
                  <tr className="border-b border-black">
                    <td colSpan={5} className="p-2 text-right border-r border-black font-semibold text-[10px] uppercase">
                      Calculated Formula: Subcontract Sum &times; Daily Rate ({selectedPenalty.dailyRatePercent}%/day) &times; Net Delay ({selectedPenalty.netDelayDays} days):
                    </td>
                    <td className="p-2 text-right font-mono font-bold">
                      ETB {selectedPenalty.calculatedLdAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td colSpan={5} className="p-2 text-right border-r border-black font-semibold text-[10px] uppercase text-slate-600">
                      Statutory Maximum Cap Threshold ({selectedPenalty.maxLdCapPercent}% of Total Subcontract Sum):
                    </td>
                    <td className="p-2 text-right font-mono text-slate-600">
                      ETB {selectedPenalty.maxLdCapAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className="bg-rose-50/60 font-bold text-sm">
                    <td colSpan={5} className="p-2 text-right border-r border-black uppercase text-[10px] text-rose-950">
                      የተቆረጠ ጠቅላላ የቅጣት ማካካሻ / Total Enforceable Liquidated Damages:
                    </td>
                    <td className="p-2 text-right font-mono font-extrabold text-rose-900">
                      ETB {selectedPenalty.assessedLdAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Amount in Birr Words */}
            <div className="border border-black p-3 bg-slate-50 text-xs space-y-1">
              <div>
                <span className="font-bold uppercase text-[10px] text-slate-700 block">
                  ጠቅላላ የቅጣት መጠን በፊደል / Assessed Damages in Words (Amharic):
                </span>
                <span className="font-serif font-bold text-black">
                  {formatBirrInWordsAm(selectedPenalty.assessedLdAmount)}
                </span>
              </div>
              <div className="pt-1 border-t border-slate-200">
                <span className="font-bold uppercase text-[10px] text-slate-700 block">
                  Assessed Damages in Words (English):
                </span>
                <span className="font-bold text-black italic">
                  {formatBirrInWordsEn(selectedPenalty.assessedLdAmount)}
                </span>
              </div>
            </div>

            {/* 5-Tier Statutory Governance Sign-Off Matrix */}
            <div className="border-2 border-black">
              <div className="bg-slate-100 p-1.5 border-b border-black text-center text-[10px] font-extrabold uppercase tracking-wider text-black">
                የማረጋገጫና የውሳኔ ፊርማዎች • 5-Tier Statutory Governance Approval &amp; Authorization Matrix
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-black text-xs">
                {/* Tier 1 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">1. ያዘጋጀው የመስክ መሐንዲስ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Claims QS</span>
                    <span className="text-[9px] text-slate-600 block">{selectedPenalty.preparedBy}</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 2 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">2. ተቆጣጣሪ መሐንዲስ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Resident Engineer</span>
                    <span className="text-[9px] text-slate-600 block">Supervising Consultant</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 3 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">3. የፕሮጀክት ሥራ አስኪያጅ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Project Manager</span>
                    <span className="text-[9px] text-slate-600 block">{selectedPenalty.siteManagerApprovedBy}</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 4 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">4. የኮንትራትና የይገባኛል ኃላፊ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Commercial Director</span>
                    <span className="text-[9px] text-slate-600 block">{selectedPenalty.commercialDirectorBy}</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 5 */}
                <div className="p-2.5 flex flex-col justify-between h-36 bg-slate-50">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">5. ያጸደቀው ኃላፊ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Managing Director</span>
                    <span className="text-[9px] text-slate-600 block">Final Deduction Order</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>
              </div>
            </div>

            {/* Document Verification & Security Footer */}
            <div className="pt-4 border-t border-black/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-[9px] text-slate-600">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 border border-black flex items-center justify-center font-mono font-bold text-[8px] bg-slate-100">
                  QR
                </div>
                <div>
                  <div className="font-bold text-black">
                    Official Document Verification Hash: {selectedPenalty.id.slice(0, 18).toUpperCase()}
                  </div>
                  <div>Verify online via TNT ERP • /verify?doc={selectedPenalty.penaltyRef}</div>
                </div>
              </div>
              <div className="text-center sm:text-right">
                <div>Standard Ethiopian Construction Contract Form OF-058 (የቅጣት ማዘዣ)</div>
                <div className="font-mono">OF/AGA/CON/058 &bull; Rev 02 &bull; Page 1 of 1</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: IPC CONTRA-CHARGE OFFSETS */}
      {activeTab === "offsets" && (
        <div className="space-y-4 print:hidden">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-emerald-600" />
                <span>Interim Payment Certificate (IPC) Delay Damages Offsets</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatic backcharge and offset schedule applied against active subcontractor payment certificates
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
              Total Offset: {formatETB(metrics.totalDeducted)}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Notice Ref</th>
                    <th className="py-3 px-3.5 text-left">Subcontractor Firm</th>
                    <th className="py-3 px-3.5 text-left">Target IPC Reference</th>
                    <th className="py-3 px-3.5 text-left">Deduction Date</th>
                    <th className="py-3 px-3.5 text-center">Status</th>
                    <th className="py-3 px-3.5 text-right font-bold text-emerald-700">Deduction Sum (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPenalties.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-3.5 font-mono font-bold text-rose-600">{p.penaltyRef}</td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white">{p.subcontractorName}</td>
                      <td className="py-2.5 px-3.5 font-mono text-blue-600 font-bold">{p.deductedIpcRef || "Pending IPC Offset"}</td>
                      <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-400">{p.deductionDate || "—"}</td>
                      <td className="py-2.5 px-3.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status === "DEDUCTED_FROM_IPC"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {p.status === "DEDUCTED_FROM_IPC" ? "OFFSET RECOVERED" : "AWAITING CERTIFICATION"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {formatETB(p.assessedLdAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-950 font-bold border-t border-slate-200 dark:border-slate-800">
                  <tr>
                    <td colSpan={5} className="py-3 px-3.5 text-right uppercase text-[10px]">
                      Total Net Damages Offset Against Subcontractor Accounts:
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono text-sm text-emerald-700 dark:text-emerald-400 font-extrabold">
                      {formatETB(metrics.totalDeducted)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTION SIDE DRAWER */}
      {drawerOpen && selectedPenalty && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end print:hidden">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
              <div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  OF/AGA/CON/058 • MODEL LD-01
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                  {selectedPenalty.penaltyRef}
                </h3>
                <p className="text-xs text-slate-500">{selectedPenalty.subcontractorName}</p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
              {/* Milestone Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-rose-600" />
                  <span>Contractual Milestone Specification</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Milestone Code:</span>
                    <span className="font-mono font-bold">{selectedPenalty.milestoneCode}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Milestone Obligation:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedPenalty.milestoneTitle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Scheduled Date:</span>
                    <span className="font-mono">{selectedPenalty.scheduledDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Actual Completion Date:</span>
                    <span className="font-mono">{selectedPenalty.actualDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Approved EoT Relief:</span>
                    <span className="font-mono text-amber-600 font-bold">+{selectedPenalty.extensionOfTimeDays} Days</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Net Contract Delay:</span>
                    <span className="font-mono font-extrabold text-rose-600">{selectedPenalty.netDelayDays} Calendar Days</span>
                  </div>
                </div>
              </div>

              {/* Penalty Calculus */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-rose-600" />
                  <span>Damages Assessment &amp; Statutory Cap</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Subcontract Sum:</span>
                    <span className="font-mono font-bold">{formatETB(selectedPenalty.subcontractSum)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Daily Rate:</span>
                    <span className="font-mono">{selectedPenalty.dailyRatePercent}% per day</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Calculated Delay Damages:</span>
                    <span className="font-mono">{formatETB(selectedPenalty.calculatedLdAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Statutory 10% Cap:</span>
                    <span className="font-mono text-slate-600">{formatETB(selectedPenalty.maxLdCapAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Enforceable Assessed LD:</span>
                    <span className="font-mono font-extrabold text-rose-600">{formatETB(selectedPenalty.assessedLdAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Justification & Findings */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-rose-600" />
                  <span>Engineering Findings &amp; Root Cause</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300">
                  <p className="leading-relaxed">{selectedPenalty.delayJustification}</p>
                </div>
              </div>

              {/* Governance Signatories */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Administrative Signatories</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Prepared By (QS):</span>
                    <span className="font-semibold">{selectedPenalty.preparedBy}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Site PM Approval:</span>
                    <span className="font-semibold">{selectedPenalty.siteManagerApprovedBy}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Commercial Director:</span>
                    <span className="font-semibold">{selectedPenalty.commercialDirectorBy}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subcontractor Rep:</span>
                    <span className="font-semibold">{selectedPenalty.subcontractorRepresentative}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center gap-2">
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  setActiveTab("certificate");
                }}
                className="flex-1 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer text-center"
              >
                View Official Form OF-058
              </button>
              <button
                onClick={() => setDrawerOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Briefcase(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}
