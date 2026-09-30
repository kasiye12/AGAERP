/**
 * Ethiopian Labour Proclamation No. 1156/2019 Statutory Overtime & Site Timekeeping Engine
 * Modeled for TNT Construction & Trading Enterprise Operations
 * 
 * Statutory References:
 * - Article 61: Maximum normal working hours (8 hours/day or 48 hours/week)
 * - Article 66: Definition of overtime work
 * - Article 67: Statutory limitation on overtime (Max 4 hrs/day, 12 hrs/week)
 * - Article 68: Four Statutory Overtime Pay Multipliers:
 *    1. Day Overtime (06:00 - 22:00) @ 1.25x (Art. 68(1)(a))
 *    2. Night Overtime (22:00 - 06:00) @ 1.50x (Art. 68(1)(b))
 *    3. Weekly Rest Day Overtime (Sundays) @ 2.00x (Art. 68(1)(c))
 *    4. Public Holiday Overtime @ 2.50x (Art. 68(1)(d))
 * 
 * Standard Monthly Working Hours:
 * - 26 working days / month x 8 hours/day = 208 standard productive hours / month
 */

export const STATUTORY_WORKING_DAYS_MONTH = 26;
export const STATUTORY_WORKING_HOURS_DAY = 8;
export const STATUTORY_MONTHLY_HOURS_DIVISOR = 208; // 26 * 8

export const MAX_DAILY_OVERTIME_HOURS = 4;
export const MAX_WEEKLY_OVERTIME_HOURS = 12;

export interface OvertimeTierDefinition {
  id: string;
  code: string;
  nameEn: string;
  nameAm: string;
  multiplier: number;
  statutoryArticle: string;
  timeWindowEn: string;
  timeWindowAm: string;
  descriptionEn: string;
  descriptionAm: string;
  badgeClass: string;
}

export const STATUTORY_OVERTIME_TIERS: Record<string, OvertimeTierDefinition> = {
  DAY: {
    id: "DAY",
    code: "OT-DAY",
    nameEn: "Day Overtime Work",
    nameAm: "የቀን ትርፍ ሰዓት",
    multiplier: 1.25,
    statutoryArticle: "Article 68(1)(a)",
    timeWindowEn: "06:00 AM – 10:00 PM (Normal Day Window)",
    timeWindowAm: "ከጠዋቱ 12:00 እስከ ምሽቱ 4:00 ሰዓት",
    descriptionEn: "Work executed between 6:00 AM and 10:00 PM in excess of normal daily shift. Paid at 1.25x the regular hourly rate.",
    descriptionAm: "በመደበኛ የሥራ ሰዓት ላይ ከጠዋቱ 12:00 እስከ ምሽቱ 4:00 ሰዓት የተሠራ ተጨማሪ የሥራ ሰዓት፤ በመደበኛ የሰዓት ክፍያ 1.25 እጥፍ (125%) ይሰላል።",
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
  },
  NIGHT: {
    id: "NIGHT",
    code: "OT-NIGHT",
    nameEn: "Night Overtime Work",
    nameAm: "የምሽት / የሌሊት ትርፍ ሰዓት",
    multiplier: 1.50,
    statutoryArticle: "Article 68(1)(b)",
    timeWindowEn: "10:00 PM – 06:00 AM (Night Shift Window)",
    timeWindowAm: "ከምሽቱ 4:00 እስከ ጠዋቱ 12:00 ሰዓት",
    descriptionEn: "Work executed between 10:00 PM and 6:00 AM. Paid at 1.50x the regular hourly rate.",
    descriptionAm: "ከምሽቱ 4:00 እስከ ጠዋቱ 12:00 ሰዓት የተሠራ የሌሊት ትርፍ ሰዓት፤ በመደበኛ የሰዓት ክፍያ 1.50 እጥፍ (150%) ይሰላል።",
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
  },
  REST_DAY: {
    id: "REST_DAY",
    code: "OT-REST",
    nameEn: "Weekly Rest Day Work",
    nameAm: "የሳምንት የዕረፍት ቀን ትርፍ ሰዓት",
    multiplier: 2.00,
    statutoryArticle: "Article 68(1)(c)",
    timeWindowEn: "Designated Weekly Rest Day (Sunday / 24h Rest)",
    timeWindowAm: "በሳምንቱ የዕረፍት ቀን (እሑድ)",
    descriptionEn: "Work performed on the employee's weekly rest day (Sunday or designated day). Paid at 2.00x the regular hourly rate.",
    descriptionAm: "በሳምንቱ የዕረፍት ቀን (እሑድ) የተሠራ የትርፍ ሰዓት ሥራ፤ በመደበኛ የሰዓት ክፍያ 2.00 እጥፍ (200%) ይሰላል።",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  },
  HOLIDAY: {
    id: "HOLIDAY",
    code: "OT-HOLIDAY",
    nameEn: "Public Holiday Work",
    nameAm: "የሕዝብ በዓላት ቀን ትርፍ ሰዓት",
    multiplier: 2.50,
    statutoryArticle: "Article 68(1)(d)",
    timeWindowEn: "Official Ethiopian Gazetted Public Holidays",
    timeWindowAm: "በሕግ በተደነገጉ የሕዝብ በዓላት ቀን",
    descriptionEn: "Work executed on statutory national public holidays. Paid at 2.50x the regular hourly rate.",
    descriptionAm: "በሕግ በተደነገጉ የሕዝብ በዓላት ቀን የተሠራ የትርፍ ሰዓት ሥራ፤ በመደበኛ የሰዓት ክፍያ 2.50 እጥፍ (250%) ይሰላል።",
    badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
  },
};

/**
 * Calculates the statutory regular hourly wage for an employee.
 * Formula: Basic Monthly Salary / 208 hours
 */
export function calculateRegularHourlyRate(basicMonthlySalary: number): number {
  const base = Math.max(0, basicMonthlySalary);
  return Number((base / STATUTORY_MONTHLY_HOURS_DIVISOR).toFixed(2));
}

export interface TierOvertimeCalculation {
  tier: OvertimeTierDefinition;
  rawHours: number;
  multiplier: number;
  effectiveWeightedHours: number;
  totalPay: number;
}

export interface StatutoryOvertimeResult {
  hourlyRate: number;
  basicMonthlySalary: number;
  totalRawOtHours: number;
  totalEffectiveHours: number;
  grossOtPay: number;
  averageMultiplier: number;
  tiers: {
    day: TierOvertimeCalculation;
    night: TierOvertimeCalculation;
    restDay: TierOvertimeCalculation;
    holiday: TierOvertimeCalculation;
  };
  totalEarningsWithSalary: number;
  complianceWarning?: string | null;
}

/**
 * Computes exact 4-tier statutory overtime compensation under Proclamation 1156/2019.
 */
export function calculateStatutoryOvertime(
  basicMonthlySalary: number,
  hours: {
    dayOtHours?: number;
    nightOtHours?: number;
    restDayOtHours?: number;
    holidayOtHours?: number;
  }
): StatutoryOvertimeResult {
  const hourlyRate = calculateRegularHourlyRate(basicMonthlySalary);

  const dayHours = Math.max(0, Number(hours.dayOtHours || 0));
  const nightHours = Math.max(0, Number(hours.nightOtHours || 0));
  const restHours = Math.max(0, Number(hours.restDayOtHours || 0));
  const holidayHours = Math.max(0, Number(hours.holidayOtHours || 0));

  const dayPay = Number((dayHours * STATUTORY_OVERTIME_TIERS.DAY.multiplier * hourlyRate).toFixed(2));
  const nightPay = Number((nightHours * STATUTORY_OVERTIME_TIERS.NIGHT.multiplier * hourlyRate).toFixed(2));
  const restPay = Number((restHours * STATUTORY_OVERTIME_TIERS.REST_DAY.multiplier * hourlyRate).toFixed(2));
  const holidayPay = Number((holidayHours * STATUTORY_OVERTIME_TIERS.HOLIDAY.multiplier * hourlyRate).toFixed(2));

  const totalRawOtHours = Number((dayHours + nightHours + restHours + holidayHours).toFixed(1));
  const totalEffectiveHours = Number(
    (
      dayHours * STATUTORY_OVERTIME_TIERS.DAY.multiplier +
      nightHours * STATUTORY_OVERTIME_TIERS.NIGHT.multiplier +
      restHours * STATUTORY_OVERTIME_TIERS.REST_DAY.multiplier +
      holidayHours * STATUTORY_OVERTIME_TIERS.HOLIDAY.multiplier
    ).toFixed(2)
  );

  const grossOtPay = Number((dayPay + nightPay + restPay + holidayPay).toFixed(2));
  const averageMultiplier =
    totalRawOtHours > 0 ? Number((totalEffectiveHours / totalRawOtHours).toFixed(2)) : 0;

  const totalEarningsWithSalary = Number((basicMonthlySalary + grossOtPay).toFixed(2));

  // Statutory Compliance Check (Art. 67: max 12 hrs/week ~ 48-52 hrs/month limit alert)
  let complianceWarning: string | null = null;
  if (totalRawOtHours > 48) {
    complianceWarning = `Art. 67 Statutory Warning: Monthly overtime (${totalRawOtHours} hrs) exceeds the standard monthly equivalent threshold of 48 hours (max 12 hrs/week). Immediate site audit required.`;
  }

  return {
    hourlyRate,
    basicMonthlySalary,
    totalRawOtHours,
    totalEffectiveHours,
    grossOtPay,
    averageMultiplier,
    tiers: {
      day: {
        tier: STATUTORY_OVERTIME_TIERS.DAY,
        rawHours: dayHours,
        multiplier: STATUTORY_OVERTIME_TIERS.DAY.multiplier,
        effectiveWeightedHours: Number((dayHours * STATUTORY_OVERTIME_TIERS.DAY.multiplier).toFixed(2)),
        totalPay: dayPay,
      },
      night: {
        tier: STATUTORY_OVERTIME_TIERS.NIGHT,
        rawHours: nightHours,
        multiplier: STATUTORY_OVERTIME_TIERS.NIGHT.multiplier,
        effectiveWeightedHours: Number((nightHours * STATUTORY_OVERTIME_TIERS.NIGHT.multiplier).toFixed(2)),
        totalPay: nightPay,
      },
      restDay: {
        tier: STATUTORY_OVERTIME_TIERS.REST_DAY,
        rawHours: restHours,
        multiplier: STATUTORY_OVERTIME_TIERS.REST_DAY.multiplier,
        effectiveWeightedHours: Number((restHours * STATUTORY_OVERTIME_TIERS.REST_DAY.multiplier).toFixed(2)),
        totalPay: restPay,
      },
      holiday: {
        tier: STATUTORY_OVERTIME_TIERS.HOLIDAY,
        rawHours: holidayHours,
        multiplier: STATUTORY_OVERTIME_TIERS.HOLIDAY.multiplier,
        effectiveWeightedHours: Number((holidayHours * STATUTORY_OVERTIME_TIERS.HOLIDAY.multiplier).toFixed(2)),
        totalPay: holidayPay,
      },
    },
    totalEarningsWithSalary,
    complianceWarning,
  };
}

/**
 * Generates official time sheet reference number (Model TS-01).
 * Format: `TS-YYYY-XXXX`
 */
export function generateTimesheetNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `TS-${year}-${padded}`;
}
