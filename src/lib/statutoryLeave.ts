/**
 * Ethiopian Labour Proclamation No. 1156/2019 Statutory Leave Engine
 * 
 * Implements full statutory compliance for:
 * 1. Annual Leave (Articles 76–80): Base 16 working days + 1 day per 2 years tenure.
 *    Proportional accrual (26 service days = 1 month). Prohibition of in-service cash buyouts.
 *    Termination payout calculation (Basic Salary / 26 * Unused Days). Postponement max 2 years.
 * 2. Suspension of Annual Leave for Sickness (Article 84): Conversion to sick leave upon inpatient hospitalization.
 * 3. Sick Leave (Articles 85–86): 6-month cap in 12-month rolling window with 3-tier pay distribution:
 *    - Days 1–30: 100% pay (ሙሉ ደመወዝ)
 *    - Days 31–90: 50% pay (ግማሽ ደመወዝ)
 *    - Days 91–180: 0% pay (ያለ ደመወዝ)
 *    Job protection guarantees.
 * 4. Maternity Leave (Article 88): 120 consecutive days (30 pre-natal + 90 post-natal) with 100% pay for female employees.
 * 5. Paternity Leave (Article 81(2)): 3 consecutive days with 100% pay for male employees.
 * 6. Family Events & Compassionate Leave (Article 81(1)): 3 working days for marriage or death of family members.
 * 7. Civic & Public Obligations (Article 82): Paid leave for court summons, witness, or voting.
 * 8. Education & Training Leave (Article 83): Employer-approved skill upgrading.
 */

export interface StatutoryLeaveCategory {
  code: string;
  nameEn: string;
  nameAm: string;
  legalArticle: string;
  proclamationRef: string;
  defaultDays: number;
  isServiceAccrued: boolean;
  isConsecutiveDays: boolean;
  payPercentage: number;
  genderRestriction?: "FEMALE_ONLY" | "MALE_ONLY";
  maxLimitDays?: number;
  descriptionEn: string;
  descriptionAm: string;
  statutoryRules: string[];
}

export const LEAVE_REGULATIONS_PROCLAMATION_1156: Record<string, StatutoryLeaveCategory> = {
  ANNUAL: {
    code: "ANNUAL",
    nameEn: "Annual Vacation Leave",
    nameAm: "የዓመት ዕረፍት ፈቃድ",
    legalArticle: "Articles 76–80",
    proclamationRef: "Proclamation No. 1156/2019 Art. 76–80",
    defaultDays: 16,
    isServiceAccrued: true,
    isConsecutiveDays: false,
    payPercentage: 100,
    descriptionEn: "16 working days after 1st year of service, +1 working day for every additional 2 years of service.",
    descriptionAm: "ለአንደኛ ዓመት አገልግሎት 16 የሥራ ቀናት፤ ከዚያም ለእያንዳንዱ ተጨማሪ 2 ዓመታት 1 የሥራ ቀን ይጨመራል።",
    statutoryRules: [
      "Article 76: Agreement to waive annual leave or forgo it is null and void.",
      "Article 77(1): Minimum 16 working days for the first year of completed service.",
      "Article 77(2): +1 working day for every additional 2 years of completed service.",
      "Article 77(3)-(4): Proportional leave for service under 1 year (26 days of service = 1 month of service).",
      "Article 78: Leave schedule drawn up by employer taking worker preferences into account.",
      "Article 79: Postponement allowed for operational needs, max 2 consecutive years.",
      "Article 80(1): Cash buyouts during active employment are strictly prohibited (null and void).",
      "Article 80(2): Payment in lieu of unused leave permitted only upon final employment contract termination.",
      "Article 84: Inpatient hospital admission during annual leave immediately suspends annual leave in favor of sick leave.",
    ],
  },
  SICK: {
    code: "SICK",
    nameEn: "Certified Medical Sick Leave",
    nameAm: "የሕክምና ሕመም ፈቃድ",
    legalArticle: "Articles 85–86",
    proclamationRef: "Proclamation No. 1156/2019 Art. 85–86",
    defaultDays: 30,
    isServiceAccrued: false,
    isConsecutiveDays: true,
    payPercentage: 100,
    maxLimitDays: 180,
    descriptionEn: "Up to 6 months within any 12-month rolling period. 1st month 100% pay, next 2 months 50% pay, final 3 months unpaid.",
    descriptionAm: "በ12 ወራት ውስጥ እስከ 6 ወር ድረስ፡ የመጀመሪያው 1 ወር ሙሉ ደመወዝ፣ ቀጣዮቹ 2 ወራት ግማሽ ደመወዝ፣ የመጨረሻዎቹ 3 ወራት ያለ ደመወዝ።",
    statutoryRules: [
      "Article 85(1): Employee must notify employer the next day after falling sick.",
      "Article 85(2): Must produce a valid medical certificate issued by a recognized medical institution.",
      "Article 86(1): Max 6 months (180 days) aggregate sick leave within any 12-month period from 1st day of illness.",
      "Article 86(2)(a): First month (Days 1–30): Paid with 100% of regular wages (ሙሉ ደመወዝ).",
      "Article 86(2)(b): Next 2 months (Days 31–90): Paid with 50% of regular wages (ግማሽ ደመወዝ).",
      "Article 86(2)(c): Next 3 months (Days 91–180): Without pay / Unpaid leave (ያለ ደመወዝ).",
      "Article 86(3): Employer is strictly prohibited from terminating employment during authorized sick leave under 6 months.",
    ],
  },
  MATERNITY: {
    code: "MATERNITY",
    nameEn: "Statutory Maternity Leave",
    nameAm: "የወሊድ ፈቃድ",
    legalArticle: "Article 88",
    proclamationRef: "Proclamation No. 1156/2019 Art. 88",
    defaultDays: 120,
    isServiceAccrued: false,
    isConsecutiveDays: true,
    payPercentage: 100,
    genderRestriction: "FEMALE_ONLY",
    maxLimitDays: 120,
    descriptionEn: "120 consecutive days (30 days pre-natal + 90 days post-natal) with 100% full remuneration for female employees.",
    descriptionAm: "ለሴት ሠራተኞች 120 ተከታታይ ቀናት (30 ቀናት ከወሊድ በፊት + 90 ቀናት ከወሊድ በኋላ) ሙሉ ደመወዝ የሚከፈልበት የወሊድ ፈቃድ።",
    statutoryRules: [
      "Article 88(1): Entitled to paid leave for certified pre-natal medical checkups.",
      "Article 88(2): 30 consecutive days of paid pre-delivery leave before expected date of delivery.",
      "Article 88(3): 90 consecutive days of paid post-delivery leave following confinement.",
      "Article 88(4): Total 120 consecutive days with 100% full wages.",
      "Article 88(5): Maternity leave does not reduce regular annual leave entitlement.",
      "Article 88(6): Dismissal of female worker during pregnancy or maternity leave is strictly prohibited.",
    ],
  },
  PATERNITY: {
    code: "PATERNITY",
    nameEn: "Paternity Leave",
    nameAm: "የአባትነት ፈቃድ",
    legalArticle: "Article 81(2)",
    proclamationRef: "Proclamation No. 1156/2019 Art. 81(2)",
    defaultDays: 3,
    isServiceAccrued: false,
    isConsecutiveDays: true,
    payPercentage: 100,
    genderRestriction: "MALE_ONLY",
    maxLimitDays: 3,
    descriptionEn: "3 consecutive days of paid leave upon the birth of the employee's child.",
    descriptionAm: "ለወንድ ሠራተኛ ልጁ በተወለደበት ጊዜ 3 ተከታታይ ቀናት ሙሉ ደመወዝ የሚከፈልበት የአባትነት ፈቃድ።",
    statutoryRules: [
      "Article 81(2): Entitled to 3 consecutive days of paid paternity leave on the occasion of the delivery of his spouse.",
      "Must be taken contemporaneously with the birth of the child.",
      "Paid at 100% of regular wage.",
    ],
  },
  FAMILY_EVENT: {
    code: "FAMILY_EVENT",
    nameEn: "Family Events & Bereavement Leave",
    nameAm: "የቤተሰብ / የጋብቻና የሐዘን ፈቃድ",
    legalArticle: "Article 81(1)",
    proclamationRef: "Proclamation No. 1156/2019 Art. 81(1)",
    defaultDays: 3,
    isServiceAccrued: false,
    isConsecutiveDays: false,
    payPercentage: 100,
    maxLimitDays: 3,
    descriptionEn: "3 working days of paid leave for own marriage, or death of spouse, descendant, ascendant, sibling, uncle, or aunt.",
    descriptionAm: "ለጋብቻ ወይም ለትዳር አጋር፣ ለልጅ፣ ለወላጅ፣ ለእህት/ወንድም፣ ለአያት ወይም ለአጎት/አክስት ሞት 3 የሥራ ቀናት የደመወዝ ፈቃድ።",
    statutoryRules: [
      "Article 81(1)(a): 3 working days with pay upon contracting marriage.",
      "Article 81(1)(b): 3 working days with pay on the death of spouse, child, grandchild, parent, grandparent, sibling, uncle, or aunt.",
      "Article 81(3): Up to 5 consecutive days without pay for serious exceptional personal/family emergencies.",
    ],
  },
  CIVIC_DUTY: {
    code: "CIVIC_DUTY",
    nameEn: "Public Duty & Civic Obligations",
    nameAm: "የሕዝባዊና ሕጋዊ ግዴታ ፈቃድ",
    legalArticle: "Article 82",
    proclamationRef: "Proclamation No. 1156/2019 Art. 82",
    defaultDays: 1,
    isServiceAccrued: false,
    isConsecutiveDays: false,
    payPercentage: 100,
    descriptionEn: "Leave with full pay to fulfill civic duties or legal summons (court witness, national elections, civic obligations).",
    descriptionAm: "በሕግ የተጣለበትን የዜግነት ወይም የፍርድ ቤት ምስክርነት ግዴታ ለመወጣት የሚሰጥ ሙሉ ደመወዝ የሚከፈልበት ፈቃድ።",
    statutoryRules: [
      "Article 82: Workers granted paid leave to fulfill civic duties imposed by law.",
      "Includes appearing as a court witness, voting in national/regional elections, or attending lawful summons.",
      "Absence is limited to the exact duration reasonably necessary to perform the civic duty.",
    ],
  },
  TRAINING: {
    code: "TRAINING",
    nameEn: "Education & Skills Training Leave",
    nameAm: "የትምህርትና የክህሎት ማሻሻያ ፈቃድ",
    legalArticle: "Article 83",
    proclamationRef: "Proclamation No. 1156/2019 Art. 83",
    defaultDays: 5,
    isServiceAccrued: false,
    isConsecutiveDays: false,
    payPercentage: 100,
    descriptionEn: "Leave for workers upgrading their professional skills through employer-approved educational programs.",
    descriptionAm: "በድርጅቱ ፈቃድ ወይም ጥያቄ የሙያ ክህሎትን ለማሳደግ የሚሰጥ የትምህርት ፈቃድ።",
    statutoryRules: [
      "Article 83: Granted to workers upgrading vocational or professional skills required or approved by employer.",
      "Terms and wage coverage governed by internal company policy or collective agreement.",
    ],
  },
  UNPAID: {
    code: "UNPAID",
    nameEn: "Authorized Unpaid Absence",
    nameAm: "ያለ ደመወዝ የተፈቀደ ፈቃድ",
    legalArticle: "Article 81(3)",
    proclamationRef: "Proclamation No. 1156/2019 Art. 81(3)",
    defaultDays: 5,
    isServiceAccrued: false,
    isConsecutiveDays: true,
    payPercentage: 0,
    descriptionEn: "Authorized absence granted for personal reasons or exceptional family emergencies without salary.",
    descriptionAm: "ለግል ጉዳይ ወይም ለአስቸኳይ ሁኔታዎች ያለ ደመወዝ የሚሰጥ የተፈቀደ ፈቃድ።",
    statutoryRules: [
      "Article 81(3): Up to 5 consecutive days without pay for serious family affairs or personal hardship.",
      "Subject to prior managerial authorization and site operational coverage.",
    ],
  },
};

/**
 * Calculates statutory annual leave entitlement under Ethiopian Labour Proclamation No. 1156/2019 Art. 77.
 * 
 * Formula:
 * - Year 1: 16 working days
 * - Subsequent Years: 16 + floor((Years - 1) / 2)
 * - Tenure < 1 Year: Proportional = 16 * (Completed Months / 12)
 *   (Art. 77(4): 26 days of service = 1 month of employment)
 */
export function calculateAnnualLeaveEntitlement(
  hireDateInput: Date | string,
  asOfDateInput: Date | string = new Date()
): {
  hireDate: Date;
  asOfDate: Date;
  tenureYears: number;
  completedMonths: number;
  completedDays: number;
  statutoryDays: number;
  baseQuota: number;
  tenureBonusDays: number;
  isProportional: boolean;
  formulaExplanation: string;
} {
  const hireDate = new Date(hireDateInput);
  const asOfDate = new Date(asOfDateInput);

  if (isNaN(hireDate.getTime()) || isNaN(asOfDate.getTime()) || asOfDate < hireDate) {
    return {
      hireDate,
      asOfDate,
      tenureYears: 0,
      completedMonths: 0,
      completedDays: 0,
      statutoryDays: 0,
      baseQuota: 16,
      tenureBonusDays: 0,
      isProportional: true,
      formulaExplanation: "Invalid date range or service date in future.",
    };
  }

  // Exact calendar differences
  const diffTime = asOfDate.getTime() - hireDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  // Completed years and months calculation
  let years = asOfDate.getFullYear() - hireDate.getFullYear();
  let months = asOfDate.getMonth() - hireDate.getMonth();
  let days = asOfDate.getDate() - hireDate.getDate();

  if (days < 0) {
    months -= 1;
    // Days in previous month
    const prevMonthDays = new Date(asOfDate.getFullYear(), asOfDate.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalCompletedMonths = years * 12 + months;

  if (years < 1) {
    // Under 1 full year: Proportional accrual per Art. 77(3)-(4)
    // 26 days of service = 1 month. Max 16 days for 12 months.
    const effectiveMonths = Math.min(12, Math.max(0, totalCompletedMonths + (days >= 26 ? 1 : 0)));
    const proportionalDays = Math.round((16 * effectiveMonths) / 12);

    return {
      hireDate,
      asOfDate,
      tenureYears: 0,
      completedMonths: effectiveMonths,
      completedDays: diffDays,
      statutoryDays: proportionalDays,
      baseQuota: 16,
      tenureBonusDays: 0,
      isProportional: true,
      formulaExplanation: `Service under 1 year (${effectiveMonths} months completed). Proportional: 16 × (${effectiveMonths}/12) = ${proportionalDays} working days (Art. 77(3)-(4)).`,
    };
  }

  // Tenure >= 1 Year: 16 working days + 1 day for every additional 2 years
  // At Year 1: 16 days
  // At Year 2: 16 days
  // At Year 3: 17 days
  // At Year 4: 17 days
  // At Year 5: 18 days
  // Formula: 16 + Math.floor((years - 1) / 2)
  const tenureBonusDays = Math.floor((years - 1) / 2);
  const statutoryDays = 16 + tenureBonusDays;

  return {
    hireDate,
    asOfDate,
    tenureYears: years,
    completedMonths: totalCompletedMonths,
    completedDays: diffDays,
    statutoryDays,
    baseQuota: 16,
    tenureBonusDays,
    isProportional: false,
    formulaExplanation: `Tenure: ${years} completed years. Base: 16 days + floor((${years} - 1) / 2) = ${statutoryDays} working days (Art. 77(1)-(2)).`,
  };
}

/**
 * Calculates statutory payout in lieu of unused annual leave upon CONTRACT TERMINATION under Article 80(2).
 * 
 * NOTE: Under Article 80(1), cash buyouts during active employment are strictly prohibited (null and void).
 * Daily wage is computed as Basic Salary / 26 (standard statutory working days per month in Ethiopia).
 */
export function calculateTerminationLeavePayout(
  basicMonthlySalary: number,
  unusedAnnualLeaveDays: number,
  workingDaysDivisor: number = 26
): {
  isPermitted: boolean;
  legalCondition: string;
  dailyWage: number;
  unusedDays: number;
  grossPayout: number;
  formula: string;
} {
  const dailyWage = basicMonthlySalary > 0 ? Number((basicMonthlySalary / workingDaysDivisor).toFixed(2)) : 0;
  const grossPayout = Number((dailyWage * Math.max(0, unusedAnnualLeaveDays)).toFixed(2));

  return {
    isPermitted: true,
    legalCondition: "Allowed strictly upon final contract termination (Article 80(2)). Prohibited during active service (Article 80(1)).",
    dailyWage,
    unusedDays: unusedAnnualLeaveDays,
    grossPayout,
    formula: `${unusedAnnualLeaveDays} days × (${basicMonthlySalary.toLocaleString()} ETB / ${workingDaysDivisor} days) = ${grossPayout.toLocaleString()} ETB`,
  };
}

/**
 * Calculates statutory 3-tier sick leave pay distribution under Article 86.
 * 
 * Statutory 6-month limit within a rolling 12-month period:
 * - Days 1 to 30: 100% of regular wages
 * - Days 31 to 90: 50% of regular wages
 * - Days 91 to 180: 0% / Unpaid
 * - Exceeded (> 180): Exceeds statutory 6-month entitlement (requires medical board review)
 */
export interface SickLeaveTierDistribution {
  requestedDays: number;
  priorSickDaysInLast12Months: number;
  cumulativeDaysAfterRequest: number;
  tier1Days100Percent: number; // Days 1-30
  tier2Days50Percent: number;  // Days 31-90
  tier3DaysUnpaid: number;     // Days 91-180
  exceededDays: number;        // Over 180 days
  estimatedPayPercentage: number;
  estimatedWagePayable: number;
  explanation: string;
  statutoryLimitReached: boolean;
}

export function calculateSickLeavePayTiers(
  priorSickDaysInLast12Months: number,
  requestedDays: number,
  basicMonthlySalary: number = 0
): SickLeaveTierDistribution {
  const prior = Math.max(0, priorSickDaysInLast12Months);
  const req = Math.max(0, requestedDays);
  const dailyWage = basicMonthlySalary > 0 ? basicMonthlySalary / 26 : 0;

  let remainingReq = req;
  let currentDay = prior;

  let tier1 = 0;
  let tier2 = 0;
  let tier3 = 0;
  let exceeded = 0;

  while (remainingReq > 0) {
    if (currentDay < 30) {
      // Days 1-30: 100% pay
      const availInTier1 = 30 - currentDay;
      const take = Math.min(remainingReq, availInTier1);
      tier1 += take;
      currentDay += take;
      remainingReq -= take;
    } else if (currentDay < 90) {
      // Days 31-90: 50% pay
      const availInTier2 = 90 - currentDay;
      const take = Math.min(remainingReq, availInTier2);
      tier2 += take;
      currentDay += take;
      remainingReq -= take;
    } else if (currentDay < 180) {
      // Days 91-180: 0% pay (unpaid)
      const availInTier3 = 180 - currentDay;
      const take = Math.min(remainingReq, availInTier3);
      tier3 += take;
      currentDay += take;
      remainingReq -= take;
    } else {
      // Exceeds 180 days (6 months statutory maximum)
      exceeded += remainingReq;
      currentDay += remainingReq;
      remainingReq = 0;
    }
  }

  const cumulative = prior + req;
  const payableDaysEquivalent = tier1 * 1.0 + tier2 * 0.5;
  const estimatedWagePayable = Number((payableDaysEquivalent * dailyWage).toFixed(2));
  const estimatedPayPercentage = req > 0 ? Math.round((payableDaysEquivalent / req) * 100) : 0;

  const parts: string[] = [];
  if (tier1 > 0) parts.push(`${tier1}d @ 100% pay`);
  if (tier2 > 0) parts.push(`${tier2}d @ 50% pay`);
  if (tier3 > 0) parts.push(`${tier3}d unpaid`);
  if (exceeded > 0) parts.push(`${exceeded}d exceeds 6-month statutory limit`);

  return {
    requestedDays: req,
    priorSickDaysInLast12Months: prior,
    cumulativeDaysAfterRequest: cumulative,
    tier1Days100Percent: tier1,
    tier2Days50Percent: tier2,
    tier3DaysUnpaid: tier3,
    exceededDays: exceeded,
    estimatedPayPercentage,
    estimatedWagePayable,
    explanation: parts.join(", ") || "0 days",
    statutoryLimitReached: cumulative >= 180,
  };
}

/**
 * Calculates suspension of Annual Leave due to Inpatient Sickness under Article 84.
 * When a worker on annual leave requires hospital inpatient care, annual leave is suspended
 * and converted to sick leave for the hospital period.
 */
export function calculateInpatientAnnualLeaveSuspension(
  annualLeaveStart: Date | string,
  annualLeaveEnd: Date | string,
  hospitalizationStart: Date | string,
  hospitalizationEnd: Date | string
): {
  isValidSuspension: boolean;
  overlapDays: number;
  remainingAnnualLeaveDays: number;
  explanation: string;
} {
  const alStart = new Date(annualLeaveStart);
  const alEnd = new Date(annualLeaveEnd);
  const hospStart = new Date(hospitalizationStart);
  const hospEnd = new Date(hospitalizationEnd);

  if (isNaN(alStart.getTime()) || isNaN(alEnd.getTime()) || isNaN(hospStart.getTime()) || isNaN(hospEnd.getTime())) {
    return {
      isValidSuspension: false,
      overlapDays: 0,
      remainingAnnualLeaveDays: 0,
      explanation: "Invalid date format provided.",
    };
  }

  // Determine overlap window
  const effectiveStart = hospStart > alStart ? hospStart : alStart;
  const effectiveEnd = hospEnd < alEnd ? hospEnd : alEnd;

  if (effectiveEnd < effectiveStart) {
    return {
      isValidSuspension: false,
      overlapDays: 0,
      remainingAnnualLeaveDays: 0,
      explanation: "Hospitalization dates do not overlap with the scheduled annual leave period.",
    };
  }

  const overlapDays = Math.ceil((effectiveEnd.getTime() - effectiveStart.getTime()) / (1000 * 3600 * 24)) + 1;
  const totalAnnualDays = Math.ceil((alEnd.getTime() - alStart.getTime()) / (1000 * 3600 * 24)) + 1;
  const remainingAnnualLeaveDays = Math.max(0, totalAnnualDays - overlapDays);

  return {
    isValidSuspension: true,
    overlapDays,
    remainingAnnualLeaveDays,
    explanation: `Article 84: ${overlapDays} days of hospitalization converted from Annual Leave to Sick Leave. ${remainingAnnualLeaveDays} days of annual leave restored to balance.`,
  };
}

/**
 * Validates a leave application against Ethiopian statutory labor rules.
 */
export function validateLeaveApplication(
  employee: {
    id: string;
    gender?: string | null;
    hireDate: Date | string;
    basicSalary: number;
  },
  leaveType: string,
  startDateInput: Date | string,
  endDateInput: Date | string,
  options?: {
    medicalCertNo?: string | null;
    hospitalName?: string | null;
    priorSickDaysInLast12Months?: number;
    annualLeaveBalanceRemaining?: number;
  }
): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  durationDays: number;
  payTierSummary?: string;
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const startDate = new Date(startDateInput);
  const endDate = new Date(endDateInput);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    errors.push("Invalid start or end date.");
    return { isValid: false, errors, warnings, durationDays: 0 };
  }

  if (endDate < startDate) {
    errors.push("End date cannot precede start date.");
    return { isValid: false, errors, warnings, durationDays: 0 };
  }

  const durationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;

  // Gender Restrictions
  const category = LEAVE_REGULATIONS_PROCLAMATION_1156[leaveType];
  if (!category) {
    errors.push(`Unrecognized leave classification: ${leaveType}`);
    return { isValid: false, errors, warnings, durationDays };
  }

  if (category.genderRestriction === "FEMALE_ONLY") {
    const gender = employee.gender?.toUpperCase();
    if (gender && gender !== "FEMALE" && gender !== "F") {
      errors.push(`Article 88: Maternity Leave is statutory entitlement for female employees only.`);
    }
  }

  if (category.genderRestriction === "MALE_ONLY") {
    const gender = employee.gender?.toUpperCase();
    if (gender && gender !== "MALE" && gender !== "M") {
      errors.push(`Article 81(2): Paternity Leave is statutory entitlement for male employees only.`);
    }
  }

  // Duration Cap Checks
  if (leaveType === "PATERNITY" && durationDays > 3) {
    warnings.push(`Article 81(2): Paternity leave is capped at 3 consecutive days. Requested: ${durationDays} days.`);
  }

  if (leaveType === "FAMILY_EVENT" && durationDays > 3) {
    warnings.push(`Article 81(1): Family events / bereavement leave is 3 working days with pay. Additional days may be unpaid (Art. 81(3)).`);
  }

  if (leaveType === "MATERNITY" && durationDays > 120) {
    warnings.push(`Article 88: Standard maternity leave is 120 consecutive days (30 pre-natal + 90 post-natal).`);
  }

  // Sick Leave Medical Certificate Requirement
  if (leaveType === "SICK") {
    if (!options?.medicalCertNo) {
      warnings.push("Article 85(2): Medical sick leave requires a valid medical certificate issued by a recognized health institution.");
    }
    const priorSick = options?.priorSickDaysInLast12Months || 0;
    const tier = calculateSickLeavePayTiers(priorSick, durationDays, employee.basicSalary);
    if (tier.statutoryLimitReached) {
      errors.push(`Article 86(1): Aggregate sick leave exceeds the 6-month (180-day) statutory threshold in a 12-month period.`);
    } else if (tier.tier2Days50Percent > 0 || tier.tier3DaysUnpaid > 0) {
      warnings.push(`Article 86(2) Pay Split: ${tier.explanation}.`);
    }
  }

  // Annual Leave Balance Check
  if (leaveType === "ANNUAL" && options?.annualLeaveBalanceRemaining !== undefined) {
    if (durationDays > options.annualLeaveBalanceRemaining) {
      warnings.push(
        `Requested annual vacation (${durationDays} days) exceeds available accrued balance (${options.annualLeaveBalanceRemaining} days).`
      );
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    durationDays,
  };
}

/**
 * Generates an official Leave Application / Certificate reference number (Model LR-01).
 * Format: `LR-YYYY-XXXX`
 */
export function generateLeaveCertificateNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `LR-${year}-${padded}`;
}
