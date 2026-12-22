"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  generateMonthlyPayroll,
  updatePayrollRecord,
  batchUpdatePayrollStatus,
  deletePayrollRecord,
  syncApprovedTimesheetsToPayroll,
  applyBulkAdditionalPayment,
  createPerDiemClaim,
} from "./actions";
import { SearchableSelect } from "@/components/common/SearchableSelect";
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
  MapPin,
  Briefcase,
} from "lucide-react";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  getEthiopianPayrollMonthName,
} from "@/lib/ethiopianCalendar";
import {
  calculateUnifiedEthiopianPayroll,
  evaluateEthiopianPerDiem,
  PER_DIEM_CONTROL_MODES,
  PerDiemControlMode,
} from "@/lib/ethiopianPayrollTax";
import Link from "next/link";

export function GeneratePayrollModal({
  currentMonth,
  currentYear,
  locations = [],
  departments = [],
  projects = [],
}: {
  currentMonth: number;
  currentYear: number;
  locations?: string[];
  departments?: string[];
  projects?: Array<{ id: string; code: string; name: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    startTransition(async () => {
      const res = await generateMonthlyPayroll(month, year, {
        location: locationFilter,
        department: departmentFilter,
        projectId: projectFilter,
      });
      if (res.success) {
        setFeedback(res.message || "Payroll generated.");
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
        onClick={() => {
          setError(null);
          setFeedback(null);
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <Calculator className="w-4 h-4" />
        Generate / Recalculate Payroll
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Generate Ethiopian Monthly Payroll
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Run by Period, Location, Department, and Optional Project
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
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

            {feedback && (
              <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-700 dark:text-emerald-300">
                {feedback}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Payroll Month (የደመወዝ ወር) *
                  </label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search month..."
                    value={String(month)}
                    onChange={(val) => setMonth(parseInt(val, 10))}
                    options={ETHIOPIAN_PAYROLL_MONTHS.map((m) => ({
                      value: String(m.id),
                      label: m.label,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Payroll Year (የደመወዝ ዓመት) *
                  </label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search year..."
                    value={String(year)}
                    onChange={(val) => setYear(parseInt(val, 10))}
                    options={ETHIOPIAN_PAYROLL_YEARS.map((y) => ({
                      value: String(y.year),
                      label: y.label,
                    }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-100 dark:border-slate-800">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Location (Optional)
                  </label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search location..."
                    value={locationFilter}
                    onChange={(val) => setLocationFilter(val || "ALL")}
                    options={[
                      { value: "ALL", label: "All Work Locations" },
                      ...locations.map((loc) => ({ value: loc, label: loc })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Department (Optional)
                  </label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search department..."
                    value={departmentFilter}
                    onChange={(val) => setDepartmentFilter(val || "ALL")}
                    options={[
                      { value: "ALL", label: "All Departments" },
                      ...departments.map((d) => ({ value: d, label: d })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Project (Optional)
                  </label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search project..."
                    value={projectFilter}
                    onChange={(val) => setProjectFilter(val || "ALL")}
                    options={[
                      { value: "ALL", label: "All Projects (No Filter)" },
                      { value: "UNASSIGNED", label: "Head Office / No Project" },
                      ...projects.map((p) => ({
                        value: p.id,
                        label: `[${p.code}] ${p.name}`,
                      })),
                    ]}
                  />
                </div>
              </div>

              {/* Statutory Framework Information Notice */}
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-blue-600" />
                  Ethiopian Statutory Payroll Calculation Rules
                </div>
                <ul className="list-disc list-inside text-[11px] text-blue-800 dark:text-blue-300 space-y-1">
                  <li>
                    <strong>Income Tax (PAYE):</strong> Progressive Schedule &apos;A&apos; brackets applied to Taxable Gross after exemptions.
                  </li>
                  <li>
                    <strong>Statutory Exemptions:</strong> Up to 2,200 ETB transport allowance &amp; approved &gt;25 km Field Per Diem are tax-exempt.
                  </li>
                  <li>
                    <strong>POEPA Pension (Procl. 1268/2022):</strong> 7% Employee + 11% Employer on Basic Salary (auto-exempts over-60 &amp; exempt staff).
                  </li>
                </ul>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isPending ? "Calculating..." : "Run Payroll Calculation"}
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
    transportAllowance?: number;
    otherAllowances?: number;
    perDiemAllowance?: number;
    nonTaxablePerDiem?: number;
    taxablePerDiemExcess?: number;
    perDiemDays?: number;
    perDiemDailyRate?: number;
    perDiemControlMode?: string;
    taxAmount: number;
    deductions: number;
    netPay: number;
    loanDeduction?: number;
    isPensionExempt?: boolean;
    pensionExemptReason?: string | null;
    hasOtherCompanyPension?: boolean;
    employeeAge?: number | null;
    dateOfBirth?: string | null;
    employeePensionRate?: number;
    employerPensionRate?: number;
    retirementAge?: number;
    retirementDate?: string | null;
    isRetirementReached?: boolean;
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
  const initialTransport =
    record.transportAllowance !== undefined &&
    (record.transportAllowance > 0 || (record.otherAllowances ?? 0) > 0)
      ? record.transportAllowance
      : Math.min(record.allowances, 2200);
  const initialOtherAllow =
    record.otherAllowances !== undefined &&
    ((record.transportAllowance ?? 0) > 0 || record.otherAllowances > 0)
      ? record.otherAllowances
      : Math.max(0, record.allowances - initialTransport);

  const [entryMode, setEntryMode] = useState<"itemized" | "lumpSum">("itemized");
  const [transportAllowance, setTransportAllowance] = useState(initialTransport);
  const [overtimePay, setOvertimePay] = useState(0);
  const [siteRespoAllowance, setSiteRespoAllowance] = useState(initialOtherAllow);
  const [bonusOther, setBonusOther] = useState(0);
  const [lumpSumAllowance, setLumpSumAllowance] = useState(record.allowances);

  // Ethiopian Standard Non-Taxable Per Diem Controlling (ውሎ አበል)
  const [perDiemAllowance, setPerDiemAllowance] = useState(Number(record.perDiemAllowance || 0));
  const [perDiemDays, setPerDiemDays] = useState(Number(record.perDiemDays || 0));
  const [perDiemDailyRate, setPerDiemDailyRate] = useState(Number(record.perDiemDailyRate || 0));
  const [perDiemControlMode, setPerDiemControlMode] = useState<PerDiemControlMode>(
    (record.perDiemControlMode as PerDiemControlMode) || "ETHIOPIAN_FULL_EXEMPT"
  );
  const [distanceKm, setDistanceKm] = useState(35);
  const [accommodationProvided, setAccommodationProvided] = useState(false);

  // Ethiopian Pension Controlling (POEPA Proclamation No. 1268/2022 + Flexible Rates)
  const applicableRetirementAge = record.retirementAge ?? 60;
  const isOverRetirementAge =
    Boolean(record.isRetirementReached) ||
    (record.employeeAge !== null &&
      record.employeeAge !== undefined &&
      record.employeeAge >= applicableRetirementAge);

  const initialPensionMode = useMemo<
    "STANDARD" | "OVER_60" | "OTHER_COMPANY" | "MANUAL_DISABLED"
  >(() => {
    if (isOverRetirementAge || record.pensionExemptReason === "OVER_60") {
      return "OVER_60";
    }
    if (
      record.hasOtherCompanyPension ||
      record.pensionExemptReason === "OTHER_COMPANY_PENSION"
    ) {
      return "OTHER_COMPANY";
    }
    if (
      record.isPensionExempt ||
      record.pensionExemptReason === "MANUAL_DISABLED" ||
      record.pensionExemptReason === "SALARY_SHEET_EXEMPT"
    ) {
      return "MANUAL_DISABLED";
    }
    return "STANDARD";
  }, [record, isOverRetirementAge]);

  const [pensionStatusMode, setPensionStatusMode] = useState<
    "STANDARD" | "OVER_60" | "OTHER_COMPANY" | "MANUAL_DISABLED"
  >(initialPensionMode);
  const [empPensionRate, setEmpPensionRate] = useState<number>(
    isOverRetirementAge ? 0 : Number(record.employeePensionRate ?? 7)
  );
  const [orgPensionRate, setOrgPensionRate] = useState<number>(
    isOverRetirementAge ? 0 : Number(record.employerPensionRate ?? 11)
  );
  const [syncEmployeeRates, setSyncEmployeeRates] = useState<boolean>(true);

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Effective Total Regular Allowances
  const totalAllowances =
    entryMode === "itemized"
      ? Math.round((transportAllowance + overtimePay + siteRespoAllowance + bonusOther) * 100) / 100
      : lumpSumAllowance;

  const previewLoan = record.loanDeduction || 0;
  const isExemptSelected = isOverRetirementAge || pensionStatusMode !== "STANDARD";
  const selectedExemptReason = isOverRetirementAge || pensionStatusMode === "OVER_60"
    ? "OVER_60"
    : pensionStatusMode === "OTHER_COMPANY"
    ? "OTHER_COMPANY_PENSION"
    : pensionStatusMode === "MANUAL_DISABLED"
    ? "MANUAL_DISABLED"
    : null;

  const taxableOtherAllowances =
    entryMode === "itemized"
      ? Math.round((overtimePay + siteRespoAllowance + bonusOther) * 100) / 100
      : Math.max(0, lumpSumAllowance - Math.min(lumpSumAllowance, 2200));
  const effectiveTransportAllowance =
    entryMode === "itemized"
      ? Math.max(0, transportAllowance)
      : Math.min(lumpSumAllowance, 2200);

  const calc = calculateUnifiedEthiopianPayroll({
    basicSalary,
    allowances: totalAllowances,
    transportAllowance: effectiveTransportAllowance,
    otherAllowances: taxableOtherAllowances,
    perDiemAllowance,
    perDiemDays: perDiemDays || 1,
    distanceKm,
    accommodationProvided,
    perDiemControlMode,
    loanDeduction: previewLoan,
    isPensionExempt: isExemptSelected,
    pensionExemptReason: selectedExemptReason,
    hasOtherCompanyPension: pensionStatusMode === "OTHER_COMPANY",
    dateOfBirth: record.dateOfBirth,
    retirementAge: applicableRetirementAge,
    salarySheetPensionZero: pensionStatusMode === "MANUAL_DISABLED",
    employeePensionRatePercent: isExemptSelected ? 0 : empPensionRate,
    employerPensionRatePercent: isExemptSelected ? 0 : orgPensionRate,
  });

  const taxableGross = calc.taxableGross;
  const grossSalary = calc.grossEarnings;
  const previewTax = calc.incomeTax;
  const previewEmpPension = calc.employeePension7;
  const previewEmployerPension = calc.employerPension11;
  const previewNet = calc.netPay;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData();
    formData.append("basicSalary", String(basicSalary));
    formData.append("allowances", String(totalAllowances));
    formData.append("transportAllowance", String(effectiveTransportAllowance));
    formData.append("otherAllowances", String(taxableOtherAllowances));
    formData.append("perDiemAllowance", String(perDiemAllowance));
    formData.append("perDiemDays", String(perDiemDays));
    formData.append("perDiemDailyRate", String(perDiemDailyRate));
    formData.append("perDiemControlMode", perDiemControlMode);
    formData.append("distanceKm", String(distanceKm));
    formData.append("accommodationProvided", String(accommodationProvided));
    formData.append("isPensionExempt", String(isExemptSelected));
    formData.append("pensionExemptReason", selectedExemptReason || "NONE");
    formData.append("hasOtherCompanyPension", String(pensionStatusMode === "OTHER_COMPANY"));
    formData.append("salarySheetPensionZero", String(pensionStatusMode === "MANUAL_DISABLED"));
    formData.append("employeePensionRate", String(isExemptSelected ? 0 : empPensionRate));
    formData.append("employerPensionRate", String(isExemptSelected ? 0 : orgPensionRate));
    formData.append("syncEmployeeRates", String(syncEmployeeRates));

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
                          100% Non-Taxable Transport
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
                          🏗️ Professional / Site / Responsibility Allowance (ETB)
                        </span>
                        <span className="text-[10px] text-blue-600 font-bold bg-blue-50 dark:bg-blue-950 px-1.5 py-0.5 rounded">Taxable Allowance</span>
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

                {/* Dedicated Ethiopian Standard Non-Taxable Per Diem (ውሎ አበል) Section */}
                <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      Per Diem (ውሎ አበል) — Ethiopian Non-Taxable Standard
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
                      0% Income Tax &amp; Pension Exempt
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-0.5">
                        Travel Days
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={31}
                        value={perDiemDays}
                        onChange={(e) => {
                          const d = Math.max(0, parseInt(e.target.value, 10) || 0);
                          setPerDiemDays(d);
                          if (perDiemDailyRate > 0) {
                            setPerDiemAllowance(Math.round(d * perDiemDailyRate * 100) / 100);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 font-mono text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-0.5">
                        Daily Rate (ETB)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={perDiemDailyRate}
                        onChange={(e) => {
                          const r = Math.max(0, parseFloat(e.target.value) || 0);
                          setPerDiemDailyRate(r);
                          if (perDiemDays > 0) {
                            setPerDiemAllowance(Math.round(perDiemDays * r * 100) / 100);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 font-mono text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-0.5">
                        Total Per Diem (ETB)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={perDiemAllowance}
                        onChange={(e) => setPerDiemAllowance(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full px-2.5 py-1.5 font-mono font-bold text-xs border border-emerald-400 dark:border-emerald-700 rounded-lg bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-0.5">
                        Ethiopian Statutory Control Policy
                      </label>
                      <select
                        value={perDiemControlMode}
                        onChange={(e) => setPerDiemControlMode(e.target.value as PerDiemControlMode)}
                        className="w-full px-2.5 py-1.5 text-[11px] border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      >
                        {PER_DIEM_CONTROL_MODES.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-0.5">
                          Distance (km)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={distanceKm}
                          onChange={(e) => setDistanceKm(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 font-mono text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                        />
                      </div>
                      <label className="flex items-center gap-1.5 text-[11px] font-medium text-gray-700 dark:text-gray-300 pt-4 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={accommodationProvided}
                          onChange={(e) => setAccommodationProvided(e.target.checked)}
                          className="rounded border-gray-300 text-emerald-600"
                        />
                        Co. Lodging
                      </label>
                    </div>
                  </div>

                  {perDiemAllowance > 0 && (
                    <div className="text-[11px] flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/40">
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                        Non-Taxable Exempt: <strong className="font-mono">{calc.nonTaxablePerDiem.toLocaleString()} ETB</strong>
                      </span>
                      {calc.taxablePerDiemExcess > 0 && (
                        <span className="text-amber-700 dark:text-amber-400 font-semibold">
                          Taxable Excess: <strong className="font-mono">{calc.taxablePerDiemExcess.toLocaleString()} ETB</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Dedicated Ethiopian Pension Contribution Controlling (POEPA Proclamation No. 1268/2022) */}
                <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                      Flexible Pension Control (POEPA Procl. 1268/2022)
                    </span>
                    {record.employeeAge !== null && record.employeeAge !== undefined && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isOverRetirementAge
                            ? "bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200"
                            : "bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        Age: {record.employeeAge} yrs{" "}
                        {isOverRetirementAge
                          ? `• Auto-Exempt (≥${applicableRetirementAge})`
                          : `• Retire at ${applicableRetirementAge}`}
                      </span>
                    )}
                  </div>

                  {isOverRetirementAge ? (
                    <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-[11px] font-medium">
                      <strong>Automatic Retirement Age Exemption (≥ {applicableRetirementAge} yrs):</strong> This
                      employee has reached retirement age
                      {record.retirementDate
                        ? ` (${new Date(record.retirementDate).toLocaleDateString()})`
                        : ""}
                      . Employee and Company pension deductions are locked at <strong>0.00 ETB</strong> regardless of individual settings.
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          Pension Scheme Status (Employee Under {applicableRetirementAge})
                        </label>
                        <SearchableSelect
                          size="sm"
                          clearable={false}
                          allowCustom={false}
                          value={pensionStatusMode}
                          onChange={(val) =>
                            setPensionStatusMode((val || "STANDARD") as any)
                          }
                          options={[
                            {
                              value: "STANDARD",
                              label: `Enabled • Custom/Standard Rates (${empPensionRate}% Employee + ${orgPensionRate}% Company)`,
                            },
                            {
                              value: "MANUAL_DISABLED",
                              label: "Disabled for This Employee (Exempt • 0% + 0%)",
                            },
                            {
                              value: "OTHER_COMPANY",
                              label: "Pension Handled at Another Company (Exempt • 0% + 0%)",
                            },
                          ]}
                        />
                      </div>

                      {pensionStatusMode === "STANDARD" && (
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          <div>
                            <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                              Employee Contribution Rate (%)
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="30"
                              value={empPensionRate}
                              onChange={(e) =>
                                setEmpPensionRate(
                                  Math.max(0, Math.min(30, parseFloat(e.target.value) || 0))
                                )
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                              Company Contribution Rate (%)
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="30"
                              value={orgPensionRate}
                              onChange={(e) =>
                                setOrgPensionRate(
                                  Math.max(0, Math.min(30, parseFloat(e.target.value) || 0))
                                )
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                            />
                          </div>
                        </div>
                      )}

                      <label className="flex items-center gap-2 text-[11px] text-gray-600 dark:text-gray-300 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={syncEmployeeRates}
                          onChange={(e) => setSyncEmployeeRates(e.target.checked)}
                          className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                        />
                        <span>Save these pension settings to Employee Master Profile for future months</span>
                      </label>
                    </>
                  )}

                  <div className="text-[11px] p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-amber-200/60 dark:border-amber-900/40 leading-relaxed">
                    {!calc.isPensionExempt ? (
                      <span className="text-gray-700 dark:text-gray-300">
                        Active pension: <strong>{calc.employeePensionRatePercent}% Employee</strong> (
                        {calc.employeePension7.toFixed(2)} ETB) deducted from basic salary,{" "}
                        <strong>{calc.employerPensionRatePercent}% Company</strong> (
                        {calc.employerPension11.toFixed(2)} ETB) contribution.
                      </span>
                    ) : (
                      <span className="text-amber-800 dark:text-amber-300 font-medium">
                        Pension Exempt ({calc.pensionExemptReason || "EXEMPT"}): Both Employee and Company pension contributions are set to <strong>0.00 ETB</strong>.
                      </span>
                    )}
                  </div>
                </div>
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
                    <span>Tax-Exempt Earnings:</span>
                    <span className="font-mono font-bold text-emerald-600">
                      {calc.totalExemptEarnings.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Taxable Base:</span>
                    <span className="font-mono font-medium text-gray-900 dark:text-white">{taxableGross.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Income Tax (Sched. A):</span>
                    <span className="font-mono text-rose-600 font-bold">-{previewTax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Employee Pension ({calc.isPensionExempt ? 0 : calc.employeePensionRatePercent}%):</span>
                    <span className="font-mono text-amber-600 font-bold">
                      {calc.isPensionExempt ? "0.00 (Exempt)" : `-${previewEmpPension.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Company Pension ({calc.isPensionExempt ? 0 : calc.employerPensionRatePercent}%):</span>
                    <span className="font-mono text-blue-600 font-medium">
                      {calc.isPensionExempt ? "0.00 (Exempt)" : `+${previewEmployerPension.toFixed(2)}`}
                    </span>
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
    "TRANSPORT" | "OVERTIME" | "SITE_ALLOWANCE" | "BONUS" | "LUMP_SUM" | "PER_DIEM"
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
                    <option value="PER_DIEM">🌴 Per Diem Allowance (ውሎ አበል — Non-Taxable)</option>
                    <option value="SITE_ALLOWANCE">🏗️ Site Hardship / Responsibility</option>
                    <option value="TRANSPORT">🚚 Transportation Allowance</option>
                    <option value="OVERTIME">⏱️ Overtime Pay (OT)</option>
                    <option value="BONUS">🎁 Performance / Holiday Bonus</option>
                    <option value="LUMP_SUM">💰 General Additional Payment</option>
                  </select>
                  {category === "PER_DIEM" && (
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                      ✓ Ethiopian Standard: 100% Income Tax &amp; Pension Exempt (Proc. 979/2016 &amp; Reg. 410/2017)
                    </p>
                  )}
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
                  <SearchableSelect
                    size="sm"
                    allowCustom={false}
                    clearable={false}
                    value={selectedProject}
                    onChange={(val) => setSelectedProject(val || "ALL")}
                    placeholder={`All Projects (${projects.length})`}
                    searchPlaceholder="Search project code or name..."
                    options={[
                      { value: "ALL", label: `All Projects (${projects.length})` },
                      ...projects.map((p) => ({
                        value: p.name,
                        label: p.name,
                        badge: p.code,
                        badgeColor: "blue" as const,
                      })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Filter by Department
                  </label>
                  <SearchableSelect
                    size="sm"
                    allowCustom={false}
                    clearable={false}
                    value={selectedDept}
                    onChange={(val) => setSelectedDept(val || "ALL")}
                    placeholder="All Departments"
                    searchPlaceholder="Search department..."
                    options={[
                      { value: "ALL", label: "All Departments" },
                      ...departments.map((d) => ({ value: d, label: d })),
                    ]}
                  />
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

type BatchActionStage = "CHECKED" | "VERIFIED" | "APPROVED" | "PAID" | "REVERT";

const STAGE_META: Record<
  Exclude<BatchActionStage, "REVERT">,
  {
    buttonLabel: string;
    title: string;
    subtitle: string;
    badgeClass: string;
    iconBg: string;
    btnBg: string;
    confirmLabel: string;
    description: (count: number, month: number, year: number) => string;
  }
> = {
  CHECKED: {
    buttonLabel: "Mark Checked (የተመረመረ)",
    title: "HR Audit & Cross-Checking",
    subtitle: "Verify timesheets, site allowances, and tax schedules",
    badgeClass: "bg-blue-600 hover:bg-blue-700 text-white",
    iconBg: "bg-blue-50 dark:bg-blue-950 text-blue-600",
    btnBg: "bg-blue-600 hover:bg-blue-700",
    confirmLabel: "Confirm Checking (አረጋግጥ)",
    description: (count, month, year) =>
      `Confirm that ${count} payroll records for Period ${month}/${year} have been cross-checked against attendance logs, allowances, and Ethiopian tax rules.`,
  },
  VERIFIED: {
    buttonLabel: "Verify Batch (የተረጋገጠ)",
    title: "Departmental & POEPA Verification",
    subtitle: "Verify departmental totals and social security compliance",
    badgeClass: "bg-amber-600 hover:bg-amber-700 text-white",
    iconBg: "bg-amber-50 dark:bg-amber-950 text-amber-600",
    btnBg: "bg-amber-600 hover:bg-amber-700",
    confirmLabel: "Confirm Verification (አረጋግጥ)",
    description: (count, month, year) =>
      `Verify payroll totals for ${count} employees (${month}/${year}) against contracts, approved budgets, and 18% POEPA pension compliance.`,
  },
  APPROVED: {
    buttonLabel: "Approve Batch (የጸደቀ)",
    title: "Executive Management Approval",
    subtitle: "Authorize payroll sheet for Finance disbursement",
    badgeClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
    iconBg: "bg-emerald-50 dark:bg-emerald-950 text-emerald-600",
    btnBg: "bg-emerald-600 hover:bg-emerald-700",
    confirmLabel: "Confirm Approval (አጽድቅ)",
    description: (count, month, year) =>
      `Approve the payroll batch for Period ${month}/${year} covering ${count} staff members and authorize electronic bank salary disbursement.`,
  },
  PAID: {
    buttonLabel: "Disburse & Post GL (ክፍያ ፈጽም)",
    title: "Bank Disbursement & GL Journal Posting",
    subtitle: "Execute net salary disbursement and double-entry GL posting",
    badgeClass: "bg-indigo-600 hover:bg-indigo-700 text-white",
    iconBg: "bg-indigo-50 dark:bg-indigo-950 text-indigo-600",
    btnBg: "bg-indigo-600 hover:bg-indigo-700",
    confirmLabel: "Confirm Disbursement & GL Post",
    description: (count, month, year) =>
      `Finalize electronic salary transfer for ${count} employees (${month}/${year}).`,
  },
};

export function BatchWorkflowModal({
  stage,
  month,
  year,
  count,
  totalNetPay = 0,
  revertToStatus = "DRAFT",
}: {
  stage: BatchActionStage;
  month: number;
  year: number;
  count: number;
  totalNetPay?: number;
  revertToStatus?: "DRAFT" | "CHECKED" | "VERIFIED" | "APPROVED";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [postGL, setPostGL] = useState(true);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const isRevert = stage === "REVERT";
  const targetStatus = isRevert ? revertToStatus : stage;
  const meta = !isRevert ? STAGE_META[stage] : null;

  const handleConfirm = () => {
    startTransition(async () => {
      const res = await batchUpdatePayrollStatus(
        month,
        year,
        targetStatus,
        stage === "PAID" ? postGL : false
      );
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
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          isRevert
            ? "inline-flex items-center gap-1 px-2.5 py-1.5 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            : `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer ${meta!.badgeClass}`
        }
      >
        {!isRevert && (stage === "PAID" ? <CreditCard className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />)}
        <span>{isRevert ? `Revert to ${revertToStatus}` : `${meta!.buttonLabel} (${count})`}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div
                className={`p-2.5 rounded-xl ${
                  isRevert ? "bg-amber-50 dark:bg-amber-950 text-amber-600" : meta!.iconBg
                }`}
              >
                {stage === "PAID" ? <CreditCard className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {isRevert ? `Reopen Batch to ${revertToStatus}` : meta!.title}
                </h3>
                <p className="text-xs text-gray-500">
                  {isRevert
                    ? `Allows HR amendments for Period ${month}/${year}`
                    : meta!.subtitle}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              {isRevert
                ? `Revert the payroll records for Period ${month}/${year} back to ${revertToStatus} so HR can revise salaries, allowances, or deductions before re-submitting.`
                : meta!.description(count, month, year)}
            </p>

            {stage === "PAID" && (
              <div className="mt-3 space-y-3">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800 flex justify-between items-center text-xs">
                  <span>
                    Staff: <strong className="font-mono">{count}</strong>
                  </span>
                  <strong className="text-emerald-600 font-mono text-sm">
                    {totalNetPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </strong>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 text-xs text-indigo-900 dark:text-indigo-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postGL}
                    onChange={(e) => setPostGL(e.target.checked)}
                    className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-bold block">
                      Post Balanced GL Journal Voucher (JV-PR-{year}-{String(month).padStart(2, "0")})
                    </span>
                    <span className="text-[11px] opacity-80 block mt-0.5">
                      DR 5100 Gross Wages + DR 6000 Employer 11% Pension / CR 2200 MoREV &amp; POEPA + CR 1000 Cash at Bank.
                    </span>
                  </div>
                </label>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPending}
                className={`px-4 py-1.5 text-xs font-semibold rounded-lg text-white disabled:opacity-50 cursor-pointer ${
                  isRevert ? "bg-amber-600 hover:bg-amber-700" : meta!.btnBg
                }`}
              >
                {isPending
                  ? "Processing..."
                  : isRevert
                  ? `Confirm Revert to ${revertToStatus}`
                  : meta!.confirmLabel}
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
    isPensionExempt?: boolean;
    pensionExemptReason?: string | null;
    employeeAge?: number | null;
    hasOtherCompanyPension?: boolean;
  };
  month: number;
  year: number;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const basicSalary = Number(record.basicSalary) || 0;
  const allowances = Number(record.allowances) || 0;
  const gross = Number(record.grossEarnings) || Math.round((basicSalary + allowances) * 100) / 100;
  const tax = Number(record.taxAmount) || 0;

  const isPensionExempt = Boolean(
    record.isPensionExempt ||
    (record.employeeAge !== undefined && record.employeeAge !== null && record.employeeAge >= 60) ||
    record.pensionExemptReason === "OVER_60" ||
    record.hasOtherCompanyPension ||
    record.pensionExemptReason === "OTHER_COMPANY_PENSION" ||
    record.employeePension === 0
  );

  const employeePension = isPensionExempt
    ? 0
    : record.employeePension !== undefined && record.employeePension !== null
    ? Number(record.employeePension)
    : Math.round(basicSalary * 0.07 * 100) / 100;

  const employerPension = isPensionExempt
    ? 0
    : record.employerPension !== undefined && record.employerPension !== null && Number(record.employerPension) > 0
    ? Number(record.employerPension)
    : Math.round(basicSalary * 0.11 * 100) / 100;

  const totalPension = Math.round((employeePension + employerPension) * 100) / 100;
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
                      {isPensionExempt
                        ? "0.00 ETB (Exempt)"
                        : `-${employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB`}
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
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    Employer Mandatory Contributions (የአሰሪው ድርሻ)
                  </span>
                  {isPensionExempt && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                      {record.pensionExemptReason === "OVER_60"
                        ? "Exempt: Age Over 60"
                        : record.pensionExemptReason === "OTHER_COMPANY_PENSION"
                        ? "Exempt: Multiple Employers"
                        : "Exempt: Salary Sheet Status"}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center pt-1">
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 block">Employer Pension (11%)</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {isPensionExempt
                        ? "0.00 ETB (Exempt)"
                        : `${employerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB`}
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 block">Total Combined Pension (18%)</span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {isPensionExempt
                        ? "0.00 ETB (Exempt)"
                        : `${totalPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB`}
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
                  Computed in compliance with FDRE Income Tax Proclamation No. 979/2016 Schedule &apos;A&apos; and Private Organizations Employees Pension Proclamation No. 1268/2022 (Exempt for Age &gt; 60, Multi-Company, and Salary Sheet Exemption).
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

/**
 * Ethiopian Standard Per Diem Controlling Claim Registration Modal (ውሎ አበል ቁጥጥር)
 */
export function CreatePerDiemClaimModal({
  month,
  year,
  employees,
  projects,
}: {
  month: number;
  year: number;
  employees: Array<{
    id: string;
    employeeCode: string;
    name: string;
    department: string;
    position: string;
    basicSalary: number;
    projectId?: string | null;
  }>;
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || "");
  const [projectId, setProjectId] = useState("");
  const [destination, setDestination] = useState("");
  const [purpose, setPurpose] = useState("");
  const [distanceKm, setDistanceKm] = useState(120);
  const [departureDate, setDepartureDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dailyRate, setDailyRate] = useState(1200);
  const [accommodationProvided, setAccommodationProvided] = useState(false);
  const [controlMode, setControlMode] = useState<PerDiemControlMode>("ETHIOPIAN_FULL_EXEMPT");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const selectedEmp = employees.find((e) => e.id === employeeId);
  const totalDays = React.useMemo(() => {
    const d1 = new Date(departureDate);
    const d2 = new Date(returnDate);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime()) || d2 < d1) return 1;
    return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24)) + 1);
  }, [departureDate, returnDate]);

  const grossAmount = Math.round(totalDays * dailyRate * 100) / 100;
  const previewEval = evaluateEthiopianPerDiem({
    perDiemAmount: grossAmount,
    basicSalary: selectedEmp?.basicSalary || 0,
    days: totalDays,
    distanceKm,
    accommodationProvided,
    controlMode,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData();
    fd.append("employeeId", employeeId);
    fd.append("projectId", projectId || selectedEmp?.projectId || "");
    fd.append("month", String(month));
    fd.append("year", String(year));
    fd.append("destination", destination);
    fd.append("purpose", purpose);
    fd.append("distanceKm", String(distanceKm));
    fd.append("departureDate", departureDate);
    fd.append("returnDate", returnDate);
    fd.append("dailyRate", String(dailyRate));
    fd.append("accommodationProvided", String(accommodationProvided));
    fd.append("controlMode", controlMode);
    fd.append("settlementMethod", "PAYROLL");

    startTransition(async () => {
      const res = await createPerDiemClaim(fd);
      if (res.success) {
        setIsOpen(false);
        setDestination("");
        setPurpose("");
        router.refresh();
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
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        New Per Diem Claim (ውሎ አበል)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    Ethiopian Per Diem Controlling Entry (ውሎ አበል መመዝገቢያ)
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Income Tax Proc. 979/2016 Art. 12 &amp; Reg. 410/2017 Art. 8 (&gt;25 km Non-Taxable Rule)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Employee *
                  </label>
                  <SearchableSelect
                    required
                    size="sm"
                    allowCustom={false}
                    value={employeeId}
                    onChange={(val) => setEmployeeId(val)}
                    placeholder="-- Search Employee --"
                    searchPlaceholder="Search employee code, name, position..."
                    options={employees.map((emp) => ({
                      value: emp.id,
                      label: `${emp.employeeCode} • ${emp.name}`,
                      subLabel: emp.position,
                    }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Assigned Project Site
                  </label>
                  <SearchableSelect
                    size="sm"
                    allowCustom={false}
                    value={projectId}
                    onChange={(val) => setProjectId(val)}
                    placeholder="Employee Default / Head Office"
                    searchPlaceholder="Search project..."
                    options={projects.map((p) => ({
                      value: p.id,
                      label: p.name,
                      badge: p.code,
                      badgeColor: "blue" as const,
                    }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Destination / Field Location *
                  </label>
                  <input
                    required
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Ambo / Hawassa / Adama Site"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Distance from Base Duty Station (km) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="1"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Official Mission / Assignment Purpose *
                </label>
                <input
                  required
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="e.g. Site structural inspection, concrete batch supervision & BOQ verification"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Departure Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Return Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Daily Rate (ETB/Day) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    step="0.01"
                    value={dailyRate}
                    onChange={(e) => setDailyRate(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Ethiopian Standard Control Rule
                  </label>
                  <select
                    value={controlMode}
                    onChange={(e) => setControlMode(e.target.value as PerDiemControlMode)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  >
                    {PER_DIEM_CONTROL_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-gray-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accommodationProvided}
                    onChange={(e) => setAccommodationProvided(e.target.checked)}
                    className="rounded border-gray-300 text-emerald-600"
                  />
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    Accommodation / Camp Provided by Company
                  </span>
                </label>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-gray-900 dark:text-white">
                  <span>
                    Duration: <span className="font-mono">{totalDays} Days</span> ×{" "}
                    <span className="font-mono">{dailyRate.toLocaleString()} ETB</span>
                  </span>
                  <span className="font-mono text-sm text-emerald-700 dark:text-emerald-300">
                    Gross: {grossAmount.toLocaleString()} ETB
                  </span>
                </div>
                <div className="flex flex-wrap gap-4 text-[11px]">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                    Non-Taxable Exempt: {previewEval.nonTaxablePerDiem.toLocaleString()} ETB
                  </span>
                  <span className="text-amber-700 dark:text-amber-400 font-bold">
                    Taxable Excess: {previewEval.taxablePerDiemExcess.toLocaleString()} ETB
                  </span>
                </div>
                <p className="text-[11px] text-gray-600 dark:text-gray-400">
                  {previewEval.complianceNote}
                </p>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow cursor-pointer disabled:opacity-50"
                >
                  {isPending ? "Recording..." : "Submit Per Diem Claim"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
