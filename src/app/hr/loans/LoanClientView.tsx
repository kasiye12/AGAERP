"use client";

import React, { useState, useMemo, useTransition } from "react";
import {
  DollarSign,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  FileText,
  Printer,
  Download,
  Building,
  User,
  ArrowRight,
  ShieldCheck,
  Ban,
  Calendar,
  Wallet,
  Scale,
  Layers,
  ChevronRight,
  Check,
} from "lucide-react";
import { LoanType, LoanStatus, InstallmentStatus } from "@prisma/client";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  getEthiopianPayrollMonthName,
  gregorianToEthiopian,
} from "@/lib/ethiopianCalendar";
import {
  NewLoanModal,
  PostponeInstallmentModal,
  DisburseLoanModal,
  RecordRepaymentModal,
  LoanDossierModal,
  PrintLoanStatementModal,
  LOAN_TYPE_LABELS,
} from "./LoanModals";
import {
  reviewEmployeeLoan,
  approveEmployeeLoan,
  rejectEmployeeLoan,
  suspendLoanAction,
  resumeLoanAction,
} from "./actions";

export interface SerializedLoan {
  id: string;
  loanNo: string;
  employeeId: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    nameAmharic: string | null;
    department: string;
    basicSalary?: number | null;
  };
  projectId?: string | null;
  project?: { id: string; name: string } | null;
  loanType: LoanType;
  purpose: string;
  principalAmount: number;
  repaymentPeriod: number;
  monthlyInstallment: number;
  totalPaid: number;
  outstandingBalance: number;
  startMonth: number;
  startYear: number;
  status: LoanStatus;
  requestedAt: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  disbursedBy?: string | null;
  disbursedAt?: string | null;
  disbursementMode?: string | null;
  disbursementRef?: string | null;
  disbursementAccount?: string | null;
  postponedCount: number;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  suspendedBy?: string | null;
  notes?: string | null;
  installments: Array<{
    id: string;
    installmentNo: number;
    month: number;
    year: number;
    scheduledAmount: number;
    paidAmount: number;
    status: InstallmentStatus;
    isPostponed: boolean;
    postponedToMonth?: number | null;
    postponedToYear?: number | null;
    postponementReason?: string | null;
    postponedBy?: string | null;
    postponedAt?: string | null;
    originalInstallmentNo?: number | null;
    paidAt?: string | null;
  }>;
  repayments: Array<{
    id: string;
    repaymentNo: string;
    amount: number;
    repaymentDate: string;
    repaymentType: string;
    paymentReference?: string | null;
    month?: number | null;
    year?: number | null;
    recordedBy?: string | null;
    notes?: string | null;
  }>;
}

export function LoanClientView({
  loans,
  employees,
  projects,
  companySetting,
}: {
  loans: SerializedLoan[];
  employees: any[];
  projects: any[];
  companySetting?: any;
}) {
  const ethNow = gregorianToEthiopian(new Date());

  // Modal States
  const [isNewLoanOpen, setIsNewLoanOpen] = useState(false);
  const [isRecordRepaymentOpen, setIsRecordRepaymentOpen] = useState(false);
  const [postponeInstallment, setPostponeInstallment] = useState<any | null>(null);
  const [disburseLoan, setDisburseLoan] = useState<SerializedLoan | null>(null);
  const [selectedDossierLoan, setSelectedDossierLoan] = useState<SerializedLoan | null>(null);
  const [printStatementLoan, setPrintStatementLoan] = useState<SerializedLoan | null>(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState<"loans" | "schedule" | "postponed" | "repayments" | "reports">("loans");

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [projectFilter, setProjectFilter] = useState<string>("ALL");
  const [selectedReportId, setSelectedReportId] = useState<number>(1);
  const [scheduleMonth, setScheduleMonth] = useState<number>(ethNow.month);
  const [scheduleYear, setScheduleYear] = useState<number>(ethNow.year);

  const [isPending, startTransition] = useTransition();

  // Quick Action Handlers
  const handleReview = (loanId: string) => {
    const reviewer = prompt("Enter Reviewer Name:", "HR / Finance Reviewer");
    if (!reviewer) return;
    startTransition(async () => {
      await reviewEmployeeLoan(loanId, reviewer);
    });
  };

  const handleApprove = (loanId: string) => {
    const approver = prompt("Enter Authorizing Manager Name:", "General Management");
    if (!approver) return;
    startTransition(async () => {
      await approveEmployeeLoan(loanId, approver);
    });
  };

  const handleReject = (loanId: string) => {
    const reason = prompt("Enter Reason for Rejection:", "Eligibility criteria not met / Exceeds statutory deduction limit");
    if (!reason) return;
    startTransition(async () => {
      await rejectEmployeeLoan(loanId, reason);
    });
  };

  const handleSuspend = (loanId: string) => {
    const reason = prompt("Enter Suspension Reason:", "Temporary personal distress relief requested by HR");
    if (!reason) return;
    startTransition(async () => {
      await suspendLoanAction(loanId, reason, "HR Management");
    });
  };

  const handleResume = (loanId: string) => {
    if (confirm("Resume monthly loan payroll deductions for this employee?")) {
      startTransition(async () => {
        await resumeLoanAction(loanId);
      });
    }
  };

  // KPI Calculations
  const kpis = useMemo(() => {
    const activeLoans = loans.filter((l) => l.status === LoanStatus.ACTIVE);
    const totalPrincipal = loans.reduce((acc, l) => acc + l.principalAmount, 0);
    const totalOutstanding = activeLoans.reduce((acc, l) => acc + l.outstandingBalance, 0);
    const totalRepaid = loans.reduce((acc, l) => acc + l.totalPaid, 0);
    const completedCount = loans.filter((l) => l.status === LoanStatus.COMPLETED).length;
    const pendingCount = loans.filter((l) => l.status === LoanStatus.PENDING || l.status === LoanStatus.REVIEWED).length;

    // Expected Deductions Current Month (active loans with pending installment for current month)
    let expectedCurrentMonth = 0;
    loans.forEach((l) => {
      if (l.status === LoanStatus.ACTIVE) {
        l.installments.forEach((inst) => {
          if (inst.month === ethNow.month && inst.year === ethNow.year && inst.status === InstallmentStatus.PENDING) {
            expectedCurrentMonth += inst.scheduledAmount;
          }
        });
      }
    });

    // Total postponed installments across all loans
    let totalPostponedInstallments = 0;
    loans.forEach((l) => {
      l.installments.forEach((inst) => {
        if (inst.isPostponed) totalPostponedInstallments++;
      });
    });

    return {
      activeCount: activeLoans.length,
      totalPrincipal,
      totalOutstanding,
      totalRepaid,
      expectedCurrentMonth,
      totalPostponedInstallments,
      completedCount,
      pendingCount,
    };
  }, [loans, ethNow.month, ethNow.year]);

  // Filtered Loans
  const filteredLoans = useMemo(() => {
    return loans.filter((loan) => {
      const q = search.toLowerCase();
      const matchSearch =
        loan.loanNo.toLowerCase().includes(q) ||
        loan.employee.firstName.toLowerCase().includes(q) ||
        loan.employee.lastName.toLowerCase().includes(q) ||
        loan.employee.employeeCode.toLowerCase().includes(q) ||
        (loan.employee.nameAmharic && loan.employee.nameAmharic.includes(q)) ||
        loan.purpose.toLowerCase().includes(q);

      const matchStatus = statusFilter === "ALL" || loan.status === statusFilter;
      const matchType = typeFilter === "ALL" || loan.loanType === typeFilter;
      const matchProject = projectFilter === "ALL" || loan.projectId === projectFilter;

      return matchSearch && matchStatus && matchType && matchProject;
    });
  }, [loans, search, statusFilter, typeFilter, projectFilter]);

  // Flattened Installments for Tab 2
  const allInstallments = useMemo(() => {
    const list: Array<{
      loan: SerializedLoan;
      installment: SerializedLoan["installments"][0];
    }> = [];
    loans.forEach((l) => {
      l.installments.forEach((inst) => {
        list.push({ loan: l, installment: inst });
      });
    });
    return list;
  }, [loans]);

  // Flattened Postponed Register for Tab 3
  const postponedList = useMemo(() => {
    return allInstallments.filter((item) => item.installment.isPostponed);
  }, [allInstallments]);

  // Flattened Repayments for Tab 4
  const allRepayments = useMemo(() => {
    const list: Array<{
      loan: SerializedLoan;
      repayment: SerializedLoan["repayments"][0];
    }> = [];
    loans.forEach((l) => {
      l.repayments.forEach((rep) => {
        list.push({ loan: l, repayment: rep });
      });
    });
    list.sort((a, b) => new Date(b.repayment.repaymentDate).getTime() - new Date(a.repayment.repaymentDate).getTime());
    return list;
  }, [loans]);

  // Export Table to CSV
  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      alert("No data available to export.");
      return;
    }
    const headers = Object.keys(data[0]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        headers.join(","),
        ...data.map((row) =>
          headers
            .map((header) => {
              const val = row[header] ?? "";
              return `"${String(val).replace(/"/g, '""')}"`;
            })
            .join(",")
        ),
      ].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-sm">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
                Employee Loan & Advance Management (የሠራተኞች ብድርና ቅድመ-ክፍያ)
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Statutory Labour Proclamation No. 1156/2019 Art. 59 • 13-Month Ethiopian Calendar & Payroll Synchronization
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsRecordRepaymentOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 border border-gray-200 dark:border-slate-700 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Wallet className="w-4 h-4 text-emerald-600" />
            Record Repayment (ክፍያ መዝግብ)
          </button>
          <button
            onClick={() => setIsNewLoanOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Loan Application (አዲስ የብድር ጥያቄ)
          </button>
        </div>
      </div>

      {/* 6 Metric Telemetry Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
            Active Loans (ተንቀሳቃሽ ብድሮች)
          </span>
          <span className="text-2xl font-black font-mono text-blue-600 dark:text-blue-400 mt-1 block">
            {kpis.activeCount}
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5 block">
            {kpis.pendingCount} Pending Approvals
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
            Total Outstanding (ቀሪ ዕዳ)
          </span>
          <span className="text-xl font-black font-mono text-rose-600 dark:text-rose-400 mt-1 block">
            ETB {kpis.totalOutstanding.toLocaleString()}
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5 block">
            Recoverable via Payroll
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
            Total Principal Disbursed
          </span>
          <span className="text-xl font-black font-mono text-gray-900 dark:text-white mt-1 block">
            ETB {kpis.totalPrincipal.toLocaleString()}
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5 block">
            Cumulative Approvals
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
            This Month Expected (የወሩ ተቀናሽ)
          </span>
          <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1 block">
            ETB {kpis.expectedCurrentMonth.toLocaleString()}
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5 block">
            {getEthiopianPayrollMonthName(ethNow.month)} {ethNow.year} ዓ.ም
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
            Postponed Installments
          </span>
          <span className="text-2xl font-black font-mono text-amber-500 mt-1 block">
            {kpis.totalPostponedInstallments}
          </span>
          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium mt-0.5 block">
            Carried Forward to Next Cycles
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
            Completed / Settled
          </span>
          <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">
            {kpis.completedCount}
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5 block">
            100% Repaid
          </span>
        </div>
      </div>

      {/* Main Tabs Navigation Bar */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 rounded-2xl shadow-xs">
        <button
          onClick={() => setActiveTab("loans")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "loans"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Layers className="w-4 h-4" />
          Loans Directory (የብድር ማውጫ) ({loans.length})
        </button>
        <button
          onClick={() => setActiveTab("schedule")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "schedule"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Calendar className="w-4 h-4" />
          Repayment Schedule & Carry-Forward (የክፍያ ሰሌዳ)
        </button>
        <button
          onClick={() => setActiveTab("postponed")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "postponed"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <RefreshCw className="w-4 h-4 text-amber-500" />
          Postponed & Carried Forward ({postponedList.length})
        </button>
        <button
          onClick={() => setActiveTab("repayments")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "repayments"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Wallet className="w-4 h-4 text-emerald-600" />
          Repayments & Receipts ({allRepayments.length})
        </button>
        <button
          onClick={() => setActiveTab("reports")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "reports"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <FileText className="w-4 h-4" />
          Management Reports (9 Standard Reports)
        </button>
      </div>

      {/* TAB 1: LOANS DIRECTORY */}
      {activeTab === "loans" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by loan #, employee name, code..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending Review</option>
                <option value="REVIEWED">Reviewed (Awaiting Approval)</option>
                <option value="APPROVED">Approved (Awaiting Disbursement)</option>
                <option value="ACTIVE">Active (In Repayment)</option>
                <option value="SUSPENDED">Suspended Deductions</option>
                <option value="COMPLETED">Completed (Fully Settled)</option>
                <option value="REJECTED">Rejected</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium cursor-pointer"
              >
                <option value="ALL">All Loan Types</option>
                {Object.entries(LOAN_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.en} ({v.am})
                  </option>
                ))}
              </select>

              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium cursor-pointer"
              >
                <option value="ALL">All Projects / Locations</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Loans Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold tracking-wider uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Loan Ref / Date</th>
                    <th className="py-3 px-3.5 text-left">Employee Name & Code</th>
                    <th className="py-3 px-3.5 text-left">Department / Project</th>
                    <th className="py-3 px-3.5 text-left">Category & Purpose</th>
                    <th className="py-3 px-3.5 text-right">Principal (ETB)</th>
                    <th className="py-3 px-3.5 text-right">Monthly Inst.</th>
                    <th className="py-3 px-3.5 text-right">Outstanding (ETB)</th>
                    <th className="py-3 px-3.5 text-center">Status</th>
                    <th className="py-3 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                  {filteredLoans.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-gray-400 text-xs">
                        No employee loans match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredLoans.map((loan) => (
                      <tr
                        key={loan.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3.5">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block">
                            {loan.loanNo}
                          </span>
                          <span className="text-[10px] text-gray-400 block">
                            {new Date(loan.requestedAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5">
                          <span className="font-bold text-gray-900 dark:text-white block">
                            {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                          </span>
                          <span className="font-mono text-[10px] text-gray-500">
                            {loan.employee.employeeCode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5">
                          <span className="text-gray-800 dark:text-slate-200 block">
                            {loan.employee.department}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {loan.project?.name || "Head Office"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 max-w-[200px]">
                          <span className="font-semibold text-gray-800 dark:text-slate-200 block truncate">
                            {LOAN_TYPE_LABELS[loan.loanType]?.en || loan.loanType}
                          </span>
                          <span className="text-[10px] text-gray-400 truncate block" title={loan.purpose}>
                            {loan.purpose}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {loan.principalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-gray-700 dark:text-gray-300">
                          {loan.monthlyInstallment.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          <span className="text-[10px] text-gray-400 block">
                            x {loan.repaymentPeriod} mo.
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                          {loan.outstandingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          {loan.postponedCount > 0 && (
                            <span className="text-[9px] text-amber-600 block">
                              {loan.postponedCount} postponed
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              loan.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : loan.status === "COMPLETED"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : loan.status === "SUSPENDED"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                : loan.status === "APPROVED"
                                ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                                : loan.status === "REVIEWED"
                                ? "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {loan.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right space-x-1">
                          {/* Workflow Step Buttons */}
                          {loan.status === "PENDING" && (
                            <button
                              onClick={() => handleReview(loan.id)}
                              className="px-2 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded text-[10px] font-bold cursor-pointer"
                              title="HR Review"
                            >
                              Review
                            </button>
                          )}
                          {loan.status === "REVIEWED" && (
                            <>
                              <button
                                onClick={() => handleApprove(loan.id)}
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                title="Approve"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReject(loan.id)}
                                className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                title="Reject"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {loan.status === "APPROVED" && (
                            <button
                              onClick={() => setDisburseLoan(loan)}
                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold cursor-pointer"
                              title="Finance Disburse"
                            >
                              Disburse
                            </button>
                          )}
                          {loan.status === "ACTIVE" && (
                            <button
                              onClick={() => handleSuspend(loan.id)}
                              className="px-2 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-[10px] font-bold cursor-pointer"
                              title="Suspend Deductions"
                            >
                              Suspend
                            </button>
                          )}
                          {loan.status === "SUSPENDED" && (
                            <button
                              onClick={() => handleResume(loan.id)}
                              className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded text-[10px] font-bold cursor-pointer"
                              title="Resume Deductions"
                            >
                              Resume
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedDossierLoan(loan)}
                            className="px-2 py-1 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-700 dark:text-gray-300 rounded text-[10px] font-bold cursor-pointer"
                            title="View Dossier & Schedule"
                          >
                            Dossier
                          </button>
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

      {/* TAB 2: REPAYMENT SCHEDULE & CARRY-FORWARD LEDGER */}
      {activeTab === "schedule" && (
        <div className="space-y-4">
          {/* Period Selector */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Monthly Repayment Schedule & Postponement Actions
                </h3>
                <p className="text-xs text-gray-500">
                  Select Ethiopian payroll period to manage active installments and carry-forward postponements.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={scheduleMonth}
                onChange={(e) => setScheduleMonth(parseInt(e.target.value))}
                className="px-3 py-1.5 text-xs border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold cursor-pointer"
              >
                {ETHIOPIAN_PAYROLL_MONTHS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                value={scheduleYear}
                onChange={(e) => setScheduleYear(parseInt(e.target.value))}
                className="px-3 py-1.5 text-xs border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold cursor-pointer"
              >
                {ETHIOPIAN_PAYROLL_YEARS.map((y) => (
                  <option key={y.year} value={y.year}>
                    {y.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Schedule Table for Selected Period */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Inst #</th>
                    <th className="py-3 px-3.5 text-left">Loan Ref</th>
                    <th className="py-3 px-3.5 text-left">Employee Name & Code</th>
                    <th className="py-3 px-3.5 text-left">Department / Project</th>
                    <th className="py-3 px-3.5 text-right">Scheduled Deduction</th>
                    <th className="py-3 px-3.5 text-right">Paid Amount</th>
                    <th className="py-3 px-3.5 text-center">Status</th>
                    <th className="py-3 px-3.5 text-right">Actions (Carry Forward)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                  {allInstallments
                    .filter((item) => item.installment.month === scheduleMonth && item.installment.year === scheduleYear)
                    .map(({ loan, installment }) => (
                      <tr
                        key={installment.id}
                        className={
                          installment.isPostponed
                            ? "bg-amber-50/40 dark:bg-amber-950/20"
                            : installment.status === "PAID"
                            ? "bg-emerald-50/20 dark:bg-emerald-950/10"
                            : ""
                        }
                      >
                        <td className="py-2.5 px-3.5 font-mono font-bold text-gray-700 dark:text-gray-300">
                          #{installment.installmentNo}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-blue-600 font-semibold">
                          {loan.loanNo}
                        </td>
                        <td className="py-2.5 px-3.5">
                          <span className="font-bold text-gray-900 dark:text-white block">
                            {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                          </span>
                          <span className="font-mono text-[10px] text-gray-500">
                            {loan.employee.employeeCode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-700 dark:text-gray-300">
                          {loan.employee.department} {loan.project ? `• ${loan.project.name}` : ""}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                          ETB {installment.scheduledAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-emerald-600">
                          ETB {installment.paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              installment.status === "PAID"
                                ? "bg-emerald-100 text-emerald-800"
                                : installment.status === "POSTPONED"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {installment.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          {installment.status === "PENDING" && loan.status === "ACTIVE" && (
                            <button
                              onClick={() => setPostponeInstallment({ ...installment, loan })}
                              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Postpone & Carry Forward
                            </button>
                          )}
                          {installment.isPostponed && (
                            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                              Carried to {getEthiopianPayrollMonthName(installment.postponedToMonth || 0)} {installment.postponedToYear} ዓ.ም
                            </span>
                          )}
                          {installment.status === "PAID" && (
                            <span className="text-[11px] text-emerald-600 font-medium flex items-center justify-end gap-1">
                              <Check className="w-3 h-3" /> Deducted via Payroll
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: POSTPONED & CARRIED-FORWARD AUDIT REGISTER */}
      {activeTab === "postponed" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-amber-500" />
                Postponed & Carried-Forward Installment Audit Register
              </h3>
              <p className="text-xs text-gray-500">
                Official audit log of all postponed payroll installments carried forward into future cycles.
              </p>
            </div>
            <button
              onClick={() =>
                exportToCSV(
                  postponedList.map(({ loan, installment }) => ({
                    LoanNo: loan.loanNo,
                    EmployeeCode: loan.employee.employeeCode,
                    EmployeeName: loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`,
                    InstallmentNo: installment.installmentNo,
                    OriginalMonth: getEthiopianPayrollMonthName(installment.month),
                    OriginalYear: installment.year,
                    PostponedToMonth: getEthiopianPayrollMonthName(installment.postponedToMonth || 0),
                    PostponedToYear: installment.postponedToYear,
                    AmountETB: installment.scheduledAmount,
                    Reason: installment.postponementReason,
                    AuthorizedBy: installment.postponedBy,
                  })),
                  "Postponed_Installments_Register"
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Register CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-3.5 text-left">Loan Ref</th>
                  <th className="py-3 px-3.5 text-left">Employee Name</th>
                  <th className="py-3 px-3.5 text-left">Original Scheduled Period</th>
                  <th className="py-3 px-3.5 text-left">Carried Forward To Period</th>
                  <th className="py-3 px-3.5 text-right">Amount (ETB)</th>
                  <th className="py-3 px-3.5 text-left">Postponement Justification</th>
                  <th className="py-3 px-3.5 text-left">Authorized By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                {postponedList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-400 text-xs">
                      No installments have been postponed or carried forward yet.
                    </td>
                  </tr>
                ) : (
                  postponedList.map(({ loan, installment }) => (
                    <tr key={installment.id} className="hover:bg-amber-50/30">
                      <td className="py-2.5 px-3.5 font-mono font-bold text-blue-600">
                        {loan.loanNo}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span className="font-bold text-gray-900 dark:text-white block">
                          {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {loan.employee.employeeCode}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-gray-700 dark:text-gray-300">
                        {getEthiopianPayrollMonthName(installment.month)} {installment.year} ዓ.ም (Inst #{installment.installmentNo})
                      </td>
                      <td className="py-2.5 px-3.5 font-bold text-amber-700 dark:text-amber-400">
                        {getEthiopianPayrollMonthName(installment.postponedToMonth || 0)} {installment.postponedToYear} ዓ.ም
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-bold">
                        ETB {installment.scheduledAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3.5 text-gray-600 dark:text-gray-300 italic">
                        "{installment.postponementReason}"
                      </td>
                      <td className="py-2.5 px-3.5 text-gray-700 dark:text-gray-300 font-medium">
                        {installment.postponedBy || "HR Management"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: REPAYMENTS & RECEIPTS */}
      {activeTab === "repayments" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-600" />
                Employee Loan Repayments & Receipts Ledger
              </h3>
              <p className="text-xs text-gray-500">
                Log of all payroll deductions and manual early repayments recorded into the General Ledger.
              </p>
            </div>
            <button
              onClick={() =>
                exportToCSV(
                  allRepayments.map(({ loan, repayment }) => ({
                    ReceiptNo: repayment.repaymentNo,
                    Date: new Date(repayment.repaymentDate).toLocaleDateString(),
                    LoanNo: loan.loanNo,
                    EmployeeCode: loan.employee.employeeCode,
                    EmployeeName: loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`,
                    AmountETB: repayment.amount,
                    Type: repayment.repaymentType,
                    Reference: repayment.paymentReference,
                    RecordedBy: repayment.recordedBy,
                  })),
                  "Loan_Repayments_Ledger"
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Receipts CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-3.5 text-left">Receipt #</th>
                  <th className="py-3 px-3.5 text-left">Date</th>
                  <th className="py-3 px-3.5 text-left">Loan Ref</th>
                  <th className="py-3 px-3.5 text-left">Employee Name & Code</th>
                  <th className="py-3 px-3.5 text-left">Channel / Type</th>
                  <th className="py-3 px-3.5 text-left">Voucher / Ref</th>
                  <th className="py-3 px-3.5 text-right">Repaid (ETB)</th>
                  <th className="py-3 px-3.5 text-left">Recorded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                {allRepayments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400 text-xs">
                      No loan repayments recorded yet.
                    </td>
                  </tr>
                ) : (
                  allRepayments.map(({ loan, repayment }) => (
                    <tr key={repayment.id} className="hover:bg-gray-50/50">
                      <td className="py-2.5 px-3.5 font-mono font-bold text-gray-900 dark:text-white">
                        {repayment.repaymentNo}
                      </td>
                      <td className="py-2.5 px-3.5 text-gray-500">
                        {new Date(repayment.repaymentDate).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono font-semibold text-blue-600">
                        {loan.loanNo}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span className="font-bold text-gray-900 dark:text-white block">
                          {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {loan.employee.employeeCode}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                          {repayment.repaymentType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-gray-600">
                        {repayment.paymentReference || "-"}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-bold text-emerald-600">
                        ETB {repayment.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3.5 text-gray-500">
                        {repayment.recordedBy || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: 9 MANDATED MANAGEMENT REPORTS */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          {/* Report Selector Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 1, name: "1. Employee Loan Summary Report" },
              { id: 2, name: "2. Monthly Loan Deduction Report" },
              { id: 3, name: "3. Outstanding Loan Balance Report" },
              { id: 4, name: "4. Postponed & Carried-Forward Report" },
              { id: 5, name: "5. Completed Loan Settlement Report" },
              { id: 6, name: "6. Overdue / Delinquent Loan Report" },
              { id: 7, name: "7. Loan Disbursement Audit Report" },
              { id: 8, name: "8. Employee Loan History & Statement" },
              { id: 9, name: "9. Monthly Payroll Reconciliation Report" },
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedReportId(r.id)}
                className={`p-3 rounded-xl text-left border text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                  selectedReportId === r.id
                    ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 shadow-xs"
                    : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
                }`}
              >
                <span>{r.name}</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ))}
          </div>

          {/* Render Active Report */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 gap-3">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {selectedReportId === 1 && "Employee Loan Summary Report (አጠቃላይ የብድር ማጠቃለያ ሪፖርት)"}
                  {selectedReportId === 2 && "Monthly Loan Deduction Report (የወርሃዊ ተቀናሽ ሪፖርት)"}
                  {selectedReportId === 3 && "Outstanding Loan Balance Report (ቀሪ ዕዳ ሂሳብ ሪፖርት)"}
                  {selectedReportId === 4 && "Postponed / Carried-Forward Installment Report (የተላለፉ ክፍያዎች)"}
                  {selectedReportId === 5 && "Completed Loan Report (ሙሉ በሙሉ የተከፈሉ ብድሮች)"}
                  {selectedReportId === 6 && "Overdue Loan Report (የዘገዩ / ያለፉ ብድሮች ሪፖርት)"}
                  {selectedReportId === 7 && "Loan Disbursement Report (የተከፈሉ የብድር ድጋፎች ሪፖርት)"}
                  {selectedReportId === 8 && "Employee Loan History and Statement (የሠራተኛ የብድር መግለጫ)"}
                  {selectedReportId === 9 && "Monthly Payroll Loan Deduction Reconciliation Report (የፔይሮል ማስታረቂያ)"}
                </h3>
                <p className="text-xs text-gray-500">
                  Fiscal Reference: Ethiopian Year {ethNow.year} ዓ.ም • Labour Proclamation No. 1156/2019
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const sampleData = loans.map((l) => ({
                      LoanNo: l.loanNo,
                      Employee: l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`,
                      Principal: l.principalAmount,
                      Paid: l.totalPaid,
                      Outstanding: l.outstandingBalance,
                      Status: l.status,
                    }));
                    exportToCSV(sampleData, `Report_${selectedReportId}_Export`);
                  }}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export Report (CSV)
                </button>
              </div>
            </div>

            {/* Report Content Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Loan No</th>
                    <th className="py-2.5 px-3 text-left">Employee Name</th>
                    <th className="py-2.5 px-3 text-left">Department</th>
                    <th className="py-2.5 px-3 text-left">Category</th>
                    <th className="py-2.5 px-3 text-right">Principal (ETB)</th>
                    <th className="py-2.5 px-3 text-right">Paid to Date</th>
                    <th className="py-2.5 px-3 text-right">Outstanding (ETB)</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                  {loans.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 px-3 font-mono font-bold text-blue-600">{l.loanNo}</td>
                      <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                        {l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`}
                      </td>
                      <td className="py-2 px-3 text-gray-600">{l.employee.department}</td>
                      <td className="py-2 px-3 text-gray-600">{LOAN_TYPE_LABELS[l.loanType]?.en || l.loanType}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">
                        ETB {l.principalAmount.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-600">
                        ETB {l.totalPaid.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-rose-600">
                        ETB {l.outstandingBalance.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <NewLoanModal
        isOpen={isNewLoanOpen}
        onClose={() => setIsNewLoanOpen(false)}
        employees={employees}
      />

      <RecordRepaymentModal
        isOpen={isRecordRepaymentOpen}
        onClose={() => setIsRecordRepaymentOpen(false)}
        loans={loans}
      />

      {postponeInstallment && (
        <PostponeInstallmentModal
          installment={postponeInstallment}
          onClose={() => setPostponeInstallment(null)}
        />
      )}

      {disburseLoan && (
        <DisburseLoanModal
          loan={disburseLoan}
          onClose={() => setDisburseLoan(null)}
        />
      )}

      {selectedDossierLoan && (
        <LoanDossierModal
          loan={selectedDossierLoan}
          onClose={() => setSelectedDossierLoan(null)}
          onPostponeClick={(inst) => {
            setSelectedDossierLoan(null);
            setPostponeInstallment({ ...inst, loan: selectedDossierLoan });
          }}
          onPrintClick={(l) => {
            setSelectedDossierLoan(null);
            setPrintStatementLoan(l);
          }}
        />
      )}

      {printStatementLoan && (
        <PrintLoanStatementModal
          loan={printStatementLoan}
          onClose={() => setPrintStatementLoan(null)}
          companySetting={companySetting}
        />
      )}
    </div>
  );
}
