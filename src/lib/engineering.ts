/**
 * CANONICAL ENGINEERING & COST ESTIMATION LOGIC
 * Based on FIDIC / MoWUD Standard Specifications & Engineering Software Logic
 * 
 * Provides validated calculation functions for:
 * 1. Rebar weight estimation (BS 4449 / ASTM A615)
 * 2. Concrete volume & structural takeoffs
 * 3. Waterproofing & surface area takeoffs
 * 4. BOQ Resource Cost Breakdown (Labor, Material, Equipment)
 * 5. 30-Column Matrix Financial Summary & Margin
 * 6. IPC / Certificate Valuation & Statutory Deductions (VAT 15%, Retention 5%, WHT 2%)
 */

import { amountToBirrWords } from "./numberToWords";

/**
 * 1. REBAR STEEL WEIGHT
 * Formula: W = (d² / 162) × L × N
 * @param diameterMm Rebar bar diameter in millimeters (e.g. 8, 10, 12, 14, 16, 20, 24, 32)
 * @param lengthM Total length of bar in meters
 * @param numberOfBars Quantity of bars
 * @returns Total mass in kilograms (kg)
 */
export function calculateRebarWeight(
  diameterMm: number,
  lengthM: number,
  numberOfBars: number = 1
): number {
  if (diameterMm <= 0 || lengthM <= 0 || numberOfBars <= 0) return 0;
  // Standard civil engineering unit weight formula: nominal unit weight = d^2 / 162 kg/m
  const weightKg = ((diameterMm * diameterMm) / 162) * lengthM * numberOfBars;
  return Math.round(weightKg * 100) / 100;
}

/**
 * 2. CONCRETE VOLUME
 * Formula: V = L × W × H
 * @param lengthM Length in meters
 * @param widthM Width / breadth in meters
 * @param heightM Height / depth / thickness in meters
 * @returns Volume in cubic meters (m³)
 */
export function calculateConcreteVolume(
  lengthM: number,
  widthM: number,
  heightM: number
): number {
  if (lengthM <= 0 || widthM <= 0 || heightM <= 0) return 0;
  return Math.round(lengthM * widthM * heightM * 1000) / 1000;
}

/**
 * 3. WATERPROOFING / PLASTER / FORMWORK SURFACE AREA
 * Formula: A = L × W
 * @param lengthM Length in meters
 * @param widthM Width or girth/height in meters
 * @returns Area in square meters (m²)
 */
export function calculateWaterproofingArea(
  lengthM: number,
  widthM: number
): number {
  if (lengthM <= 0 || widthM <= 0) return 0;
  return Math.round(lengthM * widthM * 100) / 100;
}

/**
 * 4. LABOR RESOURCE AMOUNT
 * Formula: Amount = Number of Workers × Total Hours × (Wage per Day / 8)
 * Standard Ethiopian construction shift: 8 hours per working day.
 * 
 * @param numberOfWorkers Count of tradespersons (No.)
 * @param totalHours Total hours allocated
 * @param wagePerDay Daily wage rate in ETB (for an 8-hour shift)
 * @returns Total labor cost in ETB
 */
export function calculateLaborAmount(
  numberOfWorkers: number,
  totalHours: number,
  wagePerDay: number
): number {
  const workers = Math.max(0, numberOfWorkers || 0);
  const hours = Math.max(0, totalHours || 0);
  const wage = Math.max(0, wagePerDay || 0);
  if (workers === 0 || hours === 0 || wage === 0) return 0;
  return Math.round(((workers * hours * wage) / 8) * 100) / 100;
}

/**
 * 5. MATERIAL RESOURCE AMOUNT
 * Formula: Amount = Quantity × Unit Rate
 * @param quantity Material quantity
 * @param unitRate Price per unit in ETB
 * @returns Total material cost in ETB
 */
export function calculateMaterialAmount(
  quantity: number,
  unitRate: number
): number {
  const qty = Math.max(0, quantity || 0);
  const rate = Math.max(0, unitRate || 0);
  return Math.round(qty * rate * 100) / 100;
}

/**
 * 6. EQUIPMENT FLEET AMOUNT
 * Formula: Amount = Total Hours × Rate per Hour
 * @param totalHours Machine operating hours
 * @param ratePerHour Hourly rental/operating rate in ETB
 * @returns Total equipment cost in ETB
 */
export function calculateEquipmentAmount(
  totalHours: number,
  ratePerHour: number
): number {
  const hours = Math.max(0, totalHours || 0);
  const rate = Math.max(0, ratePerHour || 0);
  return Math.round(hours * rate * 100) / 100;
}

/**
 * 7. LINE ITEM FINANCIAL PROFIT / LOSS & MARGIN
 * @param revenue Total contract revenue in ETB (Quantity × BOQ Rate)
 * @param totalBudget Total estimated budget cost in ETB (Labor + Material + Equipment)
 */
export function calculateProfitLoss(
  revenue: number,
  totalBudget: number
): {
  profitLoss: number;
  marginPercent: number;
  status: "PROFIT" | "LOSS";
} {
  const pl = Math.round((revenue - totalBudget) * 100) / 100;
  const marginPercent =
    revenue > 0 ? Math.round(((pl / revenue) * 100) * 10) / 10 : 0;
  const status: "PROFIT" | "LOSS" = pl >= 0 ? "PROFIT" : "LOSS";
  return { profitLoss: pl, marginPercent, status };
}

/**
 * 8. QUANTITY TAKE-OFF (QTO) MEASUREMENT CALCULATION
 * Standard civil engineering formula:
 * Q = (No. × L × W × H) - Deductions
 * If W is null/0, defaults to 1 (linear item)
 * If H is null/0, defaults to 1 (area item)
 */
export function calculateTakeoffRowQuantity(
  numberOfUnits: number = 1,
  lengthM: number = 0,
  widthM?: number | null,
  heightDepthM?: number | null,
  deductions: number = 0,
  uom: string = "m³"
): number {
  const no = Math.max(0, numberOfUnits || 1);
  const l = Math.max(0, lengthM || 0);
  const w = widthM && widthM > 0 ? widthM : 0;
  const h = heightDepthM && heightDepthM > 0 ? heightDepthM : 0;
  const ded = Math.max(0, deductions || 0);

  let raw = 0;
  if (uom === "m³") {
    // If width or height are omitted for volume, treat as 1 if length is specified
    const effW = w > 0 ? w : 1;
    const effH = h > 0 ? h : 1;
    raw = no * l * effW * effH - ded;
  } else if (uom === "m²") {
    const effW = w > 0 ? w : 1;
    raw = no * l * effW - ded;
  } else if (uom === "m" || uom === "ml") {
    raw = no * l - ded;
  } else {
    raw = no * (l > 0 ? l : 1) - ded;
  }

  return Math.max(0, Math.round(raw * 100) / 100);
}

/**
 * 9. INTERIM PAYMENT CERTIFICATE (IPC) VALUATION
 * Canonical Ethiopian MoWUD / FIDIC Conditions of Contract
 * 
 * Step 1: Net Amount = sum(Current Qty × BOQ Unit Rate)
 * Step 2: VAT = Net Amount × 15% (Proclamation No. 285/2002)
 * Step 3: Gross Amount = Net Amount + VAT
 * Step 4: Retention = Net Amount × 5% (FIDIC Cl. 14.3)
 * Step 5: Withholding Tax = Net Amount × 2% (Proclamation No. 979/2016 Art. 92)
 * Step 6: Advance Amortization = min(Gross × RecoveryRate%, RemainingAdvance)
 * Step 7: Total Deductions = Previous Payments + Retention + WHT + Advance + Other Deductions
 * Step 8: Net Sum Due = Gross Amount - Total Deductions
 * Step 9: Amount in Words = Ethiopian Birr Words
 */
export interface IpcValuationParams {
  netAmount: number;
  vatRatePercent?: number; // default 15
  retentionRatePercent?: number; // default 5
  withholdingTaxPercent?: number; // default 2
  previousPayments?: number;
  advanceRecovery?: number;
  otherDeductions?: number;
}

export interface IpcValuationResult {
  netAmount: number;
  vatRate: number;
  vatAmount: number;
  grossAmount: number;
  retentionRate: number;
  retentionAmount: number;
  withholdingTaxRate: number;
  withholdingTaxAmount: number;
  advanceRecovery: number;
  otherDeductions: number;
  totalDeductions: number;
  netSumDue: number;
  amountInWords: string;
}

export function calculateIpcValuation({
  netAmount,
  vatRatePercent = 15.0,
  retentionRatePercent = 5.0,
  withholdingTaxPercent = 2.0,
  previousPayments = 0,
  advanceRecovery = 0,
  otherDeductions = 0,
}: IpcValuationParams): IpcValuationResult {
  const net = Math.round(Math.max(0, netAmount) * 100) / 100;
  const vat = Math.round((net * (vatRatePercent / 100)) * 100) / 100;
  const gross = Math.round((net + vat) * 100) / 100;

  const retention = Math.round((net * (retentionRatePercent / 100)) * 100) / 100;
  const wht = Math.round((net * (withholdingTaxPercent / 100)) * 100) / 100;
  const adv = Math.round(Math.max(0, advanceRecovery) * 100) / 100;
  const other = Math.round(Math.max(0, otherDeductions) * 100) / 100;
  const prev = Math.round(Math.max(0, previousPayments) * 100) / 100;

  const totalDeductions = Math.round((prev + retention + wht + adv + other) * 100) / 100;
  const netSumDue = Math.max(0, Math.round((gross - totalDeductions) * 100) / 100);
  const words = amountToBirrWords(netSumDue);

  return {
    netAmount: net,
    vatRate: vatRatePercent,
    vatAmount: vat,
    grossAmount: gross,
    retentionRate: retentionRatePercent,
    retentionAmount: retention,
    withholdingTaxRate: withholdingTaxPercent,
    withholdingTaxAmount: wht,
    advanceRecovery: adv,
    otherDeductions: other,
    totalDeductions,
    netSumDue,
    amountInWords: words,
  };
}

/**
 * 10. BUDGET VS ACTUAL COST VARIANCE
 * Engineering Cost Control formula (as implemented in standard engineering CMS):
 * Variance = Budget - Actual
 * Percentage = (Actual / Budget) * 100
 */
export interface CostVarianceResult {
  budget: number;
  actual: number;
  variance: number;
  percentageUsed: number;
  status: "OVER_BUDGET" | "NEAR_LIMIT" | "WITHIN_BUDGET" | "NO_COSTS";
  statusBadge: string;
}

export function calculateCostVariance(
  budgetCost: number,
  actualCost: number
): CostVarianceResult {
  const budget = Math.round(Math.max(0, budgetCost) * 100) / 100;
  const actual = Math.round(Math.max(0, actualCost) * 100) / 100;
  const variance = Math.round((budget - actual) * 100) / 100;
  const percentageUsed = budget > 0 ? Math.round(((actual / budget) * 100) * 10) / 10 : 0;

  let status: "OVER_BUDGET" | "NEAR_LIMIT" | "WITHIN_BUDGET" | "NO_COSTS" = "NO_COSTS";
  let statusBadge = "No Costs";

  if (percentageUsed > 100) {
    status = "OVER_BUDGET";
    statusBadge = `Over Budget (${Math.round(percentageUsed)}%)`;
  } else if (percentageUsed > 80) {
    status = "NEAR_LIMIT";
    statusBadge = `${Math.round(percentageUsed)}% Used`;
  } else if (percentageUsed > 0) {
    status = "WITHIN_BUDGET";
    statusBadge = `${Math.round(percentageUsed)}% Used`;
  }

  return {
    budget,
    actual,
    variance,
    percentageUsed,
    status,
    statusBadge,
  };
}

/**
 * 11. CANONICAL DOCUMENT NUMBERING
 * Standard format: OF/TNT/ECD/012 or OF/TNT/ECD/2026/012
 */
export function formatEngineeringDocNumber(
  prefix: string = "OF/TNT/ECD",
  sequenceNumber: number = 1,
  year?: number
): string {
  const padSeq = String(Math.max(1, sequenceNumber)).padStart(3, "0");
  if (year) {
    return `${prefix}/${year}/${padSeq}`;
  }
  return `${prefix}/${padSeq}`;
}

/**
 * 12. ENGINEERING WORKFLOW TRANSITIONS (IPC & TAKEOFF)
 * Matches WorkflowService logic from engineering management architecture
 */
export type IpcWorkflowStatus =
  | "draft"
  | "prepared"
  | "checked"
  | "submitted"
  | "approved"
  | "rejected"
  | "paid";

export type TakeoffWorkflowStatus =
  | "draft"
  | "verified"
  | "approved";

export const IPC_WORKFLOW_MAP: Record<
  IpcWorkflowStatus,
  { label: string; color: string; next: IpcWorkflowStatus[] }
> = {
  draft: { label: "Draft", color: "slate", next: ["prepared"] },
  prepared: { label: "Prepared", color: "blue", next: ["checked", "submitted"] },
  checked: { label: "Checked", color: "amber", next: ["submitted"] },
  submitted: { label: "Submitted", color: "indigo", next: ["approved", "rejected"] },
  approved: { label: "Approved", color: "emerald", next: ["paid"] },
  rejected: { label: "Rejected", color: "rose", next: ["draft"] },
  paid: { label: "Paid", color: "purple", next: [] },
};

export const TAKEOFF_WORKFLOW_MAP: Record<
  TakeoffWorkflowStatus,
  { label: string; color: string; next: TakeoffWorkflowStatus[] }
> = {
  draft: { label: "Draft", color: "slate", next: ["verified"] },
  verified: { label: "Verified", color: "blue", next: ["approved"] },
  approved: { label: "Approved", color: "emerald", next: [] },
};

export function canTransitionIpcStatus(
  current: IpcWorkflowStatus,
  target: IpcWorkflowStatus
): boolean {
  const node = IPC_WORKFLOW_MAP[current];
  return Boolean(node && node.next.includes(target));
}

export function canTransitionTakeoffStatus(
  current: TakeoffWorkflowStatus,
  target: TakeoffWorkflowStatus
): boolean {
  const node = TAKEOFF_WORKFLOW_MAP[current];
  return Boolean(node && node.next.includes(target));
}
