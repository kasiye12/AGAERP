/**
 * Ethiopian Enterprise Performance Appraisal & Merit Rating Engine
 * Modeled for Construction Enterprise Operations under Ethiopian Labour Proclamation No. 1156/2019
 * 
 * Implements:
 * 1. 5-Dimension Core Competency Scoring Framework:
 *    - Quality & Technical Workmanship (30% weight)
 *    - Milestone Delivery & Timeline Schedule (25% weight)
 *    - Occupational Health, Safety & Environment (15% weight)
 *    - Team Leadership & Professional Conduct (15% weight)
 *    - Resource Stewardship & Cost Control (15% weight)
 * 2. 5-Tier Rating Classification:
 *    - Outstanding (4.5 – 5.0 / የላቀ ውጤት)
 *    - Very Good (3.8 – 4.4 / በጣም ጥሩ)
 *    - Satisfactory (3.0 – 3.7 / አጥጋቢ)
 *    - Needs Improvement (2.0 – 2.9 / መሻሻል ያለበት)
 *    - Unsatisfactory (< 2.0 / ዝቅተኛ)
 * 3. Administrative HR Recommendations:
 *    - Merit Salary Increments (5% to 15%)
 *    - Promotions & Grade Step Advances
 *    - Incentive Performance Bonuses (with written Birr amounts)
 *    - Performance Improvement Plans (PIP) & Retraining
 */

export interface CompetencyDimension {
  id: string;
  code: string;
  nameEn: string;
  nameAm: string;
  weight: number; // percentage (e.g. 30 = 30%)
  descriptionEn: string;
  descriptionAm: string;
  criteria: string[];
}

export const COMPETENCY_DIMENSIONS: Record<string, CompetencyDimension> = {
  QUALITY: {
    id: "quality",
    code: "QUAL",
    nameEn: "Technical Execution & Workmanship Quality",
    nameAm: "የቴክኒክ ክህሎት እና የሥራ ጥራት",
    weight: 30,
    descriptionEn: "Accuracy of construction engineering deliverables, defect minimization, drawing compliance, and ASTM/EBCS material standards adherence.",
    descriptionAm: "የኮንስትራክሽን ሥራዎች ጥራት፣ የስዕልና የቴክኒክ ሰነዶች ትክክለኛነት፣ ጉድለቶችን መቀነስና የኢትዮጵያ ደረጃዎች መመሪያዎችን ማክበር።",
    criteria: [
      "Adherence to engineering specifications and approved shop drawings",
      "Low rework and defect rates during QA/QC site inspections",
      "Thoroughness in site logbooks, test reports, and technical submittals",
      "Precision in measurement, leveling, and structural alignment",
    ],
  },
  TIMELINESS: {
    id: "timeliness",
    code: "TIME",
    nameEn: "Project Milestones & Delivery Schedule",
    nameAm: "የጊዜ አጠቃቀምና የግዜ ሰሌዳ አፈጻጸም",
    weight: 25,
    descriptionEn: "Commitment to project CPM schedule, timely task completion, meeting milestone deadlines, and punctuality in daily work sequencing.",
    descriptionAm: "የፕሮጀክት ወሳኝ የጊዜ ሰሌዳን (CPM) ማክበር፣ የሥራ ምዕራፎችን በጊዜ ማጠናቀቅ እና በየዕለቱ የሥራ ቅደም ተከተል ላይ ትጉህ መሆን።",
    criteria: [
      "Timely completion of assigned WBS deliverables and milestones",
      "Proactive identification of critical path bottlenecks and schedule delays",
      "Prompt submission of daily shift logs, measurement sheets, and IPCs",
      "Punctuality in attendance, shift handovers, and site meetings",
    ],
  },
  SAFETY: {
    id: "safety",
    code: "SAFE",
    nameEn: "Occupational Health, Safety & Environment (HSE)",
    nameAm: "የደህንነት፣ ጤና እና አካባቢ ጥበቃ ሕግጋት",
    weight: 15,
    descriptionEn: "Compliance with Ethiopian OSH statutory directives, active PPE usage, zero-incident safety culture, and environmental protection.",
    descriptionAm: "የኢትዮጵያ የሥራ ደህንነት ሕግጋትን ማክበር፣ የመከላከያ አልባሳት (PPE) አጠቃቀም፣ አደጋዎችን መከላከል እና አካባቢን መጠበቅ።",
    criteria: [
      "Consistent enforcement and usage of personal protective equipment (PPE)",
      "Strict observance of excavation, scaffolding, and heavy machinery safety zones",
      "Prompt reporting of near-misses, workplace hazards, and site injuries",
      "Environmental cleanliness, proper waste disposal, and fuel spill control",
    ],
  },
  LEADERSHIP: {
    id: "leadership",
    code: "LEAD",
    nameEn: "Team Collaboration, Discipline & Leadership",
    nameAm: "አመራር፣ የቡድን ሥራና የሥራ ሥነ-ምግባር",
    weight: 15,
    descriptionEn: "Interpersonal communication, conflict resolution, mentoring junior personnel, work ethic, and professional integrity.",
    descriptionAm: "ከሥራ ባልደረቦች ጋር ጥሩ የሥራ ግንኙነት፣ ታማኝነት፣ ጀማሪ ሠራተኞችን ማብቃት እና የሥራ ቦታ ሥነ-ምግባር።",
    criteria: [
      "Supportive collaboration across project trades and corporate departments",
      "Mentorship and skill transfer to apprentices, operators, and junior engineers",
      "Respectful communication with clients, consultants, and subcontractors",
      "Professional ethics, accountability, and positive workplace morale",
    ],
  },
  RESOURCE: {
    id: "resource",
    code: "RESC",
    nameEn: "Resource Stewardship, Fuel & Asset Cost Control",
    nameAm: "የንብረት አያያዝ፣ የነዳጅ ቁጠባና የዋጋ ቁጥጥር",
    weight: 15,
    descriptionEn: "Prudent utilization of construction materials (cement, rebar, fuel), equipment SMU care, and minimizing project cost overruns.",
    descriptionAm: "የግንባታ ዕቃዎችን በአግባቡ መጠቀም (ሲሚንቶ፣ ብረት፣ ነዳጅ)፣ የማሽነሪዎችን ሰዓት በአግባቡ መጠቀምና ብክነትን መቀነስ።",
    criteria: [
      "Careful handling and preventive maintenance stewardship of tools & machinery",
      "Minimizing material wastage in concrete casting, rebar cutting, and store draws",
      "Optimum fuel burn rate monitoring and prevention of idling",
      "Cost-consciousness in site petty cash, equipment hire, and material orders",
    ],
  },
};

export interface RatingBracket {
  rating: string;
  labelEn: string;
  labelAm: string;
  minScore: number;
  maxScore: number;
  colorClass: string;
  badgeClass: string;
  standardAction: string;
  defaultIncrementPercent: number;
  descriptionEn: string;
  descriptionAm: string;
}

export const RATING_BRACKETS: Record<string, RatingBracket> = {
  OUTSTANDING: {
    rating: "OUTSTANDING",
    labelEn: "Outstanding Performance",
    labelAm: "የላቀ ከፍተኛ ውጤት",
    minScore: 4.5,
    maxScore: 5.0,
    colorClass: "text-emerald-700 dark:text-emerald-400",
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
    standardAction: "SALARY_INCREMENT",
    defaultIncrementPercent: 12.0,
    descriptionEn: "Consistently exceeds all performance targets with superior technical and leadership standards.",
    descriptionAm: "በሁሉም የሥራ መለኪያዎች ከተጠበቀው በላይ ከፍተኛ የሥራ አፈጻጸምና የአመራር ብቃት ያሳየ።",
  },
  VERY_GOOD: {
    rating: "VERY_GOOD",
    labelEn: "Very Good Performance",
    labelAm: "በጣም ጥሩ ውጤት",
    minScore: 3.8,
    maxScore: 4.49,
    colorClass: "text-blue-700 dark:text-blue-400",
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    standardAction: "SALARY_INCREMENT",
    defaultIncrementPercent: 8.0,
    descriptionEn: "Frequently exceeds expectations; dependable technical execution and good team synergy.",
    descriptionAm: "ከተጠበቀው በላይ አስተማማኝ የቴክኒክ አፈጻጸምና ጥሩ የቡድን ቅንጅት ያሳየ።",
  },
  SATISFACTORY: {
    rating: "SATISFACTORY",
    labelEn: "Satisfactory / Fully Meets Standards",
    labelAm: "አጥጋቢ / ደረጃውን የጠበቀ",
    minScore: 3.0,
    maxScore: 3.79,
    colorClass: "text-teal-700 dark:text-teal-400",
    badgeClass: "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300 dark:border-teal-800",
    standardAction: "CONTRACT_RENEWAL",
    defaultIncrementPercent: 4.0,
    descriptionEn: "Meets expected job requirements and delivery standards consistently.",
    descriptionAm: "የተሰጡትን የሥራ ኃላፊነቶችና የጥራት ደረጃዎች ሙሉ በሙሉ ያሟላ።",
  },
  NEEDS_IMPROVEMENT: {
    rating: "NEEDS_IMPROVEMENT",
    labelEn: "Needs Improvement / Below Standards",
    labelAm: "መሻሻል ያለበት",
    minScore: 2.0,
    maxScore: 2.99,
    colorClass: "text-amber-700 dark:text-amber-400",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    standardAction: "PIP_TRAINING",
    defaultIncrementPercent: 0.0,
    descriptionEn: "Performance falls short in key areas; requires a structured Performance Improvement Plan (PIP).",
    descriptionAm: "በአንዳንድ ወሳኝ መስኮች ዝቅተኛ አፈጻጸም ያሳየ፤ የተጠናከረ የሥራ ማሻሻያ ዕቅድ (PIP) እና ሥልጠና ያስፈልገዋል።",
  },
  UNSATISFACTORY: {
    rating: "UNSATISFACTORY",
    labelEn: "Unsatisfactory Performance",
    labelAm: "አጥጋቢ ያልሆነ / ዝቅተኛ",
    minScore: 1.0,
    maxScore: 1.99,
    colorClass: "text-rose-700 dark:text-rose-400",
    badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
    standardAction: "PIP_TRAINING",
    defaultIncrementPercent: 0.0,
    descriptionEn: "Consistently fails to meet essential standards; requires formal warning or administrative review under Proclamation 1156/2019 Art. 27.",
    descriptionAm: "መሠረታዊ የሥራ ኃላፊነቱን መወጣት ያልቻለ፤ በአዋጅ ቁጥር 1156/2011 አንቀጽ 27 መሠረት የማስጠንቀቂያ ወይም አስተዳደራዊ እርምጃ ይጠይቃል።",
  },
};

/**
 * Calculates weighted performance appraisal score based on the 5 core dimensions.
 */
export function calculateWeightedAppraisalScore(scores: {
  qualityScore: number;
  timelinessScore: number;
  safetyScore: number;
  leadershipScore: number;
  resourceScore: number;
}): {
  overallScore: number;
  percentageScore: number;
  ratingBracket: RatingBracket;
  weightedBreakdown: Array<{
    dimension: CompetencyDimension;
    rawScore: number;
    weightedScore: number;
  }>;
} {
  const q = Math.max(1, Math.min(5, scores.qualityScore || 4.0));
  const t = Math.max(1, Math.min(5, scores.timelinessScore || 4.0));
  const s = Math.max(1, Math.min(5, scores.safetyScore || 4.0));
  const l = Math.max(1, Math.min(5, scores.leadershipScore || 4.0));
  const r = Math.max(1, Math.min(5, scores.resourceScore || 4.0));

  const weightedQuality = Number(((q * COMPETENCY_DIMENSIONS.QUALITY.weight) / 100).toFixed(2));
  const weightedTimeliness = Number(((t * COMPETENCY_DIMENSIONS.TIMELINESS.weight) / 100).toFixed(2));
  const weightedSafety = Number(((s * COMPETENCY_DIMENSIONS.SAFETY.weight) / 100).toFixed(2));
  const weightedLeadership = Number(((l * COMPETENCY_DIMENSIONS.LEADERSHIP.weight) / 100).toFixed(2));
  const weightedResource = Number(((r * COMPETENCY_DIMENSIONS.RESOURCE.weight) / 100).toFixed(2));

  const overallScore = Number(
    (weightedQuality + weightedTimeliness + weightedSafety + weightedLeadership + weightedResource).toFixed(1)
  );

  const percentageScore = Math.round((overallScore / 5.0) * 100);

  // Determine bracket
  let ratingBracket = RATING_BRACKETS.SATISFACTORY;
  if (overallScore >= 4.5) {
    ratingBracket = RATING_BRACKETS.OUTSTANDING;
  } else if (overallScore >= 3.8) {
    ratingBracket = RATING_BRACKETS.VERY_GOOD;
  } else if (overallScore >= 3.0) {
    ratingBracket = RATING_BRACKETS.SATISFACTORY;
  } else if (overallScore >= 2.0) {
    ratingBracket = RATING_BRACKETS.NEEDS_IMPROVEMENT;
  } else {
    ratingBracket = RATING_BRACKETS.UNSATISFACTORY;
  }

  return {
    overallScore,
    percentageScore,
    ratingBracket,
    weightedBreakdown: [
      { dimension: COMPETENCY_DIMENSIONS.QUALITY, rawScore: q, weightedScore: weightedQuality },
      { dimension: COMPETENCY_DIMENSIONS.TIMELINESS, rawScore: t, weightedScore: weightedTimeliness },
      { dimension: COMPETENCY_DIMENSIONS.SAFETY, rawScore: s, weightedScore: weightedSafety },
      { dimension: COMPETENCY_DIMENSIONS.LEADERSHIP, rawScore: l, weightedScore: weightedLeadership },
      { dimension: COMPETENCY_DIMENSIONS.RESOURCE, rawScore: r, weightedScore: weightedResource },
    ],
  };
}

/**
 * Calculates merit compensation recommendations (salary increment and bonus).
 */
export function calculateMeritCompensation(
  basicMonthlySalary: number,
  overallScore: number,
  customIncrementPercent?: number,
  customBonusAmount?: number
): {
  recommendedAction: string;
  incrementPercent: number;
  monthlySalaryIncrease: number;
  newBasicSalary: number;
  bonusAmount: number;
  annualEconomicGain: number;
} {
  const baseSalary = Math.max(0, basicMonthlySalary);
  const evaluation = calculateWeightedAppraisalScore({
    qualityScore: overallScore,
    timelinessScore: overallScore,
    safetyScore: overallScore,
    leadershipScore: overallScore,
    resourceScore: overallScore,
  });

  const incrementPercent =
    customIncrementPercent !== undefined
      ? Number(customIncrementPercent.toFixed(2))
      : evaluation.ratingBracket.defaultIncrementPercent;

  const monthlySalaryIncrease = Number(((baseSalary * incrementPercent) / 100).toFixed(2));
  const newBasicSalary = Number((baseSalary + monthlySalaryIncrease).toFixed(2));

  let bonusAmount = customBonusAmount !== undefined ? customBonusAmount : 0;
  if (customBonusAmount === undefined) {
    // If outstanding (>= 4.5), default bonus is 1 month salary
    if (overallScore >= 4.5) {
      bonusAmount = Number((baseSalary * 1.0).toFixed(2));
    } else if (overallScore >= 4.0) {
      bonusAmount = Number((baseSalary * 0.5).toFixed(2));
    }
  }

  const annualEconomicGain = Number((monthlySalaryIncrease * 12 + bonusAmount).toFixed(2));

  return {
    recommendedAction: evaluation.ratingBracket.standardAction,
    incrementPercent,
    monthlySalaryIncrease,
    newBasicSalary,
    bonusAmount,
    annualEconomicGain,
  };
}

/**
 * Generates official appraisal order reference number (Model PR-01).
 * Format: `PR-YYYY-XXXX`
 */
export function generateAppraisalNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `PR-${year}-${padded}`;
}
