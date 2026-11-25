export interface CurrencyInfo {
  code: string;
  name: string;
  nameAm: string;
  symbol: string;
  flag: string;
  isBaseCurrency: boolean;
  defaultRate: number; // Mid rate vs ETB
}

export const SUPPORTED_CURRENCIES: CurrencyInfo[] = [
  {
    code: "ETB",
    name: "Ethiopian Birr",
    nameAm: "የኢትዮጵያ ብር",
    symbol: "ETB",
    flag: "🇪🇹",
    isBaseCurrency: true,
    defaultRate: 1.0,
  },
  {
    code: "USD",
    name: "United States Dollar",
    nameAm: "የአሜሪካ ዶላር",
    symbol: "$",
    flag: "🇺🇸",
    isBaseCurrency: false,
    defaultRate: 135.50,
  },
  {
    code: "EUR",
    name: "Euro",
    nameAm: "ዩሮ",
    symbol: "€",
    flag: "🇪🇺",
    isBaseCurrency: false,
    defaultRate: 147.20,
  },
  {
    code: "GBP",
    name: "British Pound Sterling",
    nameAm: "የእንግሊዝ ፓውንድ",
    symbol: "£",
    flag: "🇬🇧",
    isBaseCurrency: false,
    defaultRate: 174.60,
  },
  {
    code: "CNY",
    name: "Chinese Yuan Renminbi",
    nameAm: "የቻይና ዩዋን",
    symbol: "¥",
    flag: "🇨🇳",
    isBaseCurrency: false,
    defaultRate: 18.80,
  },
  {
    code: "AED",
    name: "UAE Dirham",
    nameAm: "የተባበሩት አረብ ኤምሬትስ ዲርሃም",
    symbol: "AED",
    flag: "🇦🇪",
    isBaseCurrency: false,
    defaultRate: 36.90,
  },
];

export interface ForexVarianceResult {
  originalAmountFcy: number;
  originalRate: number;
  originalValueEtb: number;
  settlementRate: number;
  settlementValueEtb: number;
  deltaEtb: number;
  isGain: boolean;
  isLoss: boolean;
  percentChange: number;
}

/**
 * Computes realized/unrealized foreign exchange variance under IAS 21
 */
export function computeForexVariance(
  amountFcy: number,
  originalRate: number,
  currentOrSettlementRate: number
): ForexVarianceResult {
  const originalValueEtb = amountFcy * originalRate;
  const settlementValueEtb = amountFcy * currentOrSettlementRate;
  const deltaEtb = settlementValueEtb - originalValueEtb;
  const percentChange =
    originalRate > 0 ? ((currentOrSettlementRate - originalRate) / originalRate) * 100 : 0;

  return {
    originalAmountFcy: amountFcy,
    originalRate,
    originalValueEtb,
    settlementRate: currentOrSettlementRate,
    settlementValueEtb,
    deltaEtb: Math.abs(deltaEtb),
    isGain: deltaEtb > 0,
    isLoss: deltaEtb < 0,
    percentChange,
  };
}

export interface LandedCostInput {
  fobAmountFcy: number;
  currency: string;
  exchangeRate: number;
  freightCostUsd?: number;
  insuranceCostEtb?: number;
  customsDutyRatePct?: number; // e.g. 10%
  exciseRatePct?: number; // e.g. 0%
  vatRatePct?: number; // e.g. 15%
  surTaxRatePct?: number; // e.g. 10%
  withholdingTaxPct?: number; // e.g. 3%
  portClearanceEtb?: number; // Djibouti port & inland transit
}

export interface LandedCostBreakdown {
  fobValueEtb: number;
  freightValueEtb: number;
  insuranceValueEtb: number;
  cifValueEtb: number;
  customsDutyEtb: number;
  exciseTaxEtb: number;
  vatAmountEtb: number;
  surTaxEtb: number;
  withholdingTaxEtb: number;
  totalCustomsTaxesEtb: number;
  portClearanceEtb: number;
  totalLandedCostEtb: number;
  costMultiplier: number;
}

/**
 * Computes official Ethiopian Customs Commission (ECC) landed cost breakdown
 * for imported construction machinery, bitumen, and materials
 */
export function computeLCLandedCost(input: LandedCostInput): LandedCostBreakdown {
  const rate = input.exchangeRate > 0 ? input.exchangeRate : 135.5;
  const fobValueEtb = input.fobAmountFcy * rate;

  const freightUsd = input.freightCostUsd || input.fobAmountFcy * 0.08; // 8% default freight
  const freightValueEtb = freightUsd * rate;
  const insuranceValueEtb = input.insuranceCostEtb || fobValueEtb * 0.015; // 1.5% default marine insurance

  // CIF Value in ETB
  const cifValueEtb = fobValueEtb + freightValueEtb + insuranceValueEtb;

  // Ethiopian Customs Commission Statutory Duty & Taxes
  const dutyRate = (input.customsDutyRatePct ?? 10) / 100;
  const customsDutyEtb = cifValueEtb * dutyRate;

  const exciseRate = (input.exciseRatePct ?? 0) / 100;
  const exciseTaxEtb = (cifValueEtb + customsDutyEtb) * exciseRate;

  const vatRate = (input.vatRatePct ?? 15) / 100;
  const vatAmountEtb = (cifValueEtb + customsDutyEtb + exciseTaxEtb) * vatRate;

  const surTaxRate = (input.surTaxRatePct ?? 10) / 100;
  const surTaxEtb = (cifValueEtb + customsDutyEtb + exciseTaxEtb) * surTaxRate;

  const whtRate = (input.withholdingTaxPct ?? 3) / 100;
  const withholdingTaxEtb = cifValueEtb * whtRate;

  const totalCustomsTaxesEtb =
    customsDutyEtb + exciseTaxEtb + vatAmountEtb + surTaxEtb + withholdingTaxEtb;
  const portClearanceEtb = input.portClearanceEtb || fobValueEtb * 0.04; // 4% Djibouti port handling & logistics

  const totalLandedCostEtb = cifValueEtb + totalCustomsTaxesEtb + portClearanceEtb;
  const costMultiplier = fobValueEtb > 0 ? totalLandedCostEtb / fobValueEtb : 1.0;

  return {
    fobValueEtb,
    freightValueEtb,
    insuranceValueEtb,
    cifValueEtb,
    customsDutyEtb,
    exciseTaxEtb,
    vatAmountEtb,
    surTaxEtb,
    withholdingTaxEtb,
    totalCustomsTaxesEtb,
    portClearanceEtb,
    totalLandedCostEtb,
    costMultiplier,
  };
}
