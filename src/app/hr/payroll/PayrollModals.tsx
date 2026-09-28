"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  generateMonthlyPayroll,
  updatePayrollRecord,
  batchUpdatePayrollStatus,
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
} from "lucide-react";

const MONTH_NAMES = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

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
                    Payroll Month *
                  </label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(parseInt(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    {MONTH_NAMES.slice(1).map((m, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        {m} (Month {idx + 1})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Payroll Year *
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(parseInt(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    {[2024, 2025, 2026, 2027, 2028].map((y) => (
                      <option key={y} value={y}>
                        {y}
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
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [basicSalary, setBasicSalary] = useState(record.basicSalary);
  const [allowances, setAllowances] = useState(record.allowances);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Client preview calculation
  const previewEmpPension = Math.round(basicSalary * 0.07 * 100) / 100;
  const taxableAllowance = Math.max(0, allowances - 2200);
  const taxableGross = basicSalary + taxableAllowance;
  let previewTax = 0;
  if (taxableGross <= 600) previewTax = 0;
  else if (taxableGross <= 1650) previewTax = taxableGross * 0.10 - 60;
  else if (taxableGross <= 3200) previewTax = taxableGross * 0.15 - 142.5;
  else if (taxableGross <= 5250) previewTax = taxableGross * 0.20 - 302.5;
  else if (taxableGross <= 7800) previewTax = taxableGross * 0.25 - 565;
  else if (taxableGross <= 10900) previewTax = taxableGross * 0.30 - 955;
  else previewTax = taxableGross * 0.35 - 1500;
  previewTax = Math.max(0, Math.round(previewTax * 100) / 100);

  const previewNet = Math.round((basicSalary + allowances - previewTax - previewEmpPension) * 100) / 100;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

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
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title="Edit Salary & Allowances"
      >
        <Edit className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Edit Compensation: {record.employeeName}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {record.employeeCode} • {record.department}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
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

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Basic Monthly Salary (ETB) *
                </label>
                <input
                  type="number"
                  name="basicSalary"
                  required
                  step="0.01"
                  value={basicSalary}
                  onChange={(e) => setBasicSalary(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Allowances (Transport, Site, Overtime) (ETB)
                </label>
                <input
                  type="number"
                  name="allowances"
                  required
                  step="0.01"
                  value={allowances}
                  onChange={(e) => setAllowances(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Dynamic Recalculation Preview */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 space-y-1.5 text-xs">
                <span className="font-bold text-gray-700 dark:text-gray-300 block text-[10px] uppercase">
                  Recalculated Statutory Preview
                </span>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Income Tax (Procl. 979):</span>
                  <span className="font-mono text-rose-600 font-semibold">{previewTax.toFixed(2)} ETB</span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Pension (7% POEPA):</span>
                  <span className="font-mono text-amber-600 font-semibold">{previewEmpPension.toFixed(2)} ETB</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-gray-200 dark:border-slate-700 font-bold text-gray-900 dark:text-white">
                  <span>Projected Net Pay:</span>
                  <span className="font-mono text-emerald-600">{previewNet.toFixed(2)} ETB</span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Updating..." : "Save Record"}
                </button>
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
