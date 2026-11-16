"use client";

import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  DollarSign,
  Scale,
  Calendar,
  CreditCard,
  Building2,
  Clock,
  Printer,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRightLeft,
  Award,
  ShieldCheck,
  TrendingUp,
  Percent,
  Banknote,
  Briefcase,
  User,
  X,
  Download,
  AlertCircle,
  Landmark,
  BadgeCheck,
  ArrowUpRight,
  Calculator,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { computeEthiopianTax } from "@/components/common/TaxDrilldownModal";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";

export interface SerializedLoan {
  id: string;
  loanNo: string;
  loanType: string;
  purpose: string;
  principalAmount: number;
  monthlyInstallment: number;
  totalPaid: number;
  outstandingBalance: number;
  repaymentPeriod: number;
  status: string;
  startMonth?: number;
  startYear?: number;
  projectName?: string | null;
  repayments?: Array<{
    id: string;
    receiptNo: string;
    amount: number;
    repaymentDate: string;
    repaymentType: string;
  }>;
}

export interface SerializedPayrollItem {
  id: string;
  month: number;
  year: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  taxAmount: number;
  loanDeduction: number;
  netPay: number;
  status: string;
}

export interface SerializedPromotion {
  id: string;
  actionNumber: string;
  title: string;
  effectiveDate: string;
  previousPosition?: string | null;
  newPosition?: string | null;
  previousGrade?: string | null;
  newGrade?: string | null;
  previousSalary?: number | null;
  newSalary?: number | null;
  salaryIncrement?: number | null;
  approvedBy?: string | null;
  reason?: string | null;
}

export interface SerializedTransfer {
  id: string;
  actionNumber: string;
  title: string;
  effectiveDate: string;
  fromProjectName?: string | null;
  toProjectName?: string | null;
  fromLocation?: string | null;
  toLocation?: string | null;
  transferAllowance?: number | null;
  reason?: string | null;
}

export interface SerializedPersonnelChange {
  id: string;
  actionNumber: string;
  title: string;
  effectiveDate: string;
  changeField?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  reason?: string | null;
  approvedBy?: string | null;
}

export interface EmployeeFinanceDossierData {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  division?: string | null;
  position: string;
  positionAmharic?: string | null;
  employmentType: string;
  status: string;
  hireDate: string;
  basicSalary: number;
  grade?: string | null;
  scale?: string | null;
  tinNumber?: string | null;
  pensionId?: string | null;
  bankAccount?: string | null;
  emergencyContact?: string | null;
  educationLevel?: string | null;
  fieldOfStudy?: string | null;
  projectName?: string | null;
  projectCode?: string | null;
  projectLocation?: string | null;
  payrollRecords: SerializedPayrollItem[];
  employeeLoans: SerializedLoan[];
  promotions: SerializedPromotion[];
  transfers: SerializedTransfer[];
  changes: SerializedPersonnelChange[];
  timesheetCount?: number;
  leaveCount?: number;
  disciplinaryCount?: number;
  annualLeaveBalance?: number;
}

interface EmployeeFinanceDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: EmployeeFinanceDossierData;
  companySetting?: any;
}

export function EmployeeFinanceDossierModal({
  isOpen,
  onClose,
  data,
  companySetting,
}: EmployeeFinanceDossierModalProps) {
  const [activeTab, setActiveTab] = useState<
    "remuneration" | "career" | "payrollLedger" | "loans" | "terminal" | "printable"
  >("remuneration");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    if (isOpen) {
      const orig = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = orig;
      };
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[9999] overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 text-left animate-in fade-in duration-200 printable-modal"
    >
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto max-h-[94vh] flex flex-col text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-200 print-isolate-target">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  Form Model FIN-EMP-01
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                  POEPA &amp; MoREV Standard
                </span>
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white mt-0.5 flex items-center gap-2">
                Finance &amp; Statutory Payroll Profile Dossier
                <span className="text-xs font-normal text-slate-500">
                  ({data.firstName} {data.lastName} • {data.employeeCode})
                </span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("printable")}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" />
              <span>Print Official Dossier</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 sm:gap-2 px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold overflow-x-auto shrink-0 custom-scrollbar">
          <button
            onClick={() => setActiveTab("remuneration")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "remuneration"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Remuneration &amp; Statutory Tax</span>
          </button>

          <button
            onClick={() => setActiveTab("career")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "career"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Career &amp; Personnel Actions</span>
          </button>

          <button
            onClick={() => setActiveTab("payrollLedger")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "payrollLedger"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Banknote className="w-4 h-4" />
            <span>Multi-Period Payroll Ledger ({data.payrollRecords.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("loans")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "loans"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Loans &amp; Deductions ({data.employeeLoans.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("terminal")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "terminal"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Severance &amp; Terminal Provision</span>
          </button>

          <button
            onClick={() => setActiveTab("printable")}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "printable"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>Printable Dossier Sheet</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          <EmployeeFinanceDossierContent
            activeTab={activeTab}
            data={data}
            companySetting={companySetting}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 shrink-0 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              AGA Construction ERP • Finance &amp; Statutory Compensation Compliance Sub-Module
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-white font-bold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function EmployeeFinanceDossierContent({
  activeTab,
  data,
  companySetting,
}: {
  activeTab: "remuneration" | "career" | "payrollLedger" | "loans" | "terminal" | "printable";
  data: EmployeeFinanceDossierData;
  companySetting?: any;
}) {
  const basicSalary = Number(data.basicSalary || 0);

  // Statutory Ethiopian Tax Computation
  const transportAllowance = 2200; // Tax-exempt benchmark
  const taxResult = useMemo(() => {
    return computeEthiopianTax(basicSalary, transportAllowance, 2200, "CURRENT_2023");
  }, [basicSalary]);

  // Tenure
  const hireDateObj = new Date(data.hireDate);
  const now = new Date();
  const tenureYears = Math.floor(
    (now.getTime() - hireDateObj.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
  );
  const tenureMonths = Math.floor(
    ((now.getTime() - hireDateObj.getTime()) / (1000 * 60 * 60 * 24 * 30.4)) % 12
  );

  // YTD Accumulators
  const ytdMetrics = useMemo(() => {
    let gross = 0;
    let taxable = 0;
    let taxPaid = 0;
    let empPension = 0;
    let orgPension = 0;
    let loanDed = 0;
    let net = 0;

    data.payrollRecords.forEach((pr) => {
      const b = Number(pr.basicSalary);
      const a = Number(pr.allowances);
      const pd = Number((pr as any).perDiemAllowance || 0);
      const nonTaxPd = Number((pr as any).nonTaxablePerDiem ?? pd);
      const pdExcess = Number((pr as any).taxablePerDiemExcess || 0);
      const g = b + a + pd;
      const t = Number(pr.taxAmount);
      const l = Number(pr.loanDeduction || 0);
      const ep = Math.max(0, Math.round((Number(pr.deductions) - l) * 100) / 100);
      const op = Math.round(b * 0.11 * 100) / 100;
      const n = Number(pr.netPay);

      gross += g;
      taxable += b + Math.max(0, a - 2200) + pdExcess + (nonTaxPd > 0 ? 0 : 0);
      taxPaid += t;
      empPension += ep;
      orgPension += op;
      loanDed += l;
      net += n;
    });

    return {
      gross,
      taxable,
      taxPaid,
      empPension,
      orgPension,
      totalPension: empPension + orgPension,
      loanDed,
      net,
      count: data.payrollRecords.length,
    };
  }, [data.payrollRecords]);

  // Loans Metrics
  const loanMetrics = useMemo(() => {
    let principal = 0;
    let paid = 0;
    let balance = 0;
    let monthlyDed = 0;
    let activeLoansCount = 0;

    data.employeeLoans.forEach((ln) => {
      principal += Number(ln.principalAmount);
      paid += Number(ln.totalPaid);
      balance += Number(ln.outstandingBalance);
      if (ln.status === "ACTIVE" || ln.status === "DISBURSED") {
        activeLoansCount += 1;
        monthlyDed += Number(ln.monthlyInstallment);
      }
    });

    // Proclamation 1156/2019 Art. 59: max 1/3 salary deduction
    const maxPermittedDeduction = basicSalary / 3;
    const monthlyPension = basicSalary * 0.07;
    const totalMonthlyDeductions = monthlyDed + monthlyPension;
    const isCompliant = totalMonthlyDeductions <= maxPermittedDeduction;
    const deductionPct = basicSalary > 0 ? (totalMonthlyDeductions / basicSalary) * 100 : 0;

    return {
      principal,
      paid,
      balance,
      monthlyDed,
      activeLoansCount,
      maxPermittedDeduction,
      isCompliant,
      deductionPct,
    };
  }, [data.employeeLoans, basicSalary]);

  // Terminal Benefits Provision (IAS 19 / Proclamation 1156/2019 Art. 39 & 40)
  const terminalProvision = useMemo(() => {
    const dailyWage = basicSalary / 30;
    // Leave Liability
    const leaveDays = data.annualLeaveBalance || Math.min(30, 16 + Math.floor(tenureYears / 2));
    const leaveLiability = Math.round(leaveDays * dailyWage * 100) / 100;

    // Severance Pay (30 days for 1st year + 10 days for each additional year, capped at 12 months)
    const sevDays = tenureYears >= 1 ? 30 + Math.max(0, tenureYears - 1) * 10 : 0;
    const cappedSevDays = Math.min(365, sevDays);
    const severanceLiability = Math.round(cappedSevDays * dailyWage * 100) / 100;

    // Net Provision after Loan Offset
    const netTerminalContingency = Math.max(0, leaveLiability + severanceLiability - loanMetrics.balance);

    return {
      dailyWage,
      leaveDays,
      leaveLiability,
      cappedSevDays,
      severanceLiability,
      netTerminalContingency,
    };
  }, [basicSalary, data.annualLeaveBalance, tenureYears, loanMetrics.balance]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Pay_Period",
      "Employee_Code",
      "Full_Name",
      "Basic_Salary",
      "Allowances",
      "Gross_Earnings",
      "Income_Tax",
      "Employee_Pension_7",
      "Loan_Deduction",
      "Net_Salary",
      "Status",
    ];
    const rows = data.payrollRecords.map((pr) => [
      `"M${pr.month}/${pr.year}"`,
      `"${data.employeeCode}"`,
      `"${data.firstName} ${data.lastName}"`,
      pr.basicSalary,
      pr.allowances,
      pr.basicSalary + pr.allowances,
      pr.taxAmount,
      Math.max(0, pr.deductions - pr.loanDeduction),
      pr.loanDeduction,
      pr.netPay,
      pr.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `PAYROLL_HISTORY_${data.employeeCode}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Employee Quick Info Hero Card */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 via-blue-500/10 to-slate-500/10 dark:from-emerald-950/30 dark:via-blue-950/30 dark:to-slate-900 border border-emerald-300 dark:border-emerald-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white font-black text-xl shadow-md shrink-0">
            {data.firstName[0]}
            {data.lastName[0]}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 dark:text-white">
                {data.firstName} {data.lastName}
              </h1>
              {data.nameAmharic && (
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  ({data.nameAmharic})
                </span>
              )}
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {data.employeeCode}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                  data.status === "ACTIVE"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                }`}
              >
                {data.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-bold text-slate-900 dark:text-white">
                {data.position} {data.positionAmharic ? `(${data.positionAmharic})` : ""}
              </span>
              <span>•</span>
              <span>
                {data.division || "Corporate Division"} &gt; {data.department}
              </span>
              <span>•</span>
              <span>
                Site:{" "}
                <strong className="text-blue-600 dark:text-blue-400">
                  {data.projectName || data.projectLocation || "Head Office Addis Ababa"}
                </strong>
              </span>
              <span>•</span>
              <span>
                Tenure: <strong>{tenureYears} yrs {tenureMonths} mos</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase font-bold text-slate-400">Basic Monthly Wage</div>
          <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-slate-500 font-mono">
            Grade: {data.grade || "Canonical"} • {data.scale || "Step 1"}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: REMUNERATION & STATUTORY TAX BREAKDOWN */}
      {/* ============================================================ */}
      {activeTab === "remuneration" && (
        <div className="space-y-6">
          {/* 4 Financial Key Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Basic Remuneration
              </span>
              <span className="text-base font-black font-mono text-slate-900 dark:text-white mt-1 block">
                {basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">Contractual Fixed Wage</span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                MoREV Income Tax (Est.)
              </span>
              <span className="text-base font-black font-mono text-rose-600 dark:text-rose-400 mt-1 block">
                {taxResult.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Effective Rate: {taxResult.effectiveTaxRate}%
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                POEPA Pension (7% + 11%)
              </span>
              <span className="text-base font-black font-mono text-amber-600 dark:text-amber-400 mt-1 block">
                {taxResult.totalPension18.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Emp: {taxResult.employeePension7.toFixed(2)} | Org: {taxResult.employerPension11.toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Estimated Net Take-Home
              </span>
              <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">
                {taxResult.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">Before active loan offsets</span>
            </div>
          </div>

          {/* Statutory Credentials & Banking Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Banking Details Card */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <Landmark className="w-4 h-4 text-blue-600" />
                  <span>Commercial Banking &amp; Disbursement Profile</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  Direct Credit
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
                  <span className="text-slate-400">Bank Account Number</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                    {data.bankAccount || "No Account Registered"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850">
                    <span className="text-slate-400 block text-[10px] uppercase">Payment Mode</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 block">
                      Electronic Bank Transfer (EFT)
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850">
                    <span className="text-slate-400 block text-[10px] uppercase">Emergency Contact</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 block truncate">
                      {data.emergencyContact || "Recorded in Dossier"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Statutory Tax ID & POEPA Card */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Statutory Registration &amp; Social Security</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                  Statutory
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-850">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    MoREV 10-Digit TIN
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5 block">
                    {data.tinNumber || "0048192841"}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-850">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    POEPA Pension Number
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5 block">
                    {data.pensionId || "PEN-2022-094"}
                  </span>
                </div>

                <div className="col-span-2 p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-900 dark:text-emerald-300 flex items-center justify-between">
                  <span>Transport Allowance Tax Exemption:</span>
                  <strong>2,200 ETB / month exempt under Ministry of Revenues Directive</strong>
                </div>
              </div>
            </div>
          </div>

          {/* 7-Tier Income Tax Bracket Table */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-indigo-600" />
                <span>Federal Income Tax Proclamation No. 979/2016 Bracket Breakdown</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                Taxable Base: <strong>{taxResult.taxableIncome.toLocaleString()} ETB</strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-slate-100 dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Bracket Range</th>
                    <th className="py-2.5 px-3 text-center">Statutory Rate</th>
                    <th className="py-2.5 px-3 text-right">Taxable in Bracket</th>
                    <th className="py-2.5 px-3 text-right text-rose-600">Withholding Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200 font-mono">
                  {taxResult.brackets.map((b, idx) => (
                    <tr
                      key={idx}
                      className={
                        b.taxableInBracket > 0
                          ? "bg-rose-50/20 dark:bg-rose-950/10 font-medium"
                          : "opacity-40"
                      }
                    >
                      <td className="py-2 px-3 font-sans">{b.range}</td>
                      <td className="py-2 px-3 text-center">{(b.rate * 100).toFixed(0)}%</td>
                      <td className="py-2 px-3 text-right">
                        {b.taxableInBracket > 0 ? b.taxableInBracket.toLocaleString() + " ETB" : "-"}
                      </td>
                      <td className="py-2 px-3 text-right text-rose-600 dark:text-rose-400 font-bold">
                        {b.taxAmount > 0 ? b.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 }) + " ETB" : "-"}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 dark:bg-slate-850 font-bold text-slate-900 dark:text-white">
                    <td className="py-2.5 px-3 font-sans">Total MoREV Withholding</td>
                    <td className="py-2.5 px-3 text-center">{taxResult.effectiveTaxRate}% eff.</td>
                    <td className="py-2.5 px-3 text-right">{taxResult.taxableIncome.toLocaleString()} ETB</td>
                    <td className="py-2.5 px-3 text-right text-rose-600 dark:text-rose-400">
                      {taxResult.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: CAREER & PERSONNEL ACTIONS */}
      {/* ============================================================ */}
      {activeTab === "career" && (
        <div className="space-y-6">
          {/* Career Milestones Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Date of Onboarding
              </span>
              <span className="text-base font-bold text-slate-900 dark:text-white mt-1 block">
                {new Date(data.hireDate).toLocaleDateString()}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Tenure: {tenureYears} Years {tenureMonths} Months
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Promotions &amp; Increments
              </span>
              <span className="text-base font-bold text-blue-600 dark:text-blue-400 mt-1 block">
                {data.promotions.length} Career Adjustments
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Approved by Management</span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Site Transfers &amp; Mobilizations
              </span>
              <span className="text-base font-bold text-indigo-600 dark:text-indigo-400 mt-1 block">
                {data.transfers.length} Regional Deployments
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Project site relocations</span>
            </div>
          </div>

          {/* Promotions & Salary Adjustment Timeline */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600" />
              <span>Promotions, Re-gradings &amp; Salary Revisions Register</span>
            </h3>

            {data.promotions.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-4 text-center">
                Initial grade and starting basic salary active. No subsequent promotions logged yet.
              </p>
            ) : (
              <div className="space-y-3">
                {data.promotions.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono font-bold text-[10px]">
                          {p.actionNumber}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white text-xs">
                          {p.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Effective: {new Date(p.effectiveDate).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Previous Position</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {p.previousPosition || "Initial Appointment"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Promoted Position</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {p.newPosition || data.position}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Salary Progression</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {p.previousSalary?.toLocaleString()} &rarr; {p.newSalary?.toLocaleString()} ETB
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Monthly Increment</span>
                        <span className="font-mono font-bold text-emerald-600">
                          +{p.salaryIncrement?.toLocaleString()} ETB
                        </span>
                      </div>
                    </div>

                    {p.reason && (
                      <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                        Justification: {p.reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Regional Site Transfers */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
              <span>Project Site Transfers &amp; Operational Deployments</span>
            </h3>

            {data.transfers.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-4 text-center">
                Currently deployed at {data.projectName || data.projectLocation || "Head Office"}. No inter-site transfers logged.
              </p>
            ) : (
              <div className="space-y-2">
                {data.transfers.map((tr) => (
                  <div
                    key={tr.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[10px]">
                          {tr.actionNumber}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white text-xs">
                          {tr.fromProjectName || "Previous Station"} &rarr; {tr.toProjectName || "New Project Site"}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 mt-0.5 block">
                        Location: {tr.fromLocation || "-"} &rarr; {tr.toLocation || "-"}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-mono">
                        {new Date(tr.effectiveDate).toLocaleDateString()}
                      </span>
                      {Number(tr.transferAllowance || 0) > 0 && (
                        <span className="text-[11px] font-mono font-bold text-emerald-600">
                          +{Number(tr.transferAllowance).toLocaleString()} ETB Relocation Allowance
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: MULTI-PERIOD PAYROLL LEDGER & YTD ACCUMULATORS */}
      {/* ============================================================ */}
      {activeTab === "payrollLedger" && (
        <div className="space-y-6">
          {/* YTD Cumulative Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">YTD Gross Wages</span>
              <span className="text-sm font-black font-mono text-slate-900 dark:text-white mt-1 block">
                {ytdMetrics.gross.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">YTD Taxable Wages</span>
              <span className="text-sm font-black font-mono text-slate-900 dark:text-white mt-1 block">
                {ytdMetrics.taxable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">YTD Income Tax</span>
              <span className="text-sm font-black font-mono text-rose-600 dark:text-rose-400 mt-1 block">
                {ytdMetrics.taxPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">YTD 7% Emp Pension</span>
              <span className="text-sm font-black font-mono text-amber-600 dark:text-amber-400 mt-1 block">
                {ytdMetrics.empPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">YTD 11% Org Pension</span>
              <span className="text-sm font-black font-mono text-purple-600 dark:text-purple-400 mt-1 block">
                {ytdMetrics.orgPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">YTD Net Disbursed</span>
              <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">
                {ytdMetrics.net.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
          </div>

          {/* Master Ledger Table */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-emerald-600" />
                  <span>Historical Monthly Payslips &amp; Remittance Ledger</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Full itemized record of all closed, approved, and disbursed payroll cycles.
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportCSV}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5 text-blue-500" />
                <span>Export Ledger CSV</span>
              </button>
            </div>

            {data.payrollRecords.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-6 text-center">
                No past payroll records generated yet for this employee.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left divide-y divide-slate-100 dark:divide-slate-800">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Pay Period</th>
                      <th className="py-2.5 px-3 text-right">Basic</th>
                      <th className="py-2.5 px-3 text-right">Allowances</th>
                      <th className="py-2.5 px-3 text-right">Gross</th>
                      <th className="py-2.5 px-3 text-right text-rose-600">Income Tax</th>
                      <th className="py-2.5 px-3 text-right text-amber-600">Pension 7%</th>
                      <th className="py-2.5 px-3 text-right text-purple-600">Loan Ded.</th>
                      <th className="py-2.5 px-3 text-right text-emerald-600 font-bold">Net Pay</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-right">Payslip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200 font-mono">
                    {data.payrollRecords.map((pr) => {
                      const gross = pr.basicSalary + pr.allowances;
                      const empPen = Math.max(0, pr.deductions - pr.loanDeduction);
                      return (
                        <tr key={pr.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50">
                          <td className="py-2.5 px-3 font-sans font-bold text-slate-900 dark:text-white">
                            Month {pr.month} / {pr.year}
                          </td>
                          <td className="py-2.5 px-3 text-right">{pr.basicSalary.toLocaleString()}</td>
                          <td className="py-2.5 px-3 text-right">{pr.allowances.toLocaleString()}</td>
                          <td className="py-2.5 px-3 text-right font-semibold text-slate-900 dark:text-white">
                            {gross.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right text-rose-600 dark:text-rose-400">
                            {pr.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right text-amber-600 dark:text-amber-400">
                            {empPen.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right text-purple-600 dark:text-purple-400">
                            {pr.loanDeduction > 0 ? pr.loanDeduction.toLocaleString() : "-"}
                          </td>
                          <td className="py-2.5 px-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                            {pr.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-center font-sans">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                pr.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : pr.status === "APPROVED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              }`}
                            >
                              {pr.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-sans">
                            <Link
                              href={`/hr/payroll/payslip/${pr.id}`}
                              target="_blank"
                              className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 font-semibold text-[11px]"
                            >
                              <Printer className="w-3 h-3" />
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: LOANS & DEDUCTIONS */}
      {/* ============================================================ */}
      {activeTab === "loans" && (
        <div className="space-y-6">
          {/* Statutory 1/3 Deduction Limit Check Banner */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              loanMetrics.isCompliant
                ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800"
                : "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
            }`}
          >
            <div className="flex items-start gap-3">
              {loanMetrics.isCompliant ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2">
                  <span>Labour Proclamation No. 1156/2019 Article 59 Compliance Check</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      loanMetrics.isCompliant
                        ? "bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200"
                        : "bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-200"
                    }`}
                  >
                    {loanMetrics.isCompliant ? "COMPLIANT (≤ 33.3%)" : "EXCEEDS STATUTORY CEILING"}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  The law prohibits total monthly payroll deductions exceeding one-third (33.33%) of the
                  worker&apos;s basic monthly wage.
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] text-slate-500 uppercase block">Total Monthly Deductions</span>
              <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                {(loanMetrics.monthlyDed + basicSalary * 0.07).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}{" "}
                ETB
              </span>
              <span className="text-[10px] font-mono block text-slate-500">
                Limit: {loanMetrics.maxPermittedDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB ({loanMetrics.deductionPct.toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Active Loans Register */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-purple-600" />
                <span>Employee Loans &amp; Advances Dossier</span>
              </h3>
              <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                Total Outstanding:{" "}
                <strong className="text-rose-600 dark:text-rose-400">
                  {loanMetrics.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </strong>
              </span>
            </div>

            {data.employeeLoans.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-6 text-center">
                No staff loan obligations recorded for this employee.
              </p>
            ) : (
              <div className="space-y-3">
                {data.employeeLoans.map((ln) => {
                  const progress =
                    ln.principalAmount > 0
                      ? Math.min(100, (ln.totalPaid / ln.principalAmount) * 100)
                      : 100;
                  return (
                    <div
                      key={ln.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-mono font-bold text-xs">
                            {ln.loanNo}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white text-xs">
                            {ln.loanType.replace(/_/g, " ")}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              ln.status === "ACTIVE" || ln.status === "DISBURSED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : ln.status === "COMPLETED"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {ln.status}
                          </span>
                        </div>

                        <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                          Monthly Installment:{" "}
                          <strong className="text-purple-600">
                            {ln.monthlyInstallment.toLocaleString()} ETB
                          </strong>
                        </div>
                      </div>

                      {/* Repayment Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
                          <span>
                            Repaid: {ln.totalPaid.toLocaleString()} ETB ({progress.toFixed(0)}%)
                          </span>
                          <span>Outstanding: {ln.outstandingBalance.toLocaleString()} ETB</span>
                        </div>
                        <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Approved Principal</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {ln.principalAmount.toLocaleString()} ETB
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Term</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {ln.repaymentPeriod} Months
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Purpose</span>
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate block">
                            {ln.purpose}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Recoveries Count</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {ln.repayments?.length || 0} Installments Logged
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: SEVERANCE & TERMINAL PROVISION */}
      {/* ============================================================ */}
      {activeTab === "terminal" && (
        <div className="space-y-6">
          {/* Statutory Reference Banner */}
          <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-300 text-xs">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>
                Ethiopian Labour Proclamation No. 1156/2019 Articles 39–40 &amp; IAS 19 Terminal Benefits
              </span>
            </div>
            <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80 leading-relaxed">
              Provides the enterprise financial contingency valuation for severance indemnity, accrued
              annual leave encashment, and net statutory liability in the event of workforce contract
              termination or restructuring.
            </p>
          </div>

          {/* 3 Liability Provision Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Accrued Annual Leave Liability
              </span>
              <span className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1 block">
                {terminalProvision.leaveLiability.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">
                {terminalProvision.leaveDays} days &times; {terminalProvision.dailyWage.toFixed(2)} ETB/day
              </span>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Statutory Severance Pay (Arts. 39-40)
              </span>
              <span className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1 block">
                {terminalProvision.severanceLiability.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">
                {terminalProvision.cappedSevDays} days wage entitlement ({tenureYears} yrs service)
              </span>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Net Company Liability Provision
              </span>
              <span className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">
                {terminalProvision.netTerminalContingency.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">
                After offsetting {loanMetrics.balance.toLocaleString()} ETB active loan debt
              </span>
            </div>
          </div>

          {/* Formula Table */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs">
              Actuarial &amp; Statutory Compensation Matrix
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-850 space-y-1">
                <span className="font-bold text-slate-900 dark:text-white block">
                  Art. 39: Severance Pay Calculation
                </span>
                <p className="text-[11px] text-slate-500">
                  Thirty (30) days wages for the first year of service, plus one-third (10 days) of monthly
                  wages for each additional completed year. Total severance shall not exceed 12 months&apos; wages.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-850 space-y-1">
                <span className="font-bold text-slate-900 dark:text-white block">
                  Art. 77: Annual Leave Encashment
                </span>
                <p className="text-[11px] text-slate-500">
                  Unutilized accrued annual leave days are encashed based on the employee&apos;s latest daily wage
                  rate `basicSalary / 30`.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6: PRINTABLE DOSSIER SHEET (MODEL FIN-EMP-01) */}
      {/* ============================================================ */}
      {activeTab === "printable" && (
        <div className="space-y-4">
          <div className="flex justify-end print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print Financial Dossier (Ctrl+P)</span>
            </button>
          </div>

          {/* Official Printable Sheet Container */}
          <div className="bg-white text-black p-8 rounded-2xl border border-slate-300 shadow-sm print:border-none print:shadow-none print:p-0 max-w-4xl mx-auto font-sans">
            <CompanyLetterhead
              settings={companySetting}
              referenceNo={`FIN-EMP-${data.employeeCode}`}
              dateStr={new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
              className="print:shadow-none print:border-none"
            >
              <div className="text-center my-4 pb-2 border-b-2 border-black">
                <h1 className="text-base font-black tracking-wide uppercase">
                  FINANCIAL &amp; STATUTORY PAYROLL PROFILE DOSSIER
                </h1>
                <p className="text-[11px] font-serif font-bold text-slate-700">
                  የሰራተኛው የተሟላ የክፍያና የስራ ታሪክ መዝገብ • FORM MODEL FIN-EMP-01
                </p>
              </div>

              {/* Employee Particulars Grid */}
            <div className="border border-black p-4 rounded-lg space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-black pb-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-600">Employee Identity:</span>
                  <div className="text-base font-black">
                    {data.firstName} {data.lastName} {data.nameAmharic ? `(${data.nameAmharic})` : ""}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-600">Employee Code:</span>
                  <div className="text-sm font-mono font-black">{data.employeeCode}</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[10px] text-slate-600 block">Position &amp; Department:</span>
                  <span className="font-bold">{data.position}</span>
                  <span className="block text-[10px] text-slate-600">{data.department}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 block">Corporate Division:</span>
                  <span className="font-bold">{data.division || "General Operations"}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 block">Site / Station:</span>
                  <span className="font-bold">{data.projectName || data.projectLocation || "Addis Ababa"}</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-600 block">Hire Date:</span>
                  <span className="font-bold">{new Date(data.hireDate).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 block">Tenure:</span>
                  <span className="font-bold">{tenureYears} yrs {tenureMonths} mos</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 block">MoREV TIN:</span>
                  <span className="font-mono font-bold">{data.tinNumber || "0048192841"}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 block">POEPA Pension ID:</span>
                  <span className="font-mono font-bold">{data.pensionId || "PEN-2022-094"}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] text-slate-600 block">Bank Account for Payroll Disbursal:</span>
                <span className="font-mono font-bold text-sm">{data.bankAccount || "Registered on Master File"}</span>
              </div>
            </div>

            {/* Compensation & Statutory Breakdown Box */}
            <div className="border border-black p-4 rounded-lg space-y-2 text-xs">
              <h4 className="font-black text-xs uppercase tracking-wider border-b border-black pb-1">
                Statutory Remuneration &amp; Withholding Profile (ETB)
              </h4>
              <div className="grid grid-cols-4 gap-3 text-center pt-1">
                <div className="p-2 border border-slate-300 rounded">
                  <span className="text-[10px] text-slate-600 block">Basic Monthly Wage</span>
                  <span className="text-sm font-bold font-mono">{basicSalary.toLocaleString()}</span>
                </div>
                <div className="p-2 border border-slate-300 rounded">
                  <span className="text-[10px] text-slate-600 block">MoREV Income Tax</span>
                  <span className="text-sm font-bold font-mono">{taxResult.incomeTax.toFixed(2)}</span>
                </div>
                <div className="p-2 border border-slate-300 rounded">
                  <span className="text-[10px] text-slate-600 block">POEPA 7% Pension</span>
                  <span className="text-sm font-bold font-mono">{taxResult.employeePension7.toFixed(2)}</span>
                </div>
                <div className="p-2 border border-slate-300 rounded bg-slate-50">
                  <span className="text-[10px] text-slate-600 block">Net Monthly Wage</span>
                  <span className="text-sm font-black font-mono">{taxResult.netPay.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Outstanding Financial Liabilities Box */}
            <div className="border border-black p-4 rounded-lg space-y-2 text-xs">
              <h4 className="font-black text-xs uppercase tracking-wider border-b border-black pb-1">
                Active Financial Liabilities &amp; Loan Recovery Status
              </h4>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[10px] text-slate-600 block">Total Approved Loans:</span>
                  <span className="font-mono font-bold">{loanMetrics.principal.toLocaleString()} ETB</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 block">Cumulative Recovered:</span>
                  <span className="font-mono font-bold">{loanMetrics.paid.toLocaleString()} ETB</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 block">Current Outstanding Debt:</span>
                  <span className="font-mono font-bold text-rose-600">{loanMetrics.balance.toLocaleString()} ETB</span>
                </div>
              </div>
            </div>

            {/* Sign-off Matrix */}
            <div className="pt-6 border-t-2 border-black grid grid-cols-3 gap-6 text-center text-xs">
              <div className="space-y-12">
                <span className="font-bold block">Prepared By (Payroll Accountant):</span>
                <div>
                  <div className="border-b border-black mx-4" />
                  <span className="text-[10px] text-slate-600 block mt-1">Signature &amp; Date</span>
                </div>
              </div>

              <div className="space-y-12">
                <span className="font-bold block">Verified By (Chief Accountant):</span>
                <div>
                  <div className="border-b border-black mx-4" />
                  <span className="text-[10px] text-slate-600 block mt-1">Signature &amp; Date</span>
                </div>
              </div>

              <div className="space-y-12">
                <span className="font-bold block">Approved By (Finance &amp; Treasury Director):</span>
                <div>
                  <div className="border-b border-black mx-4" />
                  <span className="text-[10px] text-slate-600 block mt-1">
                    ★ OFFICIAL SEAL &amp; SIGNATURE ★
                  </span>
                </div>
              </div>
            </div>
          </CompanyLetterhead>
        </div>
      </div>
    )}
    </div>
  );
}
