/**
 * Ethiopian Labour Proclamation No. 1156/2019
 * Annual Leave Planning, Staggered Departmental Roster & Vacation Scheduling Engine
 * (የዓመት የዕረፍት ፈቃድ መርሐ-ግብር እና እቅድ አዋጅ ቁጥር 1156/2011)
 * Modeled for TNT Construction & Trading Enterprise
 * 
 * Statutory References:
 * - Article 76: General Principle (ጠቅላላ መርህ)
 *   1. An agreement by a worker to waive his right to annual leave shall be null and void.
 *   2. Replacing annual leave by cash payment during active employment is strictly prohibited.
 * 
 * - Article 77: Amount of Annual Leave (የዓመት ዕረፍት ፈቃድ መጠን)
 *   1. First completed year of service: A minimum of sixteen (16) working days uninterrupted paid annual leave.
 *   2. For every additional two (2) years of service: The leave shall be increased by one (1) working day.
 *   3. Service under 1 year: Leave proportional to the length of service (26 days = 1 month of service).
 * 
 * - Article 78: Granting of Leave & Roster Schedule (የዕረፍት ፈቃድ አሰጣጥ / መርሐ-ግብር)
 *   1. An employer shall draw up a leave schedule for the calendar year, taking into consideration
 *      both the operational continuity requirements of the enterprise and the employee's personal preferences.
 *   2. The employer shall notify the worker of the scheduled leave date at least one (1) month in advance.
 * 
 * - Article 79: Postponement of Annual Leave (የዓመት ዕረፍት ፈቃድን ስለማስተላለፍ)
 *   1. Leave may be postponed if requested by the worker and approved by the employer,
 *      or if necessitated by urgent operational requirements of the enterprise.
 *   2. STATUTORY CEILING (Art. 79(3)): Postponed leave CANNOT BE DELAYED FOR MORE THAN TWO (2) YEARS!
 *      A worker must not be prevented from taking his postponed leave in the subsequent year.
 * 
 * - Article 83: Division of Leave (ዕረፍት ፈቃድን ከፋፍሎ ስለመውሰድ)
 *   Leave may be split into parts by mutual agreement, provided that one portion is not less than 10 consecutive working days.
 * 
 * - Article 84: Inpatient Sickness During Leave (በዓመት ዕረፍት ወቅት ስለሚደርስ ህመም)
 *   Annual leave is suspended if employee is hospitalized for inpatient medical treatment.
 */

export const STATUTORY_BASE_LEAVE_DAYS = 16;
export const STATUTORY_WORKING_DAYS_MONTH = 26;
export const MAX_POSTPONEMENT_YEARS = 2;

export interface StaggeredBatchDefinition {
  code: string;
  nameEn: string;
  nameAm: string;
  monthsEn: string;
  monthsAm: string;
  quarter: string;
  badgeClass: string;
}

export const STAGGERED_LEAVE_BATCHES: Record<string, StaggeredBatchDefinition> = {
  BATCH_Q1: {
    code: "BATCH_Q1",
    nameEn: "Quarter 1 Staggered Roster",
    nameAm: "የመጀመሪያ ሩብ ዓመት (ጥር - መጋቢት)",
    monthsEn: "January - March",
    monthsAm: "ጥር - መጋቢት",
    quarter: "Q1",
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
  },
  BATCH_Q2: {
    code: "BATCH_Q2",
    nameEn: "Quarter 2 Staggered Roster",
    nameAm: "ሁለተኛ ሩብ ዓመት (ሚያዝያ - ሰኔ)",
    monthsEn: "April - June",
    monthsAm: "ሚያዝያ - ሰኔ",
    quarter: "Q2",
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
  },
  BATCH_Q3: {
    code: "BATCH_Q3",
    nameEn: "Quarter 3 Staggered Roster",
    nameAm: "ሦስተኛ ሩብ ዓመት (ሐምሌ - መስከረም)",
    monthsEn: "July - September",
    monthsAm: "ሐምሌ - መስከረም",
    quarter: "Q3",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  },
  BATCH_Q4: {
    code: "BATCH_Q4",
    nameEn: "Quarter 4 Staggered Roster",
    nameAm: "አራተኛ ሩብ ዓመት (ጥቅምት - ታህሳስ)",
    monthsEn: "October - December",
    monthsAm: "ጥቅምት - ታህሳስ",
    quarter: "Q4",
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
  },
};

export const POSTPONEMENT_REASONS: Record<string, { nameEn: string; nameAm: string; article: string }> = {
  OPERATIONAL_REQUIREMENT: {
    nameEn: "Urgent Enterprise Operational Requirement",
    nameAm: "የአሠሪው አስቸኳይ የሥራ ፍላጎት (አንቀጽ 79(1))",
    article: "Labour Proclamation 1156/2019 Art. 79(1)",
  },
  EMPLOYEE_REQUEST: {
    nameEn: "Employee Written Request & Mutual Agreement",
    nameAm: "በሠራተኛው ጥያቄና በአሠሪው ስምምነት (አንቀጽ 79(2))",
    article: "Labour Proclamation 1156/2019 Art. 79(2)",
  },
};

export interface StatutoryAnnualLeaveEntitlement {
  tenureYears: number;
  tenureMonths: number;
  baseStatutoryDays: number;
  serviceIncrementDays: number;
  statutoryDays: number;
  carriedOverDays: number;
  totalEntitlementDays: number;
  formulaExplanation: string;
  legalArticle: string;
}

/**
 * Computes exact annual leave entitlement under Ethiopian Labour Proclamation No. 1156/2019 Article 77.
 * Formula:
 * - 1st Year: 16 working days
 * - Additional 2 Years: +1 working day for every completed 2 years (floor((tenure - 1) / 2))
 * - Carried Over: added, with validation against 2-year statutory limit under Article 79(3).
 */
export function calculateAnnualLeaveRosterEntitlement(
  hireDate: Date,
  asOfDate: Date = new Date(),
  carriedOverDays: number = 0
): StatutoryAnnualLeaveEntitlement {
  const diffTime = Math.max(0, asOfDate.getTime() - hireDate.getTime());
  const exactYears = diffTime / (1000 * 60 * 60 * 24 * 365.25);
  const tenureYears = Math.floor(exactYears);
  const tenureMonths = Math.floor((exactYears - tenureYears) * 12);

  const baseStatutoryDays = STATUTORY_BASE_LEAVE_DAYS;
  let serviceIncrementDays = 0;

  if (tenureYears > 1) {
    serviceIncrementDays = Math.floor((tenureYears - 1) / 2);
  }

  const statutoryDays = baseStatutoryDays + serviceIncrementDays;
  const carryOver = Math.max(0, carriedOverDays);
  const totalEntitlementDays = statutoryDays + carryOver;

  let formulaExplanation = "";
  if (tenureYears < 1) {
    const proportionalDays = Math.round((diffTime / (1000 * 60 * 60 * 24 * 365.25)) * 16);
    formulaExplanation = `Proportional leave for service under 1 year: ${proportionalDays} working days (Art. 77(3))`;
  } else if (serviceIncrementDays === 0) {
    formulaExplanation = `1st Year Completed: Statutory base 16 working days (Art. 77(1))`;
  } else {
    formulaExplanation = `Tenure ${tenureYears} Years: Base 16 days + ${serviceIncrementDays} additional days (1 day per 2 years) = ${statutoryDays} working days (Art. 77(2))`;
  }

  if (carryOver > 0) {
    formulaExplanation += ` + ${carryOver} days carried forward under Art. 79 = Total ${totalEntitlementDays} days`;
  }

  return {
    tenureYears,
    tenureMonths,
    baseStatutoryDays,
    serviceIncrementDays,
    statutoryDays,
    carriedOverDays: carryOver,
    totalEntitlementDays,
    formulaExplanation,
    legalArticle: "Labour Proclamation No. 1156/2019 Articles 77 & 79",
  };
}

/**
 * Validates postponement duration against Article 79(3) 2-Year Maximum Limit.
 */
export function validatePostponementLimit(consecutivePostponementYears: number): {
  isCompliant: boolean;
  warningNotice: string;
  badgeClass: string;
} {
  if (consecutivePostponementYears >= MAX_POSTPONEMENT_YEARS) {
    return {
      isCompliant: false,
      warningNotice: `CRITICAL STATUTORY BREACH (Article 79(3)): Postponed leave cannot be delayed for more than two (2) years. Employee must be granted rest immediately!`,
      badgeClass: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800 font-bold animate-pulse",
    };
  }

  if (consecutivePostponementYears === 1) {
    return {
      isCompliant: true,
      warningNotice: `1 Year Postponed: Permissible under Article 79. Must be taken together with leave of the subsequent year.`,
      badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-semibold",
    };
  }

  return {
    isCompliant: true,
    warningNotice: `Normal Scheduled Leave: No prior postponements on record.`,
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
  };
}

/**
 * Generates official Model AL-01 Annual Leave Schedule serial number.
 * Format: `AL-YYYY-XXXX`
 */
export function generateRosterNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `AL-${year}-${padded}`;
}
