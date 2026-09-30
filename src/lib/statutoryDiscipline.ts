/**
 * Ethiopian Labour Proclamation No. 1156/2019 Statutory Disciplinary & Code of Conduct Engine
 * Modeled for TNT Construction & Trading Enterprise Operations
 * 
 * Statutory References:
 * - Article 27: Termination of Contract of Employment without Notice (ያለ ማስጠንቀቂያ የሥራ ውል ስለሚቋረጥበት ሁኔታ)
 *   Subsections (1)(a) through (1)(k):
 *   - (a) Repeated and unjustified tardiness / absenteeism despite prior warnings
 *   - (b) Absence from work for more than 5 consecutive working days without valid justification
 *   - (c) Deceitful or fraudulent conduct in carrying out duties or commercial billing
 *   - (d) Misappropriation or theft of employer's property, funds, or materials
 *   - (e) Intentionally substandard output despite verified professional competence
 *   - (f) Responsibility for brawls, fighting, or physical violence at worksite
 *   - (g) Conviction of an offense involving moral turpitude or breach of trust
 *   - (h) Intentional or gross negligent damage to enterprise equipment, machinery, or structures
 *   - (i) Commission of safety violations endangering life, health, or site property
 *   - (j) Reporting to work intoxicated or consuming alcohol/narcotics on duty
 *   - (k) Other unlawful acts prohibited by collective agreement or enterprise bylaws
 *   - Subsections (3) & (4): Statutory time limit of 30 working days to institute measures.
 * 
 * - Article 30: Graduated Hierarchy of Disciplinary Sanctions (የዲሲፕሊን ቅጣት እርምጃዎች ቅደም ተከተል)
 *   1. Verbal Warning (የቃል ማስጠንቀቂያ)
 *   2. First Written Warning (የመጀመሪያ የጽሑፍ ማስጠንቀቂያ)
 *   3. Final Written Warning with Wage Deduction / Fine (ጥብቅ የጽሑፍ ማስጠንቀቂያ ከደመወዝ ቅጣት ጋር)
 *   4. Suspension without pay (ከደመወዝ ጋር ወይም ያለ ደመወዝ ከሥራ ማገድ)
 *   5. Summary Dismissal / Termination without Notice (ከሥራ ማሰናበት)
 */

export interface StatutoryOffenseDefinition {
  code: string;
  category: string;
  nameEn: string;
  nameAm: string;
  statutoryArticle: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  descriptionEn: string;
  descriptionAm: string;
  recommendedSanction: string;
}

export const STATUTORY_OFFENSE_CATEGORIES: Record<string, StatutoryOffenseDefinition> = {
  ABSENTEEISM_CONSECUTIVE: {
    code: "ABS_CONS",
    category: "ABSENTEEISM",
    nameEn: "Unjustified Absence Exceeding 5 Consecutive Days",
    nameAm: "ያለ በቂ ምክንያት ከተከታታይ 5 የሥራ ቀናት በላይ ከሥራ መቅረት",
    statutoryArticle: "Article 27(1)(b)",
    severity: "CRITICAL",
    descriptionEn: "Absence from work for more than 5 consecutive working days without notifying the employer or valid medical reason.",
    descriptionAm: "ያለ በቂ ምክንያት ወይም ማስታወቂያ ከተከታታይ 5 የሥራ ቀናት በላይ ከሥራ ገበታ መቅረት።",
    recommendedSanction: "SUMMARY_DISMISSAL",
  },
  ABSENTEEISM_REPEATED: {
    code: "ABS_REP",
    category: "ABSENTEEISM",
    nameEn: "Repeated Unexcused Tardiness or Absenteeism",
    nameAm: "ተደጋጋሚ እና ያልተፈቀደ የሥራ ሰዓት ማርፈድ ወይም መቅረት",
    statutoryArticle: "Article 27(1)(a)",
    severity: "MEDIUM",
    descriptionEn: "Unjustified tardiness or short absenteeism despite prior verbal or written warnings.",
    descriptionAm: "ማስጠንቀቂያ ተሰጥቶት ሳለ በተደጋጋሚ የሥራ ሰዓት ማርፈድ ወይም መቅረት።",
    recommendedSanction: "WRITTEN_WARNING",
  },
  EQUIPMENT_DAMAGE: {
    code: "EQ_DMG",
    category: "EQUIPMENT_DAMAGE",
    nameEn: "Intentional / Negligent Plant & Machinery Damage",
    nameAm: "በድርጅቱ መሣሪያዎችና ማሽነሪዎች ላይ ሆን ተብሎ ወይም በከባድ ቸልተኝነት ጉዳት ማድረስ",
    statutoryArticle: "Article 27(1)(h)",
    severity: "CRITICAL",
    descriptionEn: "Gross negligence or deliberate wrecking of heavy construction machinery, vehicles, or site equipment.",
    descriptionAm: "በከባድ ኮንስትራክሽን ማሽነሪዎች፣ ተሽከርካሪዎች ወይም መሣሪያዎች ላይ ሆን ተብሎ ወይም በከባድ ቸልተኝነት ጉዳት ማድረስ።",
    recommendedSanction: "SUMMARY_DISMISSAL",
  },
  SAFETY_VIOLATION: {
    code: "SAF_VIOL",
    category: "SAFETY_VIOLATION",
    nameEn: "Safety Protocol Breach Endangering Life or Works",
    nameAm: "የሰው ሕይወትን ወይም ንብረትን አደጋ ላይ የሚጥል የደህንነት ደንብ መተላለፍ",
    statutoryArticle: "Article 27(1)(i)",
    severity: "HIGH",
    descriptionEn: "Failure to use mandatory PPE, bypassing trench/scaffolding safety locks, or operating hazardous gear without authorization.",
    descriptionAm: "የግል ደህንነት መጠበቂያ (PPE) ባለመጠቀም ወይም የደህንነት መመሪያዎችን በመጣስ በሠራተኞች ሕይወት ወይም ንብረት ላይ አደጋ መፍጠር።",
    recommendedSanction: "FINAL_WARNING",
  },
  INTOXICATION_ON_DUTY: {
    code: "INTOX",
    category: "INTOXICATION",
    nameEn: "Reporting to Duty Intoxicated / Substance Abuse",
    nameAm: "በሥራ ገበታ ላይ በአልኮል ወይም አደንዛዥ ዕፅ ተጽዕኖ ሥር ሆኖ መገኘት",
    statutoryArticle: "Article 27(1)(j)",
    severity: "CRITICAL",
    descriptionEn: "Appearing for duty under the influence of alcohol, drugs, or consuming intoxicating substances at the construction site.",
    descriptionAm: "በሥራ ሰዓት እና በግንባታ ሳይት ውስጥ በአልኮል ወይም በአደንዛዥ እፅ ተጽዕኖ ስር ሆኖ መገኘት ወይም መጠቀም።",
    recommendedSanction: "SUMMARY_DISMISSAL",
  },
  FRAUD_THEFT: {
    code: "FRD_THF",
    category: "FRAUD_THEFT",
    nameEn: "Misappropriation of Enterprise Property or Funds",
    nameAm: "የድርጅቱን ገንዘብ፣ ነዳጅ ወይም የግንባታ ዕቃዎች መመዝበር ወይም መስረቅ",
    statutoryArticle: "Article 27(1)(d)",
    severity: "CRITICAL",
    descriptionEn: "Theft of diesel fuel, cement, rebar, tools, or fraudulent manipulation of store vouchers or timesheets.",
    descriptionAm: "የድርጅቱን ንብረት፣ ነዳጅ፣ የግንባታ ማቴሪያል መስረቅ ወይም የሰነድ ማጭበርበር መፈፀም።",
    recommendedSanction: "SUMMARY_DISMISSAL",
  },
  INSUBORDINATION: {
    code: "INSUB",
    category: "INSUBORDINATION",
    nameEn: "Insubordination & Refusal of Lawful Operational Directives",
    nameAm: "ሕጋዊ የሥራ ትዕዛዝን አለመቀበል እና አለመታዘዝ",
    statutoryArticle: "Article 30 / Enterprise Code",
    severity: "MEDIUM",
    descriptionEn: "Willful refusal to execute lawful, contractually aligned work directives issued by designated site supervisors.",
    descriptionAm: "በኃላፊዎች የሚሰጡ ሕጋዊ የሥራ መመሪያዎችንና የሳይት ትዕዛዞችን ሆን ብሎ ባለመቀበል እምቢተኝነት ማሳየት።",
    recommendedSanction: "WRITTEN_WARNING",
  },
  WORKPLACE_BRAWL: {
    code: "BRAWL",
    category: "WORKPLACE_BRAWL",
    nameEn: "Physical Brawl or Violent Disturbance on Site",
    nameAm: "በሥራ ቦታ ጠብ፣ ድብድብ ወይም ረብሻ መፍጠር",
    statutoryArticle: "Article 27(1)(f)",
    severity: "HIGH",
    descriptionEn: "Instigating or engaging in physical altercations, brawls, or violent disruptions within the site or enterprise premises.",
    descriptionAm: "በግንባታ ሳይት ወይም በድርጅቱ ቅጥር ጊቢ ውስጥ ጠብ መጫር፣ መደባደብ ወይም ሁከት መፍጠር።",
    recommendedSanction: "FINAL_WARNING",
  },
  NEGLIGENCE: {
    code: "NEGL",
    category: "NEGLIGENCE",
    nameEn: "Professional Negligence / Substandard Workmanship",
    nameAm: "የሥራ ቸልተኝነት እና የጥራት ደረጃውን ያልጠበቀ አሠራር",
    statutoryArticle: "Article 27(1)(e)",
    severity: "MEDIUM",
    descriptionEn: "Failure to follow technical specifications, causing rework or material wastage through carelessness.",
    descriptionAm: "የቴክኒክ መመሪያዎችን ባለመከተል የሥራ ብክነት ወይም የጥራት ጉድለት በቸልተኝነት ማስከተል።",
    recommendedSanction: "WRITTEN_WARNING",
  },
};

export interface StatutorySanctionTierDefinition {
  degree: number;
  code: string;
  nameEn: string;
  nameAm: string;
  validityMonths: number;
  descriptionEn: string;
  descriptionAm: string;
  badgeClass: string;
  statutoryBasis: string;
}

export const STATUTORY_SANCTION_TIERS: Record<string, StatutorySanctionTierDefinition> = {
  VERBAL_WARNING: {
    degree: 1,
    code: "SANCT-VERBAL",
    nameEn: "Verbal Warning",
    nameAm: "የቃል ማስጠንቀቂያ",
    validityMonths: 6,
    descriptionEn: "1st degree informal administrative admonition recorded in HR personnel file. Valid for 6 months.",
    descriptionAm: "የመጀመሪያ ደረጃ የቃል ማሳሰቢያና ምክር፤ ለ6 ወራት በሠራተኛው ማኅደር የሚቆይ።",
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    statutoryBasis: "Labour Proclamation 1156/2019 Article 30(1)",
  },
  WRITTEN_WARNING: {
    degree: 2,
    code: "SANCT-WRITTEN",
    nameEn: "First Written Warning",
    nameAm: "የመጀመሪያ የጽሑፍ ማስጠንቀቂያ",
    validityMonths: 12,
    descriptionEn: "2nd degree formal written warning with formal charge sheet. Valid for 12 months.",
    descriptionAm: "ሁለተኛ ደረጃ ይፋዊ የጽሑፍ ማስጠንቀቂያ፤ ለ12 ወራት በሠራተኛው ማኅደር የሚቆይ።",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    statutoryBasis: "Labour Proclamation 1156/2019 Article 30(2)",
  },
  FINAL_WARNING: {
    degree: 3,
    code: "SANCT-FINAL",
    nameEn: "Final Written Warning",
    nameAm: "የመጨረሻ ጥብቅ የጽሑፍ ማስጠንቀቂያ",
    validityMonths: 18,
    descriptionEn: "3rd degree stern warning with immediate threat of termination upon any future infraction.",
    descriptionAm: "ሦስተኛ ደረጃ ጥብቅ የማስጠንቀቂያ ደብዳቤ፤ ድርጊቱ ከተደገመ ወዲያውኑ ከሥራ የሚያሰናብት።",
    badgeClass: "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-300 dark:border-orange-800",
    statutoryBasis: "Labour Proclamation 1156/2019 Article 30(3)",
  },
  FINE_DEDUCTION: {
    degree: 3,
    code: "SANCT-FINE",
    nameEn: "Wage Fine / Deduction",
    nameAm: "የደመወዝ ቅጣት (ተቀናሽ)",
    validityMonths: 12,
    descriptionEn: "Monetary penalty deducted from monthly salary, calculated per statutory daily wage.",
    descriptionAm: "በሕጉ መሠረት ከመደበኛ ወርሃዊ ደመወዝ የሚቀነስ የገንዘብ ቅጣት።",
    badgeClass: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800",
    statutoryBasis: "Labour Proclamation 1156/2019 Article 30 / Enterprise Bylaws",
  },
  SUSPENSION: {
    degree: 3,
    code: "SANCT-SUSPEND",
    nameEn: "Suspension from Duty",
    nameAm: "ከሥራ እና ከደመወዝ ማገድ",
    validityMonths: 12,
    descriptionEn: "Temporary suspension from active work and remuneration pending inquiry or as formal sanction.",
    descriptionAm: "ጉዳዩ በኮሚቴ እስኪጣራ ወይም እንደ ቅጣት ለተወሰነ ጊዜ ከሥራ ገበታና ደመወዝ ታግዶ መቆየት።",
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
    statutoryBasis: "Labour Proclamation 1156/2019 Article 30 & Article 27",
  },
  SUMMARY_DISMISSAL: {
    degree: 4,
    code: "SANCT-DISMISS",
    nameEn: "Summary Dismissal (Termination without Notice)",
    nameAm: "ያለ ማስጠንቀቂያ ከሥራ ማሰናበት (ውል ማቋረጥ)",
    validityMonths: 999,
    descriptionEn: "Immediate termination of employment contract without notice or severance pay under Article 27.",
    descriptionAm: "በአዋጅ ቁጥር 1156/2019 አንቀጽ 27 መሠረት ያለምንም ማስጠንቀቂያና የሥራ ስንብት ክፍያ የሥራ ውል ማቋረጥ።",
    badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
    statutoryBasis: "Labour Proclamation 1156/2019 Article 27",
  },
};

/**
 * Calculates daily wage based on Ethiopian statutory standard:
 * Daily Wage = Basic Monthly Salary / 26 working days
 */
export function calculateStatutoryDailyWage(basicMonthlySalary: number): number {
  const base = Math.max(0, basicMonthlySalary);
  return Number((base / 26).toFixed(2));
}

/**
 * Calculates fine deduction amount based on number of days fined.
 */
export function calculateFineAmount(basicMonthlySalary: number, fineDays: number): number {
  const dailyWage = calculateStatutoryDailyWage(basicMonthlySalary);
  const days = Math.max(0, fineDays);
  return Number((dailyWage * days).toFixed(2));
}

/**
 * Calculates the statutory appeal deadline (30 calendar/working days from effective date)
 * Under Proclamation 1156/2019.
 */
export function calculateAppealDeadline(effectiveDate: Date): Date {
  const deadline = new Date(effectiveDate);
  deadline.setDate(deadline.getDate() + 30);
  return deadline;
}

/**
 * Generates official disciplinary case number (Model DC-01).
 * Format: `DC-YYYY-XXXX`
 */
export function generateDisciplinaryNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `DC-${year}-${padded}`;
}
