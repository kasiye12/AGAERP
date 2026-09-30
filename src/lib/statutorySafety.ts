/**
 * Ethiopian Labour Proclamation No. 1156/2019 Part 7
 * Occupational Safety, Health and Working Environment Engine
 * (የሥራ ደህንነት፣ ጤንነትና የሥራ አካባቢ አዋጅ ቁጥር 1156/2011)
 * Modeled for TNT Construction & Trading Enterprise
 * 
 * Statutory References:
 * - Article 92: Obligations of an Employer (የአሠሪው ግዴታዎች)
 *   1. Take necessary measures to ensure safety and health of workers.
 *   2. Supply appropriate protective equipment (PPE) and clothing free of charge.
 *   3. Provide first aid facilities and emergency medical care on construction sites.
 *   4. Instruct and train workers regarding occupational hazards and precautions.
 * 
 * - Article 97: Occupational Accident & Occupational Disease (የሥራ ላይ አደጋ እና የሥራ በሽታ)
 *   Damage sustained by a worker during or arising out of the performance of work.
 * 
 * - Article 100: Degree of Incapacity (የአካል ጉዳት ደረጃዎች)
 *   1. Temporary Incapacity (ጊዜያዊ የአካል ጉዳት)
 *   2. Permanent Partial Incapacity (ዘላቂ ከፊል የአካል ጉዳት)
 *   3. Permanent Total Incapacity (ዘላቂ ሙሉ የአካል ጉዳት)
 *   4. Fatality (የሞት አደጋ)
 * 
 * - Article 107–109: Disablement Benefit & Compensation (የአካል ጉዳት ካሳ ክፍያ)
 *   1. Employer covers all medical treatment, hospitalization, surgical, and pharmaceutical costs.
 *   2. Total Disability / Death Benefit (Art. 109(1)): 5 times the annual wages of the worker (5 * 12 * Basic Monthly Salary).
 *   3. Partial Disability Benefit (Art. 109(2)): A sum proportional to the degree of permanent impairment assessed by medical board.
 * 
 * - Article 110: Mandatory Notification of Accidents (ስለ አደጋ ማሳወቅ)
 *   The employer shall report any accident resulting in death, permanent disability, or injury disabling a worker
 *   for more than three consecutive days to the Ministry of Labour and Skills (MoLS) or regional labor bureau
 *   WITHIN THIRTY (30) DAYS of occurrence.
 */

export const STATUTORY_WORKING_DAYS_MONTH = 26;
export const STATUTORY_MOLSA_NOTICE_DEADLINE_DAYS = 30;

export interface IncidentSeverityDefinition {
  code: string;
  nameEn: string;
  nameAm: string;
  statutoryArticle: string;
  descriptionEn: string;
  descriptionAm: string;
  requiresMoLSANotice: boolean;
  badgeClass: string;
}

export const INCIDENT_SEVERITY_LEVELS: Record<string, IncidentSeverityDefinition> = {
  NEAR_MISS: {
    code: "NEAR_MISS",
    nameEn: "Near-Miss / Hazardous Condition",
    nameAm: "ደፍቶ የዳነ አደጋ / ስጋት",
    statutoryArticle: "Art. 92(1) Hazard Prevention",
    descriptionEn: "Unplanned event that did not result in injury or damage, but had the potential to do so.",
    descriptionAm: "በሠራተኛው ላይ ጉዳት ያላስከተለ ነገር ግን ከባድ አደጋ የማስከተል እድል የነበረው ሁኔታ።",
    requiresMoLSANotice: false,
    badgeClass: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
  },
  FIRST_AID: {
    code: "FIRST_AID",
    nameEn: "First-Aid Case (FAC)",
    nameAm: "ቀላል የመጀመሪያ ህክምና",
    statutoryArticle: "Art. 92(4) First Aid Facilitation",
    descriptionEn: "Minor on-site treatment (cuts, scrapes, minor eye wash) with zero lost workdays.",
    descriptionAm: "በሳይቱ የመጀመሪያ ህክምና መስጫ የተሰጠ ቀላል እንክብካቤ፤ መደበኛ ሥራን የማያስተጓጉል።",
    requiresMoLSANotice: false,
    badgeClass: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-300 dark:border-sky-800",
  },
  MEDICAL_TREATMENT: {
    code: "MEDICAL_TREATMENT",
    nameEn: "Medical Treatment Case (MTC)",
    nameAm: "የክሊኒክ / የሆስፒታል ህክምና",
    statutoryArticle: "Art. 97 & Art. 105 Medical Support",
    descriptionEn: "Injury requiring outpatient doctor consultation, stitches, or specialized clinic intervention.",
    descriptionAm: "በሀኪም የታዘዘ ወይም በሆስፒታል የተሰጠ ህክምና፤ ጊዜያዊ እረፍት ሊጠይቅ ይችላል።",
    requiresMoLSANotice: false,
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  },
  LOST_TIME_INJURY: {
    code: "LOST_TIME_INJURY",
    nameEn: "Lost Time Injury (LTI)",
    nameAm: "ሥራ የሚያስተጓጉል አደጋ (LTI)",
    statutoryArticle: "Art. 100(1) Temporary Incapacity & Art. 110",
    descriptionEn: "Disabling injury preventing worker from returning to regular duty for 1+ scheduled workdays.",
    descriptionAm: "ሠራተኛው ከአደጋው ቀን በኋላ ቢያንስ ለ1 ወይም ከዚያ በላይ ቀናት ሥራ እንዳይሰራ ያደረገ አደጋ።",
    requiresMoLSANotice: true,
    badgeClass: "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-300 dark:border-orange-800",
  },
  PERMANENT_DISABILITY: {
    code: "PERMANENT_DISABILITY",
    nameEn: "Permanent Incapacity (PD)",
    nameAm: "ዘላቂ የአካል ጉዳት (Art. 100(2))",
    statutoryArticle: "Art. 100(2), 102 & Art. 109 Compensation",
    descriptionEn: "Certified anatomical or functional impairment determined by statutory Medical Board.",
    descriptionAm: "በህክምና ቦርድ የተረጋገጠ ዘላቂ የአካል ወይም የጤና ጉድለት፤ ሕጋዊ ካሳ ያስከፍላል።",
    requiresMoLSANotice: true,
    badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
  },
  FATALITY: {
    code: "FATALITY",
    nameEn: "Workplace Fatality",
    nameAm: "የሞት አደጋ (Art. 109(1))",
    statutoryArticle: "Art. 109(1) & Art. 110 Immediate Notice",
    descriptionEn: "Fatal workplace incident. Requires immediate MoLS reporting and 5-year compensation to heirs.",
    descriptionAm: "በሥራ ምክንያት የተከሰተ የሕይወት ማለፍ አደጋ፤ ለህጋዊ ወራሾች የ5 ዓመት ደመወዝ ካሳ ይከፈላል።",
    requiresMoLSANotice: true,
    badgeClass: "bg-red-200 text-red-900 dark:bg-red-950 dark:text-red-200 border-red-500 font-bold",
  },
};

export const INJURY_NATURE_CATEGORIES: Record<string, { nameEn: string; nameAm: string }> = {
  FRACTURE: { nameEn: "Bone Fracture / Dislocation", nameAm: "የአጥንት መሰበር ወይም መገጣጠሚያ መውለቅ" },
  LACERATION: { nameEn: "Deep Laceration / Severe Cut", nameAm: "ከባድ የመቁሰል ወይም የመሰንጠቅ አደጋ" },
  BURN: { nameEn: "Thermal / Chemical / Bitumen Burn", nameAm: "የእሳት፣ የኬሚካል ወይም የኮንክሪት/አስፋልት ቃጠሎ" },
  HEAD_TRAUMA: { nameEn: "Head Trauma / Concussion", nameAm: "የጭንቅላት መመታት ወይም የአዕምሮ መናወጥ" },
  ELECTROCUTION: { nameEn: "Electric Shock / Flash Burn", nameAm: "የኤሌክትሪክ ንዝረት ወይም የእሳት ብልጭታ አደጋ" },
  AMPUTATION: { nameEn: "Traumatic Amputation", nameAm: "የአካል ክፍል መቆረጥ" },
  CRUSH: { nameEn: "Heavy Machinery / Trench Crush Injury", nameAm: "በከባድ ማሽነሪ ወይም በቁፋሮ ናዳ መጫን" },
  TOXIC_INHALATION: { nameEn: "Toxic Gas / Asphalt Fume Inhalation", nameAm: "መርዛማ ጭስ ወይም ጋዝ ወደ ውስጥ መሳብ" },
  NONE_NEAR_MISS: { nameEn: "None (Near Miss / Hazard Identification)", nameAm: "ምንም ጉዳት የለም (ደፍቶ የዳነ አደጋ)" },
};

export const BODY_PARTS_AFFECTED: Record<string, { nameEn: string; nameAm: string }> = {
  HEAD_EYE: { nameEn: "Head, Face or Eyes", nameAm: "ጭንቅላት፣ ፊት ወይም ዓይን" },
  HAND_FINGER: { nameEn: "Hand, Fingers or Wrist", nameAm: "እጅ፣ ጣት ወይም የእጅ አንጓ" },
  LEG_FOOT: { nameEn: "Leg, Foot, Ankle or Toes", nameAm: "እግር፣ ቁርጭምጭሚት ወይም የእግር ጣት" },
  SPINE_BACK: { nameEn: "Spine, Neck or Lower Back", nameAm: "የጀርባ አጥንት፣ አንገት ወይም ወገብ" },
  TORSO_INTERNAL: { nameEn: "Torso, Ribs or Internal Organs", nameAm: "ደረቅ ደረት፣ የጎድን አጥንት ወይም ውስጣዊ አካላት" },
  MULTIPLE: { nameEn: "Multiple Body Locations", nameAm: "በርካታ የሰውነት ክፍሎች" },
  NONE: { nameEn: "None (Near Miss)", nameAm: "ምንም ክፍል አልተጎዳም (ስጋት)" },
};

export const IMMEDIATE_CAUSES: Record<string, { nameEn: string; nameAm: string; category: string }> = {
  UNSAFE_ACT: { nameEn: "Unsafe Working Practice / Improper Method", nameAm: "አደገኛ የአሠራር ድርጊት ወይም ጥንቃቄ የጎደለው አሰራር", category: "HUMAN_FACTOR" },
  UNSAFE_CONDITION: { nameEn: "Unsafe Site / Structural Condition", nameAm: "አደገኛ የግንባታ ሳይት ወይም መዋቅራዊ ሁኔታ", category: "ENVIRONMENTAL" },
  PPE_NON_COMPLIANCE: { nameEn: "Failure to Wear Mandatory PPE", nameAm: "የተሰጡ የደህንነት አልባሳትና መሣሪያዎችን አለመጠቀም", category: "COMPLIANCE" },
  EQUIPMENT_MALFUNCTION: { nameEn: "Machinery / Power Tool Failure", nameAm: "የማሽነሪ ወይም የኤሌክትሪክ መሣሪያ ብልሽት", category: "TECHNICAL" },
};

export const ROOT_CAUSES: Record<string, { nameEn: string; nameAm: string }> = {
  TRAINING_DEFICIENCY: { nameEn: "Inadequate Safety Induction & Tool-box Training", nameAm: "የስራ ደህንነት ስልጠና እና ግንዛቤ እጥረት" },
  SUPERVISORY_LAPSE: { nameEn: "Inadequate Supervision & Inspection Enforcement", nameAm: "የቅርብ ሱፐርቪዥን እና የቁጥጥር ክፍተት" },
  INADEQUATE_GUARDING: { nameEn: "Missing Guardrails, Edge Protection or Trench Shoring", nameAm: "የመከላከያ አጥር፣ የእጅ መደገፊያ ወይም የቁፋሮ ደጋፊ አለመኖር" },
  FATIGUE: { nameEn: "Worker Fatigue / Extended Overtime Hours", nameAm: "የሠራተኛ ድካም ወይም ከልክ ያለፈ የትርፍ ሰዓት ሥራ" },
  UNGUARDED_HAZARD: { nameEn: "Unmarked Deep Excavation or Live Cable Exposure", nameAm: "ያልተከለለ ጥልቅ ጉድጓድ ወይም ክፍት የኤሌክትሪክ መስመር" },
};

/**
 * Calculates statutory compensation under Ethiopian Labour Proclamation No. 1156/2019 Articles 107–109.
 * 
 * Rules:
 * 1. Daily Wage = Basic Salary / 26
 * 2. Lost Workday Cost = Lost Days * Daily Wage
 * 3. Total Disability or Death (Art. 109(1)): 5 * Annual Salary (5 * 12 * Basic Monthly Salary).
 * 4. Permanent Partial Disability (Art. 109(2)): (Disability % / 100) * (5 * 12 * Basic Monthly Salary).
 */
export function calculateStatutoryIncidentCompensation(
  basicMonthlySalary: number,
  severity: string,
  disabilityPercentage: number = 0,
  lostWorkDays: number = 0
): {
  dailyWage: number;
  annualSalary: number;
  lostWorkDaysCost: number;
  disabilityBenefit: number;
  totalEstimatedLiability: number;
  statutoryFormula: string;
  legalArticle: string;
} {
  const baseSalary = Math.max(0, basicMonthlySalary);
  const dailyWage = Number((baseSalary / STATUTORY_WORKING_DAYS_MONTH).toFixed(2));
  const annualSalary = Number((baseSalary * 12).toFixed(2));
  const lostDays = Math.max(0, lostWorkDays);
  const lostWorkDaysCost = Number((lostDays * dailyWage).toFixed(2));

  let disabilityBenefit = 0;
  let statutoryFormula = "";
  let legalArticle = "Art. 92 & 105";

  if (severity === "FATALITY") {
    // Article 109(1): 5 times annual salary payable to legal dependents
    disabilityBenefit = Number((annualSalary * 5).toFixed(2));
    statutoryFormula = `5 Years' Annual Salary: 5 × (12 × ETB ${baseSalary.toLocaleString()}) = ETB ${disabilityBenefit.toLocaleString()}`;
    legalArticle = "Article 109(1) (Fatal Accident Disablement Benefit)";
  } else if (severity === "PERMANENT_DISABILITY") {
    const percent = Math.min(100, Math.max(0, disabilityPercentage));
    const totalDisabilityCeiling = annualSalary * 5;
    disabilityBenefit = Number(((percent / 100) * totalDisabilityCeiling).toFixed(2));
    statutoryFormula = `${percent}% Assessed Disability × 5 Years' Base: (${percent}% × ETB ${totalDisabilityCeiling.toLocaleString()}) = ETB ${disabilityBenefit.toLocaleString()}`;
    legalArticle = "Article 109(2) (Permanent Partial Disablement Compensation)";
  } else if (severity === "LOST_TIME_INJURY") {
    disabilityBenefit = 0;
    statutoryFormula = `Lost Workdays Wage Coverage: ${lostDays} days × ETB ${dailyWage.toLocaleString()} = ETB ${lostWorkDaysCost.toLocaleString()}`;
    legalArticle = "Article 107 (Temporary Incapacity Wage Remuneration)";
  } else {
    statutoryFormula = "Direct Medical Clinic / First Aid Coverage (Art. 105)";
    legalArticle = "Article 92 & 105 (Employer Healthcare Responsibility)";
  }

  const totalEstimatedLiability = Number((lostWorkDaysCost + disabilityBenefit).toFixed(2));

  return {
    dailyWage,
    annualSalary,
    lostWorkDaysCost,
    disabilityBenefit,
    totalEstimatedLiability,
    statutoryFormula,
    legalArticle,
  };
}

/**
 * Validates statutory 30-day reporting requirement to Ministry of Labour and Skills (MoLS)
 * under Article 110.
 */
export function checkMoLSANotificationStatus(
  incidentDate: Date,
  molsaNotified: boolean,
  molsaNoticeDate?: Date | null
): {
  isNoticeRequired: boolean;
  daysElapsed: number;
  daysRemaining: number;
  isOverdue: boolean;
  statusBadge: { labelEn: string; labelAm: string; badgeClass: string };
  warningNotice: string;
} {
  const now = new Date();
  const diffTime = Math.max(0, now.getTime() - incidentDate.getTime());
  const daysElapsed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const daysRemaining = Math.max(0, STATUTORY_MOLSA_NOTICE_DEADLINE_DAYS - daysElapsed);
  const isOverdue = !molsaNotified && daysElapsed > STATUTORY_MOLSA_NOTICE_DEADLINE_DAYS;

  if (molsaNotified) {
    return {
      isNoticeRequired: true,
      daysElapsed,
      daysRemaining: 0,
      isOverdue: false,
      statusBadge: {
        labelEn: "MoLS Certified (Reported)",
        labelAm: "የስራና ክህሎት ሚኒስቴር ማሳወቂያ ተጠናቋል",
        badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
      },
      warningNotice: `Statutory compliance verified under Article 110. Registered on ${molsaNoticeDate ? molsaNoticeDate.toLocaleDateString() : "Record"}.`,
    };
  }

  if (isOverdue) {
    return {
      isNoticeRequired: true,
      daysElapsed,
      daysRemaining: 0,
      isOverdue: true,
      statusBadge: {
        labelEn: `MoLS Overdue (${daysElapsed - STATUTORY_MOLSA_NOTICE_DEADLINE_DAYS}d late)`,
        labelAm: `የ30 ቀን ማሳወቂያ ጊዜ አልፏል (${daysElapsed - STATUTORY_MOLSA_NOTICE_DEADLINE_DAYS} ቀን)`,
        badgeClass: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800 font-semibold animate-pulse",
      },
      warningNotice: `CRITICAL STATUTORY BREACH: Article 110 mandates accident reporting to MoLS within 30 days. Action required immediately to avoid administrative sanctions.`,
    };
  }

  return {
    isNoticeRequired: true,
    daysElapsed,
    daysRemaining,
    isOverdue: false,
    statusBadge: {
      labelEn: `Pending MoLS (${daysRemaining}d left)`,
      labelAm: `የሚኒስቴር ማሳወቂያ (${daysRemaining} ቀን ቀሪ)`,
      badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    },
    warningNotice: `Article 110 statutory reporting window open. ${daysRemaining} calendar days remaining to lodge official accident notification with MoLS.`,
  };
}

/**
 * Generates official Model SAF-01 accident report serial number.
 * Format: `SAF-YYYY-XXXX`
 */
export function generateIncidentNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `SAF-${year}-${padded}`;
}
