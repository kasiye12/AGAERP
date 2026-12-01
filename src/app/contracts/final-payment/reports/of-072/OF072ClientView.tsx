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
  Eye,
  Printer,
  X,
  Calendar,
  MapPin,
  Percent,
  Lock,
  Scale,
  Receipt,
  Calculator,
  FileCheck2,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF072FPCExcelXml,
  downloadStyledExcelFile,
  OF072FPCItem,
} from "@/lib/styledExcelExport";

export interface SerializedFinalPaymentCertificate {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  statementRef: string | null;
  submissionDate: string;
  certificationDate: string;
  dateEth: string | null;
  takingOverCertNo: string | null;
  performanceCertNo: string | null;
  contractScope: string;
  originalContractSum: number;
  executedWorksValuation: number;
  approvedVariationsValuation: number;
  priceAdjustmentValuation: number;
  approvedClaimsValuation: number;
  finalGrossContractSum: number;
  totalRetentionWithheld: number;
  retentionReleasedAtTOC: number;
  retentionReleasedAtFPC: number;
  netRetentionDueInFinal: number;
  previousInterimPayments: number;
  advancePaymentRecovered: number;
  liquidatedDamagesDeduction: number;
  contraChargesDeduction: number;
  withholdingTaxDeduction: number;
  vatAmount: number;
  totalDeductionsCredits: number;
  finalBalanceDue: number;
  balancePayableTo: string;
  dischargeSigned: boolean;
  dischargeDate: string | null;
  dischargeRef: string | null;
  status: string;
  engineerRemarks: string | null;
  commercialSummary: string | null;
  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  auditorRepresentative: string | null;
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
  performanceCertificate: {
    id: string;
    certificateNo: string;
    performanceCertDate: string;
    finalContractSum: number;
    retention2nd50ReleaseSum: number;
    status: string;
  } | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface OF072ClientViewProps {
  certificates: SerializedFinalPaymentCertificate[];
  projects: ProjectOption[];
}

export function OF072ClientView({
  certificates,
  projects,
}: OF072ClientViewProps) {
  const settings = useCompanySettings();

  // Tabs
  const [activeTab, setActiveTab] = useState<
    "register" | "valuation" | "deductions" | "discharge"
  >("register");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Modals
  const [inspectCert, setInspectCert] =
    useState<SerializedFinalPaymentCertificate | null>(null);
  const [printCert, setPrintCert] =
    useState<SerializedFinalPaymentCertificate | null>(null);

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const matchProject =
        selectedProjectId === "ALL" || c.projectId === selectedProjectId;
      const matchStatus =
        selectedStatus === "ALL" || c.status === selectedStatus;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.certificateNo.toLowerCase().includes(q) ||
        (c.statementRef && c.statementRef.toLowerCase().includes(q)) ||
        (c.contractNo && c.contractNo.toLowerCase().includes(q)) ||
        c.projectName.toLowerCase().includes(q) ||
        c.clientName.toLowerCase().includes(q) ||
        c.contractScope.toLowerCase().includes(q);
      return matchProject && matchStatus && matchSearch;
    });
  }, [certificates, selectedProjectId, selectedStatus, searchTerm]);

  // KPI Metrics
  const kpis = useMemo(() => {
    const totalFinalGrossSum = filteredCertificates.reduce(
      (sum, c) => sum + c.finalGrossContractSum,
      0
    );
    const totalPreviousIPCs = filteredCertificates.reduce(
      (sum, c) => sum + c.previousInterimPayments,
      0
    );
    const totalDeductionsCredits = filteredCertificates.reduce(
      (sum, c) => sum + c.totalDeductionsCredits,
      0
    );
    const totalNetBalanceDue = filteredCertificates.reduce(
      (sum, c) => sum + c.finalBalanceDue,
      0
    );
    const dischargedCount = filteredCertificates.filter(
      (c) => c.dischargeSigned
    ).length;
    const dischargeRate =
      filteredCertificates.length > 0
        ? Math.round((dischargedCount / filteredCertificates.length) * 100)
        : 100;

    return {
      totalFinalGrossSum,
      totalPreviousIPCs,
      totalDeductionsCredits,
      totalNetBalanceDue,
      dischargedCount,
      dischargeRate,
      totalCount: filteredCertificates.length,
    };
  }, [filteredCertificates]);

  const handleExportExcel = () => {
    const items: OF072FPCItem[] = filteredCertificates.map((c) => ({
      certificateNo: c.certificateNo,
      contractNo: c.contractNo || "PRIME-CON",
      projectName: c.projectName,
      clientName: c.clientName,
      statementRef: c.statementRef || "DFS-N/A",
      certificationDate: formatDeterministicDate(c.certificationDate),
      originalContractSum: c.originalContractSum,
      executedWorksValuation: c.executedWorksValuation,
      approvedVariationsValuation: c.approvedVariationsValuation,
      priceAdjustmentValuation: c.priceAdjustmentValuation,
      approvedClaimsValuation: c.approvedClaimsValuation,
      finalGrossContractSum: c.finalGrossContractSum,
      netRetentionDueInFinal: c.netRetentionDueInFinal,
      previousInterimPayments: c.previousInterimPayments,
      totalDeductionsAndTax:
        c.advancePaymentRecovered +
        c.liquidatedDamagesDeduction +
        c.contraChargesDeduction +
        c.withholdingTaxDeduction,
      finalBalanceDue: c.finalBalanceDue,
      balancePayableTo: c.balancePayableTo,
      dischargeSigned: c.dischargeSigned,
      status: c.status,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF072FPCExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Contract Administration & Finance Desk",
        filterProject: selectedProjName,
        totalFinalGrossSum: kpis.totalFinalGrossSum,
        totalPreviousIPCs: kpis.totalPreviousIPCs,
        totalDeductionsCredits: kpis.totalDeductionsCredits,
        totalNetBalanceDue: kpis.totalNetBalanceDue,
        dischargedCount: kpis.dischargedCount,
        totalCount: kpis.totalCount,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-072_Final_Payment_Certificate_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SETTLED_IN_GL":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Settled in GL
          </span>
        );
      case "EMPLOYER_APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <ShieldCheck className="w-3 h-3" /> Employer Approved
          </span>
        );
      case "ENGINEER_CERTIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
            <Award className="w-3 h-3" /> Engineer Certified
          </span>
        );
      case "DISCHARGE_EXECUTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300">
            <FileCheck2 className="w-3 h-3" /> Discharge Signed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="w-3 h-3" /> {status.replace(/_/g, " ")}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Top Action & Title Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border-b border-emerald-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/contracts/final-payment"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Final Payment Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  FORM OF/AGA/CON/072 &bull; MODEL FPC-02
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <Receipt className="w-7 h-7 text-emerald-400 shrink-0" />
                Final Payment Certificate &amp; Draft Final Statement Dossier
              </h1>
              <p className="text-xs sm:text-sm text-emerald-200/90 font-medium">
                የኮንትራት የመጨረሻ ሂሳብ ማጠቃለያ እና የመጨረሻ የክፍያ ማረጋገጫ ሰነድ &bull; FIDIC Red Book 1999 Cl. 14.11 – 14.13 &bull; PPA Art. 64
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Final Gross Contract Value
                </span>
                <Building2 className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalFinalGrossSum.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; ጠቅላላ የመጨረሻ የውል ዋጋ ({kpis.totalCount} certs)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-blue-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Cumulative Previous IPCs
                </span>
                <Layers className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalPreviousIPCs.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; ቀደም ሲል በጊዜያዊ ክፍያ የተከፈለ
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Net Final Balance Due
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {kpis.totalNetBalanceDue.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; የተጣራ የመጨረሻ ቀሪ ክፍያ (Cl. 14.13)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-teal-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Written Discharge (Cl. 14.12)
                </span>
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.dischargeRate}%
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {kpis.dischargedCount} of {kpis.totalCount} Signed &bull; የስምምነት ፊርማ
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Multi-Dimensional Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search certificate #, draft statement ref, contract #, or client..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT_STATEMENT_SUBMITTED">
                Draft Statement Submitted
              </option>
              <option value="UNDER_ENGINEER_REVIEW">
                Under Engineer Review
              </option>
              <option value="DISCHARGE_EXECUTED">Discharge Executed</option>
              <option value="ENGINEER_CERTIFIED">Engineer Certified</option>
              <option value="EMPLOYER_APPROVED">Employer Approved</option>
              <option value="SETTLED_IN_GL">Settled in GL</option>
            </select>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master FPC Register
          </button>
          <button
            onClick={() => setActiveTab("valuation")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "valuation"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Calculator className="w-4 h-4" />
            2. Gross Valuation &amp; Escalation (Cl. 14.11)
          </button>
          <button
            onClick={() => setActiveTab("deductions")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "deductions"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Scale className="w-4 h-4" />
            3. Retention, Deductions &amp; Tax (Cl. 14.13)
          </button>
          <button
            onClick={() => setActiveTab("discharge")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "discharge"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            4. Written Discharge &amp; 5-Tier Governance
          </button>
        </div>

        {/* TAB 1: MASTER FPC REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Certificate &amp; Ref</th>
                    <th className="py-3.5 px-4">Contract &amp; Project</th>
                    <th className="py-3.5 px-4">Cert Date</th>
                    <th className="py-3.5 px-4 text-right">
                      Final Gross (ETB)
                    </th>
                    <th className="py-3.5 px-4 text-right">
                      Prev. IPCs &amp; Credits
                    </th>
                    <th className="py-3.5 px-4 text-right">
                      Net Balance Due (ETB)
                    </th>
                    <th className="py-3.5 px-4 text-center">Discharge</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredCertificates.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-12 text-center text-slate-500 dark:text-slate-400"
                      >
                        No Final Payment Certificates match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredCertificates.map((c) => (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {c.certificateNo}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {c.statementRef || "DFS-N/A"} &bull; {c.docRef}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {c.contractNo || "PRIME-CON"} &bull; {c.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {c.clientName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div>{formatDeterministicDate(c.certificationDate)}</div>
                          {c.dateEth && (
                            <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                              {c.dateEth}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold">
                          {c.finalGrossContractSum.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-600 dark:text-slate-300">
                          {c.totalDeductionsCredits.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {c.finalBalanceDue.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {c.dischargeSigned ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                              SIGNED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              PENDING
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(c.status)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectCert(c)}
                              title="Inspect Dossier"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintCert(c)}
                              title="Print Official Certificate"
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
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

        {/* TAB 2: GROSS VALUATION & ESCALATION */}
        {activeTab === "valuation" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                FIDIC Sub-Clause 14.11(a) Gross Contract Valuation Schedule
              </h2>
              <p className="text-xs text-slate-500">
                Reconciliation of Original Contract Sum, Executed Works, Approved Variations (Cl. 13.3), Price Escalation Pn (Cl. 13.8), and Awarded Claims (Cl. 20.1).
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Certificate #</th>
                    <th className="py-3 px-4 text-right">Original Sum</th>
                    <th className="py-3 px-4 text-right">Executed Works</th>
                    <th className="py-3 px-4 text-right">
                      Variations (Cl. 13.3)
                    </th>
                    <th className="py-3 px-4 text-right">
                      Escalation Pn (Cl. 13.8)
                    </th>
                    <th className="py-3 px-4 text-right">Claims (Cl. 20.1)</th>
                    <th className="py-3 px-4 text-right">Final Gross Sum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-mono">
                  {filteredCertificates.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-sans">
                        <div className="font-mono font-bold">
                          {c.certificateNo}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.projectName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.originalContractSum.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.executedWorksValuation.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right text-blue-600 dark:text-blue-400">
                        {c.approvedVariationsValuation.toLocaleString(
                          undefined,
                          { minimumFractionDigits: 2 }
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-indigo-600 dark:text-indigo-400">
                        {c.priceAdjustmentValuation.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right text-purple-600 dark:text-purple-400">
                        {c.approvedClaimsValuation.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-700 dark:text-emerald-400">
                        {c.finalGrossContractSum.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: RETENTION, DEDUCTIONS & TAX */}
        {activeTab === "deductions" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Retention Restitution, Statutory Tax &amp; Deductions Reconciliation (Cl. 14.9 &amp; 14.13)
              </h2>
              <p className="text-xs text-slate-500">
                Full accounting of retention releases (TOC 50% + FPC 50%), Advance Recovery, Liquidated Damages, Contra-Charges, WHT, and 15% VAT.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Certificate #</th>
                    <th className="py-3 px-4 text-right">Net Retention Due</th>
                    <th className="py-3 px-4 text-right">Advance Recov.</th>
                    <th className="py-3 px-4 text-right">LD / Penalties</th>
                    <th className="py-3 px-4 text-right">Contra-Charges</th>
                    <th className="py-3 px-4 text-right">WHT (2%/3%)</th>
                    <th className="py-3 px-4 text-right">15% VAT</th>
                    <th className="py-3 px-4 text-right">Net Payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-mono">
                  {filteredCertificates.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-sans">
                        <div className="font-mono font-bold">
                          {c.certificateNo}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.balancePayableTo}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-teal-600 dark:text-teal-400">
                        {c.netRetentionDueInFinal.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.advancePaymentRecovered.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right text-rose-600 dark:text-rose-400">
                        {c.liquidatedDamagesDeduction.toLocaleString(
                          undefined,
                          { minimumFractionDigits: 2 }
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-rose-600 dark:text-rose-400">
                        {c.contraChargesDeduction.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.withholdingTaxDeduction.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.vatAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {c.finalBalanceDue.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: DISCHARGE & 5-TIER GOVERNANCE */}
        {activeTab === "discharge" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    FIDIC Sub-Clause 14.12 Written Discharge Protocol
                  </h3>
                  <p className="text-xs text-slate-500">
                    የውል መዝጊያ የጽሑፍ ስምምነት እና የይገባኛል ጥያቄ ማብቂያ
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                When submitting the Final Statement, the Contractor submits a written discharge confirming that the total of the Final Statement represents full and final settlement of all moneys due to the Contractor under or in connection with the Contract. This discharge becomes effective after the Contractor receives the Performance Security and payment of the Final Payment Certificate.
              </p>
              <div className="space-y-2 pt-2">
                {filteredCertificates.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold">
                        {c.certificateNo}
                      </span>
                      <span className="text-slate-500 ml-2">
                        ({c.dischargeRef || "DIS-PENDING"})
                      </span>
                    </div>
                    {c.dischargeSigned ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        ✓ Executed{" "}
                        {c.dischargeDate
                          ? formatDeterministicDate(c.dischargeDate)
                          : ""}
                      </span>
                    ) : (
                      <span className="text-amber-600 font-bold">
                        Awaiting Execution
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    5-Tier Statutory Approval &amp; Sign-Off Governance
                  </h3>
                  <p className="text-xs text-slate-500">
                    የ5-ደረጃ የማጽደቅ እና የፊርማ ሥልጣን መዋቅር
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    tier: "Tier 1 — Contractor Commercial & QS",
                    am: "ያዘጋጀው የኮንትራት መሐንዲስ",
                    role: "Draft Final Statement (Cl. 14.11) & Written Discharge (Cl. 14.12)",
                  },
                  {
                    tier: "Tier 2 — The Engineer / Supervising Consultant",
                    am: "ያረጋገጠው ተቆጣጣሪ መሐንዲስ",
                    role: "28-Day Statutory Certification & Valuation Verification (Cl. 14.13)",
                  },
                  {
                    tier: "Tier 3 — Internal Audit & Finance Control",
                    am: "የፋይናንስና ኦዲት ኃላፊ",
                    role: "IPC Ledger Reconciliation, WHT (2%/3%) & 15% VAT Audit",
                  },
                  {
                    tier: "Tier 4 — Employer Authorized Representative",
                    am: "የአሰሪው መስሪያ ቤት ተወካይ",
                    role: "Client Acceptance & Payment Release Authorization",
                  },
                  {
                    tier: "Tier 5 — Managing Director / CEO",
                    am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                    role: "Final GL Closure & Sovereign Contract Discharge",
                  },
                ].map((t, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="font-bold text-slate-900 dark:text-white">
                      {t.tier}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      {t.am}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {t.role}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectCert && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {inspectCert.docRef} &bull; {inspectCert.formCode}
                </span>
                <h3 className="text-lg font-black">
                  {inspectCert.certificateNo}
                </h3>
              </div>
              <button
                onClick={() => setInspectCert(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div>
                  <div className="text-slate-500">Contract</div>
                  <div className="font-bold">
                    {inspectCert.contractNo || "N/A"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Project</div>
                  <div className="font-bold">{inspectCert.projectName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Preceding TOC / FPC-01</div>
                  <div className="font-mono font-bold">
                    {inspectCert.takingOverCertNo || "—"} /{" "}
                    {inspectCert.performanceCertNo || "—"}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold uppercase tracking-wider text-slate-500">
                  Financial Reconciliation Summary (ETB)
                </h4>
                <div className="grid grid-cols-2 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 font-mono">
                  <span className="text-slate-500 font-sans">
                    Original Contract Sum:
                  </span>
                  <span className="text-right">
                    {inspectCert.originalContractSum.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                  <span className="text-slate-500 font-sans">
                    Executed Works Valuation:
                  </span>
                  <span className="text-right">
                    {inspectCert.executedWorksValuation.toLocaleString(
                      undefined,
                      { minimumFractionDigits: 2 }
                    )}
                  </span>
                  <span className="text-slate-500 font-sans">
                    Approved Variations (Cl. 13.3):
                  </span>
                  <span className="text-right">
                    {inspectCert.approvedVariationsValuation.toLocaleString(
                      undefined,
                      { minimumFractionDigits: 2 }
                    )}
                  </span>
                  <span className="text-slate-500 font-sans">
                    Price Adjustment Pn (Cl. 13.8):
                  </span>
                  <span className="text-right">
                    {inspectCert.priceAdjustmentValuation.toLocaleString(
                      undefined,
                      { minimumFractionDigits: 2 }
                    )}
                  </span>
                  <span className="text-slate-500 font-sans">
                    Awarded Claims (Cl. 20.1):
                  </span>
                  <span className="text-right">
                    {inspectCert.approvedClaimsValuation.toLocaleString(
                      undefined,
                      { minimumFractionDigits: 2 }
                    )}
                  </span>
                  <span className="font-bold font-sans border-t pt-1">
                    Final Gross Contract Sum:
                  </span>
                  <span className="text-right font-bold border-t pt-1">
                    {inspectCert.finalGrossContractSum.toLocaleString(
                      undefined,
                      { minimumFractionDigits: 2 }
                    )}
                  </span>
                  <span className="text-slate-500 font-sans">
                    Less Previous IPCs &amp; Credits:
                  </span>
                  <span className="text-right text-rose-600">
                    -
                    {inspectCert.totalDeductionsCredits.toLocaleString(
                      undefined,
                      { minimumFractionDigits: 2 }
                    )}
                  </span>
                  <span className="font-bold font-sans text-emerald-600 border-t pt-1">
                    Net Final Balance Due ({inspectCert.balancePayableTo}):
                  </span>
                  <span className="text-right font-bold text-emerald-600 border-t pt-1">
                    {inspectCert.finalBalanceDue.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>

              {inspectCert.engineerRemarks && (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40">
                  <div className="font-bold text-amber-800 dark:text-amber-300 mb-1">
                    Engineer&apos;s Remarks
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">
                    {inspectCert.engineerRemarks}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    setPrintCert(inspectCert);
                    setInspectCert(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Open Official Print Certificate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT CERTIFICATE MODAL */}
      {printCert && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Certificate
              </button>
              <button
                onClick={() => setPrintCert(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Official Header */}
            <div className="border-2 border-slate-900 p-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black text-slate-900">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: {printCert.docRef}</div>
                  <div>Model: {printCert.formCode}</div>
                  <div>Cert No: {printCert.certificateNo}</div>
                </div>
              </div>

              <div className="text-center py-3 border-b border-slate-300 bg-slate-50">
                <h2 className="text-base font-black uppercase tracking-wide">
                  FINAL PAYMENT CERTIFICATE &amp; DRAFT FINAL STATEMENT
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የኮንትራት የመጨረሻ ሂሳብ እና የመጨረሻ የክፍያ ማረጋገጫ ሰነድ (FIDIC 1999 Cl. 14.11 – 14.13)
                </p>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 py-3 text-xs border-b border-slate-300">
                <div>
                  <span className="font-bold">Project / ፕሮጀክት:</span>{" "}
                  {printCert.projectName} ({printCert.projectCode})
                </div>
                <div>
                  <span className="font-bold">Contract No / የውል ቁጥር:</span>{" "}
                  {printCert.contractNo || "PRIME-CON"}
                </div>
                <div>
                  <span className="font-bold">Employer / አሰሪ:</span>{" "}
                  {printCert.clientName}
                </div>
                <div>
                  <span className="font-bold">Certification Date / ቀን:</span>{" "}
                  {formatDeterministicDate(printCert.certificationDate)}{" "}
                  {printCert.dateEth ? `(${printCert.dateEth})` : ""}
                </div>
                <div>
                  <span className="font-bold">Preceding TOC / FPC-01:</span>{" "}
                  {printCert.takingOverCertNo || "—"} /{" "}
                  {printCert.performanceCertNo || "—"}
                </div>
                <div>
                  <span className="font-bold">Draft Statement Ref:</span>{" "}
                  {printCert.statementRef || "DFS-N/A"}
                </div>
              </div>

              {/* Financial Table */}
              <table className="w-full text-xs border-collapse my-3">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="border border-slate-900 p-2 text-left">
                      Description / ዝርዝር መግለጫ
                    </th>
                    <th className="border border-slate-900 p-2 text-left">
                      FIDIC Ref
                    </th>
                    <th className="border border-slate-900 p-2 text-right">
                      Amount (ETB)
                    </th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Original Contract Sum / የመጀመሪያ ውል ዋጋ
                    </td>
                    <td className="border border-slate-300 p-1.5">Cl. 14.1</td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printCert.originalContractSum.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Certified Executed Works / የተሰራ ስራ ዋጋ
                    </td>
                    <td className="border border-slate-300 p-1.5">
                      Cl. 14.11(a)
                    </td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printCert.executedWorksValuation.toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Approved Variations / የጸደቁ የስራ ለውጦች
                    </td>
                    <td className="border border-slate-300 p-1.5">Cl. 13.3</td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printCert.approvedVariationsValuation.toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Price Escalation Adjustment (Pn) / የዋጋ ማስተካከያ
                    </td>
                    <td className="border border-slate-300 p-1.5">Cl. 13.8</td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printCert.priceAdjustmentValuation.toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Awarded Contractual Claims / የጸደቁ የካሳ ጥያቄዎች
                    </td>
                    <td className="border border-slate-300 p-1.5">Cl. 20.1</td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printCert.approvedClaimsValuation.toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                  <tr className="bg-slate-100 font-bold">
                    <td className="border border-slate-400 p-2 font-sans">
                      FINAL GROSS CONTRACT SUM / ጠቅላላ የመጨረሻ የውል ዋጋ
                    </td>
                    <td className="border border-slate-400 p-2">Cl. 14.11</td>
                    <td className="border border-slate-400 p-2 text-right">
                      {printCert.finalGrossContractSum.toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Less: Cumulative Previous IPCs / ቀደም ሲል የተከፈለ
                    </td>
                    <td className="border border-slate-300 p-1.5">
                      Cl. 14.13(b)
                    </td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      (
                      {printCert.previousInterimPayments.toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                      )
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Less: Advance, LD, Contra-Charges &amp; WHT / ተቀናሾችና ታክስ
                    </td>
                    <td className="border border-slate-300 p-1.5">
                      Cl. 8.7 / 14.2
                    </td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      (
                      {(
                        printCert.advancePaymentRecovered +
                        printCert.liquidatedDamagesDeduction +
                        printCert.contraChargesDeduction +
                        printCert.withholdingTaxDeduction
                      ).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      )
                    </td>
                  </tr>
                  <tr className="bg-emerald-50 font-black text-sm">
                    <td className="border-2 border-slate-900 p-2 font-sans">
                      NET FINAL BALANCE DUE ({printCert.balancePayableTo}) /
                      የተጣራ ቀሪ ክፍያ
                    </td>
                    <td className="border-2 border-slate-900 p-2">Cl. 14.13</td>
                    <td className="border-2 border-slate-900 p-2 text-right">
                      {printCert.finalBalanceDue.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Written Discharge */}
              <div className="p-3 border border-slate-400 bg-slate-50 text-[11px] mb-4">
                <div className="font-bold uppercase">
                  Written Discharge Declaration (FIDIC Cl. 14.12) / የመጨረሻ ስምምነት መግለጫ:
                </div>
                <p className="mt-1 text-slate-700">
                  The Contractor confirms that the Final Payment Certificate represents full and final settlement of all moneys due under or in connection with the Contract ({printCert.dischargeRef || "DIS-EXEC"}). Status:{" "}
                  <b>{printCert.dischargeSigned ? "SIGNED & EXECUTED" : "PENDING"}</b>.
                </p>
              </div>

              {/* 5-Tier Signature Matrix */}
              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  {
                    role: "1. Contractor QS",
                    am: "ያዘጋጀው",
                    name: printCert.contractorRepresentative,
                  },
                  {
                    role: "2. The Engineer",
                    am: "ያረጋገጠው መሐንዲስ",
                    name: printCert.supervisingConsultant,
                  },
                  {
                    role: "3. Finance & Audit",
                    am: "ኦዲትና ፋይናንስ",
                    name: printCert.auditorRepresentative || "Internal Audit",
                  },
                  {
                    role: "4. Employer Rep",
                    am: "የአሰሪው ተወካይ",
                    name: printCert.employerRepresentative,
                  },
                  {
                    role: "5. Managing Director",
                    am: "ዋና ሥራ አስኪያጅ",
                    name: "Final Authorization",
                  },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-1 font-semibold truncate">{sig.name}</div>
                    <div className="mt-5 border-t border-slate-400 pt-1 text-slate-500">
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
