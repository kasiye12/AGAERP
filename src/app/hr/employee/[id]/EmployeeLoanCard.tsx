"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Plus,
  ChevronDown,
  ChevronUp,
  Printer,
  FileText,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  Percent,
  Banknote,
  TrendingDown,
  History,
} from "lucide-react";
import { LoanType, LoanStatus, InstallmentStatus } from "@/lib/loanEnums";
import {
  NewLoanModal,
  LoanDossierModal,
  PrintLoanStatementModal,
  PostponeInstallmentModal,
  LOAN_TYPE_LABELS,
} from "@/app/hr/loans/LoanModals";
import { getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";

export interface EmployeeLoanInstallmentItem {
  id: string;
  installmentNo: number;
  month: number;
  year: number;
  scheduledAmount: number;
  paidAmount: number;
  status: string;
  isPostponed: boolean;
  postponedToMonth?: number | null;
  postponedToYear?: number | null;
  postponementReason?: string | null;
  paidAt?: string | null;
}

export interface EmployeeLoanRepaymentItem {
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
}

export interface EmployeeLoanItem {
  id: string;
  loanNo: string;
  employeeId: string;
  projectId?: string | null;
  project?: { name: string } | null;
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
  installments: EmployeeLoanInstallmentItem[];
  repayments: EmployeeLoanRepaymentItem[];
}

export interface EmployeeLoanCardProps {
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    nameAmharic?: string | null;
    department: string;
    departmentAmharic?: string | null;
    position: string;
    positionAmharic?: string | null;
    basicSalary: number;
    project?: { name: string } | null;
  };
  loans: EmployeeLoanItem[];
  companySetting?: any;
}

export function EmployeeLoanCard({
  employee,
  loans,
  companySetting,
}: EmployeeLoanCardProps) {
  const [expandedLoanId, setExpandedLoanId] = useState<string | null>(null);
  const [isNewLoanOpen, setIsNewLoanOpen] = useState(false);
  const [selectedDossierLoan, setSelectedDossierLoan] = useState<any | null>(null);
  const [selectedPrintLoan, setSelectedPrintLoan] = useState<any | null>(null);
  const [selectedPostponeInst, setSelectedPostponeInst] = useState<any | null>(null);

  // Financial aggregates
  const activeLoans = loans.filter((l) => l.status === "ACTIVE");
  const totalPrincipal = loans.reduce((sum, l) => sum + Number(l.principalAmount || 0), 0);
  const totalPaid = loans.reduce((sum, l) => sum + Number(l.totalPaid || 0), 0);
  const totalOutstanding = loans.reduce((sum, l) => sum + Number(l.outstandingBalance || 0), 0);
  const activeMonthlyBurden = activeLoans.reduce((sum, l) => sum + Number(l.monthlyInstallment || 0), 0);
  const maxBurdenPct =
    employee.basicSalary > 0
      ? Math.round((activeMonthlyBurden / employee.basicSalary) * 1000) / 10
      : 0;

  const overallProgress = totalPrincipal > 0 ? Math.min(100, Math.round((totalPaid / totalPrincipal) * 100)) : 0;

  const toggleExpand = (loanId: string) => {
    setExpandedLoanId((prev) => (prev === loanId ? null : loanId));
  };

  const getStatusBadge = (status: LoanStatus | string) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active (በመከፈል ላይ)
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
            <CheckCircle2 className="w-3 h-3" />
            Completed (የተጠናቀቀ)
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
            Approved (የጸደቀ)
          </span>
        );
      case "REVIEWED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800">
            Reviewed (የተመረመረ)
          </span>
        );
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3 h-3" />
            Pending (በጥበቃ ላይ)
          </span>
        );
      case "SUSPENDED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
            Suspended (የታገደ)
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            Rejected (ውድቅ)
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300">
            {status}
          </span>
        );
    }
  };

  const getInstallmentStatusBadge = (status: string, isPostponed: boolean) => {
    if (isPostponed || status === "POSTPONED") {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
          Postponed (የተራዘመ)
        </span>
      );
    }
    if (status === "PAID") {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
          Paid (የተከፈለ)
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-300">
        Scheduled (ዕቅድ)
      </span>
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
                Employee Loans &amp; Salary Advances (የሠራተኛ ብድር እና ቅድመ ክፍያ)
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">
                  {loans.length} {loans.length === 1 ? "Record" : "Records"}
                </span>
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Statutory loan ledger compliant with Ethiopian Labour Proclamation No. 1156/2019 Art. 59 (max 1/3 monthly salary deduction limit).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsNewLoanOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Apply / Issue Loan (ብድር አመልክት)</span>
          </button>
          <Link
            href={`/hr/loans?employeeId=${employee.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Central Register</span>
          </Link>
        </div>
      </div>

      {/* 4 Financial Aggregate KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {/* KPI 1: Total Disbursed */}
        <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-gray-400">
            <span>Cumulative Loan</span>
            <Banknote className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-1 text-base font-black font-mono text-gray-900 dark:text-white">
            {totalPrincipal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">
            {loans.length} total loan applications
          </div>
        </div>

        {/* KPI 2: Total Repaid */}
        <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-gray-400">
            <span>Total Repaid</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1 text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
            {totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
            {overallProgress}% recovered via payroll
          </div>
        </div>

        {/* KPI 3: Outstanding Balance */}
        <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-gray-400">
            <span>Current Balance</span>
            <TrendingDown className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1 text-base font-black font-mono text-amber-600 dark:text-amber-400">
            {totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">
            {activeLoans.length} active running {activeLoans.length === 1 ? "loan" : "loans"}
          </div>
        </div>

        {/* KPI 4: Monthly Salary Burden */}
        <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-gray-400">
            <span>Monthly Burden</span>
            <Percent className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-1 text-base font-black font-mono text-purple-600 dark:text-purple-400">
            {activeMonthlyBurden.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="flex items-center gap-1 text-[10px] mt-0.5">
            <span className={maxBurdenPct > 33.3 ? "text-rose-600 font-bold" : "text-emerald-600 font-bold"}>
              {maxBurdenPct}% of Basic
            </span>
            <span className="text-gray-400">• Max 33.3% Art. 59</span>
          </div>
        </div>
      </div>

      {/* Statutory Art. 59 Notice Banner if Over 33.3% */}
      {maxBurdenPct > 33.3 && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold">Statutory Threshold Alert (Labour Proclamation No. 1156/2019 Art. 59):</strong>
            <p className="mt-0.5">
              Active monthly loan deduction of <strong>{activeMonthlyBurden.toFixed(2)} ETB</strong> represents{" "}
              <strong>{maxBurdenPct}%</strong> of basic salary ({employee.basicSalary.toFixed(2)} ETB), which exceeds the statutory one-third (33.3%) ceiling. Consider postponing an installment or extending the repayment term.
            </p>
          </div>
        </div>
      )}

      {/* Loans Table */}
      {loans.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-gray-50/60 dark:bg-slate-800/30 border border-dashed border-gray-200 dark:border-slate-800 space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">
              No Employee Loans or Salary Advances
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
              This employee has not taken any personal loans, emergency loans, or salary advances. New requests can be registered using the button below.
            </p>
          </div>
          <div>
            <button
              onClick={() => setIsNewLoanOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Apply for Employee Loan (ብድር አመልክት)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Loan Ref #</th>
                  <th className="py-2.5 px-3">Type &amp; Purpose</th>
                  <th className="py-2.5 px-3 text-right">Principal</th>
                  <th className="py-2.5 px-3 text-right">Monthly Inst.</th>
                  <th className="py-2.5 px-3">Start Period</th>
                  <th className="py-2.5 px-3 text-right">Total Repaid</th>
                  <th className="py-2.5 px-3 text-right">Balance</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {loans.map((loan) => {
                  const isExpanded = expandedLoanId === loan.id;
                  const loanTypeMeta = LOAN_TYPE_LABELS[loan.loanType] || {
                    en: loan.loanType,
                    am: loan.loanType,
                  };
                  const progressPct =
                    loan.principalAmount > 0
                      ? Math.min(100, Math.round((loan.totalPaid / loan.principalAmount) * 100))
                      : 0;

                  return (
                    <React.Fragment key={loan.id}>
                      <tr className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                          {loan.loanNo}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-gray-900 dark:text-white">
                            {loanTypeMeta.en} ({loanTypeMeta.am})
                          </div>
                          <div className="text-[11px] text-gray-500 truncate max-w-xs">
                            {loan.purpose}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {Number(loan.principalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-purple-600 dark:text-purple-400">
                          {Number(loan.monthlyInstallment).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="py-3 px-3 text-gray-600 dark:text-gray-300">
                          <div className="font-medium">
                            {getEthiopianPayrollMonthName(loan.startMonth)} {loan.startYear}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            {loan.repaymentPeriod} Months Term
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          <div>
                            {Number(loan.totalPaid).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </div>
                          <div className="text-[10px] text-gray-400 font-mono">
                            {progressPct}% Repaid
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-black text-amber-600 dark:text-amber-400">
                          {Number(loan.outstandingBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="py-3 px-3 text-center">
                          {getStatusBadge(loan.status)}
                        </td>
                        <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                          {/* Dossier button */}
                          <button
                            onClick={() => {
                              setSelectedDossierLoan({
                                ...loan,
                                employee: {
                                  ...employee,
                                  nameAmharic: employee.nameAmharic || null,
                                },
                              });
                            }}
                            title="View Loan Dossier & Repayment Audit"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold text-[11px]"
                          >
                            <FileText className="w-3 h-3 text-blue-500" />
                            <span>Dossier</span>
                          </button>

                          {/* Print statement button */}
                          <button
                            onClick={() => {
                              setSelectedPrintLoan({
                                ...loan,
                                employee: {
                                  ...employee,
                                  nameAmharic: employee.nameAmharic || null,
                                },
                              });
                            }}
                            title="Print Official Loan Statement & Clearance Voucher"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 font-semibold text-[11px]"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Statement</span>
                          </button>

                          {/* Accordion toggle button */}
                          <button
                            onClick={() => toggleExpand(loan.id)}
                            title="Toggle Installment Schedule"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-400 text-[11px]"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Installment Schedule Accordion */}
                      {isExpanded && (
                        <tr className="bg-amber-50/30 dark:bg-amber-950/20">
                          <td colSpan={9} className="p-4 border-t border-b border-amber-100 dark:border-amber-900/40">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <div className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                  <Calendar className="w-4 h-4 text-amber-600" />
                                  <span>Monthly Repayment Schedule ({loan.installments.length} Installments)</span>
                                </div>
                                <div className="text-[11px] text-gray-500">
                                  Postponed count: <strong className="text-amber-600">{loan.postponedCount}</strong>
                                </div>
                              </div>

                              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                                <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] font-semibold">
                                    <tr>
                                      <th className="py-2 px-3">Inst #</th>
                                      <th className="py-2 px-3">Payroll Month</th>
                                      <th className="py-2 px-3 text-right">Scheduled</th>
                                      <th className="py-2 px-3 text-right">Paid</th>
                                      <th className="py-2 px-3 text-center">Status</th>
                                      <th className="py-2 px-3">Remarks / Postponement</th>
                                      <th className="py-2 px-3 text-right">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                                    {loan.installments.map((inst) => (
                                      <tr key={inst.id} className="hover:bg-gray-50/50">
                                        <td className="py-2 px-3 font-mono font-bold text-gray-700 dark:text-gray-300">
                                          #{inst.installmentNo}
                                        </td>
                                        <td className="py-2 px-3 font-medium text-gray-900 dark:text-white">
                                          {getEthiopianPayrollMonthName(inst.month)} {inst.year}
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono font-semibold text-gray-900 dark:text-white">
                                          {Number(inst.scheduledAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                          {Number(inst.paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                          {getInstallmentStatusBadge(inst.status, inst.isPostponed)}
                                        </td>
                                        <td className="py-2 px-3 text-gray-500 text-[11px]">
                                          {inst.isPostponed ? (
                                            <span className="text-amber-700 dark:text-amber-300">
                                              Postponed to {inst.postponedToMonth ? getEthiopianPayrollMonthName(inst.postponedToMonth) : ""}{" "}
                                              {inst.postponedToYear}: {inst.postponementReason || "Authorized deferral"}
                                            </span>
                                          ) : inst.paidAt ? (
                                            <span className="text-emerald-600">
                                              Deducted on payroll ({new Date(inst.paidAt).toLocaleDateString()})
                                            </span>
                                          ) : (
                                            <span className="text-gray-400">Pending payroll run</span>
                                          )}
                                        </td>
                                        <td className="py-2 px-3 text-right">
                                          {inst.status === "PENDING" && !inst.isPostponed && (
                                            <button
                                              onClick={() => setSelectedPostponeInst(inst)}
                                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950 dark:text-amber-300 transition"
                                            >
                                              Postpone
                                            </button>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Active Modals */}
      {isNewLoanOpen && (
        <NewLoanModal
          isOpen={isNewLoanOpen}
          onClose={() => setIsNewLoanOpen(false)}
          employees={[
            {
              id: employee.id,
              employeeCode: employee.employeeCode,
              firstName: employee.firstName,
              lastName: employee.lastName,
              nameAmharic: employee.nameAmharic || null,
              department: employee.department,
              basicSalary: employee.basicSalary,
              project: employee.project || null,
            },
          ]}
        />
      )}

      {selectedDossierLoan && (
        <LoanDossierModal
          loan={selectedDossierLoan}
          onClose={() => setSelectedDossierLoan(null)}
          onPostponeClick={(inst) => setSelectedPostponeInst(inst)}
          onPrintClick={(loan) => setSelectedPrintLoan(loan)}
        />
      )}

      {selectedPrintLoan && (
        <PrintLoanStatementModal
          loan={selectedPrintLoan}
          onClose={() => setSelectedPrintLoan(null)}
          companySetting={companySetting}
        />
      )}

      {selectedPostponeInst && (
        <PostponeInstallmentModal
          installment={selectedPostponeInst}
          onClose={() => setSelectedPostponeInst(null)}
        />
      )}
    </div>
  );
}
