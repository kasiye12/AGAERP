/**
 * Machinery Op-Mgt Deterministic Calculations & Ethiopian Clock Conversions
 * Implements exact business rules from TNT Construction & Trading Machinery Op-Mgt:
 * - Equipment Daily Time Utilization Register (12h Ethiopian T/K/M/L & 24h conversion)
 * - Monthly Rented Machineries Payment Request (VAT 15% / TOT 10%, WHT 2%, Advances, Material & Misc Costs)
 */

export const IDLE_REASON_CODES = [
  { code: "FL", label: "Fuel/Lubricant Shortage" },
  { code: "AD", label: "Activity Dependant" },
  { code: "OP", label: "Operator Problem" },
  { code: "MO", label: "Mobilization/Demobilization" },
  { code: "CR", label: "Contract Renewal" },
  { code: "WD", label: "Waiting for Demobilization" },
  { code: "FM", label: "Force Majeure" },
  { code: "ED", label: "Equipment Dependant" },
  { code: "WS", label: "Water Shortage" },
  { code: "LC", label: "Lack of Co-ordination" },
  { code: "MF", label: "Miscellaneous Factor" },
  { code: "WC", label: "Weather Condition" },
] as const;

export const DOWN_REASON_CODES = [
  { code: "PM", label: "Preventive Maintenance" },
  { code: "WP", label: "Waiting for parts" },
  { code: "WM", label: "Waiting for man power" },
  { code: "UR", label: "Under Repair" },
] as const;

export const EQUIPMENT_TYPE_OPTIONS = [
  "Dozer",
  "Excavator",
  "Wheel Loader",
  "Motor Grader",
  "Dump Truck",
  "Roller / Compactor",
  "Crane",
  "Pick Up",
  "Minibus",
  "Service Bus",
  "Water Truck",
  "Fuel Bowser",
  "Concrete Mixer",
  "Lowbed Trailer",
  "Generator",
  "Crusher",
] as const;

export const WORK_TYPE_OPTIONS = [
  "Miscellaneous",
  "Earthwork",
  "Excavation",
  "Sub-base",
  "Asphalt Work",
  "Hauling",
  "Compaction",
  "Grading",
  "Clearing & Grubbing",
  "Structure Work",
  "Concrete Pouring",
  "Service Transport",
] as const;

export const LICENCE_TYPES = ["VAT", "TOT", "None"] as const;
export type LicenceType = (typeof LICENCE_TYPES)[number];

export function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/**
 * Parses an Ethiopian clock string (e.g. "12:00T", "06:00K", "05:15m", "12:40k", "11:59K", "6:00L")
 * or a 24-hour string (e.g. "06:00", "17:30") into minutes elapsed since 00:00 GC.
 * Night shift after midnight returns values >= 1440 (24:00) when appropriate via diff calculation.
 */
export function parseClockToMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (!cleaned) return null;

  const ethMatch = cleaned.match(/^(\d{1,2}):(\d{2})([TKML])$/);
  if (ethMatch) {
    const h = parseInt(ethMatch[1], 10);
    const m = parseInt(ethMatch[2], 10);
    const suffix = ethMatch[3];
    if (isNaN(h) || isNaN(m) || h < 1 || h > 12 || m < 0 || m > 59) return null;

    if (suffix === "T") {
      // T (Morning): 12:xxT = 06:xx (360+m), 01..05T = 07..11 (420..660+m), 06..11T rare = h+6
      const gcHour = h === 12 ? 6 : h + 6;
      return gcHour * 60 + m;
    }
    if (suffix === "K") {
      // K (Afternoon): 06..12K -> 12..18 (e.g., 06:00K = 12:00, 07:00K = 13:00, 12:40K = 18:40)
      const gcHour = h >= 6 ? h + 6 : h + 12;
      return gcHour * 60 + m;
    }
    if (suffix === "M") {
      // M (Evening): 01..05M -> 19..23, 12M -> 18, 06..11M -> 18..23
      const gcHour = h === 12 ? 18 : h < 6 ? h + 18 : h + 12;
      return gcHour * 60 + m;
    }
    if (suffix === "L") {
      // L (Late night / early morning): 06..11L -> 00..05 GC, 12L -> 06 GC
      const gcHour = h === 12 ? 6 : h >= 6 ? h - 6 : h;
      return gcHour * 60 + m;
    }
  }

  // Fallback 24-hour HH:MM format
  const hr24Match = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (hr24Match) {
    const h = parseInt(hr24Match[1], 10);
    const m = parseInt(hr24Match[2], 10);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 24 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  return null;
}

/**
 * Formats 24-hour minutes [0..1440) into Ethiopian 12h T/K/M/L or 24h HH:MM.
 */
export function formatMinutesAsClock(
  minutesInput: number,
  mode: "ETH_12" | "HR_24" = "ETH_12"
): string {
  const norm = ((Math.round(minutesInput) % 1440) + 1440) % 1440;
  const gcH = Math.floor(norm / 60);
  const m = norm % 60;
  const mm = String(m).padStart(2, "0");

  if (mode === "HR_24") {
    return `${String(gcH).padStart(2, "0")}:${mm}`;
  }

  // ETH_12 mapping
  if (gcH >= 6 && gcH < 12) {
    const ethH = gcH === 6 ? 12 : gcH - 6;
    return `${String(ethH).padStart(2, "0")}:${mm}T`;
  }
  if (gcH >= 12 && gcH <= 18) {
    const ethH = gcH - 6; // 12->06, 13->07, ..., 18->12
    return `${String(ethH).padStart(2, "0")}:${mm}K`;
  }
  if (gcH > 18 && gcH < 24) {
    const ethH = gcH - 18; // 19->01, ..., 23->05
    return `${String(ethH).padStart(2, "0")}:${mm}M`;
  }
  // 00:00 .. 05:59 -> L (06:00L .. 11:59L)
  const ethH = gcH + 6;
  return `${String(ethH).padStart(2, "0")}:${mm}L`;
}

/**
 * Computes half duration in hours given start & end clock strings.
 * Handles wrap-around midnight (e.g. 06:00K -> 05:00M = 11h, 11:59K -> 5:59M = 6h, 6:00L -> 12:00T = 6h).
 */
export function computeHalfDurationHours(start?: string | null, end?: string | null): number {
  const s = parseClockToMinutes(start);
  const e = parseClockToMinutes(end);
  if (s === null || e === null) return 0;
  let diffMins = e - s;
  if (diffMins < 0) {
    // Wrap across midnight (24h)
    diffMins += 1440;
  }
  return round2(diffMins / 60);
}

/**
 * Computes worked hours across both 1st and 2nd half shifts minus idle/down adjustments if needed,
 * matching TNT Op-Mgt register where Worked Hrs = 1st Half + 2nd Half duration.
 */
export function computeRegisterLineHours(params: {
  firstHalfStart?: string | null;
  firstHalfEnd?: string | null;
  secondHalfStart?: string | null;
  secondHalfEnd?: string | null;
  engineInitial?: number;
  engineFinal?: number;
}): { workedHrs: number; engineDiff: number } {
  const h1 = computeHalfDurationHours(params.firstHalfStart, params.firstHalfEnd);
  const h2 = computeHalfDurationHours(params.secondHalfStart, params.secondHalfEnd);
  const workedHrs = round2(h1 + h2);
  const ini = Number(params.engineInitial || 0);
  const fin = Number(params.engineFinal || 0);
  const engineDiff = fin > ini ? round2(fin - ini) : 0;
  return { workedHrs, engineDiff };
}

export interface MonthlyPaymentCalcInput {
  opHrs: number;
  idleHrs: number;
  downHrs: number;
  opRate: number;
  idleRate: number;
  advanceTaken: number;
  licenceType: LicenceType | string;
  applyWht?: boolean;
  whtRatePercent?: number;
  issuedMaterialsCost: number;
  miscellaneousCosts: number;
}

export interface MonthlyPaymentCalcResult {
  opHrs: number;
  idleHrs: number;
  downHrs: number;
  opRate: number;
  idleRate: number;
  amountOpHrs: number;
  amountIdleHrs: number;
  workExecutedTotal: number;
  advanceTaken: number;
  totalLessAdvance: number;
  taxRatePercent: number;
  vatOrTotAmount: number;
  invoiceFromCustomer: number;
  applyWht: boolean;
  whtRatePercent: number;
  withholdingTax: number;
  issuedMaterialsCost: number;
  miscellaneousCosts: number;
  invoiceToCustomer: number;
  netPayment: number;
}

/**
 * Exact Monthly Rented Machineries Payment Request calculation matching TNT Op-Mgt:
 * Note 1: Material Cost and Miscellaneous costs are with VAT and don't include Fuel.
 * Note 2: Invoice From Customer = Net Payment + WHT + Invoice To Customer
 */
export function calculateMonthlyRentedPayment(
  input: MonthlyPaymentCalcInput
): MonthlyPaymentCalcResult {
  const opHrs = round2(Math.max(0, Number(input.opHrs) || 0));
  const idleHrs = round2(Math.max(0, Number(input.idleHrs) || 0));
  const downHrs = round2(Math.max(0, Number(input.downHrs) || 0));
  const opRate = round2(Math.max(0, Number(input.opRate) || 0));
  const idleRate = round2(Math.max(0, Number(input.idleRate) || 0));
  const advanceTaken = round2(Math.max(0, Number(input.advanceTaken) || 0));
  const issuedMaterialsCost = round2(Math.max(0, Number(input.issuedMaterialsCost) || 0));
  const miscellaneousCosts = round2(Math.max(0, Number(input.miscellaneousCosts) || 0));

  const amountOpHrs = round2(opHrs * opRate);
  const amountIdleHrs = round2(idleHrs * idleRate);
  const workExecutedTotal = round2(amountOpHrs + amountIdleHrs);
  const totalLessAdvance = round2(workExecutedTotal - advanceTaken);

  const normalizedLicence = String(input.licenceType || "VAT").trim().toUpperCase();
  const taxRatePercent =
    normalizedLicence === "VAT" ? 15 : normalizedLicence === "TOT" ? 10 : 0;

  const vatOrTotAmount = round2(totalLessAdvance * (taxRatePercent / 100));
  const invoiceFromCustomer = round2(totalLessAdvance + vatOrTotAmount);

  const applyWht = input.applyWht !== undefined ? Boolean(input.applyWht) : true;
  const whtRatePercent = round2(input.whtRatePercent ?? 2);
  const withholdingTax = applyWht ? round2(totalLessAdvance * (whtRatePercent / 100)) : 0;

  const invoiceToCustomer = round2(issuedMaterialsCost + miscellaneousCosts);
  const netPayment = round2(invoiceFromCustomer - withholdingTax - invoiceToCustomer);

  return {
    opHrs,
    idleHrs,
    downHrs,
    opRate,
    idleRate,
    amountOpHrs,
    amountIdleHrs,
    workExecutedTotal,
    advanceTaken,
    totalLessAdvance,
    taxRatePercent,
    vatOrTotAmount,
    invoiceFromCustomer,
    applyWht,
    whtRatePercent,
    withholdingTax,
    issuedMaterialsCost,
    miscellaneousCosts,
    invoiceToCustomer,
    netPayment,
  };
}
