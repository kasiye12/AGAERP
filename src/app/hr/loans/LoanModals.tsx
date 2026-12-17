"use client";

import React, { useState, useTransition } from "react";
import {
  X,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  DollarSign,
  User,
  Clock,
  ArrowRight,
  ShieldAlert,
  FileText,
  Printer,
  Ban,
  Check,
  CreditCard,
  Building,
  Scale,
  RefreshCw,
  Info,
  Landmark,
} from "lucide-react";
import { LoanType, LoanStatus, InstallmentStatus } from "@/lib/loanEnums";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  getEthiopianPayrollMonthName,
  gregorianToEthiopian,
} from "@/lib/ethiopianCalendar";
import {
  createEmployeeLoan,
  reviewEmployeeLoan,
  approveEmployeeLoan,
  rejectEmployeeLoan,
  disburseEmployeeLoan,
  postponeInstallmentAction,
  suspendLoanAction,
  resumeLoanAction,
  recordManualRepaymentAction,
} from "./actions";
import { CompanyLetterhead, LetterheadSettings } from "@/components/common/CompanyLetterhead";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { getNextAvailableCheckNumber } from "@/app/finance/payables/actions";

export const LOAN_TYPE_LABELS: Record<LoanType, { en: string; am: string }> = {
  PERSONAL_LOAN: { en: "Personal Loan", am: "የግል ብድር" },
  EMERGENCY_LOAN: { en: "Emergency Loan", am: "የአስቸኳይ ጊዜ ብድር" },
  SALARY_ADVANCE: { en: "Salary Advance", am: "የደመወዝ ቅድመ-ክፍያ" },
  MEDICAL_LOAN: { en: "Medical / Hospitalization Loan", am: "የሕክምና ድጋፍ ብድር" },
  HOUSING_LOAN: { en: "Housing / Rent Advance Loan", am: "የቤት ኪራይ ቅድመ-ክፍያ" },
  OTHER: { en: "Other Employee Loan", am: "ሌላ የሠራተኛ ብድር" },
};

// -------------------------------------------------------------
// 1. New Loan Application Modal
// -------------------------------------------------------------
export function NewLoanModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: Array<{
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    nameAmharic: string | null;
    department: string;
    basicSalary?: number | null;
    project?: { name: string } | null;
  }>;
}) {
  const ethNow = gregorianToEthiopian(new Date());
  const [employeeId, setEmployeeId] = useState(employees.length === 1 ? employees[0].id : "");
  const [loanType, setLoanType] = useState<LoanType>(LoanType.PERSONAL_LOAN);
  const [principalAmount, setPrincipalAmount] = useState<number | "">("");
  const [repaymentPeriod, setRepaymentPeriod] = useState<number>(6);
  const [startMonth, setStartMonth] = useState<number>(ethNow.month);
  const [startYear, setStartYear] = useState<number>(ethNow.year);
  const [purpose, setPurpose] = useState("");
  const [notes, setNotes] = useState("");

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === employeeId);
  const numericPrincipal = typeof principalAmount === "number" ? principalAmount : 0;
  const calculatedInstallment =
    numericPrincipal > 0 && repaymentPeriod > 0
      ? Math.round((numericPrincipal / repaymentPeriod) * 100) / 100
      : 0;

  const empBasicSalary = selectedEmp?.basicSalary ? Number(selectedEmp.basicSalary) : 0;
  const deductionRatio =
    empBasicSalary > 0 && calculatedInstallment > 0
      ? (calculatedInstallment / empBasicSalary) * 100
      : 0;
  const isHighDeduction = deductionRatio > 33.33; // Ethiopian Labour standard 1/3 statutory threshold

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!employeeId) {
      setError("Please select an employee.");
      return;
    }
    if (!principalAmount || principalAmount <= 0) {
      setError("Please enter a valid principal loan amount.");
      return;
    }
    if (!purpose.trim()) {
      setError("Please specify the purpose or justification of the loan.");
      return;
    }

    const fd = new FormData();
    fd.append("employeeId", employeeId);
    fd.append("loanType", loanType);
    fd.append("principalAmount", String(principalAmount));
    fd.append("repaymentPeriod", String(repaymentPeriod));
    fd.append("startMonth", String(startMonth));
    fd.append("startYear", String(startYear));
    fd.append("purpose", purpose);
    if (notes) fd.append("notes", notes);

    startTransition(async () => {
      const res = await createEmployeeLoan(fd);
      if (res.success) {
        setSuccess(res.message);
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setError(res.message);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                New Employee Loan Application (አዲስ የሠራተኛ ብድር ጥያቄ)
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Labour Proclamation No. 1156/2019 & Corporate Advance Standards
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Employee Selection */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Select Employee (ሠራተኛ ምረጥ) *
            </label>
            <SearchableSelect
              required
              size="sm"
              allowCustom={false}
              value={employeeId}
              onChange={(val) => setEmployeeId(val)}
              placeholder="-- Search Employee / ሠራተኛ ይምረጡ --"
              searchPlaceholder="Search employee code, name, dept..."
              options={employees.map((emp) => ({
                value: emp.id,
                label: `[${emp.employeeCode}] ${emp.nameAmharic || `${emp.firstName} ${emp.lastName}`}`,
                subLabel: `${emp.department}${emp.project ? ` (${emp.project.name})` : ""}`,
              }))}
            />
          </div>

          {/* Selected Employee Info Box */}
          {selectedEmp && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between">
              <div>
                <span className="text-gray-500 block">Department & Designation:</span>
                <span className="font-bold text-gray-800 dark:text-slate-200">
                  {selectedEmp.department} {selectedEmp.project ? `• ${selectedEmp.project.name}` : ""}
                </span>
              </div>
              {empBasicSalary > 0 && (
                <div className="text-right">
                  <span className="text-gray-500 block">Basic Monthly Salary:</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                    ETB {empBasicSalary.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Loan Type & Principal Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Loan Category (የብድር ዓይነት) *
              </label>
              <select
                value={loanType}
                onChange={(e) => setLoanType(e.target.value as LoanType)}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
              >
                {Object.entries(LOAN_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label.am} ({label.en})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Loan Amount (የተጠየቀው የብድር መጠን - ETB) *
              </label>
              <input
                type="number"
                min="100"
                step="50"
                value={principalAmount}
                onChange={(e) =>
                  setPrincipalAmount(e.target.value === "" ? "" : parseFloat(e.target.value))
                }
                placeholder="e.g. 30000"
                className="w-full px-3 py-2 text-xs font-mono font-semibold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                required
              />
            </div>
          </div>

          {/* Repayment Period & Start Period */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Repayment Period (ወራት) *
              </label>
              <select
                value={repaymentPeriod}
                onChange={(e) => setRepaymentPeriod(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10, 12, 18, 24, 36].map((m) => (
                  <option key={m} value={m}>
                    {m} Month{m > 1 ? "s" : ""} ({m} ወር)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Start Month (መጀመሪያ ወር) *
              </label>
              <select
                value={startMonth}
                onChange={(e) => setStartMonth(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
              >
                {ETHIOPIAN_PAYROLL_MONTHS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Start Year (ዓመተ ምሕረት) *
              </label>
              <select
                value={startYear}
                onChange={(e) => setStartYear(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
              >
                {ETHIOPIAN_PAYROLL_YEARS.map((y) => (
                  <option key={y.year} value={y.year}>
                    {y.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Real-Time Installment & Debt-to-Income Calculation Card */}
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200">
                  Calculated Monthly Deduction (ወርሃዊ ተቀናሽ መጠን)
                </span>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                  Equal monthly installments across {repaymentPeriod} consecutive payroll cycles.
                </p>
              </div>
              <div className="text-right">
                <span className="text-lg font-black font-mono text-blue-700 dark:text-blue-300">
                  ETB {calculatedInstallment.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span className="text-[10px] text-gray-500 block">/ Month</span>
              </div>
            </div>

            {empBasicSalary > 0 && (
              <div className="mt-3 pt-3 border-t border-blue-200/60 dark:border-blue-800/60 flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-blue-600" />
                  Deduction as % of Basic Salary:
                </span>
                <span
                  className={`font-mono font-bold ${
                    isHighDeduction ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {deductionRatio.toFixed(1)}% {isHighDeduction ? "(> 33.3% Statutory threshold)" : "(Compliant)"}
                </span>
              </div>
            )}

            {isHighDeduction && (
              <div className="mt-2 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  Notice: Under Ethiopian Labour Proclamation No. 1156/2019 Art. 59, deductions exceeding 1/3 of wages require exceptional HR approval or an extended repayment period.
                </span>
              </div>
            )}
          </div>

          {/* Purpose & Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Purpose / Reason for Loan (የብድሩ ዓላማ / ምክንያት) *
            </label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Annual house rent advance payment guarantee, Medical surgery support, Family emergency..."
              className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Guarantor / Additional Notes (ዋስ / ተጨማሪ ማስታወሻ)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Co-guaranteed by Senior Project Engineer; Loan approved by Site Project Manager."
              className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg border border-gray-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isPending ? "Submitting Application..." : "Submit Loan Request (ጥያቄውን መዝግብ)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. Postpone & Carry Forward Installment Modal (CRITICAL)
// -------------------------------------------------------------
export function PostponeInstallmentModal({
  installment,
  onClose,
}: {
  installment: any;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [authorizedBy, setAuthorizedBy] = useState("HR Director / Managing Director");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!installment) return null;

  const monthName = getEthiopianPayrollMonthName(installment.month);
  const scheduledAmount = Number(installment.scheduledAmount || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please provide an official postponement reason.");
      return;
    }

    startTransition(async () => {
      const res = await postponeInstallmentAction(installment.id, reason, authorizedBy);
      if (res.success) {
        setSuccess(res.message);
        setTimeout(() => {
          onClose();
        }, 1400);
      } else {
        setError(res.message);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-900/30 rounded-xl text-amber-600 dark:text-amber-400">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Postpone & Carry Forward Installment
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                የወርሃዊ ብድር ተቀናሽ ማስተላለፊያና ማዘግያ ሰነድ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Target Installment Card */}
          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-200">
              <span>Installment #{installment.installmentNo}</span>
              <span className="font-mono text-sm text-amber-800 dark:text-amber-300">
                ETB {scheduledAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="text-xs text-gray-700 dark:text-gray-300">
              <strong>Period:</strong> {monthName} {installment.year} ዓ.ም
            </div>
            {installment.loan?.employee && (
              <div className="text-xs text-gray-700 dark:text-gray-300">
                <strong>Employee:</strong> {installment.loan.employee.nameAmharic || `${installment.loan.employee.firstName} ${installment.loan.employee.lastName}`} ({installment.loan.employee.employeeCode})
              </div>
            )}
            <div className="text-xs text-gray-500">
              <strong>Loan Ref:</strong> {installment.loan?.loanNo}
            </div>
          </div>

          {/* Statutory Carry-Forward Explanatory Banner */}
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-blue-600" />
              Statutory Carry-Forward Rule (Ethiopian Labour Procl. 1156/2019):
            </div>
            <p className="text-[11px] text-blue-800 dark:text-blue-300">
              1. <strong>No deduction</strong> will be applied in the {monthName} {installment.year} ዓ.ም payroll.
              <br />
              2. The ETB {scheduledAmount.toLocaleString()} installment is <strong>automatically carried forward</strong>, creating a new scheduled installment at the end of the loan tenure.
              <br />
              3. The true outstanding balance remains intact until actual payroll deduction occurs.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Official Postponement Reason (የማስተላለፊያው ምክንያት) *
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Approved company holiday relief, Temporary family hardship, Project mobilization grace period..."
              className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Authorizing Official / Manager (ውሳኔ ያሳለፈው ኃላፊ) *
            </label>
            <input
              type="text"
              value={authorizedBy}
              onChange={(e) => setAuthorizedBy(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg border border-gray-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {isPending ? "Postponing..." : "Confirm Postponement (አስተላልፍና ቀጥል)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. Finance Disburse Loan Modal
// -------------------------------------------------------------
export function DisburseLoanModal({
  loan,
  onClose,
}: {
  loan: any;
  onClose: () => void;
}) {
  const [paymentMethod, setPaymentMethod] = useState<"BANK_TRANSFER" | "CHECK" | "CASH">("BANK_TRANSFER");
  const [bankName, setBankName] = useState("Commercial Bank of Ethiopia (CBE)");
  const [sourceAccount, setSourceAccount] = useState("CBE Operations A/C 1000012345678");
  const [disbursementRef, setDisbursementRef] = useState("");
  const [cashOffice, setCashOffice] = useState("Main Cashier Office / Site Float");
  const [disbursedBy, setDisbursedBy] = useState("Chief Cashier / Finance");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  React.useEffect(() => {
    if (loan && !disbursementRef) {
      setDisbursementRef(`FT-${loan.loanNo.replace(/^LN-/, "")}`);
    }
  }, [loan]);

  const handleSelectPaymentMethod = async (method: "BANK_TRANSFER" | "CHECK" | "CASH") => {
    setPaymentMethod(method);
    setError(null);
    if (method === "CHECK") {
      try {
        const nextChk = await getNextAvailableCheckNumber();
        if (nextChk.success && nextChk.checkNumber) {
          setDisbursementRef(nextChk.checkNumber);
          if (nextChk.bankAccount?.bankName) {
            setBankName(nextChk.bankAccount.bankName);
            setSourceAccount(
              `${nextChk.bankAccount.bankName} - ${nextChk.bankAccount.accountNumber || "Cheque A/C"}`
            );
          }
        } else {
          setDisbursementRef(`CHK-${loan.loanNo.replace(/^LN-/, "")}`);
        }
      } catch {
        setDisbursementRef(`CHK-${loan.loanNo.replace(/^LN-/, "")}`);
      }
    } else if (method === "CASH") {
      setDisbursementRef(`CPV-${loan.loanNo.replace(/^LN-/, "")}`);
    } else if (method === "BANK_TRANSFER") {
      setDisbursementRef(`FT-${loan.loanNo.replace(/^LN-/, "")}`);
    }
  };

  if (!loan) return null;

  const principal = Number(loan.principalAmount || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disbursementRef.trim()) {
      setError(
        paymentMethod === "CHECK"
          ? "Please enter cheque leaf number."
          : paymentMethod === "CASH"
          ? "Please enter cash payment voucher number (CPV)."
          : "Please enter bank transfer reference / FT number."
      );
      return;
    }

    startTransition(async () => {
      const accountRef = paymentMethod === "CASH" ? cashOffice : `${bankName} - ${sourceAccount}`;
      const res = await disburseEmployeeLoan(
        loan.id,
        paymentMethod,
        disbursementRef.trim(),
        accountRef,
        disbursedBy
      );
      if (res.success) {
        setSuccess(res.message);
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setError(res.message);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl text-emerald-600 dark:text-emerald-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Record Finance Loan Disbursement
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                የብድር ገንዘብ ክፍያ መመዝገቢያ ሰነድ (Cheque / Cash / Bank Transfer)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800 text-xs space-y-1">
            <div className="flex justify-between font-bold">
              <span>Loan No: {loan.loanNo}</span>
              <span className="text-emerald-600 font-mono text-sm">
                ETB {principal.toLocaleString()}
              </span>
            </div>
            <div className="text-gray-600 dark:text-gray-400">
              Employee: {loan.employee?.nameAmharic || `${loan.employee?.firstName} ${loan.employee?.lastName}`} ({loan.employee?.employeeCode})
            </div>
            <div className="text-gray-500">
              Repayment: {loan.repaymentPeriod} months starting {getEthiopianPayrollMonthName(loan.startMonth)} {loan.startYear} ዓ.ም
            </div>
          </div>

          {/* 3 Selectable Ethiopian Payment Method Cards */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Select Official Payment Method *
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleSelectPaymentMethod("CHECK")}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  paymentMethod === "CHECK"
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-gray-900 dark:text-white">Cheque</span>
                  <Printer className={`w-3.5 h-3.5 ${paymentMethod === "CHECK" ? "text-amber-600" : "text-gray-400"}`} />
                </div>
                <span className="text-[9px] text-gray-500 leading-tight">CBE Crossed Leaf</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPaymentMethod("CASH")}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  paymentMethod === "CASH"
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-gray-900 dark:text-white">Cash</span>
                  <DollarSign className={`w-3.5 h-3.5 ${paymentMethod === "CASH" ? "text-emerald-600" : "text-gray-400"}`} />
                </div>
                <span className="text-[9px] text-gray-500 leading-tight">Model CPV-01</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPaymentMethod("BANK_TRANSFER")}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  paymentMethod === "BANK_TRANSFER"
                    ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/20 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-gray-900 dark:text-white">Transfer</span>
                  <Landmark className={`w-3.5 h-3.5 ${paymentMethod === "BANK_TRANSFER" ? "text-blue-600" : "text-gray-400"}`} />
                </div>
                <span className="text-[9px] text-gray-500 leading-tight">CBE / FT Advice</span>
              </button>
            </div>
          </div>

          {/* Conditional Fields based on Selected Payment Method */}
          {paymentMethod === "CHECK" && (
            <div className="space-y-3 p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Issuing Bank *
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Cheque Leaf Number *
                  </label>
                  <input
                    type="text"
                    value={disbursementRef}
                    onChange={(e) => setDisbursementRef(e.target.value)}
                    placeholder="e.g. 43800105"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    required
                  />
                </div>
              </div>
              <p className="text-[10px] text-amber-800 dark:text-amber-300">
                ✓ Auto-registers BankCheck leaf in Cheque Management for calibrated CBE pre-printed leaf printing.
              </p>
            </div>
          )}

          {paymentMethod === "CASH" && (
            <div className="space-y-3 p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Cash Office / Custodian *
                  </label>
                  <input
                    type="text"
                    value={cashOffice}
                    onChange={(e) => setCashOffice(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Cash Payment Voucher (CPV) Ref *
                  </label>
                  <input
                    type="text"
                    value={disbursementRef}
                    onChange={(e) => setDisbursementRef(e.target.value)}
                    placeholder="e.g. CPV-2026-0182"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    required
                  />
                </div>
              </div>
              <p className="text-[10px] text-emerald-800 dark:text-emerald-300">
                ✓ Credits Cash on Hand (GL 1010) and generates cash acknowledgment signature voucher.
              </p>
            </div>
          )}

          {paymentMethod === "BANK_TRANSFER" && (
            <div className="space-y-3 p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Source Bank Account *
                  </label>
                  <input
                    type="text"
                    value={sourceAccount}
                    onChange={(e) => setSourceAccount(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Bank Transfer / FT Ref *
                  </label>
                  <input
                    type="text"
                    value={disbursementRef}
                    onChange={(e) => setDisbursementRef(e.target.value)}
                    placeholder="e.g. FT2638891024"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    required
                  />
                </div>
              </div>
              <p className="text-[10px] text-blue-800 dark:text-blue-300">
                ✓ Direct electronic transfer to employee account {loan.employee?.bankAccountNo || "CBE A/C"} (Credits GL 1000).
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Disbursing Officer *
            </label>
            <input
              type="text"
              value={disbursedBy}
              onChange={(e) => setDisbursedBy(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg border border-gray-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {isPending ? "Disbursing..." : "Disburse & Activate Schedule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. Record Manual or Early Repayment Modal
// -------------------------------------------------------------
export function RecordRepaymentModal({
  isOpen,
  onClose,
  loans,
  presetLoanId,
}: {
  isOpen: boolean;
  onClose: () => void;
  loans: any[];
  presetLoanId?: string;
}) {
  const [loanId, setLoanId] = useState(presetLoanId || "");
  const [amount, setAmount] = useState<number | "">("");
  const [repaymentType, setRepaymentType] = useState("EARLY_CASH");
  const [paymentReference, setPaymentReference] = useState("");
  const [notes, setNotes] = useState("");
  const [recordedBy, setRecordedBy] = useState("Finance Cashier");

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const targetLoan = loans.find((l) => l.id === loanId);
  const outstanding = targetLoan ? Number(targetLoan.outstandingBalance || 0) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanId) {
      setError("Please select an active loan.");
      return;
    }
    if (!amount || amount <= 0) {
      setError("Please enter a valid repayment amount.");
      return;
    }

    const fd = new FormData();
    fd.append("loanId", loanId);
    fd.append("amount", String(amount));
    fd.append("repaymentType", repaymentType);
    fd.append("paymentReference", paymentReference || "CASH-RECEIPT");
    if (notes) fd.append("notes", notes);
    fd.append("recordedBy", recordedBy);

    startTransition(async () => {
      const res = await recordManualRepaymentAction(fd);
      if (res.success) {
        setSuccess(res.message);
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setError(res.message);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Record Manual / Early Loan Repayment
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                ቀጥታ ወይም ቀደምት የብድር ክፍያ ደረሰኝ መመዝገቢያ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Select Loan *
            </label>
            <SearchableSelect
              required
              size="sm"
              allowCustom={false}
              value={loanId}
              onChange={(val) => setLoanId(val)}
              placeholder="-- Search Active Loan --"
              searchPlaceholder="Search loan number or borrower name..."
              options={loans
                .filter((l) => l.status === "ACTIVE")
                .map((l) => ({
                  value: l.id,
                  label: `[${l.loanNo}] ${l.employee?.nameAmharic || `${l.employee?.firstName} ${l.employee?.lastName}`}`,
                  subLabel: `Outstanding: ETB ${Number(l.outstandingBalance).toLocaleString()}`,
                  badge: "ACTIVE",
                  badgeColor: "emerald" as const,
                }))}
            />
          </div>

          {targetLoan && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs flex justify-between items-center">
              <div>
                <span className="text-gray-500 block">Total Principal:</span>
                <span className="font-bold">ETB {Number(targetLoan.principalAmount).toLocaleString()}</span>
              </div>
              <div className="text-right">
                <span className="text-gray-500 block">Current Outstanding:</span>
                <span className="font-mono font-bold text-rose-600">
                  ETB {outstanding.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Repayment Amount (ETB) *
              </label>
              <input
                type="number"
                min="1"
                max={outstanding || undefined}
                step="50"
                value={amount}
                onChange={(e) => setAmount(e.target.value === "" ? "" : parseFloat(e.target.value))}
                placeholder="e.g. 5000"
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Payment Channel *
              </label>
              <select
                value={repaymentType}
                onChange={(e) => setRepaymentType(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
              >
                <option value="CASH">Cash Payment (Model CRV-01 Cash Receipt)</option>
                <option value="CHECK">Cheque Payment (Bank Cheque)</option>
                <option value="BANK_TRANSFER">Bank Transfer (CBE Direct Deposit / FT Slip)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Receipt / Voucher Ref
              </label>
              <input
                type="text"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="e.g. CR-00984 / CBE Slip"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                Recorded By *
              </label>
              <input
                type="text"
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
              Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Full early clearance prior to project transfer"
              className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg border border-gray-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {isPending ? "Recording..." : "Record Repayment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. Loan Dossier & Repayment Ledger Modal
// -------------------------------------------------------------
export function LoanDossierModal({
  loan,
  onClose,
  onPostponeClick,
  onPrintClick,
}: {
  loan: any;
  onClose: () => void;
  onPostponeClick: (installment: any) => void;
  onPrintClick: (loan: any) => void;
}) {
  const [activeTab, setActiveTab] = useState<"schedule" | "repayments" | "audit">("schedule");

  if (!loan) return null;

  const principal = Number(loan.principalAmount || 0);
  const paid = Number(loan.totalPaid || 0);
  const balance = Number(loan.outstandingBalance || 0);
  const pct = principal > 0 ? Math.min(100, (paid / principal) * 100) : 0;
  const installments = loan.installments || [];
  const repayments = loan.repayments || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Loan Dossier: {loan.loanNo}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    loan.status === "ACTIVE"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : loan.status === "COMPLETED"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                      : loan.status === "SUSPENDED"
                      ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {loan.status}
                </span>
                {loan.postponedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" /> {loan.postponedCount} Postponed
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {loan.employee?.nameAmharic || `${loan.employee?.firstName} ${loan.employee?.lastName}`} • {loan.employee?.employeeCode} • {loan.employee?.department}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPrintClick(loan)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 rounded-lg cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Statement
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Financial Summary Strip */}
        <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
              Principal Amount (ዋና ዕዳ)
            </span>
            <span className="text-sm font-black font-mono text-gray-900 dark:text-white">
              ETB {principal.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
              Repaid to Date (የተከፈለ)
            </span>
            <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400">
              ETB {paid.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
              Outstanding (ቀሪ ሂሳብ)
            </span>
            <span className="text-sm font-black font-mono text-rose-600 dark:text-rose-400">
              ETB {balance.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
              Installment / Period
            </span>
            <span className="text-xs font-bold text-gray-800 dark:text-slate-200">
              ETB {Number(loan.monthlyInstallment).toLocaleString()} / {loan.repaymentPeriod} mo.
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="flex justify-between text-[11px] font-semibold text-gray-500 mb-1">
            <span>Repayment Progress: {pct.toFixed(1)}%</span>
            <span>{pct === 100 ? "Fully Settled" : `Remaining: ETB ${balance.toLocaleString()}`}</span>
          </div>
          <div className="w-full h-2.5 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                pct === 100 ? "bg-blue-600" : "bg-emerald-500"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-5 flex border-b border-gray-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("schedule")}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === "schedule"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Repayment Schedule ({installments.length} Months)
          </button>
          <button
            onClick={() => setActiveTab("repayments")}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === "repayments"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Payments & Receipts ({repayments.length})
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`pb-2 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === "audit"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Workflow & Approvals Trail
          </button>
        </div>

        {/* Tab 1: Installment Schedule */}
        {activeTab === "schedule" && (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-800/50 text-gray-600 dark:text-gray-400 font-semibold">
                <tr>
                  <th className="py-2.5 px-3 text-left">Inst. #</th>
                  <th className="py-2.5 px-3 text-left">Scheduled Period (Ethiopian Calendar)</th>
                  <th className="py-2.5 px-3 text-right">Scheduled (ETB)</th>
                  <th className="py-2.5 px-3 text-right">Paid (ETB)</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                {installments.map((inst: any) => {
                  const mName = getEthiopianPayrollMonthName(inst.month);
                  return (
                    <tr
                      key={inst.id}
                      className={
                        inst.isPostponed
                          ? "bg-amber-50/40 dark:bg-amber-950/20"
                          : inst.status === "PAID"
                          ? "bg-emerald-50/20 dark:bg-emerald-950/10"
                          : ""
                      }
                    >
                      <td className="py-2 px-3 font-mono font-bold text-gray-700 dark:text-gray-300">
                        #{inst.installmentNo}
                        {inst.originalInstallmentNo && (
                          <span className="text-[10px] text-blue-600 dark:text-blue-400 block font-sans">
                            (Carried from #{inst.originalInstallmentNo})
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {mName} {inst.year} ዓ.ም
                        </span>
                        {inst.isPostponed && (
                          <div className="text-[10px] text-amber-700 dark:text-amber-400 mt-0.5">
                            Postponed to: {getEthiopianPayrollMonthName(inst.postponedToMonth || 0)} {inst.postponedToYear} ዓ.ም
                            <br />
                            <em>"{inst.postponementReason}"</em>
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-semibold">
                        {Number(inst.scheduledAmount).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {Number(inst.paidAmount).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            inst.status === "PAID"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : inst.status === "POSTPONED"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                          }`}
                        >
                          {inst.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right">
                        {inst.status === "PENDING" && loan.status === "ACTIVE" && (
                          <button
                            onClick={() => onPostponeClick(inst)}
                            className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-[10px] font-bold shadow-xs cursor-pointer inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" /> Postpone
                          </button>
                        )}
                        {inst.status === "PAID" && (
                          <span className="text-[10px] text-gray-400 font-mono">Deducted</span>
                        )}
                        {inst.status === "POSTPONED" && (
                          <span className="text-[10px] text-amber-600 font-mono">Carried Forward</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Payments & Receipts */}
        {activeTab === "repayments" && (
          <div className="mt-4 overflow-x-auto">
            {repayments.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-xs">
                No repayments recorded yet. Repayments occur automatically via monthly payroll or manual early receipt.
              </div>
            ) : (
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-800/50 text-gray-600 dark:text-gray-400 font-semibold">
                  <tr>
                    <th className="py-2 px-3 text-left">Receipt #</th>
                    <th className="py-2 px-3 text-left">Date</th>
                    <th className="py-2 px-3 text-left">Type / Channel</th>
                    <th className="py-2 px-3 text-left">Reference / JV</th>
                    <th className="py-2 px-3 text-right">Amount (ETB)</th>
                    <th className="py-2 px-3 text-left">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                  {repayments.map((rep: any) => (
                    <tr key={rep.id}>
                      <td className="py-2 px-3 font-mono font-bold text-gray-900 dark:text-white">
                        {rep.repaymentNo}
                      </td>
                      <td className="py-2 px-3 text-gray-500">
                        {new Date(rep.repaymentDate).toLocaleDateString()}
                      </td>
                      <td className="py-2 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                          {rep.repaymentType}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-mono text-gray-600 dark:text-gray-400">
                        {rep.paymentReference || "-"}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600">
                        ETB {Number(rep.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 px-3 text-gray-500">{rep.recordedBy || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 3: Workflow & Approvals */}
        {activeTab === "audit" && (
          <div className="mt-4 space-y-3">
            <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="font-bold text-gray-700 dark:text-gray-300">1. Loan Application:</span>
                <span className="text-gray-500 font-mono">
                  {new Date(loan.requestedAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Purpose: <em>{loan.purpose}</em>
              </p>
              {loan.notes && (
                <p className="text-gray-500">
                  Notes: <em>{loan.notes}</em>
                </p>
              )}
            </div>

            <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="font-bold text-gray-700 dark:text-gray-300">2. HR / Finance Review:</span>
                <span className="text-gray-500 font-mono">
                  {loan.reviewedAt ? new Date(loan.reviewedAt).toLocaleDateString() : "Pending"}
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Reviewed By: {loan.reviewedBy || "Awaiting Review"}
              </p>
            </div>

            <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="font-bold text-gray-700 dark:text-gray-300">3. Management Approval:</span>
                <span className="text-gray-500 font-mono">
                  {loan.approvedAt ? new Date(loan.approvedAt).toLocaleDateString() : "Pending"}
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Approved By: {loan.approvedBy || "Awaiting Approval"}
              </p>
              {loan.rejectionReason && (
                <p className="text-rose-600 font-medium">Rejection Reason: {loan.rejectionReason}</p>
              )}
            </div>

            <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="font-bold text-gray-700 dark:text-gray-300">4. Finance Disbursement:</span>
                <span className="text-gray-500 font-mono">
                  {loan.disbursedAt ? new Date(loan.disbursedAt).toLocaleDateString() : "Pending"}
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Mode: {loan.disbursementMode || "-"} • Ref: {loan.disbursementRef || "-"} • Disbursed By: {loan.disbursedBy || "-"}
              </p>
              {loan.disbursementAccount && (
                <p className="text-gray-500">Account: {loan.disbursementAccount}</p>
              )}
            </div>

            {loan.suspendedAt && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900 text-xs space-y-1">
                <span className="font-bold text-rose-800 dark:text-rose-200">Deduction Suspension Notice:</span>
                <p className="text-rose-700 dark:text-rose-300">
                  Suspended on {new Date(loan.suspendedAt).toLocaleDateString()} by {loan.suspendedBy}.
                  <br />
                  Reason: {loan.suspensionReason}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 6. Print Official Loan Statement Modal (CompanyLetterhead)
// -------------------------------------------------------------
export function PrintLoanStatementModal({
  loan,
  onClose,
  companySetting,
}: {
  loan: any;
  onClose: () => void;
  companySetting?: any;
}) {
  const resolvedCompany = useCompanySettings(companySetting || undefined);

  if (!loan) return null;

  const principal = Number(loan.principalAmount || 0);
  const paid = Number(loan.totalPaid || 0);
  const balance = Number(loan.outstandingBalance || 0);
  const installments = loan.installments || [];
  const emp = loan.employee || {};

  const letterheadSettings: LetterheadSettings = {
    ...resolvedCompany,
    showIsoBadges: resolvedCompany.showIsoBadges ?? true,
    showAmharicHeader: resolvedCompany.showAmharicHeader ?? true,
    showFooterSwoosh: resolvedCompany.showFooterSwoosh ?? true,
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto printable-modal">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-gray-200 max-h-[92vh] overflow-y-auto print:max-h-none print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print-isolate-target">
        {/* Top Controls - Hidden on Print */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-gray-900">
              Print Official Employee Loan Statement (የብድር መግለጫ ሰነድ)
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> Print Document (አትም)
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Letterhead Document */}
        <div className="mt-4 print:mt-0">
          <CompanyLetterhead
            referenceNo={`OF/AGA/HR-LN/${loan.startYear}/${loan.loanNo}`}
            dateStr={`${new Date().toLocaleDateString()}`}
            settings={letterheadSettings}
            className="print:shadow-none print:border-none"
          >
            {/* Document Title Banner */}
            <div className="text-center mb-6">
              <h2 className="text-lg font-black tracking-wider text-gray-900 uppercase border-y-2 border-blue-900 py-1.5 inline-block px-8">
                EMPLOYEE LOAN STATEMENT & REPAYMENT LEDGER
                <br />
                <span className="text-sm font-bold">የሠራተኛ የብድር ሂሳብና የመክፈያ ሰሌዳ መግለጫ</span>
              </h2>
              <p className="text-[11px] text-blue-900 font-bold mt-1">
                IN COMPLIANCE WITH ETHIOPIAN LABOUR PROCLAMATION NO. 1156/2019 ART. 59 & ENTERPRISE ADVANCE REGULATIONS
              </p>
            </div>

            {/* Employee & Loan Information Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs mb-5 font-sans">
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Employee Name (የሠራተኛው ስም)</span>
                <span className="font-bold text-gray-900 text-sm">{emp.nameAmharic || `${emp.firstName} ${emp.lastName}`}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Employee Code / መለያ ቁጥር</span>
                <span className="font-mono font-bold text-gray-800">{emp.employeeCode}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Department / መምሪያ</span>
                <span className="font-medium text-gray-800">{emp.department}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Project / Work Location</span>
                <span className="font-medium text-gray-800">{loan.project?.name || "Head Office"}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Loan Ref No</span>
                <span className="font-mono font-bold text-blue-800">{loan.loanNo}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Loan Category</span>
                <span className="font-bold text-gray-800">{LOAN_TYPE_LABELS[loan.loanType as LoanType]?.en || loan.loanType}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Disbursement Voucher</span>
                <span className="font-mono text-gray-800">{loan.disbursementRef || "CBE Transfer"}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Loan Status</span>
                <span className="font-bold text-gray-800 uppercase">{loan.status}</span>
              </div>
            </div>

            {/* Financial Summary Box */}
            <div className="grid grid-cols-3 gap-3 p-3 rounded-lg border-2 border-gray-300 bg-blue-50/40 text-center text-xs mb-5 font-sans">
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Total Approved Principal</span>
                <span className="text-base font-black font-mono text-gray-900">
                  ETB {principal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Total Repaid via Payroll / Cash</span>
                <span className="text-base font-black font-mono text-emerald-700">
                  ETB {paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Current Outstanding Balance</span>
                <span className="text-base font-black font-mono text-rose-700">
                  ETB {balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Repayment Schedule Ledger Table */}
            <div className="border border-gray-200 rounded-lg overflow-hidden mb-6 font-sans">
              <table className="min-w-full text-xs divide-y divide-gray-200">
                <thead className="bg-gray-100 font-bold text-gray-800">
                  <tr>
                    <th className="py-2 px-3 text-left">Inst. #</th>
                    <th className="py-2 px-3 text-left">Payroll Period (Ethiopian Calendar)</th>
                    <th className="py-2 px-3 text-right">Scheduled Deduction (ETB)</th>
                    <th className="py-2 px-3 text-right">Actual Paid (ETB)</th>
                    <th className="py-2 px-3 text-center">Status</th>
                    <th className="py-2 px-3 text-left">Audit Remarks / Postponement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {installments.map((inst: any) => {
                    const mName = getEthiopianPayrollMonthName(inst.month);
                    return (
                      <tr key={inst.id} className={inst.isPostponed ? "bg-amber-50" : ""}>
                        <td className="py-1.5 px-3 font-mono font-bold">#{inst.installmentNo}</td>
                        <td className="py-1.5 px-3 font-medium">
                          {mName} {inst.year} ዓ.ም
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-medium">
                          {Number(inst.scheduledAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-medium text-emerald-700">
                          {Number(inst.paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              inst.status === "PAID"
                                ? "bg-emerald-100 text-emerald-800"
                                : inst.status === "POSTPONED"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {inst.status}
                          </span>
                        </td>
                        <td className="py-1.5 px-3 text-[11px] text-gray-600">
                          {inst.isPostponed
                            ? `Postponed to ${getEthiopianPayrollMonthName(inst.postponedToMonth || 0)} ${inst.postponedToYear} ዓ.ም (${inst.postponementReason})`
                            : inst.status === "PAID"
                            ? `Settled via Payroll`
                            : `Scheduled deduction`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 3-Way Official Sign-off Matrix */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-gray-300 font-sans text-xs">
              <div className="text-center space-y-8">
                <span className="font-bold text-gray-700 block">
                  PREPARED BY (ያዘጋጀው)
                  <br />
                  <span className="text-[10px] font-normal text-gray-500">HR / Payroll Officer</span>
                </span>
                <div className="border-b border-gray-400 w-3/4 mx-auto" />
                <span className="text-[10px] text-gray-500 block">Signature & Date</span>
              </div>

              <div className="text-center space-y-8">
                <span className="font-bold text-gray-700 block">
                  VERIFIED BY (ያረጋገጠው)
                  <br />
                  <span className="text-[10px] font-normal text-gray-500">Finance & Accounts Head</span>
                </span>
                <div className="border-b border-gray-400 w-3/4 mx-auto" />
                <span className="text-[10px] text-gray-500 block">Signature & Date</span>
              </div>

              <div className="text-center space-y-8">
                <span className="font-bold text-gray-700 block">
                  APPROVED BY (ያፀደቀው)
                  <br />
                  <span className="text-[10px] font-normal text-gray-500">General Management & Seal</span>
                </span>
                <div className="border-b border-gray-400 w-3/4 mx-auto" />
                <span className="text-[10px] text-gray-500 block">Official Seal & Signature</span>
              </div>
            </div>
          </CompanyLetterhead>
        </div>
      </div>
    </div>
  );
}
