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
  | "FOREIGN_NATIONAL"
  | "NONE";

export interface PensionApplicabilityInput {
  dateOfBirth?: Date | string | null;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  salarySheetPensionZero?: boolean;
  forcePensionZero?: boolean;
  asOfDate?: Date | string;
}

export interface PensionApplicabilityResult {
  isExempt: boolean;
  reason: PensionExemptionReason;
  age: number | null;
  isOver60: boolean;
  employeePensionRate: number; // 0 or 0.07
  employerPensionRate: number; // 0 or 0.11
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
 * Evaluates whether an employee is exempt from pension contributions under Ethiopian rules:
 * 1. Employees over 60 years old are statutory exempt (0% Employee + 0% Company).
 * 2. Employees under 60 with no pension recorded on salary sheet remain zero (0% + 0%).
 * 3. Employees with multi-company employment where pension is already handled by another employer (0% + 0%).
 */
export function evaluatePensionApplicability(
  input: PensionApplicabilityInput
): PensionApplicabilityResult {
  const age = calculateEmployeeAge(input.dateOfBirth, input.asOfDate);
  const isOver60 = age !== null && age >= 60;

  // Rule 1: Employees over 60 years old are statutory exempt
  if (isOver60 || input.pensionExemptReason === "OVER_60") {
    return {
      isExempt: true,
      reason: "OVER_60",
      age,
      isOver60: true,
      employeePensionRate: 0,
      employerPensionRate: 0,
      complianceNote: `Statutory Exemption (POEPA Proclamation No. 1268/2022): Employee age (${age !== null ? `${age} yrs` : ">60"}) has reached the statutory retirement age. Both Employee Pension and Pension From Company are zero (0 ETB).`,
    };
  }

  // Rule 3: Employees working for multiple companies where pension is handled elsewhere
  if (
    input.hasOtherCompanyPension ||
    input.pensionExemptReason === "OTHER_COMPANY_PENSION"
  ) {
    return {
      isExempt: true,
      reason: "OTHER_COMPANY_PENSION",
      age,
      isOver60: false,
      employeePensionRate: 0,
      employerPensionRate: 0,
      complianceNote:
        "Multi-Company Employment: Pension contributions are remitted by another primary employer; contributions for this company's salary sheet are set to zero (0 ETB).",
    };
  }

  // Rule 2: Employees under 60 with no pension contribution recorded on salary sheet / marked exempt
  if (
    input.isPensionExempt ||
    input.salarySheetPensionZero ||
    input.forcePensionZero ||
    input.pensionExemptReason === "SALARY_SHEET_EXEMPT"
  ) {
    return {
      isExempt: true,
      reason: "SALARY_SHEET_EXEMPT",
      age,
      isOver60: false,
      employeePensionRate: 0,
      employerPensionRate: 0,
      complianceNote:
        "Salary Sheet Status: Employee has no pension contribution recorded on salary sheet; both Employee Pension and Pension From Company remain zero (0 ETB).",
    };
  }

  // Foreign nationals or explicit non-qualifying
  if (input.pensionExemptReason === "FOREIGN_NATIONAL") {
    return {
      isExempt: true,
      reason: "FOREIGN_NATIONAL",
      age,
      isOver60: false,
      employeePensionRate: 0,
      employerPensionRate: 0,
      complianceNote: "Expatriate Employee: Exempt from local POEPA pension scheme.",
    };
  }

  // Default: Qualifying active employee under 60 with pension applicable
  return {
    isExempt: false,
    reason: "NONE",
    age,
    isOver60: false,
    employeePensionRate: 0.07,
    employerPensionRate: 0.11,
    complianceNote:
      "Active POEPA Contributor: Mandatory 7% Employee Pension and 11% Employer Pension contributions apply to basic salary.",
  };
}

export interface UnifiedPayrollCalcInput {
  basicSalary: number;
  allowances?: number;
  perDiemAllowance?: number;
  perDiemDays?: number;
  distanceKm?: number;
  accommodationProvided?: boolean;
  perDiemControlMode?: PerDiemControlMode | string;
  loanDeduction?: number;
  scale?: EthiopianTaxScale;

  // Pension Controlling Inputs
  dateOfBirth?: Date | string | null;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  salarySheetPensionZero?: boolean;
  forcePensionZero?: boolean;
  asOfDate?: Date | string;
}

export interface UnifiedPayrollCalcResult {
  basicSalary: number;
  allowances: number;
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
  isPensionExempt: boolean;
  pensionExemptReason: PensionExemptionReason;
  employeeAge: number | null;
  loanDeduction: number;
  totalStatutoryDeductions: number; // employeePension7 + loanDeduction (stored in PayrollRecord.deductions)
  totalAllDeductions: number; // incomeTax + employeePension7 + loanDeduction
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
  const allowances = Math.max(0, Math.round((Number(input.allowances) || 0) * 100) / 100);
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

  // Evaluate Pension Applicability (Rules 1, 2, and 3)
  const pensionEvaluation = evaluatePensionApplicability({
    dateOfBirth: input.dateOfBirth,
    isPensionExempt: input.isPensionExempt,
    pensionExemptReason: input.pensionExemptReason,
    hasOtherCompanyPension: input.hasOtherCompanyPension,
    salarySheetPensionZero: input.salarySheetPensionZero,
    forcePensionZero: input.forcePensionZero,
    asOfDate: input.asOfDate,
  });

  // Transport allowance exemption up to 2,200 ETB (MoREV Directive)
  const taxExemptTransport = Math.min(allowances, 2200);
  const taxableRegularAllowances = Math.max(
    0,
    Math.round((allowances - taxExemptTransport) * 100) / 100
  );
  const taxableAllowances = Math.round(
    (taxableRegularAllowances + perDiemEvaluation.taxablePerDiemExcess) * 100
  ) / 100;

  const totalExemptEarnings =
    Math.round((taxExemptTransport + perDiemEvaluation.nonTaxablePerDiem) * 100) / 100;

  const taxableGross = Math.round((basicSalary + taxableAllowances) * 100) / 100;
  const grossEarnings =
    Math.round((basicSalary + allowances + perDiemAllowance) * 100) / 100;

  const incomeTax = Math.max(
    0,
    computeEthiopianIncomeTaxSync(taxableGross, input.scale || "CURRENT_2023")
  );

  // Pension calculation: If exempt (Over 60, Multi-company, or Salary Sheet exempt), both are 0
  const employeePension7 = pensionEvaluation.isExempt
    ? 0
    : Math.round(basicSalary * 0.07 * 100) / 100;
  const employerPension11 = pensionEvaluation.isExempt
    ? 0
    : Math.round(basicSalary * 0.11 * 100) / 100;

  const totalStatutoryDeductions =
    Math.round((employeePension7 + loanDeduction) * 100) / 100;
  const totalAllDeductions =
    Math.round((incomeTax + employeePension7 + loanDeduction) * 100) / 100;
  const netPay = Math.round((grossEarnings - totalAllDeductions) * 100) / 100;

  return {
    basicSalary,
    allowances,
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
