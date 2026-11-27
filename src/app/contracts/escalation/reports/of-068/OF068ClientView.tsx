"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Scale,
  Award,
  Calculator,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  DollarSign,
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
  Flame,
  Percent,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF068EscalationExcelXml,
  downloadStyledExcelFile,
  OF068EscalationItem,
} from "@/lib/styledExcelExport";

export interface SerializedPriceAdjustmentCertificate {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  ipcRef: string;
  billingMonth: string;
  billingMonthEth: string | null;
  issueDate: string;
  executedWorkValuation: number;
  weightFixed: number;
  weightLabor: number;
  weightFuel: number;
  weightCement: number;
  weightBitumen: number;
  weightSteel: number;
  weightEquipment: number;
  baseIndexLabor: number;
  baseIndexFuel: number;
  baseIndexCement: number;
  baseIndexBitumen: number;
  baseIndexSteel: number;
  baseIndexEquipment: number;
  currentIndexLabor: number;
  currentIndexFuel: number;
  currentIndexCement: number;
  currentIndexBitumen: number;
  currentIndexSteel: number;
  currentIndexEquipment: number;
  adjustmentFactorPn: number;
  escalationRatePercent: number;
  netEscalationAmount: number;
  cumulativePrevious: number;
  cumulativeToDate: number;
  status: string;
  engineerRemarks: string | null;
  contractorQS: string;
  residentEngineer: string;
  employerRep: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  projectLocation: string | null;
  contractId: string;
  contractNo: string | null;
  contractTitle: string | null;
}

export function OF068ClientView({
  certificates,
  projects,
}: {
  certificates: SerializedPriceAdjustmentCertificate[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<"register" | "indices" | "ipc">("register");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>(" ");
  const [selectedCertificate, setSelectedCertificate] = useState<SerializedPriceAdjustmentCertificate | null>(null);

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
        c.ipcRef.toLowerCase().includes(s) ||
        c.billingMonth.toLowerCase().includes(s) ||
        (c.contractNo && c.contractNo.toLowerCase().includes(s)) ||
        c.projectName.toLowerCase().includes(s);

      return matchProject && matchStatus && matchSearch;
    });
  }, [certificates, selectedProjectId, selectedStatus, searchTerm]);

  // Overall KPIs
  const totalCertifiedEscalation = useMemo(() => {
    return filteredCertificates.reduce((acc, c) => acc + Number(c.netEscalationAmount || 0), 0);
  }, [filteredCertificates]);

  const totalExecutedWork = useMemo(() => {
    return filteredCertificates.reduce((acc, c) => acc + Number(c.executedWorkValuation || 0), 0);
  }, [filteredCertificates]);

  const avgAdjustmentFactor = useMemo(() => {
    if (filteredCertificates.length === 0) return 1.0;
    const sum = filteredCertificates.reduce((acc, c) => acc + Number(c.adjustmentFactorPn || 1), 0);
    return sum / filteredCertificates.length;
  }, [filteredCertificates]);

  const paidCount = useMemo(() => {
    return filteredCertificates.filter((c) => c.status === "PAID").length;
  }, [filteredCertificates]);

  const approvedCount = useMemo(() => {
    return filteredCertificates.filter((c) => c.status === "EMPLOYER_APPROVED").length;
  }, [filteredCertificates]);

  const certifiedCount = useMemo(() => {
    return filteredCertificates.filter((c) => c.status === "ENGINEER_CERTIFIED").length;
  }, [filteredCertificates]);

  // Excel Exporter
  const handleExportExcel = () => {
    const items: OF068EscalationItem[] = filteredCertificates.map((c) => ({
      certificateNo: c.certificateNo,
      ipcRef: c.ipcRef,
      billingMonth: c.billingMonth,
      billingMonthEth: c.billingMonthEth || "",
      issueDate: c.issueDate,
      projectName: c.projectName,
      contractNo: c.contractNo || "Direct Contract",
      executedWorkValuation: Number(c.executedWorkValuation),
      adjustmentFactorPn: Number(c.adjustmentFactorPn),
      escalationRatePercent: Number(c.escalationRatePercent),
      netEscalationAmount: Number(c.netEscalationAmount),
      cumulativeToDate: Number(c.cumulativeToDate),
      status: c.status,
      contractorQS: c.contractorQS,
      residentEngineer: c.residentEngineer,
      employerRep: c.employerRep,
      remarks: c.engineerRemarks || "",
    }));

    const xml = buildOF068EscalationExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Commercial & Contracts Directorate",
        filterProject: selectedProjectId,
        totalCertifiedEscalation,
        totalExecutedWork,
        avgAdjustmentFactor,
        certificatesCount: filteredCertificates.length,
        paidCount,
        approvedCount,
        certifiedCount,
        items,
      },
      {
        companyNameAm: settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
        companyNameEn: settings.companyNameEn || "TNT CONSTRUCTION & TRADING",
      }
    );

    const filename = `OF_068_Price_Escalation_${new Date().toISOString().split("T")[0]}.xls`;
    downloadStyledExcelFile(xml, filename);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
            Paid &amp; Liquidated
          </span>
        );
      case "EMPLOYER_APPROVED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-300">
            Employer Approved
          </span>
        );
      case "ENGINEER_CERTIFIED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
            Engineer Certified
          </span>
        );
      case "SUBMITTED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300">
            Submitted for Review
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link
              href="/contracts/escalation"
              className="hover:text-teal-600 transition-colors flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Price Adjustment Desk
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-medium">
              Form OF/AGA/CON/068
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 rounded-xl">
              <TrendingUp className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Contract Price Escalation &amp; Adjustment Dossier
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-300 dark:border-teal-800 font-mono">
                  MODEL PA-01
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-serif mt-0.5">
                የዋጋ ማስተካከያ እና የዋጋ ግሽበት ስሌት የምስክር ወረቀት ሰነድ • FIDIC Cl. 13.8 • PPA 2011 Cl. 47 • Central Statistical Agency Indices
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PrintButton />
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:scale-[1.02]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Official Excel (OF-068)</span>
          </button>
        </div>
      </div>

      {/* 2. Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Escalation Certified
            </span>
            <div className="p-2 bg-teal-50 dark:bg-teal-950/60 rounded-xl text-teal-700">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-teal-700 dark:text-teal-300 font-mono">
              ETB {totalCertifiedEscalation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Net price adjustment claims across {filteredCertificates.length} certificates
            </p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Work Valuation Subject to PA (Vn)
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
              ETB {totalExecutedWork.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Total interim executed work base amount
            </p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Average Adjustment Factor (Pn)
            </span>
            <div className="p-2 bg-sky-50 dark:bg-sky-950/60 rounded-xl text-sky-600">
              <Calculator className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-sky-600 dark:text-sky-400 font-mono">
              Pn = {avgAdjustmentFactor.toFixed(5)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Reflecting +{((avgAdjustmentFactor - 1) * 100).toFixed(2)}% net inflationary surge
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Liquidation &amp; Approval Status
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
              {paidCount} Paid
            </span>
            <span className="text-xs text-slate-500">
              &bull; {approvedCount} Approved &bull; {certifiedCount} Certified
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Full compliance with FIDIC Cl. 13.8 &amp; PPA 2011
          </p>
        </div>
      </div>

      {/* 3. Filters & Tabs */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by certificate №, IPC ref, billing month, project name..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Project */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
          >
            <option value="ALL">All Active Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Status */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
          >
            <option value="ALL">All Approval Statuses</option>
            <option value="PAID">Paid &amp; Liquidated</option>
            <option value="EMPLOYER_APPROVED">Employer Approved</option>
            <option value="ENGINEER_CERTIFIED">Engineer Certified</option>
            <option value="SUBMITTED">Submitted for Review</option>
          </select>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 pt-2 gap-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "register"
                ? "border-teal-600 text-teal-600 dark:text-teal-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Price Adjustment Register ({filteredCertificates.length})
          </button>
          <button
            onClick={() => setActiveTab("indices")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "indices"
                ? "border-teal-600 text-teal-600 dark:text-teal-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            Formula &amp; Cost Indices Analysis
          </button>
          <button
            onClick={() => setActiveTab("ipc")}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "ipc"
                ? "border-teal-600 text-teal-600 dark:text-teal-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            IPC Cross-Reconciliation
          </button>
        </div>
      </div>

      {/* 4. Tab 1: Master Escalation Register */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Price Adjustment Certificates Register &bull; Form OF/AGA/CON/068
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Showing {filteredCertificates.length} certificates
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="p-3 font-semibold text-center w-10">№</th>
                  <th className="p-3 font-semibold">Certificate №</th>
                  <th className="p-3 font-semibold text-center">IPC Ref</th>
                  <th className="p-3 font-semibold">Billing Month</th>
                  <th className="p-3 font-semibold">Project &amp; Contract</th>
                  <th className="p-3 font-semibold text-right">Valuation Vn (ETB)</th>
                  <th className="p-3 font-semibold text-center">Factor Pn</th>
                  <th className="p-3 font-semibold text-center">Rate %</th>
                  <th className="p-3 font-semibold text-right">Net Adjustment (ETB)</th>
                  <th className="p-3 font-semibold text-center">Status</th>
                  <th className="p-3 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredCertificates.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="p-8 text-center text-slate-500">
                      No price adjustment records match the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCertificates.map((cert, index) => (
                    <tr
                      key={cert.id}
                      className="hover:bg-teal-50/30 dark:hover:bg-teal-950/20 transition-colors"
                    >
                      <td className="p-3 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>
                      <td className="p-3">
                        <div className="font-mono font-bold text-teal-700 dark:text-teal-300">
                          {cert.certificateNo}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {cert.issueDate.slice(0, 10)}
                        </div>
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                        {cert.ipcRef}
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {cert.billingMonth}
                        </div>
                        <div className="text-[11px] text-slate-500 font-amharic">
                          {cert.billingMonthEth}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {cert.projectName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {cert.contractNo || "Direct Contract"}
                        </div>
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {Number(cert.executedWorkValuation).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-sky-600 dark:text-sky-400">
                        {Number(cert.adjustmentFactorPn).toFixed(5)}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {Number(cert.escalationRatePercent).toFixed(2)}%
                      </td>
                      <td className="p-3 text-right font-mono font-black text-teal-700 dark:text-teal-300 text-sm">
                        {Number(cert.netEscalationAmount).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="p-3 text-center">
                        {getStatusBadge(cert.status)}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => setSelectedCertificate(cert)}
                          className="p-1.5 rounded-lg border border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-teal-700 dark:text-teal-300 transition"
                          title="Inspect Certificate & Formula Breakdown"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filteredCertificates.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={5} className="p-3 text-right uppercase tracking-wider text-xs">
                      Grand Total Portfolio Escalation (ETB):
                    </td>
                    <td className="p-3 text-right font-mono font-black text-slate-900 dark:text-white text-sm">
                      {totalExecutedWork.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="p-3 text-center font-mono font-black text-sky-600 dark:text-sky-400">
                      {avgAdjustmentFactor.toFixed(5)}
                    </td>
                    <td className="p-3"></td>
                    <td className="p-3 text-right font-mono font-black text-teal-700 dark:text-teal-300 text-sm">
                      {totalCertifiedEscalation.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* 5. Tab 2: Formula & Cost Indices Analysis */}
      {activeTab === "indices" && (
        <div className="space-y-4">
          <div className="p-4 bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-teal-700 text-white rounded-xl">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-teal-950 dark:text-teal-100">
                  FIDIC Clause 13.8 Price Adjustment Formula &amp; Weighting Distribution
                </h3>
                <p className="text-xs text-teal-700 dark:text-teal-300 mt-0.5">
                  Pn = a + b(Ln/Lo) + c(Fn/Fo) + d(Cn/Co) + e(Bn/Bo) + f(Sn/So) + g(En/Eo) &bull; Fixed proportion a = 0.15 (15% non-adjustable)
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCertificates.map((cert) => (
              <div
                key={cert.id}
                className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono font-bold text-xs text-teal-700 dark:text-teal-300">
                      {cert.certificateNo} &bull; {cert.ipcRef}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {cert.projectName}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Billing Period: {cert.billingMonth}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Adjustment Factor</span>
                    <div className="text-lg font-black font-mono text-teal-700 dark:text-teal-300">
                      Pn = {Number(cert.adjustmentFactorPn).toFixed(5)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase">Labor (20%)</span>
                    <div className="font-mono font-bold mt-0.5">
                      {(Number(cert.currentIndexLabor) / Number(cert.baseIndexLabor)).toFixed(3)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase">Fuel (25%)</span>
                    <div className="font-mono font-bold mt-0.5 text-amber-600">
                      {(Number(cert.currentIndexFuel) / Number(cert.baseIndexFuel)).toFixed(3)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase">Cement (15%)</span>
                    <div className="font-mono font-bold mt-0.5 text-blue-600">
                      {(Number(cert.currentIndexCement) / Number(cert.baseIndexCement)).toFixed(3)}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                  <span className="text-slate-500">Net Current Escalation:</span>
                  <span className="font-mono font-bold text-sm text-teal-700 dark:text-teal-300">
                    ETB {Number(cert.netEscalationAmount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Tab 3: IPC Cross-Reconciliation */}
      {activeTab === "ipc" && (
        <div className="space-y-4">
          <div className="p-4 bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-sky-600 text-white rounded-xl">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-sky-950 dark:text-sky-100">
                  Interim Payment Certificate (IPC) Base Valuation vs. Escalation Recovery
                </h3>
                <p className="text-xs text-sky-700 dark:text-sky-300 mt-0.5">
                  Cross-referencing net work certified under Form OF/AGA/CON/042 with price escalation top-up allowances.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 font-semibold">IPC Ref</th>
                    <th className="p-3 font-semibold">PA Certificate №</th>
                    <th className="p-3 font-semibold">Billing Period</th>
                    <th className="p-3 font-semibold text-right">Gross Work Certified (ETB)</th>
                    <th className="p-3 font-semibold text-right">Escalation Top-up (ETB)</th>
                    <th className="p-3 font-semibold text-right">Combined Interim Total (ETB)</th>
                    <th className="p-3 font-semibold text-center">Top-up %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredCertificates.map((cert) => {
                    const vn = Number(cert.executedWorkValuation);
                    const net = Number(cert.netEscalationAmount);
                    const total = vn + net;
                    const topUpPct = vn > 0 ? (net / vn) * 100 : 0;

                    return (
                      <tr key={cert.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                          {cert.ipcRef}
                        </td>
                        <td className="p-3 font-mono font-bold text-teal-700 dark:text-teal-300">
                          {cert.certificateNo}
                        </td>
                        <td className="p-3 text-slate-700 dark:text-slate-300">
                          {cert.billingMonth}
                        </td>
                        <td className="p-3 text-right font-mono font-bold">
                          {vn.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-teal-700 dark:text-teal-300">
                          {net.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono font-black text-slate-900 dark:text-white">
                          {total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          +{topUpPct.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 7. Single Certificate Inspection Modal */}
      {selectedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 rounded-2xl">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Official Price Adjustment Certificate
                    </h3>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                      MODEL PA-01
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {selectedCertificate.certificateNo} &bull; Related: {selectedCertificate.ipcRef}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCertificate(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Certificate Details */}
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Project / Site:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.projectName} ({selectedCertificate.projectCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Billing Period:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.billingMonth} {selectedCertificate.billingMonthEth ? `(${selectedCertificate.billingMonthEth})` : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Contract Reference:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.contractNo || "Direct Financial Bond"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Executed Work Base (Vn):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    ETB {Number(selectedCertificate.executedWorkValuation).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Financial Telemetry */}
              <div className="grid grid-cols-3 gap-3 p-4 bg-teal-50 dark:bg-teal-950/30 rounded-xl text-center">
                <div>
                  <div className="text-[10px] text-teal-700 dark:text-teal-300 uppercase font-semibold">
                    Adjustment Factor (Pn)
                  </div>
                  <div className="text-sm font-black font-mono text-teal-900 dark:text-teal-100 mt-1">
                    {Number(selectedCertificate.adjustmentFactorPn).toFixed(5)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase font-semibold">
                    Escalation Rate %
                  </div>
                  <div className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                    +{Number(selectedCertificate.escalationRatePercent).toFixed(2)}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-700 dark:text-slate-300 uppercase font-semibold">
                    Net Certified Top-up
                  </div>
                  <div className="text-sm font-black font-mono text-teal-700 dark:text-teal-300 mt-1">
                    ETB {Number(selectedCertificate.netEscalationAmount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* Signatories */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Contractor QS:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.contractorQS}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Resident Supervising Engineer:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.residentEngineer}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Employer Representative:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {selectedCertificate.employerRep}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setSelectedCertificate(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. 4-Tier Statutory Governance Matrix */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              4-Tier Statutory Price Escalation Governance &amp; Certification Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              የዋጋ ማስተካከያ ስሌት ማረጋገጫ • Required for FIDIC Clause 13.8 &amp; PPA 2011 Cl. 47 Statutory Interim Verification
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
            Form OF/AGA/CON/068
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Sign 1 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
              1. Contractor Lead QS
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Dawit Tadesse
              </div>
              <div className="text-[11px] text-slate-500">
                Lead Commercial Quantity Surveyor
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 2 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
              2. Resident Cost Engineer
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Ato Yohannes Kebede
              </div>
              <div className="text-[11px] text-slate-500">
                Resident Cost &amp; Verification Engineer
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 3 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
              3. Supervising Consultant
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Fikru Haile
              </div>
              <div className="text-[11px] text-slate-500">
                Resident Supervising Engineer
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>

          {/* Sign 4 */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
              4. Employer Representative
            </span>
            <div className="mt-2 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eng. Michael Assefa
              </div>
              <div className="text-[11px] text-slate-500">
                Employer / Project Director
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 text-[10px] text-slate-400">
                Sign: ____________________
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
