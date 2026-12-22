/**
 * Ethiopian Statutory Payroll, Income Tax & Non-Taxable Per Diem Controlling Engine
 *
 * Legal Basis:
 * - Federal Income Tax Proclamation No. 979/2016 (Schedule 'A' Employment Income)
 * - Council of Ministers Income Tax Regulation No. 410/2017 Art. 8 (Exempt Subsistence & Transport)
 * - MoF / MoREV Per Diem & Subsistence Directives (> 25 km Field/Out-of-Station Assignment)
 * - Private Organizations Employees' Pension Proclamation No. 1268/2022 (POEPA 7% + 11% on Basic Salary)
 */

export type EthiopianTaxScale = "CURRENT_2023" | "PROCLAMATION_979_2016";

export type PerDiemControlMode =
  | "ETHIOPIAN_FULL_EXEMPT"
  | "STATUTORY_CAP_STAFF"
  | "STATUTORY_CAP_MANAGER"
  | "LOCAL_NON_QUALIFYING";

export const PER_DIEM_CONTROL_MODES: Array<{
  value: PerDiemControlMode;
  label: string;
  labelAm: string;
  description: string;
}> = [
  {
    value: "ETHIOPIAN_FULL_EXEMPT",
    label: "Ethiopian Standard Non-Taxable (>25 km Field Per Diem)",
    labelAm: "ከቀረጥ ነፃ የውሎ አበል (>25 ኪ.ሜ)",
    description:
      "100% Income Tax & Pension Exempt for qualifying field/out-of-station travel (>25 km) per Income Tax Reg. 410/2017.",
  },
  {
    value: "STATUTORY_CAP_STAFF",
    label: "MoF Cap Control — Regular Staff (2.5%/4% Basic or Ceiling)",
    labelAm: "መደበኛ ሠራተኛ ጣሪያ ቁጥጥር",
    description:
      "Separately lodged: min(2.5% basic, 300 ETB/day); Inclusive lodging: 4% basic/day. Excess above cap becomes taxable.",
  },
  {
    value: "STATUTORY_CAP_MANAGER",
    label: "MoF Cap Control — Management/Officer (3%/5% Basic or Ceiling)",
    labelAm: "የአመራር/ኃላፊ ጣሪያ ቁጥጥር",
    description:
      "Separately lodged: min(3% basic, 600 ETB/day); Inclusive lodging: 5% basic/day. Excess above cap becomes taxable.",
  },
  {
    value: "LOCAL_NON_QUALIFYING",
    label: "In-City / Local Duty (<= 25 km — Taxable)",
    labelAm: "የከተማ ውስጥ / <=25 ኪ.ሜ (ቀረጥ የሚከፈልበት)",
    description:
      "Distance <= 25 km from regular workplace does not qualify as tax-exempt subsistence under Ethiopian law.",
  },
];

export interface PerDiemEvaluationInput {
  perDiemAmount: number;
  basicSalary: number;
  days?: number;
  distanceKm?: number;
  accommodationProvided?: boolean;
  controlMode?: PerDiemControlMode | string;
}

export interface PerDiemEvaluationResult {
  grossPerDiem: number;
  nonTaxablePerDiem: number;
  taxablePerDiemExcess: number;
  dailyCapApplied: number | null;
  isTaxExempt: boolean;
  controlMode: PerDiemControlMode;
  complianceStatus: "EXEMPT_NON_TAXABLE" | "PARTIAL_EXCESS_TAXABLE" | "LOCAL_TAXABLE";
  complianceNote: string;
}

export function normalizePerDiemControlMode(mode?: string | null): PerDiemControlMode {
  if (
    mode === "STATUTORY_CAP_STAFF" ||
    mode === "STATUTORY_CAP_MANAGER" ||
    mode === "LOCAL_NON_QUALIFYING" ||
    mode === "ETHIOPIAN_FULL_EXEMPT"
  ) {
    return mode;
  }
  return "ETHIOPIAN_FULL_EXEMPT";
}

/**
 * Evaluate Non-Taxable vs Taxable Per Diem under Ethiopian Tax Regulations.
 */
export function evaluateEthiopianPerDiem(
  input: PerDiemEvaluationInput
): PerDiemEvaluationResult {
  const gross = Math.max(0, Math.round((Number(input.perDiemAmount) || 0) * 100) / 100);
  const basic = Math.max(0, Number(input.basicSalary) || 0);
  const days = Math.max(1, Math.round(Number(input.days) || 1));
  const distanceKm = Number(input.distanceKm ?? 30);
  const accommodationProvided = Boolean(input.accommodationProvided);
  const mode = normalizePerDiemControlMode(input.controlMode);

  if (gross <= 0) {
    return {
      grossPerDiem: 0,
      nonTaxablePerDiem: 0,
      taxablePerDiemExcess: 0,
      dailyCapApplied: null,
      isTaxExempt: true,
      controlMode: mode,
      complianceStatus: "EXEMPT_NON_TAXABLE",
      complianceNote: "No per diem claimed for this period.",
    };
  }

  // Distance Rule: <= 25 km from duty station does not qualify for tax exemption
  if (mode === "LOCAL_NON_QUALIFYING" || distanceKm <= 25) {
    return {
      grossPerDiem: gross,
      nonTaxablePerDiem: 0,
      taxablePerDiemExcess: gross,
      dailyCapApplied: 0,
      isTaxExempt: false,
      controlMode: mode === "LOCAL_NON_QUALIFYING" ? "LOCAL_NON_QUALIFYING" : mode,
      complianceStatus: "LOCAL_TAXABLE",
      complianceNote:
        distanceKm <= 25
          ? `Travel distance (${distanceKm} km) does not exceed the 25 km Ethiopian Reg. 410/2017 threshold; treated as taxable income.`
          : "Marked as in-city/local meal allowance (non-exempt under Schedule 'A').",
    };
  }

  // Standard Ethiopian Non-Taxable Field Per Diem (> 25 km)
  if (mode === "ETHIOPIAN_FULL_EXEMPT") {
    return {
      grossPerDiem: gross,
      nonTaxablePerDiem: gross,
      taxablePerDiemExcess: 0,
      dailyCapApplied: null,
      isTaxExempt: true,
      controlMode: mode,
      complianceStatus: "EXEMPT_NON_TAXABLE",
      complianceNote: `Ethiopian Standard Tax-Exempt Field Per Diem (Proc. 979/2016 & Reg. 410/2017 Art. 8 • ${distanceKm} km > 25 km). 100% excluded from Schedule 'A' Income Tax & POEPA Pension.`,
    };
  }

  // Statutory Cap Modes (MoF Subsistence Ceilings)
  const isManager = mode === "STATUTORY_CAP_MANAGER";
  const pct = isManager
    ? accommodationProvided
      ? 0.03
      : 0.05
    : accommodationProvided
    ? 0.025
    : 0.04;
  const pctDaily = basic * pct;
  const fixedDailyLimit = accommodationProvided ? (isManager ? 600 : 300) : null;
  const dailyCap =
    fixedDailyLimit !== null ? Math.min(pctDaily, fixedDailyLimit) : pctDaily;
  const totalExemptCeiling = Math.round(dailyCap * days * 100) / 100;

  const nonTaxablePerDiem = Math.min(gross, totalExemptCeiling);
  const taxablePerDiemExcess = Math.max(
    0,
    Math.round((gross - nonTaxablePerDiem) * 100) / 100
  );

  return {
    grossPerDiem: gross,
    nonTaxablePerDiem: Math.round(nonTaxablePerDiem * 100) / 100,
    taxablePerDiemExcess,
    dailyCapApplied: Math.round(dailyCap * 100) / 100,
    isTaxExempt: taxablePerDiemExcess === 0,
    controlMode: mode,
    complianceStatus:
      taxablePerDiemExcess > 0 ? "PARTIAL_EXCESS_TAXABLE" : "EXEMPT_NON_TAXABLE",
    complianceNote:
      taxablePerDiemExcess > 0
        ? `MoF ceiling applied (${dailyCap.toFixed(2)} ETB/day × ${days}d = ${totalExemptCeiling.toFixed(2)} ETB exempt; ${taxablePerDiemExcess.toFixed(2)} ETB excess taxed under Schedule 'A').`
        : `Within MoF statutory ceiling (${dailyCap.toFixed(2)} ETB/day × ${days}d = ${totalExemptCeiling.toFixed(2)} ETB max); 100% Non-Taxable.`,
  };
}

/**
 * Pure synchronous Schedule 'A' Ethiopian Employment Income Tax calculation.
 */
export function computeEthiopianIncomeTaxSync(
  taxableIncome: number,
  scale: EthiopianTaxScale = "CURRENT_2023"
): number {
  const income = Math.max(0, taxableIncome);
  if (scale === "CURRENT_2023") {
    if (income <= 2000) return 0;
    if (income <= 4000) return Math.round((income * 0.15 - 300) * 100) / 100;
    if (income <= 7000) return Math.round((income * 0.2 - 500) * 100) / 100;
    if (income <= 10000) return Math.round((income * 0.25 - 850) * 100) / 100;
    if (income <= 14000) return Math.round((income * 0.3 - 1350) * 100) / 100;
    return Math.round((income * 0.35 - 2050) * 100) / 100;
  }

  if (income <= 600) return 0;
  if (income <= 1650) return Math.round((income * 0.1 - 60) * 100) / 100;
  if (income <= 3200) return Math.round((income * 0.15 - 142.5) * 100) / 100;
  if (income <= 5250) return Math.round((income * 0.2 - 302.5) * 100) / 100;
  if (income <= 7800) return Math.round((income * 0.25 - 565) * 100) / 100;
  if (income <= 10900) return Math.round((income * 0.3 - 955) * 100) / 100;
  return Math.round((income * 0.35 - 1500) * 100) / 100;
}

// =========================================================================
// PENSION CONTROLLING (POEPA Proclamation No. 1268/2022 Statutory Rules)
// Rule 1: Employees > 60 years old -> Exempt (0% employee & 0% company)
// Rule 2: Employees < 60 with no pension on salary sheet -> 0% contribution
// Rule 3: Employees working for multiple companies -> 0% contribution if handled elsewhere
// =========================================================================

export type PensionExemptionReason =
  | "OVER_60"
  | "OTHER_COMPANY_PENSION"
  | "SALARY_SHEET_EXEMPT"
  | "MANUAL_DISABLED"
  | "FOREIGN_NATIONAL"
  | "NONE";

export interface RetirementEligibilityInfo {
  dateOfBirth: string | null;
  retirementAge: number;
  currentAge: number | null;
  retirementDate: string | null; // ISO YYYY-MM-DD
  daysUntilRetirement: number | null;
  isRetirementReached: boolean;
  isApproachingRetirement: boolean;
  alertTier: "REACHED" | "URGENT" | "WARNING" | "UPCOMING" | "NONE" | "NO_DOB";
}

export interface PensionApplicabilityInput {
  dateOfBirth?: Date | string | null;
  retirementAge?: number;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  salarySheetPensionZero?: boolean;
  forcePensionZero?: boolean;
  /** Configured employee pension percentage (0 - 30, e.g. 7 for 7%) */
  employeePensionRatePercent?: number | null;
  /** Configured employer/company pension percentage (0 - 30, e.g. 11 for 11%) */
  employerPensionRatePercent?: number | null;
  asOfDate?: Date | string;
}

export interface PensionApplicabilityResult {
  isExempt: boolean;
  reason: PensionExemptionReason;
  age: number | null;
  retirementAge: number;
  isOver60: boolean;
  employeePensionRate: number; // e.g. 0 or 0.07
  employerPensionRate: number; // e.g. 0 or 0.11
  employeePensionRatePercent: number; // e.g. 0 or 7
  employerPensionRatePercent: number; // e.g. 0 or 11
  complianceNote: string;
}

/**
 * Calculates exact employee age in full years as of a reference date.
 */
export function calculateEmployeeAge(
  dateOfBirth: Date | string | null | undefined,
  asOfDate: Date | string = new Date()
): number | null {
  if (!dateOfBirth) return null;
  const birth = new Date(dateOfBirth);
  if (isNaN(birth.getTime())) return null;
  const ref = new Date(asOfDate);
  if (isNaN(ref.getTime())) return null;
  let age = ref.getFullYear() - birth.getFullYear();
  const m = ref.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

/**
 * Computes retirement eligibility date and alert tier from Date of Birth & retirement age (default 60).
 */
export function calculateRetirementInfo(
  dateOfBirth: Date | string | null | undefined,
  retirementAge: number = 60,
  asOfDate: Date | string = new Date(),
  approachingWindowDays: number = 180
): RetirementEligibilityInfo {
  const safeRetAge = Math.min(75, Math.max(50, Math.round(Number(retirementAge) || 60)));
  if (!dateOfBirth) {
    return {
      dateOfBirth: null,
      retirementAge: safeRetAge,
      currentAge: null,
      retirementDate: null,
      daysUntilRetirement: null,
      isRetirementReached: false,
      isApproachingRetirement: false,
      alertTier: "NO_DOB",
    };
  }

  const birth = new Date(dateOfBirth);
  const ref = new Date(asOfDate);
  if (isNaN(birth.getTime()) || isNaN(ref.getTime())) {
    return {
      dateOfBirth: null,
      retirementAge: safeRetAge,
      currentAge: null,
      retirementDate: null,
      daysUntilRetirement: null,
      isRetirementReached: false,
      isApproachingRetirement: false,
      alertTier: "NO_DOB",
    };
  }

  const targetYear = birth.getUTCFullYear() + safeRetAge;
  const targetMonth = birth.getUTCMonth();
  const targetDay = birth.getUTCDate();
  const retDate = new Date(Date.UTC(targetYear, targetMonth, targetDay));
  // Guard leap-day Feb 29 overflow
  if (retDate.getUTCMonth() !== targetMonth) {
    retDate.setUTCDate(0);
  }

  const currentAge = calculateEmployeeAge(birth, ref);
  const refMid = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const retMid = Date.UTC(retDate.getUTCFullYear(), retDate.getUTCMonth(), retDate.getUTCDate());
  const daysUntilRetirement = Math.ceil((retMid - refMid) / 86400000);
  const isRetirementReached =
    (currentAge !== null && currentAge >= safeRetAge) || daysUntilRetirement <= 0;
  const isApproachingRetirement =
    !isRetirementReached && daysUntilRetirement > 0 && daysUntilRetirement <= approachingWindowDays;

  let alertTier: RetirementEligibilityInfo["alertTier"] = "NONE";
  if (isRetirementReached) alertTier = "REACHED";
  else if (daysUntilRetirement <= 30) alertTier = "URGENT";
  else if (daysUntilRetirement <= 90) alertTier = "WARNING";
  else if (isApproachingRetirement) alertTier = "UPCOMING";

  return {
    dateOfBirth: birth.toISOString().split("T")[0],
    retirementAge: safeRetAge,
    currentAge,
    retirementDate: retDate.toISOString().split("T")[0],
    daysUntilRetirement,
    isRetirementReached,
    isApproachingRetirement,
    alertTier,
  };
}

function clampRatePercent(val: number | null | undefined, fallback: number): number {
  if (val === null || val === undefined || val === ("" as any)) return fallback;
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(30, Math.max(0, num)) * 100) / 100;
}

/**
 * Evaluates pension applicability & rates:
 * 1. Employees aged >= retirementAge (60+) are AUTOMATICALLY exempted (0% + 0%) regardless of individual settings.
 * 2. Multi-company / foreign national exemptions yield 0% + 0%.
 * 3. Under 60: Authorized users can enable/disable pension deductions (`isPensionExempt`) AND configure
 *    separate Employee % and Company % contribution rates (defaulting to 7% and 11%).
 */
export function evaluatePensionApplicability(
  input: PensionApplicabilityInput
): PensionApplicabilityResult {
  const retirementAge = Math.min(75, Math.max(50, Math.round(Number(input.retirementAge) || 60)));
  const age = calculateEmployeeAge(input.dateOfBirth, input.asOfDate);
  const isOver60 = (age !== null && age >= retirementAge) || input.pensionExemptReason === "OVER_60";

  // Rule 1: Employees aged 60+ (or reached retirement age) are ALWAYS automatically exempted
  if (isOver60) {
    return {
      isExempt: true,
      reason: "OVER_60",
      age,
      retirementAge,
      isOver60: true,
      employeePensionRate: 0,
      employerPensionRate: 0,
      employeePensionRatePercent: 0,
      employerPensionRatePercent: 0,
      complianceNote: `Automatic Retirement Exemption (Age ${age !== null ? `${age}` : `>= ${retirementAge}`} >= ${retirementAge}): Employee and Employer pension contributions are locked to 0%.`,
    };
  }

  // Rule 2: Multi-company primary employer coverage
  if (
    input.hasOtherCompanyPension ||
    input.pensionExemptReason === "OTHER_COMPANY_PENSION"
  ) {
    return {
      isExempt: true,
      reason: "OTHER_COMPANY_PENSION",
      age,
      retirementAge,
      isOver60: false,
      employeePensionRate: 0,
      employerPensionRate: 0,
      employeePensionRatePercent: 0,
      employerPensionRatePercent: 0,
      complianceNote:
        "Multi-Company Employment: Pension contributions are remitted by another primary employer (0% + 0%).",
    };
  }

  // Rule 3: Foreign national exemption
  if (input.pensionExemptReason === "FOREIGN_NATIONAL") {
    return {
      isExempt: true,
      reason: "FOREIGN_NATIONAL",
      age,
      retirementAge,
      isOver60: false,
      employeePensionRate: 0,
      employerPensionRate: 0,
      employeePensionRatePercent: 0,
      employerPensionRatePercent: 0,
      complianceNote: "Expatriate Employee: Exempt from local POEPA pension scheme (0% + 0%).",
    };
  }

  // Rule 4: Under 60 — Optional enable/disable + separate employee/employer rate configuration
  const empPct = clampRatePercent(input.employeePensionRatePercent, 7);
  const orgPct = clampRatePercent(input.employerPensionRatePercent, 11);

  if (
    input.isPensionExempt ||
    input.salarySheetPensionZero ||
    input.forcePensionZero ||
    input.pensionExemptReason === "SALARY_SHEET_EXEMPT" ||
    input.pensionExemptReason === "MANUAL_DISABLED"
  ) {
    const reason: PensionExemptionReason =
      input.pensionExemptReason === "SALARY_SHEET_EXEMPT"
        ? "SALARY_SHEET_EXEMPT"
        : "MANUAL_DISABLED";
    return {
      isExempt: true,
      reason,
      age,
      retirementAge,
      isOver60: false,
      employeePensionRate: 0,
      employerPensionRate: 0,
      employeePensionRatePercent: 0,
      employerPensionRatePercent: 0,
      complianceNote:
        "Pension Deductions Disabled: Authorized under-60 opt-out / salary sheet exemption active (0% + 0%).",
    };
  }

  return {
    isExempt: empPct === 0 && orgPct === 0,
    reason: "NONE",
    age,
    retirementAge,
    isOver60: false,
    employeePensionRate: empPct / 100,
    employerPensionRate: orgPct / 100,
    employeePensionRatePercent: empPct,
    employerPensionRatePercent: orgPct,
    complianceNote: `Configured POEPA Pension Rates: ${empPct}% Employee deduction + ${orgPct}% Company contribution applied to basic salary.`,
  };
}

export interface UnifiedPayrollCalcInput {
  basicSalary: number;
  allowances?: number;
  /** Explicitly separated Non-Taxable Transport Allowance (ETB) */
  transportAllowance?: number;
  /** Explicitly separated Taxable Professional / Site / Responsibility Allowances (ETB) */
  otherAllowances?: number;
  overtimePay?: number;
  bonusAmount?: number;
  absenceDeduction?: number;
  otherDeductions?: number;
  perDiemAllowance?: number;
  perDiemDays?: number;
  distanceKm?: number;
  accommodationProvided?: boolean;
  perDiemControlMode?: PerDiemControlMode | string;
  loanDeduction?: number;
  scale?: EthiopianTaxScale;

  // Pension Controlling Inputs
  dateOfBirth?: Date | string | null;
  retirementAge?: number;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  salarySheetPensionZero?: boolean;
  forcePensionZero?: boolean;
  employeePensionRatePercent?: number | null;
  employerPensionRatePercent?: number | null;
  asOfDate?: Date | string;
}

export interface UnifiedPayrollCalcResult {
  basicSalary: number;
  allowances: number;
  transportAllowance: number;
  otherAllowances: number;
  overtimePay: number;
  bonusAmount: number;
  absenceDeduction: number;
  otherDeductions: number;
  perDiemAllowance: number;
  nonTaxablePerDiem: number;
  taxablePerDiemExcess: number;
  taxExemptTransport: number;
  totalExemptEarnings: number;
  taxableAllowances: number;
  taxableGross: number;
  grossEarnings: number;
  incomeTax: number;
  employeePension7: number;
  employerPension11: number;
  employeePensionRatePercent: number;
  employerPensionRatePercent: number;
  isPensionExempt: boolean;
  pensionExemptReason: PensionExemptionReason;
  employeeAge: number | null;
  loanDeduction: number;
  totalStatutoryDeductions: number; // employeePension7 + loanDeduction + absenceDeduction + otherDeductions (stored in PayrollRecord.deductions)
  totalAllDeductions: number; // incomeTax + totalStatutoryDeductions
  netPay: number;
  perDiemEvaluation: PerDiemEvaluationResult;
  pensionEvaluation: PensionApplicabilityResult;
}

/**
 * Unified Ethiopian Payroll Calculator used by payroll generation, individual edits,
 * bulk additional pay, timesheet sync, per diem sync, payslips, and MoREV declarations.
 */
export function calculateUnifiedEthiopianPayroll(
  input: UnifiedPayrollCalcInput
): UnifiedPayrollCalcResult {
  const basicSalary = Math.max(0, Math.round((Number(input.basicSalary) || 0) * 100) / 100);
  const hasExplicitAllowanceSplit =
    input.transportAllowance !== undefined || input.otherAllowances !== undefined;
  const transportAllowance = hasExplicitAllowanceSplit
    ? Math.max(0, Math.round((Number(input.transportAllowance) || 0) * 100) / 100)
    : Math.min(Math.max(0, Math.round((Number(input.allowances) || 0) * 100) / 100), 2200);
  const otherAllowances = hasExplicitAllowanceSplit
    ? Math.max(0, Math.round((Number(input.otherAllowances) || 0) * 100) / 100)
    : Math.max(
        0,
        Math.round(((Number(input.allowances) || 0) - transportAllowance) * 100) / 100
      );
  const allowances = Math.round((transportAllowance + otherAllowances) * 100) / 100;
  const overtimePay = Math.max(0, Math.round((Number(input.overtimePay) || 0) * 100) / 100);
  const bonusAmount = Math.max(0, Math.round((Number(input.bonusAmount) || 0) * 100) / 100);
  const absenceDeduction = Math.max(0, Math.round((Number(input.absenceDeduction) || 0) * 100) / 100);
  const otherDeductions = Math.max(0, Math.round((Number(input.otherDeductions) || 0) * 100) / 100);
  const perDiemAllowance = Math.max(
    0,
    Math.round((Number(input.perDiemAllowance) || 0) * 100) / 100
  );
  const loanDeduction = Math.max(
    0,
    Math.round((Number(input.loanDeduction) || 0) * 100) / 100
  );

  const perDiemEvaluation = evaluateEthiopianPerDiem({
    perDiemAmount: perDiemAllowance,
    basicSalary,
    days: input.perDiemDays || 1,
    distanceKm: input.distanceKm ?? 30,
    accommodationProvided: input.accommodationProvided ?? false,
    controlMode: input.perDiemControlMode,
  });

  // Evaluate Pension Applicability (Age >= 60 auto-exempt, under-60 opt-out, separate configurable rates)
  const pensionEvaluation = evaluatePensionApplicability({
    dateOfBirth: input.dateOfBirth,
    retirementAge: input.retirementAge,
    isPensionExempt: input.isPensionExempt,
    pensionExemptReason: input.pensionExemptReason,
    hasOtherCompanyPension: input.hasOtherCompanyPension,
    salarySheetPensionZero: input.salarySheetPensionZero,
    forcePensionZero: input.forcePensionZero,
    employeePensionRatePercent: input.employeePensionRatePercent,
    employerPensionRatePercent: input.employerPensionRatePercent,
    asOfDate: input.asOfDate,
  });

  // Transport allowance is non-taxable; Professional / Site / Responsibility allowances are taxable
  const taxExemptTransport = transportAllowance;
  const taxableRegularAllowances = otherAllowances;
  const taxableAllowances = Math.round(
    (taxableRegularAllowances + overtimePay + bonusAmount + perDiemEvaluation.taxablePerDiemExcess) * 100
  ) / 100;

  const totalExemptEarnings =
    Math.round((taxExemptTransport + perDiemEvaluation.nonTaxablePerDiem) * 100) / 100;

  const effectiveBasic = Math.max(0, Math.round((basicSalary - absenceDeduction) * 100) / 100);
  const taxableGross = Math.round((effectiveBasic + taxableAllowances) * 100) / 100;
  const grossEarnings =
    Math.round((basicSalary + allowances + overtimePay + bonusAmount + perDiemAllowance) * 100) / 100;

  const incomeTax = Math.max(
    0,
    computeEthiopianIncomeTaxSync(taxableGross, input.scale || "CURRENT_2023")
  );

  // Pension calculation from evaluated separate rates (automatically 0% if Age >= 60 or exempted)
  const employeePension7 =
    Math.round(basicSalary * pensionEvaluation.employeePensionRate * 100) / 100;
  const employerPension11 =
    Math.round(basicSalary * pensionEvaluation.employerPensionRate * 100) / 100;

  const totalStatutoryDeductions =
    Math.round((employeePension7 + loanDeduction + absenceDeduction + otherDeductions) * 100) / 100;
  const totalAllDeductions =
    Math.round((incomeTax + totalStatutoryDeductions) * 100) / 100;
  const netPay = Math.max(0, Math.round((grossEarnings - totalAllDeductions) * 100) / 100);

  return {
    basicSalary,
    allowances,
    transportAllowance,
    otherAllowances,
    overtimePay,
    bonusAmount,
    absenceDeduction,
    otherDeductions,
    perDiemAllowance,
    nonTaxablePerDiem: perDiemEvaluation.nonTaxablePerDiem,
    taxablePerDiemExcess: perDiemEvaluation.taxablePerDiemExcess,
    taxExemptTransport,
    totalExemptEarnings,
    taxableAllowances,
    taxableGross,
    grossEarnings,
    incomeTax,
    employeePension7,
    employerPension11,
    employeePensionRatePercent: pensionEvaluation.employeePensionRatePercent,
    employerPensionRatePercent: pensionEvaluation.employerPensionRatePercent,
    isPensionExempt: pensionEvaluation.isExempt,
    pensionExemptReason: pensionEvaluation.reason,
    employeeAge: pensionEvaluation.age,
    loanDeduction,
    totalStatutoryDeductions,
    totalAllDeductions,
    netPay,
    perDiemEvaluation,
    pensionEvaluation,
  };
}
