"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  generateMonthlyPayroll,
  updatePayrollRecord,
  batchUpdatePayrollStatus,
  deletePayrollRecord,
  syncApprovedTimesheetsToPayroll,
  applyBulkAdditionalPayment,
} from "./actions";
import {
  Calculator,
  CheckCircle,
  CreditCard,
  Edit,
  AlertTriangle,
  X,
  FileSpreadsheet,
  Building2,
  Receipt,
  Scale,
  Eye,
  Trash2,
  ShieldCheck,
  FileText,
  Printer,
  ExternalLink,
  User,
  Landmark,
  Coins,
  Plus,
  Info,
  Clock,
  CheckSquare,
  Square,
  Users,
} from "lucide-react";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  getEthiopianPayrollMonthName,
} from "@/lib/ethiopianCalendar";
import Link from "next/link";

export function GeneratePayrollModal({
  currentMonth,
  currentYear,
}: {
  currentMonth: number;
  currentYear: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await generateMonthlyPayroll(month, year);
      if (res.success) {
        setIsOpen(false);
        router.push(`/hr/payroll?month=${month}&year=${year}`);
        router.refresh();
      } else {
        setError(res.message || "Failed to generate monthly payroll.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <Calculator className="w-4 h-4" />
        Generate / Recalculate Payroll
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Generate Monthly Payroll
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Statutory Ethiopian Tax & POEPA Pension Engine
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Payroll Month (የደመወዝ ወር) *
                  </label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(parseInt(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold cursor-pointer"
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
                    Payroll Year (የደመወዝ ዓመት) *
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(parseInt(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold cursor-pointer"
                  >
                    {ETHIOPIAN_PAYROLL_YEARS.map((y) => (
                      <option key={y.year} value={y.year}>
                        {y.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Statutory Framework Information Notice */}
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-blue-600" />
                  Statutory Computation Engine Rules
                </div>
                <ul className="list-disc list-inside text-[11px] text-blue-800 dark:text-blue-300 space-y-1">
                  <li>
                    <strong>Income Tax (Procl. 979/2016):</strong> Graduated 7 brackets (0% - 35%) applied to Taxable Gross.
                  </li>
                  <li>
                    <strong>Transport Exemption:</strong> Up to 2,200 ETB transport allowance is tax-exempt per MoREV Directive.
                  </li>
                  <li>
                    <strong>POEPA Pension (Procl. 1268/2022):</strong> 7% Employee deduction + 11% Employer contribution (18% Total).
                  </li>
                </ul>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Computing..." : "Run Payroll Calculation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditPayrollRecordModal({
  record,
  triggerClassName,
  triggerLabel,
}: {
  record: {
    id: string;
    employeeName: string;
    employeeCode: string;
    department: string;
    basicSalary: number;
    allowances: number;
    taxAmount: number;
    deductions: number;
    netPay: number;
    loanDeduction?: number;
    pendingTimesheet?: {
      timesheetId: string;
      timesheetNo: string;
      grossOtPay: number;
      totalOtHours: number;
    } | null;
  };
  triggerClassName?: string;
  triggerLabel?: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [basicSalary, setBasicSalary] = useState(record.basicSalary);

  // Additional Payment Itemized Breakdown States
  const [entryMode, setEntryMode] = useState<"itemized" | "lumpSum">("itemized");
  const [transportAllowance, setTransportAllowance] = useState(Math.min(record.allowances, 2200));
  const [overtimePay, setOvertimePay] = useState(0);
  const [siteRespoAllowance, setSiteRespoAllowance] = useState(Math.max(0, record.allowances - 2200));
  const [bonusOther, setBonusOther] = useState(0);
  const [lumpSumAllowance, setLumpSumAllowance] = useState(record.allowances);

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Effective Total Additional Payments
  const totalAllowances =
    entryMode === "itemized"
      ? Math.round((transportAllowance + overtimePay + siteRespoAllowance + bonusOther) * 100) / 100
      : lumpSumAllowance;

  // Ethiopian Tax & Pension statutory preview calculation
  // Transport allowance up to 2,200 ETB is statutory tax-exempt per MoUI / MoREV directives
  const taxableAllowance =
    entryMode === "itemized"
      ? Math.max(0, transportAllowance - 2200) + overtimePay + siteRespoAllowance + bonusOther
      : Math.max(0, lumpSumAllowance - 2200);

  const taxableGross = basicSalary + taxableAllowance;
  const grossSalary = basicSalary + totalAllowances;

  let previewTax = 0;
  if (taxableGross <= 600) previewTax = 0;
  else if (taxableGross <= 1650) previewTax = taxableGross * 0.10 - 60;
  else if (taxableGross <= 3200) previewTax = taxableGross * 0.15 - 142.5;
  else if (taxableGross <= 5250) previewTax = taxableGross * 0.20 - 302.5;
  else if (taxableGross <= 7800) previewTax = taxableGross * 0.25 - 565;
  else if (taxableGross <= 10900) previewTax = taxableGross * 0.30 - 955;
  else previewTax = taxableGross * 0.35 - 1500;
  previewTax = Math.max(0, Math.round(previewTax * 100) / 100);

  const previewEmpPension = Math.round(basicSalary * 0.07 * 100) / 100;
  const previewEmployerPension = Math.round(basicSalary * 0.11 * 100) / 100;
  const previewLoan = record.loanDeduction || 0;
  const previewTotalDeductions = Math.round((previewTax + previewEmpPension + previewLoan) * 100) / 100;
  const previewNet = Math.round((grossSalary - previewTotalDeductions) * 100) / 100;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData();
    formData.append("basicSalary", String(basicSalary));
    formData.append("allowances", String(totalAllowances));

    startTransition(async () => {
      const res = await updatePayrollRecord(record.id, formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          triggerClassName ||
          "p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        }
        title="Add or Edit Additional Payment & Compensation for this Employee"
      >
        {triggerLabel || <Edit className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-xl">
                  <Coins className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    Add / Edit Additional Payment: {record.employeeName}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    <span className="font-mono font-semibold">{record.employeeCode}</span> • {record.department}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Basic Salary */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Basic Monthly Salary (ETB) *
                </label>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0"
                  value={basicSalary}
                  onChange={(e) => setBasicSalary(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Mode Toggle */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                    Additional Payments & Allowances
                  </label>
                  <div className="flex bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px]">
                    <button
                      type="button"
                      onClick={() => setEntryMode("itemized")}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                        entryMode === "itemized"
                          ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs"
                          : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                      }`}
                    >
                      Itemized Breakdown
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryMode("lumpSum")}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                        entryMode === "lumpSum"
                          ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs"
                          : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                      }`}
                    >
                      Lump Sum Total
                    </button>
                  </div>
                </div>

                {entryMode === "itemized" ? (
                  <div className="space-y-3 bg-gray-50/70 dark:bg-slate-800/40 p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 text-xs">
                    {/* Transportation Allowance */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          🚚 Transportation Allowance (ETB)
                        </span>
                        <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded">
                          Tax-Free up to 2,200 ETB
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={transportAllowance}
                        onChange={(e) => setTransportAllowance(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 font-mono text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                        placeholder="2200.00"
                      />
                    </div>

                    {/* Pending Approved Site Timesheet Auto-Fill Suggestion */}
                    {record.pendingTimesheet && record.pendingTimesheet.grossOtPay > 0 && (
                      <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center justify-between text-xs text-blue-900 dark:text-blue-200">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                          <div>
                            <span className="font-bold">Approved Site Timesheet ({record.pendingTimesheet.timesheetNo}):</span>
                            <span className="block text-[10px] text-blue-700 dark:text-blue-300">
                              {record.pendingTimesheet.totalOtHours} OT Hours = {record.pendingTimesheet.grossOtPay.toLocaleString()} ETB
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOvertimePay(record.pendingTimesheet!.grossOtPay)}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-[10px] cursor-pointer shadow-xs"
                        >
                          ⚡ Auto-Fill
                        </button>
                      </div>
                    )}

                    {/* Overtime Pay */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          ⏱️ Overtime Pay (OT) (ETB)
                        </span>
                        <span className="text-[10px] text-gray-500">
                          Labour Procl. No. 1156/2019
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={overtimePay}
                        onChange={(e) => setOvertimePay(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 font-mono text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                        placeholder="0.00"
                      />
                    </div>

                    {/* Site / Hardship / Responsibility Allowance */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          🏗️ Site Hardship / Responsibility Allowance (ETB)
                        </span>
                        <span className="text-[10px] text-gray-500">Taxable</span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={siteRespoAllowance}
                        onChange={(e) => setSiteRespoAllowance(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 font-mono text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                        placeholder="0.00"
                      />
                    </div>

                    {/* Project Bonus / Other Additional Pay */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          🎁 Project Performance Bonus / Other Additional Pay (ETB)
                        </span>
                        <span className="text-[10px] text-gray-500">Taxable</span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={bonusOther}
                        onChange={(e) => setBonusOther(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 font-mono text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                        placeholder="0.00"
                      />
                    </div>

                    {/* Subtotal of itemized */}
                    <div className="pt-2 border-t border-gray-200 dark:border-slate-700 flex justify-between font-bold text-gray-900 dark:text-white">
                      <span>Total Additional Payment:</span>
                      <span className="font-mono text-blue-600">{totalAllowances.toFixed(2)} ETB</span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <input
                      type="number"
                      required
                      step="0.01"
                      min="0"
                      value={lumpSumAllowance}
                      onChange={(e) => setLumpSumAllowance(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                      placeholder="Total allowances in ETB"
                    />
                    <p className="text-[11px] text-gray-500 mt-1">
                      Direct total of all transport, site allowances, overtime, and bonuses combined.
                    </p>
                  </div>
                )}
              </div>

              {/* Dynamic Recalculation Preview */}
              <div className="p-3.5 bg-blue-50/40 dark:bg-slate-800/60 rounded-xl border border-blue-200/70 dark:border-slate-700 space-y-2 text-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-blue-100 dark:border-slate-700">
                  <span className="font-bold text-gray-800 dark:text-gray-200 text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-blue-600" />
                    Automatic Statutory Recalculation (Ethiopia)
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-gray-500">
                    Gross: {grossSalary.toFixed(2)} ETB
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-gray-600 dark:text-gray-400">
                  <div className="flex justify-between">
                    <span>Taxable Base:</span>
                    <span className="font-mono font-medium text-gray-900 dark:text-white">{taxableGross.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Income Tax (Procl. 979):</span>
                    <span className="font-mono text-rose-600 font-bold">-{previewTax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pension (7% POEPA):</span>
                    <span className="font-mono text-amber-600 font-bold">-{previewEmpPension.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Employer Pension (11%):</span>
                    <span className="font-mono text-blue-600 font-medium">+{previewEmployerPension.toFixed(2)}</span>
                  </div>
                  {previewLoan > 0 && (
                    <div className="flex justify-between col-span-2 text-purple-700 dark:text-purple-300">
                      <span>Active Loan Repayment:</span>
                      <span className="font-mono font-bold">-{previewLoan.toFixed(2)} ETB</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-blue-200/60 dark:border-slate-700 font-black text-sm">
                  <span className="text-gray-900 dark:text-white">Projected Net Take-Home Pay:</span>
                  <span className="font-mono text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    {previewNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {isPending ? "Recalculating..." : "Save & Update Salary Sheet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * 1-Click Sync Approved Site Timesheets & Overtime Button
 */
export function SyncApprovedTimesheetsButton({
  month,
  year,
  pendingCount,
  pendingOt,
}: {
  month: number;
  year: number;
  pendingCount: number;
  pendingOt: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  if (pendingCount <= 0) return null;

  const handleSync = () => {
    if (
      !confirm(
        `Synchronize ${pendingCount} approved site timesheets totaling ${pendingOt.toLocaleString()} ETB into this salary sheet?`
      )
    ) {
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const res = await syncApprovedTimesheetsToPayroll(month, year);
      setMessage(res.message);
      if (res.success) {
        router.refresh();
      }
    });
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleSync}
        disabled={isPending}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 animate-pulse"
        title="Synchronize Approved Overtime from Site Timesheets (Model TS-01)"
      >
        <Clock className="w-3.5 h-3.5" />
        {isPending ? "Syncing Overtime..." : `⚡ Sync Site Overtime (${pendingCount} • ${pendingOt.toLocaleString()} ETB)`}
      </button>
      {message && <span className="text-[11px] text-emerald-600 font-bold">{message}</span>}
    </div>
  );
}

/**
 * Bulk Additional Payment / Allowance Studio Modal
 */
export function BulkAdditionalPaymentModal({
  month,
  year,
  payrolls,
  projects = [],
  departments = [],
}: {
  month: number;
  year: number;
  payrolls: Array<{
    id: string;
    employeeName: string;
    employeeCode: string;
    department: string;
    basicSalary: number;
    allowances: number;
    projectId?: string | null;
    projectName?: string | null;
  }>;
  projects?: Array<{ id: string; name: string; code: string }>;
  departments?: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [category, setCategory] = useState<
    "TRANSPORT" | "OVERTIME" | "SITE_ALLOWANCE" | "BONUS" | "LUMP_SUM"
  >("SITE_ALLOWANCE");
  const [calcType, setCalcType] = useState<"FIXED" | "PERCENTAGE">("FIXED");
  const [amount, setAmount] = useState<number>(3500);
  const [selectedProject, setSelectedProject] = useState<string>("ALL");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Filter eligible records based on project and department
  const eligibleRecords = React.useMemo(() => {
    return payrolls.filter((p) => {
      if (
        selectedProject !== "ALL" &&
        p.projectId !== selectedProject &&
        p.projectName !== selectedProject
      ) {
        return false;
      }
      if (selectedDept !== "ALL" && p.department !== selectedDept) {
        return false;
      }
      return true;
    });
  }, [payrolls, selectedProject, selectedDept]);

  // When filters or eligible list change, initialize selection
  React.useEffect(() => {
    setSelectedIds(new Set(eligibleRecords.map((r) => r.id)));
  }, [eligibleRecords]);

  const toggleSelectAll = () => {
    if (selectedIds.size === eligibleRecords.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(eligibleRecords.map((r) => r.id)));
    }
  };

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Calculate estimated total outlay
  const estimatedCost = React.useMemo(() => {
    let sum = 0;
    for (const r of eligibleRecords) {
      if (selectedIds.has(r.id)) {
        if (calcType === "PERCENTAGE") {
          sum += (r.basicSalary * amount) / 100;
        } else {
          sum += amount;
        }
      }
    }
    return Math.round(sum * 100) / 100;
  }, [eligibleRecords, selectedIds, calcType, amount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.size === 0) {
      setError("Please select at least one employee.");
      return;
    }
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const res = await applyBulkAdditionalPayment(
        Array.from(selectedIds),
        category,
        calcType,
        amount
      );
      if (res.success) {
        setMessage(res.message);
        router.refresh();
        setTimeout(() => setIsOpen(false), 1400);
      } else {
        setError(res.message);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 transition-colors shadow-xs cursor-pointer"
        title="Apply Additional Payments across multiple employees simultaneously"
      >
        <Users className="w-3.5 h-3.5 text-blue-600" />
        Bulk Add Additional Pay
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-xl">
                  <Coins className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    Bulk Additional Payment & Allowance Studio
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Apply allowances or bonuses across multiple employees with instant statutory recalculation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="mt-3 p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Payment Type & Value Configuration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Allowance Category
                  </label>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="SITE_ALLOWANCE">🏗️ Site Hardship / Responsibility</option>
                    <option value="TRANSPORT">🚚 Transportation Allowance</option>
                    <option value="OVERTIME">⏱️ Overtime Pay (OT)</option>
                    <option value="BONUS">🎁 Performance / Holiday Bonus</option>
                    <option value="LUMP_SUM">💰 General Additional Payment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Calculation Type
                  </label>
                  <select
                    value={calcType}
                    onChange={(e: any) => setCalcType(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="FIXED">Fixed Amount (ETB)</option>
                    <option value="PERCENTAGE">Percentage of Basic Salary (%)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    {calcType === "PERCENTAGE" ? "Percentage Rate (%)" : "Fixed Additional Amount (ETB)"} *
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    placeholder={calcType === "PERCENTAGE" ? "15" : "3500.00"}
                  />
                </div>
              </div>

              {/* Target Filtering */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Filter by Project
                  </label>
                  <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="ALL">All Projects ({projects.length})</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Filter by Department
                  </label>
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="ALL">All Departments</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Employee Selection List */}
              <div className="border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                <div className="bg-gray-100 dark:bg-slate-800/80 px-3 py-2 flex items-center justify-between font-bold text-gray-700 dark:text-gray-200">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="flex items-center gap-1.5 hover:text-blue-600 cursor-pointer"
                  >
                    {selectedIds.size === eligibleRecords.length ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400" />
                    )}
                    <span>
                      Select All ({selectedIds.size}/{eligibleRecords.length} Selected)
                    </span>
                  </button>
                  <span className="font-mono text-emerald-600 text-[11px]">
                    Est. Outlay: {estimatedCost.toLocaleString()} ETB
                  </span>
                </div>

                <div className="max-h-44 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
                  {eligibleRecords.map((rec) => {
                    const isChecked = selectedIds.has(rec.id);
                    const delta =
                      calcType === "PERCENTAGE"
                        ? Math.round(((rec.basicSalary * amount) / 100) * 100) / 100
                        : amount;

                    return (
                      <div
                        key={rec.id}
                        onClick={() => toggleId(rec.id)}
                        className={`px-3 py-2 flex items-center justify-between cursor-pointer transition-colors ${
                          isChecked
                            ? "bg-blue-50/50 dark:bg-blue-950/20"
                            : "hover:bg-gray-50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}} // Handled by container
                            className="rounded text-blue-600 cursor-pointer"
                          />
                          <div>
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {rec.employeeName}
                            </span>
                            <span className="text-[10px] text-gray-500 block">
                              {rec.employeeCode} • {rec.department}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-bold text-blue-600 block">
                            +{delta.toLocaleString()} ETB
                          </span>
                          <span className="text-[10px] text-gray-400">
                            Basic: {rec.basicSalary.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center">
                <span className="text-xs text-gray-500">
                  {selectedIds.size} employees will receive this additional payment.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending || selectedIds.size === 0}
                    className="px-5 py-2 text-xs font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    {isPending ? "Applying..." : `Apply to ${selectedIds.size} Staff`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function BatchCheckModal({
  month,
  year,
  count,
}: {
  month: number;
  year: number;
  count: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleCheck = () => {
    startTransition(async () => {
      const res = await batchUpdatePayrollStatus(month, year, "CHECKED");
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <CheckCircle className="w-3.5 h-3.5" />
        Mark Checked (የተመረመረ) ({count})
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Step 2: HR Audit & Cross-Checking
                </h3>
                <p className="text-xs text-gray-500">
                  Signatory: Menbere Fikadu (Sr. HR Officer)
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              Confirm that all <strong>{count}</strong> staff records for Period{" "}
              <strong>{month}/{year}</strong> have been reviewed against project timesheets, site allowances, attendance logs, and statutory Ethiopian tax schedules.
            </p>

            <div className="mt-4 p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 text-[11px] text-blue-900 dark:text-blue-300">
              ✓ Moves batch status from <strong>DRAFT</strong> to <strong>CHECKED</strong>.
              <br />
              ✓ Enables verification review by Head of HR & Administration.
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleCheck}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
              >
                {isPending ? "Checking..." : "Confirm HR Checking (አረጋግጥ)"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function BatchVerifyModal({
  month,
  year,
  count,
}: {
  month: number;
  year: number;
  count: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleVerify = () => {
    startTransition(async () => {
      const res = await batchUpdatePayrollStatus(month, year, "VERIFIED");
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <CheckCircle className="w-3.5 h-3.5" />
        Verify Batch (የተረጋገጠ) ({count})
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Step 3: Departmental Verification & Authorization
                </h3>
                <p className="text-xs text-gray-500">
                  Signatory: Samuel Amare (Head, HR & Admin Dep.)
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              Verify that the total payroll budget for <strong>{count}</strong> staff members conforms to departmental allocations, staff employment contracts, and POEPA social security compliance.
            </p>

            <div className="mt-4 p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900 text-[11px] text-amber-900 dark:text-amber-300">
              ✓ Moves batch status from <strong>CHECKED</strong> to <strong>VERIFIED</strong>.
              <br />
              ✓ Escalates to General Manager for executive sign-off and disbursement order.
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleVerify}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
              >
                {isPending ? "Verifying..." : "Confirm Verification (አረጋግጥ)"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function BatchApproveModal({
  month,
  year,
  count,
}: {
  month: number;
  year: number;
  count: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleApprove = () => {
    startTransition(async () => {
      const res = await batchUpdatePayrollStatus(month, year, "APPROVED");
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <CheckCircle className="w-3.5 h-3.5" />
        Approve Batch (የጸደቀ) ({count})
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Step 4: Executive General Manager Approval
                </h3>
                <p className="text-xs text-gray-500">
                  Signatory: Selam H/Michael (General Manager)
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              Are you sure you want to approve the payroll batch for Period{" "}
              <strong>{month}/{year}</strong> covering <strong>{count}</strong> employees? Once approved, the payroll sheet is legally authorized for electronic bank disbursement through the Commercial Bank of Ethiopia.
            </p>

            <div className="mt-4 p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900 text-[11px] text-emerald-900 dark:text-emerald-300">
              ✓ Moves batch status to <strong>APPROVED</strong>.
              <br />
              ✓ Enables Finance Department to execute bank transfer & post balanced General Ledger journal voucher.
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                {isPending ? "Approving..." : "Confirm Executive Approval (አጽድቅ)"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function BatchDisburseModal({
  month,
  year,
  count,
  totalNetPay,
}: {
  month: number;
  year: number;
  count: number;
  totalNetPay: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [postGL, setPostGL] = useState(true);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDisburse = () => {
    startTransition(async () => {
      const res = await batchUpdatePayrollStatus(month, year, "PAID", postGL);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <CreditCard className="w-4 h-4" />
        Disburse & Post GL (ክፍያ ፈጽም)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Step 5: Electronic Bank Salary Disbursement & GL Posting
                </h3>
                <p className="text-xs text-gray-500">
                  Commercial Bank of Ethiopia (CBE) & General Ledger Integration
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-3">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800 flex justify-between items-center text-xs">
                <div>
                  <span className="text-gray-500 block">Beneficiary Staff Count:</span>
                  <strong className="text-gray-900 dark:text-white font-mono text-sm">
                    {count} Employees
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-gray-500 block">Net Bank Transfer Amount:</span>
                  <strong className="text-emerald-600 font-mono text-base">
                    {totalNetPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </strong>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900">
                <label className="flex items-start gap-2.5 text-xs text-indigo-900 dark:text-indigo-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postGL}
                    onChange={(e) => setPostGL(e.target.checked)}
                    className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-bold block">
                      Post Balanced General Ledger Journal Voucher (JV-PR-{year}-{String(month).padStart(2, "0")})
                    </span>
                    <span className="text-[11px] text-indigo-700 dark:text-indigo-300 block mt-1 leading-relaxed">
                      Creates balanced double-entry accounting transactions:
                      <br />
                      • <strong>DR 5100</strong>: Direct Construction Labor & Site Wages (Gross Pay)
                      <br />
                      • <strong>DR 6000</strong>: Admin Expenses (Employer 11% POEPA Pension)
                      <br />
                      • <strong>CR 2200</strong>: Statutory Tax & Pension Payable (MoREV + 18% POEPA)
                      <br />
                      • <strong>CR 1000</strong>: Cash at Commercial Bank of Ethiopia (Net Salaries)
                      <br />
                      <em className="text-emerald-700 dark:text-emerald-400 font-semibold font-mono">
                        Zero Imbalance Guaranteed: Total Debits == Total Credits
                      </em>
                    </span>
                  </div>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleDisburse}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
              >
                {isPending ? "Disbursing..." : "Confirm Electronic Disbursement & GL Post"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function BatchRevertModal({
  month,
  year,
  targetStatus = "DRAFT",
}: {
  month: number;
  year: number;
  targetStatus?: "DRAFT" | "CHECKED" | "VERIFIED" | "APPROVED";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleRevert = () => {
    startTransition(async () => {
      const res = await batchUpdatePayrollStatus(month, year, targetStatus);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-xs font-medium transition-colors cursor-pointer"
        title="Revert status to previous stage for revisions"
      >
        Reopen / Revert to {targetStatus}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Revert Batch Status
            </h3>
            <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
              Are you sure you want to reopen and revert the payroll records for Period {month}/{year} back to <strong>{targetStatus}</strong>? This allows HR to make further amendments to salaries, allowances, or attendance before re-submitting for approval.
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleRevert}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
              >
                {isPending ? "Reverting..." : `Confirm Revert to ${targetStatus}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewPayrollRecordModal({
  record,
  month,
  year,
}: {
  record: {
    id: string;
    employeeId?: string;
    employeeCode: string;
    employeeName: string;
    department: string;
    position: string;
    bankAccount?: string | null;
    tinNumber?: string | null;
    pensionId?: string | null;
    basicSalary: number;
    allowances: number;
    grossEarnings?: number;
    taxAmount: number;
    employeePension?: number;
    employerPension?: number;
    totalPension?: number;
    netPay: number;
    status: string;
    employmentType?: string;
    location?: string | null;
    projectName?: string | null;
  };
  month: number;
  year: number;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const basicSalary = Number(record.basicSalary) || 0;
  const allowances = Number(record.allowances) || 0;
  const gross = Number(record.grossEarnings) || Math.round((basicSalary + allowances) * 100) / 100;
  const tax = Number(record.taxAmount) || 0;
  const employeePension = Number(record.employeePension) || Math.round(basicSalary * 0.07 * 100) / 100;
  const employerPension = Number(record.employerPension) || Math.round(basicSalary * 0.11 * 100) / 100;
  const totalPension = Number(record.totalPension) || Math.round((employeePension + employerPension) * 100) / 100;
  const totalDeductions = Math.round((tax + employeePension) * 100) / 100;
  const netPay = Number(record.netPay) || Math.round((gross - totalDeductions) * 100) / 100;
  const costToCompany = Math.round((gross + employerPension) * 100) / 100;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title="View 360° Ethiopian Payslip Dossier"
      >
        <Eye className="w-3.5 h-3.5 text-blue-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Receipt className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Staff Payroll Slip & Statutory Tax Dossier
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border ${
                        record.status === "PAID"
                          ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300"
                          : record.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : record.status === "VERIFIED"
                          ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                          : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300"
                      }`}
                    >
                      {record.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    Enterprise Payroll Master • Period: {getEthiopianPayrollMonthName(month)} {year} ዓ.ም
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dossier Content */}
            <div className="space-y-4 mt-5 text-xs">
              {/* Employee Information Card */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                      {record.employeeName}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-mono block">
                      Code: {record.employeeCode} • {record.department}
                    </span>
                    <span className="text-[11px] text-gray-600 dark:text-gray-300">
                      Position: {record.position}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 block font-mono">TIN: {record.tinNumber || "N/A"}</span>
                    <span className="text-[10px] text-gray-400 block font-mono">Pension ID: {record.pensionId || "N/A"}</span>
                    <span className="text-[10px] text-gray-400 block font-mono">Bank: {record.bankAccount || "Cash at Site"}</span>
                  </div>
                </div>
              </div>

              {/* Earnings & Deductions Dual Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Gross Earnings */}
                <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/40 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 block">
                    Gross Earnings (ገቢ)
                  </span>
                  <div className="flex justify-between items-center py-1 border-b border-emerald-100/60 dark:border-emerald-900/30">
                    <span className="text-gray-600 dark:text-gray-400">Basic Salary:</span>
                    <span className="font-mono font-medium text-gray-900 dark:text-white">
                      {basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-emerald-100/60 dark:border-emerald-900/30">
                    <span className="text-gray-600 dark:text-gray-400">Allowances & Overtime:</span>
                    <span className="font-mono font-medium text-gray-900 dark:text-white">
                      {allowances.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1 font-bold text-emerald-700 dark:text-emerald-400">
                    <span>Total Gross Earnings:</span>
                    <span className="font-mono">
                      {gross.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>

                {/* Deductions */}
                <div className="p-3.5 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-100 dark:border-rose-900/40 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-400 block">
                    Statutory Deductions (ተቀናሾች)
                  </span>
                  <div className="flex justify-between items-center py-1 border-b border-rose-100/60 dark:border-rose-900/30">
                    <span className="text-gray-600 dark:text-gray-400">Income Tax (Proc. 979/2016):</span>
                    <span className="font-mono font-medium text-rose-600 dark:text-rose-400">
                      -{tax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-rose-100/60 dark:border-rose-900/30">
                    <span className="text-gray-600 dark:text-gray-400">Employee Pension (7%):</span>
                    <span className="font-mono font-medium text-rose-600 dark:text-rose-400">
                      -{employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1 font-bold text-rose-700 dark:text-rose-400">
                    <span>Total Deductions:</span>
                    <span className="font-mono">
                      -{totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>
              </div>

              {/* Net Take-Home Pay Banner */}
              <div className="p-4 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-xl border border-emerald-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <span className="text-[10px] uppercase font-black tracking-wider text-emerald-800 dark:text-emerald-400 block">
                    Net Take-Home Salary (የተጣራ ክፍያ)
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Payable via {record.bankAccount ? `Bank Account (${record.bankAccount})` : "Direct Cash Payment"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>

              {/* Employer Statutory Contributions */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Employer Mandatory Contributions (የአሰሪው ድርሻ)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center pt-1">
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 block">Employer Pension (11%)</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {employerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 block">Total Combined Pension (18%)</span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {totalPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 block">Total Cost to Company (CTC)</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {costToCompany.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>
              </div>

              {/* Statutory Compliance Footer */}
              <div className="p-2.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-100 dark:border-blue-900/40 flex items-start gap-2 text-[11px] text-gray-600 dark:text-gray-400">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    Ethiopian Statutory Legal Compliance:
                  </span>{" "}
                  Computed in compliance with FDRE Income Tax Proclamation No. 979/2016 Schedule &apos;A&apos; and Private Organizations Employees Pension Proclamation No. 715/2011 (Amended).
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-between items-center pt-4 mt-5 border-t border-gray-100 dark:border-slate-800">
              <Link
                href={`/hr/payroll/payslip/${record.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Open Official Printable Payslip
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeletePayrollRecordButton({
  recordId,
  employeeName,
  employeeCode,
  netPay,
  status,
}: {
  recordId: string;
  employeeName: string;
  employeeCode: string;
  netPay: number;
  status: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const isDisbursed = status === "PAID";

  const handleDelete = () => {
    if (isDisbursed) return;
    setError(null);
    startTransition(async () => {
      const res = await deletePayrollRecord(recordId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={isDisbursed}
        className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        title={isDisbursed ? "Cannot delete disbursed payroll record" : "Delete Payroll Record"}
      >
        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Confirm Payroll Slip Deletion
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Ref: {employeeCode}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>
                Are you sure you want to permanently delete the payroll slip for:
              </p>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Employee:</span>
                  <span className="font-bold text-gray-900 dark:text-white">{employeeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Code:</span>
                  <span className="font-mono text-gray-900 dark:text-white">{employeeCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Net Pay:</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Current Status:</span>
                  <span className="font-semibold text-blue-600">{status}</span>
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                This deletion will be permanently logged in the system audit trail. If needed, this employee&apos;s payroll can be recomputed in the next batch generation.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Confirm Deletion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
