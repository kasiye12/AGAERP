"use client";

import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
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
  Eye,
} from "lucide-react";
import { LoanType, LoanStatus, InstallmentStatus } from "@/lib/loanEnums";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import { SearchableSelect } from "@/components/common/SearchableSelect";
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
  const [reportMonth, setReportMonth] = useState<number>(ethNow.month);
  const [reportYear, setReportYear] = useState<number>(ethNow.year);
  const [statementEmployeeId, setStatementEmployeeId] = useState<string>(
    loans[0]?.employeeId || ""
  );

  const [isPending, startTransition] = useTransition();

  // Quick Action Handlers
  const handleReview = (loanId: string) => {
    const reviewer = prompt("Enter Reviewer Name:", "HR / Finance Reviewer");
    if (!reviewer) return;
    startTransition(async () => {
      const res = await reviewEmployeeLoan(loanId, reviewer);
      if (!res?.success) alert(res?.message || "Failed to review loan.");
    });
  };

  const handleApprove = (loanId: string) => {
    const approver = prompt("Enter Authorizing Manager Name:", "General Management");
    if (!approver) return;
    startTransition(async () => {
      const res = await approveEmployeeLoan(loanId, approver);
      if (!res?.success) alert(res?.message || "Failed to approve loan.");
    });
  };

  const handleReject = (loanId: string) => {
    const reason = prompt("Enter Reason for Rejection:", "Eligibility criteria not met / Exceeds statutory deduction limit");
    if (!reason) return;
    startTransition(async () => {
      const res = await rejectEmployeeLoan(loanId, reason);
      if (!res?.success) alert(res?.message || "Failed to reject loan.");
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

  // Unique list of employees with loans for Report 8
  const borrowerEmployees = useMemo(() => {
    const map = new Map<string, SerializedLoan["employee"]>();
    loans.forEach((l) => {
      if (!map.has(l.employeeId)) map.set(l.employeeId, l.employee);
    });
    return Array.from(map.values());
  }, [loans]);

  // Report 1: Summary Data
  const report1Loans = useMemo(() => {
    return loans.filter((l) => {
      const matchStatus = statusFilter === "ALL" || l.status === statusFilter;
      const matchType = typeFilter === "ALL" || l.loanType === typeFilter;
      return matchStatus && matchType;
    });
  }, [loans, statusFilter, typeFilter]);

  // Report 2: Monthly Deduction Data
  const report2Items = useMemo(() => {
    return loans.flatMap((l) =>
      l.installments
        .filter((inst) => inst.month === reportMonth && inst.year === reportYear)
        .map((inst) => ({ loan: l, installment: inst }))
    );
  }, [loans, reportMonth, reportYear]);

  // Report 3: Outstanding Debt & DTI
  const report3Loans = useMemo(() => {
    return loans
      .filter((l) => l.outstandingBalance > 0 && ["APPROVED", "ACTIVE", "SUSPENDED"].includes(l.status))
      .sort((a, b) => b.outstandingBalance - a.outstandingBalance);
  }, [loans]);

  // Report 4: Postponed & Carried Forward
  const report4Items = useMemo(() => {
    return loans.flatMap((l) =>
      l.installments
        .filter((inst) => inst.isPostponed)
        .map((inst) => ({ loan: l, installment: inst }))
    );
  }, [loans]);

  // Report 5: Completed Settlements
  const report5Loans = useMemo(() => {
    return loans.filter((l) => l.status === "COMPLETED");
  }, [loans]);

  // Report 6: Overdue / Delinquent
  const report6Items = useMemo(() => {
    return loans.flatMap((l) =>
      l.installments
        .filter(
          (inst) =>
            inst.status === "PENDING" &&
            !inst.isPostponed &&
            (inst.year < ethNow.year ||
              (inst.year === ethNow.year && inst.month < ethNow.month))
        )
        .map((inst) => ({ loan: l, installment: inst }))
    );
  }, [loans, ethNow.year, ethNow.month]);

  // Report 7: Disbursement Audit
  const report7Loans = useMemo(() => {
    return loans.filter(
      (l) => l.disbursedAt || ["ACTIVE", "COMPLETED", "SUSPENDED"].includes(l.status)
    );
  }, [loans]);

  // Report 8: Individual Statement
  const activeStatementEmployee = useMemo(() => {
    const empId = statementEmployeeId || borrowerEmployees[0]?.id;
    return borrowerEmployees.find((e) => e.id === empId);
  }, [borrowerEmployees, statementEmployeeId]);

  const activeStatementLoans = useMemo(() => {
    const empId = activeStatementEmployee?.id;
    return empId ? loans.filter((l) => l.employeeId === empId) : [];
  }, [loans, activeStatementEmployee]);

  // Report 9: Payroll Reconciliation
  const report9Data = useMemo(() => {
    const scheduled = loans.flatMap((l) =>
      l.installments
        .filter((i) => i.month === reportMonth && i.year === reportYear && !i.isPostponed)
        .map((i) => ({ loan: l, installment: i }))
    );
    const scheduledTotal = scheduled.reduce((s, item) => s + item.installment.scheduledAmount, 0);
    const actualPaid = scheduled
      .filter((item) => item.installment.status === "PAID")
      .reduce((s, item) => s + item.installment.paidAmount, 0);
    const variance = scheduledTotal - actualPaid;
    return { scheduled, scheduledTotal, actualPaid, variance };
  }, [loans, reportMonth, reportYear]);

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

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/hr/loans/reports/of-016"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-xl shadow-xs transition-colors"
          >
            <FileText className="w-4 h-4" />
            Official Dossier (OF-016)
          </Link>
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
              <div className="w-48">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val || "ALL")}
                  placeholder="All Statuses"
                  searchPlaceholder="Search status..."
                  options={[
                    { value: "ALL", label: "All Statuses" },
                    { value: "PENDING", label: "Pending Review" },
                    { value: "REVIEWED", label: "Reviewed (Awaiting Approval)" },
                    { value: "APPROVED", label: "Approved (Awaiting Disbursement)" },
                    { value: "ACTIVE", label: "Active (In Repayment)" },
                    { value: "SUSPENDED", label: "Suspended Deductions" },
                    { value: "COMPLETED", label: "Completed (Fully Settled)" },
                    { value: "REJECTED", label: "Rejected" },
                  ]}
                />
              </div>

              <div className="w-52">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={typeFilter}
                  onChange={(val) => setTypeFilter(val || "ALL")}
                  placeholder="All Loan Types"
                  searchPlaceholder="Search loan type..."
                  options={[
                    { value: "ALL", label: "All Loan Types" },
                    ...Object.entries(LOAN_TYPE_LABELS).map(([k, v]) => ({
                      value: k,
                      label: v.en,
                      subLabel: v.am,
                    })),
                  ]}
                />
              </div>

              <div className="w-56">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={projectFilter}
                  onChange={(val) => setProjectFilter(val || "ALL")}
                  placeholder="All Projects / Locations"
                  searchPlaceholder="Search project..."
                  options={[
                    { value: "ALL", label: "All Projects / Locations" },
                    ...projects.map((p) => ({ value: p.id, label: p.name })),
                  ]}
                />
              </div>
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
                          {loan.disbursementRef && (
                            <div className="mt-1">
                              {loan.disbursementMode === "CHECK" ? (
                                <Link
                                  href={`/finance/checks?search=${encodeURIComponent(loan.disbursementRef)}`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:underline"
                                  title="View Linked Cheque Leaf in Cheque Management"
                                >
                                  <Printer className="w-2.5 h-2.5 text-amber-600" />
                                  <span>№ {loan.disbursementRef}</span>
                                </Link>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300">
                                  Ref: {loan.disbursementRef}
                                </span>
                              )}
                            </div>
                          )}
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
                          <ApprovalStatusBadge
                            entityType="EmployeeLoan"
                            entityId={loan.id}
                            entityTitle={`Loan Request: ${loan.employee.firstName} ${loan.employee.lastName} (${loan.loanType})`}
                            currentStatus={loan.status}
                            amount={loan.principalAmount}
                            size="xs"
                          />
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

                          {loan.disbursementMode === "CHECK" && loan.disbursementRef && (
                            <Link
                              href={`/finance/checks?search=${encodeURIComponent(loan.disbursementRef)}`}
                              className="px-2 py-1 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded text-[10px] font-bold inline-flex items-center gap-1"
                              title="Print / View Cheque Leaf in Cheque Management"
                            >
                              <Printer className="w-2.5 h-2.5 text-amber-600" />
                              <span>Cheque</span>
                            </Link>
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
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs p-5 space-y-4">
            {/* Report Header Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 gap-3">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  {selectedReportId === 1 && "1. Employee Loan Summary Report (አጠቃላይ የብድር ማጠቃለያ ሪፖርት)"}
                  {selectedReportId === 2 && `2. Monthly Loan Deduction Report (የወርሃዊ ተቀናሽ ሪፖርት) - ${getEthiopianPayrollMonthName(reportMonth)} ${reportYear} ዓ.ም`}
                  {selectedReportId === 3 && "3. Outstanding Loan Balance & Statutory DTI Report (ቀሪ ዕዳና የገቢ ምጣኔ ሪፖርት)"}
                  {selectedReportId === 4 && "4. Postponed & Carried-Forward Installment Report (የተላለፉና የተራዘሙ ክፍያዎች)"}
                  {selectedReportId === 5 && "5. Completed Loan Settlement & Discharge Report (ሙሉ በሙሉ የተከፈሉ ብድሮች)"}
                  {selectedReportId === 6 && "6. Overdue / Delinquent Loan Recovery Report (የዘገዩ / ያለፉ ብድሮች ሪፖርት)"}
                  {selectedReportId === 7 && "7. Loan Disbursement & Payment Audit Report (የተከፈሉ የብድር ድጋፎች ሪፖርት)"}
                  {selectedReportId === 8 && `8. Individual Employee Loan History & Statement (የሠራተኛ የብድር መግለጫ)`}
                  {selectedReportId === 9 && `9. Monthly Payroll Loan Deduction Reconciliation Report - ${getEthiopianPayrollMonthName(reportMonth)} ${reportYear} ዓ.ም`}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Statutory Reference: Ethiopian Labour Proclamation No. 1156/2019 (Art. 59) • Ethiopian Fiscal Year {ethNow.year} ዓ.ም
                </p>
              </div>

              {/* Action Controls & Report Filters */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Month/Year Selector for Monthly Reports (2 and 9) */}
                {(selectedReportId === 2 || selectedReportId === 9) && (
                  <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
                    <select
                      value={reportMonth}
                      onChange={(e) => setReportMonth(parseInt(e.target.value))}
                      className="bg-transparent text-xs font-bold text-gray-900 dark:text-white px-2 py-1 focus:outline-none cursor-pointer"
                    >
                      {ETHIOPIAN_PAYROLL_MONTHS.map((m) => (
                        <option key={m.id} value={m.id} className="dark:bg-slate-900">
                          {m.nameAm} ({m.nameEn})
                        </option>
                      ))}
                    </select>
                    <select
                      value={reportYear}
                      onChange={(e) => setReportYear(parseInt(e.target.value))}
                      className="bg-transparent text-xs font-bold text-gray-900 dark:text-white px-2 py-1 focus:outline-none cursor-pointer border-l border-gray-300 dark:border-slate-700"
                    >
                      {ETHIOPIAN_PAYROLL_YEARS.map((y) => (
                        <option key={y.year} value={y.year} className="dark:bg-slate-900">
                          {y.year} ዓ.ም
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Employee Selector for Report 8 */}
                {selectedReportId === 8 && (
                  <div className="w-72">
                    <SearchableSelect
                      size="sm"
                      allowCustom={false}
                      clearable={false}
                      value={activeStatementEmployee?.id || ""}
                      onChange={(val) => setStatementEmployeeId(val)}
                      placeholder="Select borrower employee..."
                      searchPlaceholder="Search employee code, name..."
                      options={borrowerEmployees.map((emp) => ({
                        value: emp.id,
                        label: `${emp.employeeCode} - ${emp.nameAmharic || `${emp.firstName} ${emp.lastName}`}`,
                        subLabel: emp.department,
                      }))}
                    />
                  </div>
                )}

                <button
                  onClick={() => {
                    if (selectedReportId === 1) {
                      exportToCSV(
                        report1Loans.map((l) => ({
                          LoanNo: l.loanNo,
                          EmployeeCode: l.employee.employeeCode,
                          EmployeeName: l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`,
                          Department: l.employee.department,
                          Category: LOAN_TYPE_LABELS[l.loanType]?.en || l.loanType,
                          PrincipalETB: l.principalAmount,
                          TotalPaidETB: l.totalPaid,
                          OutstandingETB: l.outstandingBalance,
                          MonthlyInstallmentETB: l.monthlyInstallment,
                          TenureMonths: l.repaymentPeriod,
                          Status: l.status,
                        })),
                        `Employee_Loan_Summary_Report_${Date.now()}`
                      );
                    } else if (selectedReportId === 2) {
                      exportToCSV(
                        report2Items.map(({ loan, installment }) => ({
                          PayrollMonth: getEthiopianPayrollMonthName(installment.month),
                          PayrollYear: installment.year,
                          LoanNo: loan.loanNo,
                          EmployeeCode: loan.employee.employeeCode,
                          EmployeeName: loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`,
                          Department: loan.employee.department,
                          ScheduledAmountETB: installment.scheduledAmount,
                          PaidAmountETB: installment.paidAmount,
                          Status: installment.status,
                          Postponed: installment.isPostponed ? "YES" : "NO",
                          PostponementReason: installment.postponementReason || "",
                        })),
                        `Monthly_Deduction_Report_${reportMonth}_${reportYear}`
                      );
                    } else if (selectedReportId === 3) {
                      exportToCSV(
                        report3Loans.map((l) => ({
                          LoanNo: l.loanNo,
                          EmployeeCode: l.employee.employeeCode,
                          EmployeeName: l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`,
                          Department: l.employee.department,
                          BasicSalaryETB: l.employee.basicSalary || 0,
                          OutstandingBalanceETB: l.outstandingBalance,
                          MonthlyInstallmentETB: l.monthlyInstallment,
                          DebtToIncomeRatio: l.employee.basicSalary ? `${((l.monthlyInstallment / l.employee.basicSalary) * 100).toFixed(1)}%` : "N/A",
                          ProclamationLimitCompliant: l.employee.basicSalary && (l.monthlyInstallment / l.employee.basicSalary) > 0.333 ? "WARNING (>33.3%)" : "COMPLIANT",
                          RemainingMonths: Math.ceil(l.outstandingBalance / (l.monthlyInstallment || 1)),
                        })),
                        `Outstanding_Loan_Balance_Report_${Date.now()}`
                      );
                    } else if (selectedReportId === 4) {
                      exportToCSV(
                        report4Items.map(({ loan, installment }) => ({
                          LoanNo: loan.loanNo,
                          EmployeeCode: loan.employee.employeeCode,
                          EmployeeName: loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`,
                          OriginalMonth: getEthiopianPayrollMonthName(installment.month),
                          OriginalYear: installment.year,
                          PostponedToMonth: getEthiopianPayrollMonthName(installment.postponedToMonth || 0),
                          PostponedToYear: installment.postponedToYear,
                          InstallmentAmountETB: installment.scheduledAmount,
                          PostponementReason: installment.postponementReason || "",
                          AuthorizedBy: installment.postponedBy || "",
                          PostponedAt: installment.postponedAt ? new Date(installment.postponedAt).toLocaleDateString() : "",
                        })),
                        `Postponed_Carried_Forward_Report_${Date.now()}`
                      );
                    } else if (selectedReportId === 5) {
                      exportToCSV(
                        report5Loans.map((l) => ({
                          LoanNo: l.loanNo,
                          EmployeeCode: l.employee.employeeCode,
                          EmployeeName: l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`,
                          Department: l.employee.department,
                          Category: LOAN_TYPE_LABELS[l.loanType]?.en || l.loanType,
                          PrincipalSettledETB: l.principalAmount,
                          TotalPaidETB: l.totalPaid,
                          TenureMonths: l.repaymentPeriod,
                          Status: "COMPLETED / ZERO-BALANCE DISCHARGED",
                        })),
                        `Completed_Loan_Settlement_Report_${Date.now()}`
                      );
                    } else if (selectedReportId === 6) {
                      exportToCSV(
                        report6Items.map(({ loan, installment }) => ({
                          LoanNo: loan.loanNo,
                          EmployeeCode: loan.employee.employeeCode,
                          EmployeeName: loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`,
                          Department: loan.employee.department,
                          ScheduledMonth: getEthiopianPayrollMonthName(installment.month),
                          ScheduledYear: installment.year,
                          OverdueAmountETB: installment.scheduledAmount,
                          Status: "DELINQUENT / UNPAID",
                        })),
                        `Overdue_Loan_Report_${Date.now()}`
                      );
                    } else if (selectedReportId === 7) {
                      exportToCSV(
                        report7Loans.map((l) => ({
                          LoanNo: l.loanNo,
                          EmployeeCode: l.employee.employeeCode,
                          EmployeeName: l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`,
                          DisbursedAmountETB: l.principalAmount,
                          DisbursementDate: l.disbursedAt ? new Date(l.disbursedAt).toLocaleDateString() : "",
                          Mode: l.disbursementMode || "BANK_TRANSFER",
                          PaymentReference: l.disbursementRef || "",
                          DisbursedBy: l.disbursedBy || "",
                          ApprovedBy: l.approvedBy || "",
                        })),
                        `Loan_Disbursement_Audit_Report_${Date.now()}`
                      );
                    } else if (selectedReportId === 8) {
                      exportToCSV(
                        activeStatementLoans.flatMap((l) =>
                          l.installments.map((inst) => ({
                            LoanNo: l.loanNo,
                            EmployeeCode: l.employee.employeeCode,
                            EmployeeName: l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`,
                            InstallmentNo: inst.installmentNo,
                            Period: `${getEthiopianPayrollMonthName(inst.month)} ${inst.year}`,
                            ScheduledETB: inst.scheduledAmount,
                            PaidETB: inst.paidAmount,
                            Status: inst.status,
                            Postponed: inst.isPostponed ? "YES" : "NO",
                          }))
                        ),
                        `Employee_Loan_Statement_${activeStatementEmployee?.employeeCode || "All"}`
                      );
                    } else if (selectedReportId === 9) {
                      exportToCSV(
                        report9Data.scheduled.map(({ loan, installment }) => ({
                          PayrollPeriod: `${getEthiopianPayrollMonthName(reportMonth)} ${reportYear}`,
                          LoanNo: loan.loanNo,
                          EmployeeCode: loan.employee.employeeCode,
                          EmployeeName: loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`,
                          ScheduledDeductionETB: installment.scheduledAmount,
                          ActualCreditedETB: installment.paidAmount,
                          VarianceETB: installment.scheduledAmount - installment.paidAmount,
                          ReconciliationStatus: installment.scheduledAmount - installment.paidAmount === 0 ? "RECONCILED" : "VARIANCE",
                        })),
                        `Payroll_Loan_Reconciliation_${reportMonth}_${reportYear}`
                      );
                    }
                  }}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Export Active Report (CSV)
                </button>
              </div>
            </div>

            {/* REPORT 1: SUMMARY */}
            {selectedReportId === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">Total Loans</span>
                    <p className="text-base font-black text-blue-900 dark:text-white mt-0.5">{report1Loans.length}</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400">Total Principal</span>
                    <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                      ETB {report1Loans.reduce((s, l) => s + l.principalAmount, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Total Repaid</span>
                    <p className="text-base font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                      ETB {report1Loans.reduce((s, l) => s + l.totalPaid, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
                    <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">Outstanding Balance</span>
                    <p className="text-base font-black text-rose-900 dark:text-rose-200 mt-0.5">
                      ETB {report1Loans.reduce((s, l) => s + l.outstandingBalance, 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-left">Department</th>
                        <th className="py-2.5 px-3 text-left">Category</th>
                        <th className="py-2.5 px-3 text-right">Principal</th>
                        <th className="py-2.5 px-3 text-right">Paid</th>
                        <th className="py-2.5 px-3 text-right">Outstanding</th>
                        <th className="py-2.5 px-3 text-right">Monthly</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report1Loans.map((l) => (
                        <tr key={l.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-mono font-bold text-blue-600">{l.loanNo}</td>
                          <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                            {l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`}
                          </td>
                          <td className="py-2 px-3 text-gray-600">{l.employee.department}</td>
                          <td className="py-2 px-3 text-gray-600">{LOAN_TYPE_LABELS[l.loanType]?.en || l.loanType}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold">ETB {l.principalAmount.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right font-mono text-emerald-600">ETB {l.totalPaid.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-rose-600">ETB {l.outstandingBalance.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right font-mono">ETB {l.monthlyInstallment.toLocaleString()}</td>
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
            )}

            {/* REPORT 2: MONTHLY DEDUCTIONS */}
            {selectedReportId === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">Scheduled for Period</span>
                    <p className="text-base font-black text-blue-900 dark:text-white mt-0.5">
                      ETB {report2Items.reduce((s, i) => s + i.installment.scheduledAmount, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Deducted &amp; Settled</span>
                    <p className="text-base font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                      ETB {report2Items.filter((i) => i.installment.status === "PAID").reduce((s, i) => s + i.installment.paidAmount, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
                    <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Postponed / Carried-Forward</span>
                    <p className="text-base font-black text-amber-900 dark:text-amber-200 mt-0.5">
                      ETB {report2Items.filter((i) => i.installment.isPostponed).reduce((s, i) => s + i.installment.scheduledAmount, 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Emp Code</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-left">Department</th>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-right">Scheduled (ETB)</th>
                        <th className="py-2.5 px-3 text-right">Deducted (ETB)</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                        <th className="py-2.5 px-3 text-left">Remarks / Postponement Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report2Items.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-6 text-center text-gray-400">
                            No loan installments scheduled for {getEthiopianPayrollMonthName(reportMonth)} {reportYear} ዓ.ም
                          </td>
                        </tr>
                      ) : (
                        report2Items.map(({ loan, installment }) => (
                          <tr key={installment.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono font-bold text-gray-700 dark:text-gray-300">
                              {loan.employee.employeeCode}
                            </td>
                            <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                              {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                            </td>
                            <td className="py-2 px-3 text-gray-600">{loan.employee.department}</td>
                            <td className="py-2 px-3 font-mono text-blue-600">{loan.loanNo}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold">
                              ETB {installment.scheduledAmount.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-emerald-600">
                              ETB {installment.paidAmount.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  installment.isPostponed
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                    : installment.status === "PAID"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                }`}
                              >
                                {installment.isPostponed ? "POSTPONED" : installment.status}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-xs text-gray-500 italic">
                              {installment.isPostponed
                                ? `Carried forward to ${getEthiopianPayrollMonthName(installment.postponedToMonth || 0)} ${installment.postponedToYear}: ${installment.postponementReason || "Authorized deferral"}`
                                : installment.status === "PAID"
                                ? "Payroll salary deduction verified"
                                : "Awaiting monthly payroll processing"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 3: OUTSTANDING BALANCE & DTI */}
            {selectedReportId === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
                    <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">Total Outstanding Balance</span>
                    <p className="text-base font-black text-rose-900 dark:text-white mt-0.5">
                      ETB {report3Loans.reduce((s, l) => s + l.outstandingBalance, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">Active Borrowers</span>
                    <p className="text-base font-black text-blue-900 dark:text-white mt-0.5">{report3Loans.length}</p>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
                    <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Statutory DTI Threshold Alert (&gt;33.3%)</span>
                    <p className="text-base font-black text-amber-900 dark:text-amber-200 mt-0.5">
                      {report3Loans.filter((l) => l.employee.basicSalary && (l.monthlyInstallment / l.employee.basicSalary) > 0.333).length} Accounts
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-left">Department</th>
                        <th className="py-2.5 px-3 text-right">Basic Salary</th>
                        <th className="py-2.5 px-3 text-right">Outstanding Debt</th>
                        <th className="py-2.5 px-3 text-right">Monthly Installment</th>
                        <th className="py-2.5 px-3 text-center">DTI Ratio (%)</th>
                        <th className="py-2.5 px-3 text-center">Remaining Months</th>
                        <th className="py-2.5 px-3 text-center">Procl. 1156 Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report3Loans.map((l) => {
                        const salary = l.employee.basicSalary || 0;
                        const dti = salary > 0 ? (l.monthlyInstallment / salary) * 100 : 0;
                        const isHighDti = dti > 33.3;
                        const remMonths = Math.ceil(l.outstandingBalance / (l.monthlyInstallment || 1));

                        return (
                          <tr key={l.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono font-bold text-blue-600">{l.loanNo}</td>
                            <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                              {l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`}
                            </td>
                            <td className="py-2 px-3 text-gray-600">{l.employee.department}</td>
                            <td className="py-2 px-3 text-right font-mono">ETB {salary.toLocaleString()}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-rose-600">
                              ETB {l.outstandingBalance.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right font-mono">ETB {l.monthlyInstallment.toLocaleString()}</td>
                            <td className="py-2 px-3 text-center font-mono font-bold">
                              <span className={isHighDti ? "text-rose-600" : "text-emerald-600"}>
                                {dti > 0 ? `${dti.toFixed(1)}%` : "N/A"}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center font-mono font-semibold">{remMonths} Mos</td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                  isHighDti
                                    ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                    : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                }`}
                              >
                                {isHighDti ? "Threshold Warning (>33%)" : "Compliant (<33%)"}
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

            {/* REPORT 4: POSTPONED & CARRIED FORWARD */}
            {selectedReportId === 4 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
                    <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Total Postponed Installments</span>
                    <p className="text-base font-black text-amber-900 dark:text-white mt-0.5">{report4Items.length}</p>
                  </div>
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
                    <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">Deferred Capital</span>
                    <p className="text-base font-black text-rose-900 dark:text-white mt-0.5">
                      ETB {report4Items.reduce((s, i) => s + i.installment.scheduledAmount, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">Affected Employees</span>
                    <p className="text-base font-black text-blue-900 dark:text-white mt-0.5">
                      {new Set(report4Items.map((i) => i.loan.employeeId)).size} Staff
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-left">Original Month</th>
                        <th className="py-2.5 px-3 text-left">Carried Forward To</th>
                        <th className="py-2.5 px-3 text-right">Amount (ETB)</th>
                        <th className="py-2.5 px-3 text-left">Postponement Reason</th>
                        <th className="py-2.5 px-3 text-left">Authorized By</th>
                        <th className="py-2.5 px-3 text-center">Postponed Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report4Items.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-6 text-center text-gray-400">
                            No postponed installments on record. All loan repayment schedules are on track.
                          </td>
                        </tr>
                      ) : (
                        report4Items.map(({ loan, installment }) => (
                          <tr key={installment.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono font-bold text-blue-600">{loan.loanNo}</td>
                            <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                              {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                            </td>
                            <td className="py-2 px-3 font-medium">
                              {getEthiopianPayrollMonthName(installment.month)} {installment.year}
                            </td>
                            <td className="py-2 px-3 font-bold text-blue-700 dark:text-blue-400">
                              {getEthiopianPayrollMonthName(installment.postponedToMonth || 0)} {installment.postponedToYear}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-700">
                              ETB {installment.scheduledAmount.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-gray-600 max-w-xs truncate">
                              {installment.postponementReason || "Management authorized deferral"}
                            </td>
                            <td className="py-2 px-3 text-gray-700 dark:text-gray-300 font-medium">
                              {installment.postponedBy || "HR / Management"}
                            </td>
                            <td className="py-2 px-3 text-center text-gray-500 text-[11px]">
                              {installment.postponedAt ? new Date(installment.postponedAt).toLocaleDateString() : "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 5: COMPLETED LOAN SETTLEMENTS */}
            {selectedReportId === 5 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Settled Loans Count</span>
                    <p className="text-base font-black text-emerald-900 dark:text-emerald-200 mt-0.5">{report5Loans.length}</p>
                  </div>
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">Total Capital Fully Recovered</span>
                    <p className="text-base font-black text-blue-900 dark:text-white mt-0.5">
                      ETB {report5Loans.reduce((s, l) => s + l.totalPaid, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400">Clearance Status</span>
                    <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">100% Discharged</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-left">Department</th>
                        <th className="py-2.5 px-3 text-left">Category</th>
                        <th className="py-2.5 px-3 text-right">Principal Settled</th>
                        <th className="py-2.5 px-3 text-right">Total Recovered</th>
                        <th className="py-2.5 px-3 text-center">Tenure</th>
                        <th className="py-2.5 px-3 text-center">Discharge Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report5Loans.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-6 text-center text-gray-400">
                            No fully settled loans on record yet.
                          </td>
                        </tr>
                      ) : (
                        report5Loans.map((l) => (
                          <tr key={l.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono font-bold text-blue-600">{l.loanNo}</td>
                            <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                              {l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`}
                            </td>
                            <td className="py-2 px-3 text-gray-600">{l.employee.department}</td>
                            <td className="py-2 px-3 text-gray-600">{LOAN_TYPE_LABELS[l.loanType]?.en || l.loanType}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold">
                              ETB {l.principalAmount.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-emerald-600 font-bold">
                              ETB {l.totalPaid.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-center font-semibold">{l.repaymentPeriod} Months</td>
                            <td className="py-2 px-3 text-center">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                Discharged (ተጠናቋል)
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 6: OVERDUE / DELINQUENT */}
            {selectedReportId === 6 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
                    <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">Overdue Installments Count</span>
                    <p className="text-base font-black text-rose-900 dark:text-rose-200 mt-0.5">{report6Items.length}</p>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900">
                    <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Total Delinquent Capital</span>
                    <p className="text-base font-black text-amber-900 dark:text-amber-200 mt-0.5">
                      ETB {report6Items.reduce((s, i) => s + i.installment.scheduledAmount, 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-left">Department</th>
                        <th className="py-2.5 px-3 text-left">Missed Period</th>
                        <th className="py-2.5 px-3 text-right">Overdue Installment</th>
                        <th className="py-2.5 px-3 text-center">Urgency</th>
                        <th className="py-2.5 px-3 text-center">Recommended Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report6Items.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-emerald-600 font-bold">
                            ✓ No overdue loan installments! All accounts are currently serviced or formally postponed.
                          </td>
                        </tr>
                      ) : (
                        report6Items.map(({ loan, installment }) => (
                          <tr key={installment.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono font-bold text-blue-600">{loan.loanNo}</td>
                            <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                              {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                            </td>
                            <td className="py-2 px-3 text-gray-600">{loan.employee.department}</td>
                            <td className="py-2 px-3 font-semibold text-rose-700">
                              {getEthiopianPayrollMonthName(installment.month)} {installment.year} ዓ.ም
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-rose-700">
                              ETB {installment.scheduledAmount.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                                Delinquent
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center">
                              <button
                                onClick={() => setPostponeInstallment({ ...installment, loan })}
                                className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-bold cursor-pointer"
                              >
                                Postpone / Defer
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 7: DISBURSEMENT AUDIT */}
            {selectedReportId === 7 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">Total Disbursed Capital</span>
                    <p className="text-base font-black text-blue-900 dark:text-white mt-0.5">
                      ETB {report7Loans.reduce((s, l) => s + l.principalAmount, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400">Disbursed Loans Count</span>
                    <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">{report7Loans.length}</p>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Bank Transfer Ratio</span>
                    <p className="text-base font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                      {Math.round((report7Loans.filter((l) => (l.disbursementMode || "BANK_TRANSFER") === "BANK_TRANSFER").length / (report7Loans.length || 1)) * 100)}%
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-right">Disbursed Amount</th>
                        <th className="py-2.5 px-3 text-left">Disbursement Date</th>
                        <th className="py-2.5 px-3 text-center">Payment Mode</th>
                        <th className="py-2.5 px-3 text-left">Payment Ref / PV</th>
                        <th className="py-2.5 px-3 text-left">Disbursed By</th>
                        <th className="py-2.5 px-3 text-left">Approved By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report7Loans.map((l) => (
                        <tr key={l.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-mono font-bold text-blue-600">{l.loanNo}</td>
                          <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                            {l.employee.nameAmharic || `${l.employee.firstName} ${l.employee.lastName}`}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            ETB {l.principalAmount.toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-gray-700 dark:text-gray-300">
                            {l.disbursedAt ? new Date(l.disbursedAt).toLocaleDateString() : "—"}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                              {l.disbursementMode || "BANK_TRANSFER"}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-gray-600">{l.disbursementRef || "PV-DISB-01"}</td>
                          <td className="py-2 px-3 text-gray-600">{l.disbursedBy || "Finance Officer"}</td>
                          <td className="py-2 px-3 text-gray-600 font-semibold">{l.approvedBy || "General Manager"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 8: EMPLOYEE LOAN STATEMENT */}
            {selectedReportId === 8 && (
              <div className="space-y-4">
                {activeStatementEmployee ? (
                  <>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-blue-600 text-white rounded text-[10px] font-bold">
                            {activeStatementEmployee.employeeCode}
                          </span>
                          <h4 className="text-base font-extrabold text-gray-900 dark:text-white">
                            {activeStatementEmployee.nameAmharic || `${activeStatementEmployee.firstName} ${activeStatementEmployee.lastName}`}
                          </h4>
                          <span className="text-xs text-gray-500">• {activeStatementEmployee.department}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Basic Salary: ETB {(activeStatementEmployee.basicSalary || 0).toLocaleString()} • Total Active Loans: {activeStatementLoans.length}
                        </p>
                      </div>

                      {activeStatementLoans.length > 0 && (
                        <button
                          onClick={() => setPrintStatementLoan(activeStatementLoans[0])}
                          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Print Official Letterhead Statement</span>
                        </button>
                      )}
                    </div>

                    {activeStatementLoans.map((loan) => (
                      <div key={loan.id} className="border border-gray-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100 dark:border-slate-800">
                          <div>
                            <span className="font-mono font-bold text-blue-600 text-sm">{loan.loanNo}</span>
                            <span className="text-xs font-semibold text-gray-600 ml-2">
                              {LOAN_TYPE_LABELS[loan.loanType]?.en || loan.loanType} - {loan.purpose}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-gray-900 dark:text-white">
                              Principal: ETB {loan.principalAmount.toLocaleString()} | Outstanding: ETB {loan.outstandingBalance.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                            <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                              <tr>
                                <th className="py-2 px-3 text-left">Inst #</th>
                                <th className="py-2 px-3 text-left">Scheduled Period</th>
                                <th className="py-2 px-3 text-right">Scheduled (ETB)</th>
                                <th className="py-2 px-3 text-right">Paid (ETB)</th>
                                <th className="py-2 px-3 text-center">Status</th>
                                <th className="py-2 px-3 text-left">Notes / Postponement</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                              {loan.installments.map((inst) => (
                                <tr key={inst.id}>
                                  <td className="py-2 px-3 font-mono font-bold">{inst.installmentNo}</td>
                                  <td className="py-2 px-3">
                                    {getEthiopianPayrollMonthName(inst.month)} {inst.year}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono font-bold">
                                    ETB {inst.scheduledAmount.toLocaleString()}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono text-emerald-600 font-bold">
                                    ETB {inst.paidAmount.toLocaleString()}
                                  </td>
                                  <td className="py-2 px-3 text-center">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        inst.isPostponed
                                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                          : inst.status === "PAID"
                                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                          : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                      }`}
                                    >
                                      {inst.isPostponed ? "POSTPONED" : inst.status}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-xs text-gray-500 italic">
                                    {inst.isPostponed
                                      ? `Carried forward to ${getEthiopianPayrollMonthName(inst.postponedToMonth || 0)} ${inst.postponedToYear}: ${inst.postponementReason || ""}`
                                      : inst.status === "PAID"
                                      ? "Deducted via monthly payroll"
                                      : "Scheduled"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="py-8 text-center text-gray-400">
                    No borrower employees available on record.
                  </div>
                )}
              </div>
            )}

            {/* REPORT 9: PAYROLL RECONCILIATION */}
            {selectedReportId === 9 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
                    <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">Expected Deductions</span>
                    <p className="text-base font-black text-blue-900 dark:text-white mt-0.5">
                      ETB {report9Data.scheduledTotal.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Actual Credited</span>
                    <p className="text-base font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                      ETB {report9Data.actualPaid.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-900">
                    <span className="text-[10px] font-bold uppercase text-purple-700 dark:text-purple-300">Net Variance</span>
                    <p className="text-base font-black text-purple-900 dark:text-purple-200 mt-0.5">
                      ETB {report9Data.variance.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Reconciliation Status</span>
                    <p className="text-base font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                      {report9Data.variance === 0 ? "100% Balanced" : "Variance Active"}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-bold uppercase text-[10px] text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Period</th>
                        <th className="py-2.5 px-3 text-left">Employee Name</th>
                        <th className="py-2.5 px-3 text-left">Loan No</th>
                        <th className="py-2.5 px-3 text-right">Expected Deduction</th>
                        <th className="py-2.5 px-3 text-right">Actual Credited</th>
                        <th className="py-2.5 px-3 text-right">Variance</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                      {report9Data.scheduled.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-gray-400">
                            No payroll loan deductions recorded for {getEthiopianPayrollMonthName(reportMonth)} {reportYear} ዓ.ም
                          </td>
                        </tr>
                      ) : (
                        report9Data.scheduled.map(({ loan, installment }) => {
                          const varAmount = installment.scheduledAmount - installment.paidAmount;
                          return (
                            <tr key={installment.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                              <td className="py-2 px-3 font-medium">
                                {getEthiopianPayrollMonthName(reportMonth)} {reportYear}
                              </td>
                              <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">
                                {loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`}
                              </td>
                              <td className="py-2 px-3 font-mono text-blue-600">{loan.loanNo}</td>
                              <td className="py-2 px-3 text-right font-mono font-bold">
                                ETB {installment.scheduledAmount.toLocaleString()}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-emerald-600 font-bold">
                                ETB {installment.paidAmount.toLocaleString()}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold">
                                <span className={varAmount === 0 ? "text-emerald-600" : "text-rose-600"}>
                                  ETB {varAmount.toLocaleString()}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    varAmount === 0
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                      : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                  }`}
                                >
                                  {varAmount === 0 ? "RECONCILED" : "VARIANCE"}
                                </span>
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
