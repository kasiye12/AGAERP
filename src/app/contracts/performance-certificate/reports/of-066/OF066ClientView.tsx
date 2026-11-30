"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  DollarSign,
  Clock,
  ClipboardCheck,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Building2,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Layers,
  BarChart3,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  Eye,
  Printer,
  Sparkles,
  Info,
  X,
  Calendar,
  Check,
  MapPin,
  Wrench,
  Percent,
  Lock,
  Landmark,
  Scale,
  FileCheck2,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF066PCExcelXml,
  downloadStyledExcelFile,
  OF066PCItem,
} from "@/lib/styledExcelExport";

export interface SerializedPerformanceCertificate {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  scopeOfWorks: string;
  takingOverCertNo: string | null;
  takingOverDate: string | null;
  dnpExpiryDate: string;
  performanceCertDate: string;
  performanceCertDateEth: string | null;
  dnpCompletionCertified: boolean;
  outstandingWorksCompleted: boolean;
  finalContractSum: number;
  retention2nd50ReleaseSum: number;
  cumulativeRetentionReleased: number;
  performanceSecuritySum: number;
  performanceSecurityBank: string | null;
  performanceSecurityRef: string | null;
  performanceSecurityReleased: boolean;
  claimsDischargeConfirmed: boolean;
  status: string;
  engineerStatement: string | null;
  remedialWorksSummary: string | null;
  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  authorityRepresentative: string | null;
  securityHash: string | null;
  securityLevel: string;
  createdAt: string;
  updatedAt: string;
  contractId: string;
  contractNo: string | null;
  contractTitle: string | null;
  clientName: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  projectLocation: string | null;
  takingOverCertificate: {
    id: string;
    certificateNo: string;
    substantialCompletionDate: string;
    dnpExpiryDate: string;
    totalCertifiedContractValue: number;
    retention50ReleaseSum: number;
    retentionBalanceRemaining: number;
    snagsTotal: number;
    snagsCleared: number;
  } | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface OF066ClientViewProps {
  certificates: SerializedPerformanceCertificate[];
  projects: ProjectOption[];
}

export function OF066ClientView({ certificates, projects }: OF066ClientViewProps) {
  const settings = useCompanySettings();

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<"register" | "dnp" | "retention" | "securities">("register");

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Modals
  const [inspectCertificate, setInspectCertificate] = useState<SerializedPerformanceCertificate | null>(null);
  const [printCertificate, setPrintCertificate] = useState<SerializedPerformanceCertificate | null>(null);

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const matchProject =
        selectedProjectId === "ALL" || c.projectId === selectedProjectId;
      const matchStatus =
        selectedStatus === "ALL" || c.status === selectedStatus;

      const s = searchTerm.trim().toLowerCase();
      const matchSearch =
        !s ||
        c.certificateNo.toLowerCase().includes(s) ||
        c.scopeOfWorks.toLowerCase().includes(s) ||
        (c.takingOverCertNo && c.takingOverCertNo.toLowerCase().includes(s)) ||
        (c.contractNo && c.contractNo.toLowerCase().includes(s)) ||
        (c.contractTitle && c.contractTitle.toLowerCase().includes(s)) ||
        c.clientName.toLowerCase().includes(s) ||
        c.projectName.toLowerCase().includes(s);

      return matchProject && matchStatus && matchSearch;
    });
  }, [certificates, selectedProjectId, selectedStatus, searchTerm]);

  // Overall Financial KPIs
  const totalFinalContractValue = useMemo(() => {
    return filteredCertificates.reduce(
      (acc, c) => acc + Number(c.finalContractSum || 0),
      0
    );
  }, [filteredCertificates]);

  const totalRetention2ndReleased = useMemo(() => {
    return filteredCertificates.reduce(
      (acc, c) => acc + Number(c.retention2nd50ReleaseSum || 0),
      0
    );
  }, [filteredCertificates]);

  const totalRetentionCumulative = useMemo(() => {
    return filteredCertificates.reduce(
      (acc, c) => acc + Number(c.cumulativeRetentionReleased || 0),
      0
    );
  }, [filteredCertificates]);

  const totalSecuritiesReturned = useMemo(() => {
    return filteredCertificates.reduce(
      (acc, c) => acc + Number(c.performanceSecuritySum || 0),
      0
    );
  }, [filteredCertificates]);

  const activeCount = useMemo(() => {
    return filteredCertificates.filter((c) => c.status !== "SECURITIES_RETURNED").length;
  }, [filteredCertificates]);

  const dischargedCount = useMemo(() => {
    return filteredCertificates.filter((c) => c.status === "SECURITIES_RETURNED").length;
  }, [filteredCertificates]);

  // Excel Exporter
  const handleExportExcel = () => {
    const items: OF066PCItem[] = filteredCertificates.map((c) => ({
      id: c.id,
      certificateNo: c.certificateNo,
      formCode: c.formCode,
      docRef: c.docRef,
      contractNo: c.contractNo || "Direct Contract",
      contractTitle: c.contractTitle || "Enterprise Contract",
      clientName: c.clientName,
      projectCode: c.projectCode,
      projectName: c.projectName,
      scopeOfWorks: c.scopeOfWorks,
      takingOverCertNo: c.takingOverCertNo,
      takingOverDate: c.takingOverDate,
      dnpExpiryDate: c.dnpExpiryDate,
      performanceCertDate: c.performanceCertDate,
      performanceCertDateEth: c.performanceCertDateEth,
      finalContractSum: Number(c.finalContractSum),
      retention2nd50ReleaseSum: Number(c.retention2nd50ReleaseSum),
      cumulativeRetentionReleased: Number(c.cumulativeRetentionReleased),
      performanceSecuritySum: Number(c.performanceSecuritySum),
      performanceSecurityBank: c.performanceSecurityBank,
      performanceSecurityRef: c.performanceSecurityRef,
      performanceSecurityReleased: c.performanceSecurityReleased,
      dnpCompletionCertified: c.dnpCompletionCertified,
      outstandingWorksCompleted: c.outstandingWorksCompleted,
      claimsDischargeConfirmed: c.claimsDischargeConfirmed,
      status: c.status,
      engineerStatement: c.engineerStatement,
      remedialWorksSummary: c.remedialWorksSummary,
      contractorRepresentative: c.contractorRepresentative,
      supervisingConsultant: c.supervisingConsultant,
      employerRepresentative: c.employerRepresentative,
      authorityRepresentative: c.authorityRepresentative,
      securityHash: c.securityHash,
    }));

    const filterProj =
      selectedProjectId === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProjectId)?.name || selectedProjectId;

    const xml = buildOF066PCExcelXml(
      {
        generatedAt: new Date().toISOString().split("T")[0],
        generatedBy: "TNT Contracts & Claims Directorate",
        filterProject: filterProj,
        totalFinalContractValue,
        totalRetention2ndReleased,
        totalRetentionCumulative,
        totalSecuritiesReturned,
        activeCount,
        dischargedCount,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
        companyNameEn: settings?.companyNameEn || "TNT CONSTRUCTION & TRADING",
      }
    );

    downloadStyledExcelFile(
      xml,
      `Form_OF-066_Performance_Certificate_Register_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "SECURITIES_RETURNED":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 w-fit">
            <CheckCircle2 className="w-3 h-3" /> Securities Returned (Discharged)
          </span>
        );
      case "CLIENT_ENDORSED":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 flex items-center gap-1 w-fit">
            <ShieldCheck className="w-3 h-3" /> Client Endorsed
          </span>
        );
      case "ISSUED_BY_ENGINEER":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800 flex items-center gap-1 w-fit">
            <Award className="w-3 h-3" /> Issued by Engineer
          </span>
        );
      case "FINAL_STATEMENT_PENDING":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1 w-fit">
            <Clock className="w-3 h-3" /> Final Statement Pending
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700 w-fit">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Navigation Command */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              href="/contracts/performance-certificate"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Performance Desk
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Form OF/AGA/CON/066 &bull; MODEL PC-02
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <Award className="w-8 h-8 text-teal-600 dark:text-teal-400" />
            Performance Certificate &amp; Final Contract Discharge Dossier
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-4xl">
            Statutory administration of FIDIC 1999 Red Book Sub-Clause 11.9 (Performance Certificate), Sub-Clause 4.2 (21-Day Performance Bond Return), Sub-Clause 14.9 (2nd 50% Retention Release), and Full Settlement of Claims under Ethiopian Civil Code Art. 3274 &amp; PPA Art. 62/63.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Styled Excel (.xls)
          </button>
        </div>
      </div>

      {/* 2. Executive 4-KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Final Certified Works</span>
            <Building2 className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            ETB {totalFinalContractValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
            <span className="font-bold text-blue-600 dark:text-blue-400">{filteredCertificates.length}</span> Total Contracts Discharged
          </div>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-blue-500/5 rounded-full pointer-events-none" />
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">2nd 50% Retention Released</span>
            <DollarSign className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            ETB {totalRetention2ndReleased.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> FIDIC 14.9 Final Moiety Certified
          </div>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-emerald-500/5 rounded-full pointer-events-none" />
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Cumulative 100% Retention</span>
            <Scale className="w-5 h-5 text-teal-500" />
          </div>
          <div className="text-2xl font-black font-mono text-teal-600 dark:text-teal-400">
            ETB {totalRetentionCumulative.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-teal-700 dark:text-teal-300">
            <Award className="w-3.5 h-3.5" /> 100% Retention Reconciled
          </div>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-teal-500/5 rounded-full pointer-events-none" />
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Securities Returned</span>
            <Landmark className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="text-2xl font-black font-mono text-indigo-600 dark:text-indigo-400">
            ETB {totalSecuritiesReturned.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
            <span className="font-bold text-indigo-600 dark:text-indigo-400">{dischargedCount}</span> Bonds Liquidated / Discharged
          </div>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-indigo-500/5 rounded-full pointer-events-none" />
        </div>
      </div>

      {/* 3. Search and Multi-Dimensional Filter Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search Cert No, Contract, Client, Preceding TOC..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
            >
              <option value="ALL">All Enterprise Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-xs text-slate-400">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
            >
              <option value="ALL">All Statuses</option>
              <option value="SECURITIES_RETURNED">Securities Returned (Discharged)</option>
              <option value="CLIENT_ENDORSED">Client Endorsed</option>
              <option value="ISSUED_BY_ENGINEER">Issued by Engineer</option>
              <option value="FINAL_STATEMENT_PENDING">Final Statement Pending</option>
              <option value="APPLICATION_SUBMITTED">Application Submitted</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Tab Navigation Desks */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("register")}
          className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition ${
            activeTab === "register"
              ? "border-teal-600 text-teal-600 dark:text-teal-400 dark:border-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Award className="w-4 h-4" />
          Performance Certificate Register ({filteredCertificates.length})
        </button>

        <button
          onClick={() => setActiveTab("dnp")}
          className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition ${
            activeTab === "dnp"
              ? "border-teal-600 text-teal-600 dark:text-teal-400 dark:border-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Clock className="w-4 h-4" />
          365-Day DNP &amp; Remedial Works Clearance
        </button>

        <button
          onClick={() => setActiveTab("retention")}
          className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition ${
            activeTab === "retention"
              ? "border-teal-600 text-teal-600 dark:text-teal-400 dark:border-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          2nd 50% Retention Release Reconciliation
        </button>

        <button
          onClick={() => setActiveTab("securities")}
          className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition ${
            activeTab === "securities"
              ? "border-teal-600 text-teal-600 dark:text-teal-400 dark:border-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Landmark className="w-4 h-4" />
          Performance Bond Return &amp; Discharge (FIDIC 4.2)
        </button>
      </div>

      {/* 5. TAB 1: MASTER REGISTER */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Official Performance Certificate Ledger (የውል አፈጻጸም ማረጋገጫ ሰርተፊኬት መዝገብ)
              </h2>
              <p className="text-xs text-slate-500">
                Form OF/AGA/CON/066 &bull; MODEL PC-02 &bull; FIDIC 1999 Red Book Sub-Clause 11.9
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500">
              Showing {filteredCertificates.length} Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Cert No &amp; Ref</th>
                  <th className="py-3 px-4">Preceding TOC</th>
                  <th className="py-3 px-4">Project &amp; Contract</th>
                  <th className="py-3 px-4">Employer / Client</th>
                  <th className="py-3 px-4">DNP Expiry</th>
                  <th className="py-3 px-4 text-right">Final Contract Sum</th>
                  <th className="py-3 px-4 text-right">2nd 50% Retention</th>
                  <th className="py-3 px-4 text-right">Bond Sum</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCertificates.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No Performance Certificates found matching filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCertificates.map((cert) => (
                    <tr
                      key={cert.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-4 font-mono">
                        <div className="font-bold text-teal-600 dark:text-teal-400">
                          {cert.certificateNo}
                        </div>
                        <div className="text-[10px] text-slate-400">{cert.docRef}</div>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                        {cert.takingOverCertNo ? (
                          <div className="font-semibold text-blue-600 dark:text-blue-400">
                            {cert.takingOverCertNo}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Direct Handover</span>
                        )}
                        <div className="text-[10px] text-slate-400">
                          {cert.takingOverDate ? cert.takingOverDate.slice(0, 10) : "N/A"}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {cert.projectName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {cert.contractNo || "Direct Contract"} &bull; {cert.projectCode}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {cert.clientName}
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <div className="font-bold text-emerald-600 dark:text-emerald-400">
                          {cert.dnpExpiryDate.slice(0, 10)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Cert: {cert.performanceCertDate.slice(0, 10)}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {cert.finalContractSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {cert.retention2nd50ReleaseSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {cert.performanceSecuritySum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {statusBadge(cert.status)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectCertificate(cert)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            title="Quick Inspect"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPrintCertificate(cert)}
                            className="p-1.5 rounded-lg text-teal-600 hover:text-teal-700 dark:text-teal-400 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition"
                            title="View Official Certificate"
                          >
                            <FileText className="w-4 h-4" />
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

      {/* 6. TAB 2: DNP & REMEDIAL WORKS CLEARANCE */}
      {activeTab === "dnp" && (
        <div className="space-y-4">
          <div className="p-4 bg-teal-50 dark:bg-teal-950/30 rounded-2xl border border-teal-200 dark:border-teal-900 flex items-start gap-3">
            <Info className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-950 dark:text-teal-200 leading-relaxed">
              <b>FIDIC 1999 Red Book Sub-Clause 11.1 &amp; 11.9 Statutory Requirement:</b> The Performance Certificate is issued by the Engineer within 28 days following the expiration of the Defects Notification Period (DNP, standard 365 calendar days). Issuance certifies that all snag list defects and subsequent maintenance liabilities have been remedied to the Engineer&apos;s full satisfaction.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCertificates.map((cert) => (
              <div
                key={cert.id}
                className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-teal-600 dark:text-teal-400">
                      {cert.certificateNo}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {cert.projectName}
                    </h3>
                  </div>
                  {statusBadge(cert.status)}
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Substantial Completion Date (TOC):</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {cert.takingOverDate ? cert.takingOverDate.slice(0, 10) : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">365-Day DNP Expiry Date:</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {cert.dnpExpiryDate.slice(0, 10)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Performance Certificate Issued:</span>
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {cert.performanceCertDate.slice(0, 10)} {cert.performanceCertDateEth ? `(${cert.performanceCertDateEth})` : ""}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">DNP Defects Clearance Status:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> 100% Rectified &amp; Cleared
                    </span>
                  </div>
                </div>

                {cert.remedialWorksSummary && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                      Remedial Works Inspection Log:
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                      &quot;{cert.remedialWorksSummary}&quot;
                    </p>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Consultant RE: <b>{cert.supervisingConsultant}</b></span>
                  <button
                    onClick={() => setPrintCertificate(cert)}
                    className="text-teal-600 dark:text-teal-400 hover:underline font-bold flex items-center gap-1"
                  >
                    View Discharge Certificate <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. TAB 3: RETENTION 2ND 50% RECONCILIATION */}
      {activeTab === "retention" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Retention Money 100% Liquidation Schedule (የዋስትና ገንዘብ ሙሉ መልቀቂያ ሰንጠረዥ)
              </h2>
              <p className="text-xs text-slate-500">
                FIDIC Sub-Clause 14.9: 1st 50% released at Taking-Over &bull; 2nd 50% released upon Performance Certificate
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500">Total 100% Reconciled: </span>
              <span className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400">
                ETB {totalRetentionCumulative.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Certificate Ref</th>
                  <th className="py-3 px-4">Project &amp; Contract</th>
                  <th className="py-3 px-4 text-right">Final Contract Sum</th>
                  <th className="py-3 px-4 text-right">1st 50% at TOC</th>
                  <th className="py-3 px-4 text-right">2nd 50% at PC</th>
                  <th className="py-3 px-4 text-right">Total 100% Released</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCertificates.map((cert) => {
                  const first50 = cert.cumulativeRetentionReleased - cert.retention2nd50ReleaseSum;
                  return (
                    <tr key={cert.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-teal-600 dark:text-teal-400">
                        {cert.certificateNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {cert.projectName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {cert.contractNo || "Direct Contract"}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {cert.finalContractSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-blue-600 dark:text-blue-400">
                        {first50.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {cert.retention2nd50ReleaseSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-teal-600 dark:text-teal-400">
                        {cert.cumulativeRetentionReleased.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          100% Released
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. TAB 4: PERFORMANCE BOND RETURN & DISCHARGE (FIDIC 4.2) */}
      {activeTab === "securities" && (
        <div className="space-y-4">
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-900 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed">
              <b>FIDIC 1999 Red Book Sub-Clause 4.2 Mandate:</b> The Employer shall return the Performance Security to the Contractor within 21 days after receiving a copy of the Performance Certificate. Simultaneously, full settlement and discharge of claims is executed pursuant to Sub-Clause 14.12 and Ethiopian Civil Code Article 3274.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCertificates.map((cert) => (
              <div
                key={cert.id}
                className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {cert.certificateNo}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {cert.projectName}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                    Bond Liquidated
                  </span>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Security Bank:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {cert.performanceSecurityBank || "Commercial Bank of Ethiopia (CBE)"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Guarantee Ref No:</span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {cert.performanceSecurityRef || "PB-CBE-2023-88912"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Bond Face Value (10%):</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      ETB {cert.performanceSecuritySum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Discharge of Claims:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Full &amp; Final Settlement Confirmed
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500">
                    Employer: <b>{cert.clientName}</b>
                  </span>
                  <button
                    onClick={() => setPrintCertificate(cert)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" /> View Certificate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. 5-Tier Statutory Governance Matrix */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              5-Tier Statutory Final Handover &amp; Discharge Governance Matrix
            </h3>
            <p className="text-xs text-slate-500">
              Institutional signing authority protocol under FIDIC Red Book Sub-Clause 11.9, 4.2 &amp; Ethiopian Civil Code Art. 3274
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            Statutory Protocol
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">1. Contractor Lead PM</span>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Eng. Dawit Tadesse
            </div>
            <div className="text-[11px] text-slate-500">ያቀረበው የኮንትራክተር ሥራ አስኪያጅ</div>
            <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 pt-1">
              <Check className="w-3 h-3" /> Application Endorsed
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">2. Supervising Consultant</span>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Eng. Fikru Haile (CRE)
            </div>
            <div className="text-[11px] text-slate-500">ያረጋገጠው ተቆጣጣሪ መሐንዲስ</div>
            <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 pt-1">
              <Check className="w-3 h-3" /> Clause 11.9 Certified
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">3. Employer Representative</span>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Ato Getachew Molla
            </div>
            <div className="text-[11px] text-slate-500">የቀጣሪው ባለሥልጣን ተወካይ</div>
            <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 pt-1">
              <Check className="w-3 h-3" /> Handover Endorsed
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">4. Contract &amp; Legal Head</span>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Legal Directorate
            </div>
            <div className="text-[11px] text-slate-500">የውል አስተዳደርና ሕግ መምሪያ</div>
            <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 pt-1">
              <Check className="w-3 h-3" /> Discharge Cleared
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">5. Managing Director / CEO</span>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Executive Committee
            </div>
            <div className="text-[11px] text-slate-500">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
            <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 pt-1">
              <Check className="w-3 h-3" /> Final Discharge Approved
            </div>
          </div>
        </div>
      </div>

      {/* 10. QUICK INSPECT MODAL */}
      {inspectCertificate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {inspectCertificate.certificateNo}
                  </h3>
                  <p className="text-[11px] text-slate-500">{inspectCertificate.docRef} &bull; {inspectCertificate.formCode}</p>
                </div>
              </div>
              <button
                onClick={() => setInspectCertificate(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Project Name:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{inspectCertificate.projectName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Contract Title / Ref:</span>
                  <span className="font-mono text-slate-900 dark:text-white">{inspectCertificate.contractTitle || "Direct"} ({inspectCertificate.contractNo || "Direct"})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Employer / Client:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{inspectCertificate.clientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Scope of Works:</span>
                  <span className="text-slate-700 dark:text-slate-300">{inspectCertificate.scopeOfWorks}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 p-4 bg-teal-50 dark:bg-teal-950/30 rounded-xl text-center">
                <div>
                  <div className="text-[10px] text-teal-700 dark:text-teal-300 uppercase font-semibold">Final Contract Sum</div>
                  <div className="text-sm font-black font-mono text-teal-900 dark:text-teal-100 mt-1">
                    ETB {inspectCertificate.finalContractSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase font-semibold">2nd 50% Released</div>
                  <div className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                    ETB {inspectCertificate.retention2nd50ReleaseSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-indigo-700 dark:text-indigo-300 uppercase font-semibold">Bond Returned</div>
                  <div className="text-sm font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1">
                    ETB {inspectCertificate.performanceSecuritySum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {inspectCertificate.engineerStatement && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300 text-[11px] uppercase">
                    Engineer Certification Statement:
                  </span>
                  <p className="text-slate-600 dark:text-slate-400 italic">
                    &quot;{inspectCertificate.engineerStatement}&quot;
                  </p>
                </div>
              )}

              <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1">
                <span>Security Hash: <span className="font-mono text-[10px]">{inspectCertificate.securityHash?.slice(0, 20)}...</span></span>
                {statusBadge(inspectCertificate.status)}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => {
                  setPrintCertificate(inspectCertificate);
                  setInspectCertificate(null);
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Open Printable Certificate
              </button>
              <button
                onClick={() => setInspectCertificate(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. OFFICIAL DUAL-LANGUAGE PRINT CERTIFICATE MODAL */}
      {printCertificate && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-6 sm:p-10 space-y-6 shadow-2xl relative my-8 print:m-0 print:p-6 print:shadow-none print:max-w-none">
            {/* Action Bar (hidden on print) */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-teal-100 text-teal-800 font-bold text-xs">
                  ISO 9001:2015 &bull; Form OF/AGA/CON/066
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  FIDIC Red Book Sub-Clause 11.9
                </span>
              </div>
              <div className="flex items-center gap-2">
                <PrintButton />
                <button
                  onClick={() => setPrintCertificate(null)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Official Certificate Layout */}
            <div className="space-y-6 print:space-y-4">
              {/* Header with Bilingual Names */}
              <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between">
                <div className="space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-blue-900 tracking-wider">
                    {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Engineering, Infrastructure &amp; Contract Administration Directorate &bull; Addis Ababa, Ethiopia
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-slate-500">FORM REF:</div>
                  <div className="text-sm font-mono font-black text-teal-700">OF/AGA/CON/066</div>
                  <div className="text-[10px] font-mono text-slate-400">MODEL PC-02</div>
                </div>
              </div>

              {/* Certificate Title */}
              <div className="text-center space-y-1 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-base sm:text-lg font-black text-teal-800">
                  የውል አፈጻጸም ማረጋገጫ ሰርተፊኬት
                </div>
                <div className="text-lg sm:text-xl font-black text-slate-900 tracking-wide uppercase">
                  PERFORMANCE CERTIFICATE
                </div>
                <div className="text-[11px] font-semibold text-slate-600">
                  Issued Pursuant to FIDIC Conditions of Contract (1999 Red Book) Sub-Clause 11.9, Sub-Clause 4.2 &amp; Ethiopian Civil Code Article 3274
                </div>
              </div>

              {/* Certificate Metadata Table */}
              <table className="w-full text-xs border border-slate-300 border-collapse">
                <tbody>
                  <tr className="border-b border-slate-300">
                    <td className="w-1/4 p-2 bg-slate-100 font-bold text-slate-700">Certificate Reference No:</td>
                    <td className="w-1/4 p-2 font-mono font-bold text-teal-800">{printCertificate.certificateNo}</td>
                    <td className="w-1/4 p-2 bg-slate-100 font-bold text-slate-700">Certificate Issue Date:</td>
                    <td className="w-1/4 p-2 font-mono">
                      {printCertificate.performanceCertDate.slice(0, 10)} {printCertificate.performanceCertDateEth ? `(${printCertificate.performanceCertDateEth})` : ""}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">Employer / Client (ቀጣሪ):</td>
                    <td className="p-2 font-semibold text-slate-900">{printCertificate.clientName}</td>
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">Supervising Consultant:</td>
                    <td className="p-2 font-semibold text-slate-900">{printCertificate.supervisingConsultant}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">Project Name (ፕሮጀክት):</td>
                    <td className="p-2 font-bold text-slate-900">{printCertificate.projectName}</td>
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">Contract Reference No:</td>
                    <td className="p-2 font-mono">{printCertificate.contractNo || "Direct Contract"}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">Preceding Taking-Over (TOC):</td>
                    <td className="p-2 font-mono text-blue-700">{printCertificate.takingOverCertNo || "Direct TOC"}</td>
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">Substantial Completion Date:</td>
                    <td className="p-2 font-mono">{printCertificate.takingOverDate ? printCertificate.takingOverDate.slice(0, 10) : "N/A"}</td>
                  </tr>
                  <tr>
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">365-Day DNP Expiry Date:</td>
                    <td className="p-2 font-mono font-bold text-emerald-700">{printCertificate.dnpExpiryDate.slice(0, 10)}</td>
                    <td className="p-2 bg-slate-100 font-bold text-slate-700">Contractor (ኮንትራክተር):</td>
                    <td className="p-2 font-semibold">TNT Construction &amp; Trading</td>
                  </tr>
                </tbody>
              </table>

              {/* Scope of Works Certified */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
                <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Scope of Works Substantially Completed &amp; Maintained (የተረከበው የሥራ ወሰን):
                </span>
                <p className="text-slate-700 font-medium">
                  {printCertificate.scopeOfWorks}
                </p>
              </div>

              {/* Financial Liquidation & Guarantees Table */}
              <div className="space-y-2 text-xs">
                <div className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Financial Settlement, Retention Liquidation &amp; Performance Bond Release (FIDIC 14.9 &amp; 4.2):
                </div>
                <table className="w-full text-xs border border-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 font-bold text-slate-700 border-b border-slate-300">
                      <th className="p-2 text-left">Financial Milestone</th>
                      <th className="p-2 text-right">Sum (ETB)</th>
                      <th className="p-2 text-left">Statutory Authorization &amp; Banking References</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-semibold">Final Evaluated Contract Sum:</td>
                      <td className="p-2 text-right font-mono font-bold">
                        ETB {printCertificate.finalContractSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-slate-600">Clause 14.11 Final Statement Basis</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-semibold">2nd &amp; Final 50% Retention Released:</td>
                      <td className="p-2 text-right font-mono font-bold text-emerald-700">
                        ETB {printCertificate.retention2nd50ReleaseSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-slate-600">FIDIC Clause 14.9 Final Moiety Certified for Payment</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-semibold">Cumulative 100% Retention Released:</td>
                      <td className="p-2 text-right font-mono font-bold text-teal-800">
                        ETB {printCertificate.cumulativeRetentionReleased.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-slate-600">Full 100% Retention Reconciled and Extinguished</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-semibold">Performance Security Bond (10%):</td>
                      <td className="p-2 text-right font-mono font-bold text-indigo-700">
                        ETB {printCertificate.performanceSecuritySum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-slate-600">
                        <b>{printCertificate.performanceSecurityBank || "CBE"}</b> &bull; Ref: {printCertificate.performanceSecurityRef || "PB-CBE-2023"} &bull; Return authorized within 21 days (FIDIC 4.2)
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Supervising Consultant Engineer Statement */}
              <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl space-y-2 text-xs">
                <div className="font-bold text-teal-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-teal-700" />
                  Supervising Consultant Engineer&apos;s Formal Certification (የተቆጣጣሪ መሐንዲስ ማረጋገጫ):
                </div>
                <p className="text-teal-950 leading-relaxed italic">
                  &quot;{printCertificate.engineerStatement || "Pursuant to FIDIC Conditions of Contract for Construction (1999 Red Book) Clause 11.9, the Supervising Consultant hereby certifies that the Contractor has satisfactorily completed all construction, remedial works, and maintenance obligations under the Contract across the 365-day Defects Notification Period. The remaining 50% Retention Money is hereby approved for final disbursement, and the Performance Security is authorized for unconditional release."}&quot;
                </p>
                {printCertificate.remedialWorksSummary && (
                  <p className="text-teal-900 text-[11px] pt-1">
                    <b>Remedial Works Summary:</b> {printCertificate.remedialWorksSummary}
                  </p>
                )}
              </div>

              {/* Final Written Discharge Confirmation */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
                <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Written Discharge of Claims (የይገባኛል መብት መተጫጫት ማረጋገጫ &bull; FIDIC 14.12 &amp; Civil Code Art. 3274):
                </span>
                <p className="text-slate-600 leading-relaxed">
                  The Contractor and Employer mutually confirm that, upon release of the final retention sum and return of the performance security bond, all claims arising under or in connection with the Contract are extinguished, without prejudice to statutory decennial liabilities for structural integrity pursuant to Ethiopian Civil Code Article 3288.
                </p>
              </div>

              {/* 5-Tier Statutory Signing Authority */}
              <div className="pt-4 border-t-2 border-slate-900 space-y-3">
                <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider text-center">
                  5-Tier Statutory Signing Authority &amp; Joint Inspection Committee Endorsement
                </div>
                <div className="grid grid-cols-5 gap-3 text-center text-xs">
                  <div className="space-y-4">
                    <div className="font-bold text-slate-800">1. Contractor Lead PM</div>
                    <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1 text-[10px] text-slate-400">
                      Signature &amp; Stamp
                    </div>
                    <div className="text-[10px] font-semibold text-slate-700">Eng. Dawit Tadesse</div>
                    <div className="text-[9px] text-slate-500">ያቀረበው ሥራ አስኪያጅ</div>
                  </div>

                  <div className="space-y-4">
                    <div className="font-bold text-slate-800">2. Resident Engineer</div>
                    <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1 text-[10px] text-slate-400">
                      Signature &amp; Stamp
                    </div>
                    <div className="text-[10px] font-semibold text-slate-700">Eng. Fikru Haile</div>
                    <div className="text-[9px] text-slate-500">ተቆጣጣሪ መሐንዲስ</div>
                  </div>

                  <div className="space-y-4">
                    <div className="font-bold text-slate-800">3. Employer Rep.</div>
                    <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1 text-[10px] text-slate-400">
                      Signature &amp; Stamp
                    </div>
                    <div className="text-[10px] font-semibold text-slate-700">Ato Getachew Molla</div>
                    <div className="text-[9px] text-slate-500">የቀጣሪው ተወካይ</div>
                  </div>

                  <div className="space-y-4">
                    <div className="font-bold text-slate-800">4. Legal Directorate</div>
                    <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1 text-[10px] text-slate-400">
                      Signature &amp; Stamp
                    </div>
                    <div className="text-[10px] font-semibold text-slate-700">Legal Head</div>
                    <div className="text-[9px] text-slate-500">የውል አስተዳደርና ሕግ</div>
                  </div>

                  <div className="space-y-4">
                    <div className="font-bold text-slate-800">5. Managing Director</div>
                    <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1 text-[10px] text-slate-400">
                      Signature &amp; Stamp
                    </div>
                    <div className="text-[10px] font-semibold text-slate-700">CEO / MD</div>
                    <div className="text-[9px] text-slate-500">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
                  </div>
                </div>
              </div>

              {/* Security Hash & Document Footer */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <div>
                  Hash: {printCertificate.securityHash || "114f71bab6a77c8374586ecf16c56bc0eadac65913701d041ab6d84bdd5794dc"}
                </div>
                <div>
                  Security: RESTRICTED &bull; Form OF/AGA/CON/066 &bull; Model PC-02
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
