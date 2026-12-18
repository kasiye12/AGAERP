export interface SerializedPayrollRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  position: string;
  bankAccount: string | null;
  tinNumber: string | null;
  pensionId: string | null;
  basicSalary: number;
  allowances: number;
  perDiemAllowance?: number;
  nonTaxablePerDiem?: number;
  taxablePerDiemExcess?: number;
  perDiemDays?: number;
  perDiemDailyRate?: number;
  perDiemControlMode?: string;
  grossEarnings: number;
  taxAmount: number;
  employeePension: number;
  employerPension: number;
  totalPension: number;
  loanDeduction?: number;
  netPay: number;
  status: string;
  employmentType?: string;
  location?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  employeeAge?: number | null;
  dateOfBirth?: string | null;
  hasOtherCompanyPension?: boolean;
  employeePensionRate?: number;
  employerPensionRate?: number;
  retirementAge?: number;
  retirementDate?: string | null;
  daysUntilRetirement?: number | null;
  isRetirementReached?: boolean;
  isApproachingRetirement?: boolean;
  pendingTimesheet?: {
    timesheetId: string;
    timesheetNo: string;
    grossOtPay: number;
    totalOtHours: number;
  } | null;
}

export interface PayrollCompanyInfo {
  nameEn: string;
  nameAm: string;
  tinNumber: string;
  address: string;
  phone: string;
  logoUrl?: string | null;
  defaultSignatoryName?: string;
  defaultSignatoryTitle?: string;
  hrSignatoryName?: string;
  hrSignatoryTitle?: string;
}

export interface SerializedPerDiemClaim {
  id: string;
  claimNumber: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  basicSalary: number;
  location?: string | null;
  projectName?: string | null;
  month: number;
  year: number;
  destination: string;
  purpose: string;
  distanceKm: number;
  departureDate: string;
  returnDate: string;
  totalDays: number;
  dailyRate: number;
  grossAmount: number;
  accommodationProvided: boolean;
  controlMode: string;
  nonTaxableAmount: number;
  taxableExcessAmount: number;
  isTaxExempt: boolean;
  complianceNote?: string | null;
  settlementMethod: string;
  status: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  remarks?: string | null;
  syncedToPayroll: boolean;
  dateGenerated?: string;
}

export interface PayrollProjectOption {
  id: string;
  name: string;
  code: string;
  location?: string | null;
}

export interface PayrollRetirementAlert {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  position: string;
  currentAge: number | null;
  retirementAge: number;
  retirementDate: string | null;
  daysUntilRetirement: number | null;
  isRetirementReached: boolean;
  isApproachingRetirement: boolean;
  alertTier: "REACHED" | "URGENT" | "WARNING" | "UPCOMING" | "NONE" | "NO_DOB";
  isPensionExempt: boolean;
  employeePensionRate: number;
  employerPensionRate: number;
}

export interface PayrollActiveEmployeeOption {
  id: string;
  employeeCode: string;
  name: string;
  department: string;
  position: string;
  basicSalary: number;
  projectId?: string | null;
}

export function formatEtb(amount: number): string {
  return (Number(amount) || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Ethiopian statutory breakdown helper per single PayrollRecord:
 * - Transport allowance exemption up to 2,200 ETB (MoREV Directive)
 * - Qualifying >25km field per diem exempt per Reg. 410/2017 Art. 8
 * - Taxable income = Basic + Taxable Allowances + Taxable Per Diem Excess
 */
export function getPayrollLineBreakdown(p: SerializedPayrollRecord) {
  const basic = Number(p.basicSalary) || 0;
  const allowances = Number(p.allowances) || 0;
  const perDiem = Number(p.perDiemAllowance) || 0;
  const nonTaxablePerDiem = Number(p.nonTaxablePerDiem ?? perDiem);
  const taxablePerDiemExcess = Number(p.taxablePerDiemExcess) || 0;
  const exemptTransport = Math.min(allowances, 2200);
  const taxableAllowances = Math.max(0, allowances - exemptTransport);
  const taxableIncome = Math.round((basic + taxableAllowances + taxablePerDiemExcess) * 100) / 100;
  const grossEarnings = Number(p.grossEarnings) || basic + allowances + perDiem;
  const incomeTax = Number(p.taxAmount) || 0;
  const empPension = Number(p.employeePension) || 0;
  const empyrPension = Number(p.employerPension) || 0;
  const loanDeduction = Number(p.loanDeduction) || 0;
  const totalDeductions = Math.round((incomeTax + empPension + loanDeduction) * 100) / 100;
  const netPay = Number(p.netPay) || Math.max(0, grossEarnings - totalDeductions);

  return {
    basic,
    allowances,
    perDiem,
    nonTaxablePerDiem,
    taxablePerDiemExcess,
    exemptTransport,
    taxableIncome,
    grossEarnings,
    incomeTax,
    empPension,
    empyrPension,
    loanDeduction,
    totalDeductions,
    netPay,
  };
}
