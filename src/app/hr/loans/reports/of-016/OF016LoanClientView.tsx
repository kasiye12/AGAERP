"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign,
  Wallet,
  Calendar,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  Scale,
  Users,
  Receipt,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";
import {
  buildOF016LoanExcelXml,
  downloadStyledExcelFile,
  OF016LoanItem,
} from "@/lib/styledExcelExport";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface SerializedLoanDossier {
  id: string;
  loanNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAm: string;
  department: string;
  basicSalary: number;
  projectId: string | null;
  projectCode: string;
  projectName: string;
  loanType: string;
  purpose: string;
  principalAmount: number;
  repaymentPeriod: number;
  monthlyInstallment: number;
  totalPaid: number;
  outstandingBalance: number;
  dtiPct: number;
  startMonth: number;
  startYear: number;
  status: string;
  requestedAt: string;
  reviewedBy: string | null;
  approvedBy: string | null;
  disbursedBy: string | null;
  disbursedAt: string | null;
  disbursementMode: string | null;
  disbursementRef: string | null;
  postponedCount: number;
  suspensionReason: string | null;
  notes: string | null;
  installments: Array<{
    id: string;
    installmentNo: number;
    month: number;
    year: number;
    scheduledAmount: number;
    paidAmount: number;
    status: string;
    isPostponed: boolean;
    postponedToMonth: number | null;
    postponedToYear: number | null;
    postponementReason: string | null;
    paidAt: string | null;
  }>;
  repayments: Array<{
    id: string;
    repaymentNo: string;
    amount: number;
    repaymentDate: string;
    repaymentType: string;
    paymentReference: string | null;
    month: number | null;
    year: number | null;
    recordedBy: string | null;
  }>;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

interface OF016LoanClientViewProps {
  loans: SerializedLoanDossier[];
  projects: ProjectOption[];
}

export function OF016LoanClientView({
  loans,
  projects,
}: OF016LoanClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "installments" | "repayments" | "governance"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");

  const [inspectLoan, setInspectLoan] =
    useState<SerializedLoanDossier | null>(null);
  const [printLoan, setPrintLoan] = useState<SerializedLoanDossier | null>(
    null
  );

  const filteredLoans = useMemo(() => {
    return loans.filter((l) => {
      const matchProj =
        selectedProjectId === "ALL" || l.projectId === selectedProjectId;
      const matchStatus =
        selectedStatus === "ALL" || l.status === selectedStatus;
      const matchType =
        selectedType === "ALL" || l.loanType === selectedType;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        l.loanNo.toLowerCase().includes(q) ||
        l.employeeCode.toLowerCase().includes(q) ||
        l.employeeName.toLowerCase().includes(q) ||
        l.employeeNameAm.includes(q) ||
        l.purpose.toLowerCase().includes(q) ||
        (l.disbursementRef && l.disbursementRef.toLowerCase().includes(q));
      return matchProj && matchStatus && matchType && matchSearch;
    });
  }, [loans, selectedProjectId, selectedStatus, selectedType, searchTerm]);

  const kpis = useMemo(() => {
    const activeLoans = filteredLoans.filter((l) => l.status === "ACTIVE");
    const totalPrincipal = filteredLoans.reduce(
      (sum, l) => sum + l.principalAmount,
      0
    );
    const totalRepaid = filteredLoans.reduce((sum, l) => sum + l.totalPaid, 0);
    const totalOutstanding = activeLoans.reduce(
      (sum, l) => sum + l.outstandingBalance,
      0
    );
    const recoveryRate =
      totalPrincipal > 0 ? (totalRepaid / totalPrincipal) * 100 : 0;

    return {
      activeCount: activeLoans.length,
      totalCount: filteredLoans.length,
      totalPrincipal,
      totalRepaid,
      totalOutstanding,
      recoveryRate,
    };
  }, [filteredLoans]);

  const flattenedInstallments = useMemo(() => {
    return filteredLoans.flatMap((l) =>
      l.installments.map((inst) => ({
        loanNo: l.loanNo,
        employeeName: l.employeeName,
        employeeCode: l.employeeCode,
        ...inst,
      }))
    );
  }, [filteredLoans]);

  const flattenedRepayments = useMemo(() => {
    const rows = filteredLoans.flatMap((l) =>
      l.repayments.map((rep) => ({
        loanNo: l.loanNo,
        employeeName: l.employeeName,
        employeeCode: l.employeeCode,
        ...rep,
      }))
    );
    rows.sort(
      (a, b) =>
        new Date(b.repaymentDate).getTime() - new Date(a.repaymentDate).getTime()
    );
    return rows;
  }, [filteredLoans]);

  const handleExportExcel = () => {
    const items: OF016LoanItem[] = filteredLoans.map((l) => ({
      loanNo: l.loanNo,
      employeeCode: l.employeeCode,
      employeeName: l.employeeName,
      employeeNameAm: l.employeeNameAm,
      department: l.department,
      projectName: l.projectName,
      loanType: l.loanType,
      purpose: l.purpose,
      startPeriodEth: `${getEthiopianPayrollMonthName(l.startMonth)} ${l.startYear}`,
      repaymentPeriod: l.repaymentPeriod,
      principalAmount: l.principalAmount,
      monthlyInstallment: l.monthlyInstallment,
      totalPaid: l.totalPaid,
      outstandingBalance: l.outstandingBalance,
      dtiPct: l.dtiPct,
      disbursementRef: l.disbursementRef || "—",
      postponedCount: l.postponedCount,
      status: l.status,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "All Projects & HO"
        : projects.find((p) => p.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF016LoanExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "HR Compensation & Payroll Loan Desk",
        filterProject: selectedProjName,
        activeCount: kpis.activeCount,
        totalPrincipal: kpis.totalPrincipal,
        totalRepaid: kpis.totalRepaid,
        totalOutstanding: kpis.totalOutstanding,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-016_Employee_Loan_Dossier_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Active
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <ShieldCheck className="w-3 h-3" /> Completed
          </span>
        );
      case "SUSPENDED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <AlertTriangle className="w-3 h-3" /> Suspended
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
            <Clock className="w-3 h-3" /> {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-indigo-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/hr/loans"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Loans Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  FORM OF/AGA/HR/016 &bull; MODEL LN-01
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <Wallet className="w-7 h-7 text-indigo-400 shrink-0" />
                Employee Loans, Salary Advances &amp; Amortization Dossier
              </h1>
              <p className="text-xs sm:text-sm text-indigo-200/90 font-medium">
                የሠራተኞች ብድር፣ ቅድመ-ክፍያ እና የክፍያ መርሐግብር መዝገብ &bull; Labour Proclamation No. 1156/2019 Art. 59 &bull; 13-Month Ethiopian Calendar
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-indigo-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Active Loan Portfolio
                </span>
                <Users className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.activeCount} / {kpis.totalCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Active Accounts &bull; ተንቀሳቃሽ ብድሮች
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-blue-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Principal Disbursed
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalPrincipal.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; የተሰጠ ጠቅላላ ብድር
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Cumulative Repaid ({kpis.recoveryRate.toFixed(1)}%)
                </span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {kpis.totalRepaid.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; በደመወዝና በጥሬ ገንዘብ የተመለሰ
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Outstanding Receivable
                </span>
                <Wallet className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {kpis.totalOutstanding.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; ቀሪ ተመላሽ ብድር
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search loan #, employee code, name (EN/AM), purpose, or voucher ref..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 min-w-[220px]">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="flex-1">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search project..."
                  value={selectedProjectId}
                  onChange={setSelectedProjectId}
                  options={[
                    { value: "ALL", label: `All Projects (${projects.length})` },
                    ...projects.map((p) => ({
                      value: p.id,
                      label: `[${p.code}] ${p.name}`,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="min-w-[185px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search loan type..."
                value={selectedType}
                onChange={setSelectedType}
                options={[
                  { value: "ALL", label: "All Loan Types" },
                  { value: "PERSONAL_LOAN", label: "Personal Loan" },
                  { value: "SALARY_ADVANCE", label: "Salary Advance" },
                  { value: "EMERGENCY_LOAN", label: "Emergency Medical / Relief" },
                  { value: "HOUSING_ASSISTANCE", label: "Housing Assistance" },
                  { value: "EDUCATION_LOAN", label: "Education / Training" },
                ]}
              />
            </div>

            <div className="min-w-[155px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search status..."
                value={selectedStatus}
                onChange={setSelectedStatus}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "PENDING", label: "Pending" },
                  { value: "REVIEWED", label: "Reviewed" },
                  { value: "APPROVED", label: "Approved" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "SUSPENDED", label: "Suspended" },
                  { value: "COMPLETED", label: "Completed" },
                  { value: "REJECTED", label: "Rejected" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master Loan Register &amp; DTI Check
          </button>
          <button
            onClick={() => setActiveTab("installments")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "installments"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Calendar className="w-4 h-4" />
            2. Ethiopian Calendar Amortization ({flattenedInstallments.length})
          </button>
          <button
            onClick={() => setActiveTab("repayments")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "repayments"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Receipt className="w-4 h-4" />
            3. Payroll &amp; Cash Repayments ({flattenedRepayments.length})
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "governance"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            4. Labour Proc. Art. 59 &amp; 5-Tier Governance
          </button>
        </div>

        {/* TAB 1: MASTER LOAN REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Loan # &amp; Type</th>
                    <th className="py-3.5 px-4">Employee &amp; Dept</th>
                    <th className="py-3.5 px-4">Start Period (EC)</th>
                    <th className="py-3.5 px-4 text-right">Principal (ETB)</th>
                    <th className="py-3.5 px-4 text-right">Monthly Ded.</th>
                    <th className="py-3.5 px-4 text-right">Outstanding</th>
                    <th className="py-3.5 px-4 text-center">DTI %</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredLoans.map((l) => (
                    <tr
                      key={l.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold">{l.loanNo}</div>
                        <div className="text-[11px] text-slate-500">
                          {l.loanType.replace(/_/g, " ")} ({l.repaymentPeriod}m)
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold">
                          {l.employeeName}{" "}
                          <span className="font-mono text-slate-400">
                            ({l.employeeCode})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {l.department} &bull; {l.projectName}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getEthiopianPayrollMonthName(l.startMonth)}{" "}
                        {l.startYear}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold">
                        {l.principalAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">
                        {l.monthlyInstallment.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                        {l.outstandingBalance.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                            l.dtiPct > 33.3
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          }`}
                        >
                          {l.dtiPct.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {getStatusBadge(l.status)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectLoan(l)}
                            title="Inspect Amortization"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPrintLoan(l)}
                            title="Print Loan Dossier"
                            className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: INSTALLMENTS SCHEDULE */}
        {activeTab === "installments" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Loan #</th>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4 text-center">Inst #</th>
                    <th className="py-3 px-4">Ethiopian Month / Year</th>
                    <th className="py-3 px-4 text-right">Scheduled (ETB)</th>
                    <th className="py-3 px-4 text-right">Paid (ETB)</th>
                    <th className="py-3 px-4">Postponed</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {flattenedInstallments.slice(0, 100).map((inst) => (
                    <tr
                      key={inst.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-mono font-bold">
                        {inst.loanNo}
                      </td>
                      <td className="py-3 px-4">
                        {inst.employeeName} ({inst.employeeCode})
                      </td>
                      <td className="py-3 px-4 text-center font-mono">
                        #{inst.installmentNo}
                      </td>
                      <td className="py-3 px-4">
                        {getEthiopianPayrollMonthName(inst.month)} {inst.year}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {inst.scheduledAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-600">
                        {inst.paidAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4">
                        {inst.isPostponed ? (
                          <span className="text-amber-600 font-bold">
                            Moved to{" "}
                            {inst.postponedToMonth
                              ? getEthiopianPayrollMonthName(
                                  inst.postponedToMonth
                                )
                              : ""}{" "}
                            {inst.postponedToYear}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-4 font-bold">{inst.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: REPAYMENTS LEDGER */}
        {activeTab === "repayments" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Repayment #</th>
                    <th className="py-3 px-4">Loan # &amp; Employee</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Channel / Type</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4 text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {flattenedRepayments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-slate-500"
                      >
                        No repayment transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    flattenedRepayments.map((rep) => (
                      <tr
                        key={rep.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4 font-mono font-bold">
                          {rep.repaymentNo}
                        </td>
                        <td className="py-3 px-4">
                          {rep.loanNo} &bull; {rep.employeeName}
                        </td>
                        <td className="py-3 px-4">
                          {formatDeterministicDate(rep.repaymentDate)}
                        </td>
                        <td className="py-3 px-4">
                          {rep.repaymentType.replace(/_/g, " ")}
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {rep.paymentReference || "—"}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                          {rep.amount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: GOVERNANCE */}
        {activeTab === "governance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  Ethiopian Labour Proclamation No. 1156/2019 Art. 59 — Statutory Salary Deduction Limit (Max 1/3)
                </h3>
                <p className="text-xs text-slate-500">
                  በአሰሪና ሠራተኛ አዋጅ ቁጥር 1156/2011 አንቀጽ 59 መሠረት ከወርሃዊ ደመወዝ ከ1/3 (33.3%) በላይ ተቀናሽ አይፈቀድም
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                {
                  tier: "1. HR Compensation Officer",
                  am: "ያዘጋጀው የደመወዝ ባለሙያ",
                  desc: "Verifies tenure, existing loan balance, and Art. 59 1/3 DTI ceiling.",
                },
                {
                  tier: "2. HR Director",
                  am: "ያረጋገጠው የሰው ኃይል ዳይሬክተር",
                  desc: "Approves personal/emergency justification & installment postponements.",
                },
                {
                  tier: "3. Treasury & Payables Manager",
                  am: "የፋይናንስና ክፍያ ኃላፊ",
                  desc: "Disburses principal via CBE/Check/JV & reconciles payroll deductions.",
                },
                {
                  tier: "4. Internal Audit Service",
                  am: "የውስጥ ኦዲት ቁጥጥር",
                  desc: "Audits loan-to-payroll linkage and terminal clearance recovery (OF-019).",
                },
                {
                  tier: "5. Managing Director / CEO",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  desc: "Grants final executive approval for housing and high-value advances.",
                },
              ].map((t, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="font-bold">{t.tier}</div>
                  <div className="text-[11px] text-indigo-700 dark:text-indigo-400">
                    {t.am}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectLoan && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  OF/AGA/HR/016 &bull; {inspectLoan.loanType}
                </span>
                <h3 className="text-lg font-black">
                  {inspectLoan.loanNo} — {inspectLoan.employeeName}
                </h3>
              </div>
              <button
                onClick={() => setInspectLoan(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 font-mono">
                <div>
                  <div className="text-slate-500 font-sans">Principal</div>
                  <div className="font-bold">
                    {inspectLoan.principalAmount.toLocaleString()} ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Total Paid</div>
                  <div className="font-bold text-emerald-600">
                    {inspectLoan.totalPaid.toLocaleString()} ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Outstanding</div>
                  <div className="font-bold text-amber-600">
                    {inspectLoan.outstandingBalance.toLocaleString()} ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Salary DTI</div>
                  <div className="font-bold">
                    {inspectLoan.dtiPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold uppercase text-slate-500 mb-2">
                  Amortization Schedule ({inspectLoan.installments.length}{" "}
                  installments)
                </h4>
                <div className="max-h-60 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800">
                      <tr>
                        <th className="p-2">#</th>
                        <th className="p-2">EC Period</th>
                        <th className="p-2 text-right">Scheduled</th>
                        <th className="p-2 text-right">Paid</th>
                        <th className="p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {inspectLoan.installments.map((inst) => (
                        <tr key={inst.id}>
                          <td className="p-2 font-mono">
                            #{inst.installmentNo}
                          </td>
                          <td className="p-2">
                            {getEthiopianPayrollMonthName(inst.month)}{" "}
                            {inst.year}
                          </td>
                          <td className="p-2 text-right font-mono">
                            {inst.scheduledAmount.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </td>
                          <td className="p-2 text-right font-mono">
                            {inst.paidAmount.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </td>
                          <td className="p-2">{inst.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setPrintLoan(inspectLoan);
                    setInspectLoan(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Loan Statement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printLoan && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Statement
              </button>
              <button
                onClick={() => setPrintLoan(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-2 border-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: OF/AGA/HR/016</div>
                  <div>Model: MODEL LN-01</div>
                  <div>Loan No: {printLoan.loanNo}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  EMPLOYEE LOAN AGREEMENT &amp; AMORTIZATION STATEMENT
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የሠራተኛ ብድር እና የወርሃዊ ተቀናሽ መርሐግብር ሰነድ (Labour Proc. 1156/2019 Art. 59)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Employee / ሠራተኛ:</b> {printLoan.employeeName} (
                  {printLoan.employeeCode})
                </div>
                <div>
                  <b>Department / Project:</b> {printLoan.department} /{" "}
                  {printLoan.projectName}
                </div>
                <div>
                  <b>Principal / የብድር መጠን:</b>{" "}
                  {printLoan.principalAmount.toLocaleString()} ETB
                </div>
                <div>
                  <b>Monthly Deduction / ወርሃዊ ተቀናሽ:</b>{" "}
                  {printLoan.monthlyInstallment.toLocaleString()} ETB (
                  {printLoan.dtiPct.toFixed(1)}% DTI)
                </div>
                <div>
                  <b>Total Repaid / የተመለሰ:</b>{" "}
                  {printLoan.totalPaid.toLocaleString()} ETB
                </div>
                <div>
                  <b>Outstanding Balance / ቀሪ ዕዳ:</b>{" "}
                  {printLoan.outstandingBalance.toLocaleString()} ETB
                </div>
              </div>

              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="border border-slate-900 p-1.5">#</th>
                    <th className="border border-slate-900 p-1.5 text-left">
                      Ethiopian Period
                    </th>
                    <th className="border border-slate-900 p-1.5 text-right">
                      Scheduled (ETB)
                    </th>
                    <th className="border border-slate-900 p-1.5 text-right">
                      Paid (ETB)
                    </th>
                    <th className="border border-slate-900 p-1.5 text-center">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {printLoan.installments.map((inst) => (
                    <tr key={inst.id}>
                      <td className="border border-slate-300 p-1.5 text-center">
                        {inst.installmentNo}
                      </td>
                      <td className="border border-slate-300 p-1.5 font-sans">
                        {getEthiopianPayrollMonthName(inst.month)} {inst.year}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-right">
                        {inst.scheduledAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-right">
                        {inst.paidAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-center font-sans">
                        {inst.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  { role: "1. HR Officer", am: "ያዘጋጀው" },
                  { role: "2. HR Director", am: "ያረጋገጠው" },
                  { role: "3. Treasury", am: "ፋይናንስ" },
                  { role: "4. Internal Audit", am: "ኦዲት" },
                  { role: "5. Borrower / CEO", am: "ተበዳሪ / ዋና ሥራ አስኪያጅ" },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-6 border-t border-slate-400 pt-1 text-slate-500">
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
