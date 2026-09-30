/**
 * Ethiopian Labour Proclamation No. 1156/2019 Statutory Severance Pay & Clearance Engine
 * Modeled for TNT Construction & Trading Enterprise Operations
 * 
 * Statutory References:
 * - Article 39: General Grounds for Severance Pay (የሥራ ስንብት ክፍያ ስለሚከፈልበት ሁኔታ)
 *   Entitled when contract terminates due to:
 *   - Reduction of workforce / redundancy (Art. 28(2) & 29)
 *   - Closure or bankruptcy of the enterprise (Art. 24(4))
 *   - Worker resignation due to employer's grave breach, assault, or sexual harassment
 *   - Certified physical/mental incapacity or health unfitness (Art. 28(1)(b))
 *   - Death of the worker (payable to lawful dependents)
 *   - Contract completion/expiration where renewal is refused without cause
 *   - (Note: Dismissal under Article 27 for grave misconduct forfeits severance pay).
 * 
 * - Article 40: Amount of Severance Pay (የሥራ ስንብት ክፍያ መጠን)
 *   1. First Year: 30 times the average daily wage for the first completed year of service.
 *   2. Under One Year: Proportional to the length of service.
 *   3. Subsequent Years: One-third of the first year (10 times daily wage) for every additional year of service.
 *   4. Maximum Ceiling: Total severance pay shall not exceed twelve (12) months' wages (Art. 40(2)).
 *   5. Bankruptcy Limit: Where termination is due to enterprise closure or bankruptcy, cap is 60 days' wages (Art. 40(3)).
 * 
 * - Article 44: Compensation for Unlawful Termination (ያለአግባብ ለተቋረጠ ውል የሚከፈል ካሳ)
 * - Article 45: Certificate of Service (የሥራ ልምድ እና የስንብት ምስክር ወረቀት)
 *   - Mandatory document stating job position, length of service, and wages paid.
 *   - Mandatory statutory safeguard: Strictly NO derogatory or prejudicial remarks (Art. 45(2)).
 * 
 * - Article 80(2): Terminal Encashment of Accrued Unused Annual Leave (ያልተወሰደ የዓመት ዕረፍት ክፍያ)
 */

export const STATUTORY_WORKING_DAYS_MONTH = 26;

export interface TerminationTypeDefinition {
  code: string;
  nameEn: string;
  nameAm: string;
  severanceEligible: boolean;
  statutoryBasis: string;
  descriptionEn: string;
  descriptionAm: string;
  badgeClass: string;
}

export const STATUTORY_TERMINATION_TYPES: Record<string, TerminationTypeDefinition> = {
  EXPIRY_OF_CONTRACT: {
    code: "EXPIRY",
    nameEn: "Expiration of Definite Period Contract",
    nameAm: "የተወሰነ ጊዜ የሥራ ውል መጠናቀቅ",
    severanceEligible: true,
    statutoryBasis: "Labour Proclamation 1156/2019 Art. 24(1) & Art. 39",
    descriptionEn: "Completion of project-specific contract or agreed fixed-term employment term.",
    descriptionAm: "በውሉ ውስጥ የተመለከተው የተወሰነ የሥራ ጊዜ ወይም የተወሰነው የፕሮጀክት ሥራ ሲጠናቀቅ።",
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
  },
  REDUCTION_OF_WORKFORCE: {
    code: "REDUNDANCY",
    nameEn: "Reduction of Workforce / Redundancy",
    nameAm: "የሠራተኞች ቅነሳ (አዋጅ ቁጥር 1156 አንቀጽ 28ና 29)",
    severanceEligible: true,
    statutoryBasis: "Labour Proclamation 1156/2019 Art. 28(2), 29 & Art. 39(1)(a)",
    descriptionEn: "Operational downsizing due to project completion, technology change, or economic contraction.",
    descriptionAm: "በሥራ መቀነስ፣ ፕሮጀክት በመጠናቀቅ ወይም በቴክኖሎጂ ለውጥ ምክንያት የሚደረግ ይፋዊ የሠራተኞች ቅነሳ።",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  },
  RESIGNATION: {
    code: "RESIGNATION",
    nameEn: "Voluntary Employee Resignation",
    nameAm: "በገዛ ፈቃድ የሥራ ውል ማቋረጥ",
    severanceEligible: false,
    statutoryBasis: "Labour Proclamation 1156/2019 Art. 31 & Art. 32",
    descriptionEn: "Voluntary departure initiated by worker with statutory 30-day notice. Receives unused leave payout.",
    descriptionAm: "ሠራተኛው በገዛ ፈቃዱ የ30 ቀናት የቅድሚያ ማስጠንቀቂያ በመስጠት ሥራ ሲለቅ (የዓመት ዕረፍት ብቻ ይከፈለዋል)።",
    badgeClass: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
  },
  RETIREMENT: {
    code: "RETIREMENT",
    nameEn: "Statutory Pension Retirement",
    nameAm: "በጡረታ ዕድሜ ምክንያት የተደረገ ስንብት",
    severanceEligible: true,
    statutoryBasis: "POEPA Proclamation 1268/2022 & Art. 39",
    descriptionEn: "Attainment of national statutory retirement age (60 years) transitioning to POEPA public/private pension.",
    descriptionAm: "በሕጉ የተወሰነው የጡረታ መውጫ ዕድሜ (60 ዓመት) ላይ በመድረሱ ምክንያት የተደረገ ስንብት።",
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
  },
  MEDICAL_INCAPACITY: {
    code: "MEDICAL",
    nameEn: "Certified Medical / Physical Incapacity",
    nameAm: "በጤና እክል ወይም በአካ ጉዳት ምክንያት",
    severanceEligible: true,
    statutoryBasis: "Labour Proclamation 1156/2019 Art. 28(1)(b) & Art. 39(1)(d)",
    descriptionEn: "Inability to perform contractual duties due to prolonged illness or disability certified by medical board.",
    descriptionAm: "በሕክምና ቦርድ በተረጋገጠ የጤና መታወክ ወይም አካል ጉዳት ምክንያት መደበኛ ሥራን ማከናወን አለመቻል ሲረጋገጥ።",
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
  },
  DISMISSAL_WITHOUT_NOTICE: {
    code: "DISMISSAL_ART27",
    nameEn: "Summary Dismissal without Notice (Article 27)",
    nameAm: "ያለ ማስጠንቀቂያ ከሥራ ማሰናበት (አንቀጽ 27)",
    severanceEligible: false,
    statutoryBasis: "Labour Proclamation 1156/2019 Art. 27",
    descriptionEn: "Termination for grave misconduct under Article 27. Severance pay strictly forfeited by law.",
    descriptionAm: "በአዋጅ አንቀጽ 27 በተዘረዘሩ ከባድ የዲሲፕሊን ጥፋቶች ምክንያት የተደረገ ስንብት፤ የሥራ ስንብት ክፍያ አይከፈልም።",
    badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
  },
  TERMINATION_WITH_NOTICE: {
    code: "TERMINATION_NOTICE",
    nameEn: "Termination with Notice (Article 28)",
    nameAm: "የማስጠንቀቂያ ጊዜ ተሰጥቶ ውል ማቋረጥ (አንቀጽ 28)",
    severanceEligible: true,
    statutoryBasis: "Labour Proclamation 1156/2019 Art. 28 & Art. 39",
    descriptionEn: "Employer-initiated termination with statutory notice period (loss of capacity or organizational reasons).",
    descriptionAm: "በአሠሪው አነሳሽነት ሕጋዊ የማስጠንቀቂያ ጊዜ ተሰጥቶ የሚደረግ የሥራ ውል ስንብት።",
    badgeClass: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800",
  },
  DEATH: {
    code: "DEATH",
    nameEn: "Decease of Employee (Payable to Heirs)",
    nameAm: "በሞት ምክንያት የሥራ ውል መቋረጥ (ለህጋዊ ወራሾች የሚከፈል)",
    severanceEligible: true,
    statutoryBasis: "Labour Proclamation 1156/2019 Art. 39(1)(e)",
    descriptionEn: "Termination due to death of employee. Full severance and leave payouts transferred to legal heirs.",
    descriptionAm: "የሠራተኛው ሞት ሲያጋጥም የሚቋረጥ ውል፤ የሥራ ስንብትና የዕረፍት ክፍያ ለሕጋዊ ወራሾች ይከፈላል።",
    badgeClass: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-300 dark:border-gray-700",
  },
};

/**
 * Calculates statutory regular daily wage based on 26-day Ethiopian labor standard.
 * Formula: Basic Monthly Salary / 26
 */
export function calculateStatutoryDailyWage(basicMonthlySalary: number): number {
  const base = Math.max(0, basicMonthlySalary);
  return Number((base / STATUTORY_WORKING_DAYS_MONTH).toFixed(2));
}

export interface StatutorySeveranceCalculation {
  tenureYears: number;
  tenureMonths: number;
  totalDaysWorked: number;
  dailyWage: number;
  isSeveranceEligible: boolean;
  severanceDays: number;
  severancePay: number;
  cappedByCeiling: boolean;
  ceilingAmount: number;
  unusedLeaveDays: number;
  unusedLeavePayout: number;
  noticeDays: number;
  noticePay: number;
  grossTerminalBenefit: number;
  deductions: number;
  netTerminalPay: number;
}

/**
 * Computes exact statutory severance pay and terminal benefits under Ethiopian Labour Proclamation No. 1156/2019.
 * 
 * Rules:
 * - 1st Year: 30 days daily wage (or proportional if < 1 year)
 * - Subsequent Years: +10 days daily wage for each additional year (1/3 of first year)
 * - Maximum Ceiling: 12 months' basic salary (Art. 40(2))
 * - Terminal leave payout: unusedLeaveDays * dailyWage (Art. 80(2))
 */
export function calculateStatutorySeverance(
  basicMonthlySalary: number,
  hireDate: Date,
  terminationDate: Date,
  terminationType: string,
  options: {
    unusedLeaveDays?: number;
    noticeDays?: number;
    deductions?: number;
    isBankruptcy?: boolean;
  } = {}
): StatutorySeveranceCalculation {
  const dailyWage = calculateStatutoryDailyWage(basicMonthlySalary);

  const diffMs = Math.max(0, terminationDate.getTime() - hireDate.getTime());
  const totalDaysWorked = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const exactYears = totalDaysWorked / 365.25;
  const tenureYears = Math.floor(exactYears);
  const tenureMonths = Math.floor((exactYears - tenureYears) * 12);

  const termDef = STATUTORY_TERMINATION_TYPES[terminationType];
  const isSeveranceEligible = termDef ? termDef.severanceEligible : false;

  let severanceDays = 0;

  if (isSeveranceEligible) {
    if (exactYears < 1) {
      // Proportional to the length of service (Art. 40(1))
      severanceDays = Number((30 * exactYears).toFixed(2));
    } else {
      // 30 days for 1st year + 10 days for each additional year
      const additionalYears = exactYears - 1;
      severanceDays = Number((30 + 10 * additionalYears).toFixed(2));
    }
  }

  let severancePay = Number((severanceDays * dailyWage).toFixed(2));

  // Statutory Ceiling: 12 months wages (Art. 40(2)) or 60 days if bankruptcy (Art. 40(3))
  const maxCeiling = options.isBankruptcy
    ? Number((60 * dailyWage).toFixed(2))
    : Number((basicMonthlySalary * 12).toFixed(2));

  let cappedByCeiling = false;
  if (severancePay > maxCeiling) {
    severancePay = maxCeiling;
    cappedByCeiling = true;
  }

  // Unused annual leave encashment (Art. 80(2))
  const unusedLeaveDays = Math.max(0, Number(options.unusedLeaveDays || 0));
  const unusedLeavePayout = Number((unusedLeaveDays * dailyWage).toFixed(2));

  // Notice pay if applicable (Art. 44)
  const noticeDays = Math.max(0, Number(options.noticeDays || 0));
  const noticePay = Number((noticeDays * dailyWage).toFixed(2));

  const grossTerminalBenefit = Number(
    (severancePay + unusedLeavePayout + noticePay).toFixed(2)
  );
  const deductions = Math.max(0, Number(options.deductions || 0));
  const netTerminalPay = Number(Math.max(0, grossTerminalBenefit - deductions).toFixed(2));

  return {
    tenureYears,
    tenureMonths,
    totalDaysWorked,
    dailyWage,
    isSeveranceEligible,
    severanceDays,
    severancePay,
    cappedByCeiling,
    ceilingAmount: maxCeiling,
    unusedLeaveDays,
    unusedLeavePayout,
    noticeDays,
    noticePay,
    grossTerminalBenefit,
    deductions,
    netTerminalPay,
  };
}

/**
 * 6-Department Property Handover Scopes
 */
export const CLEARANCE_DEPARTMENTS = [
  {
    key: "siteTools",
    code: "DEPT-TOOLS",
    nameEn: "Project Site Tools & PPE",
    nameAm: "የሳይት መሣሪያዎችና ደህንነት አልባሳት",
    descriptionEn: "Hard hat, harness, survey equipment, walkie-talkie, toolboxes, measuring instruments",
    clearedField: "siteToolsCleared",
    officerField: "siteToolsOfficer",
  },
  {
    key: "store",
    code: "DEPT-STORE",
    nameEn: "Warehouse & Store Custody",
    nameAm: "የግንባታ ዕቃ መጋዘንና ስቶር",
    descriptionEn: "Store issue vouchers, keys, spare parts custody, unreturned consumable items",
    clearedField: "storeInventoryCleared",
    officerField: "storeKeeperOfficer",
  },
  {
    key: "fleet",
    code: "DEPT-FLEET",
    nameEn: "Heavy Machinery & Fleet Yard",
    nameAm: "ማሽነሪና ተሽከርካሪ አስተዳደር",
    descriptionEn: "Vehicle / machinery keys, fuel cards, trip logbooks, equipment service cards",
    clearedField: "fleetTransportCleared",
    officerField: "fleetOfficer",
  },
  {
    key: "finance",
    code: "DEPT-FINANCE",
    nameEn: "Finance & Accounts Section",
    nameAm: "ፋይናንስና ሂሳብ ክፍል",
    descriptionEn: "Petty cash float liquidation, travel per diem advances, staff loan settlement",
    clearedField: "financeSettled",
    officerField: "financeOfficer",
  },
  {
    key: "it",
    code: "DEPT-IT",
    nameEn: "ICT & Digital Infrastructure",
    nameAm: "ኢንፎርሜሽን ቴክኖሎጂ (ICT)",
    descriptionEn: "Corporate laptop, monitor, ERP system credentials, corporate SIM, email deactivated",
    clearedField: "itAccessRevoked",
    officerField: "itOfficer",
  },
  {
    key: "security",
    code: "DEPT-SECURITY",
    nameEn: "General Service & Security",
    nameAm: "ጠቅላላ አገልግሎትና የጊቢ ደህንነት",
    descriptionEn: "Compound gate pass, employee ID badge, locker keys, company uniform handover",
    clearedField: "securityPassReturned",
    officerField: "securityOfficer",
  },
] as const;

/**
 * Generates official clearance voucher & service certificate number (Model TC-01).
 * Format: `TC-YYYY-XXXX`
 */
export function generateClearanceNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `TC-${year}-${padded}`;
}
