/**
 * Ethiopian Statutory Tax & Procure-to-Pay (P2P) Financial Rules
 * Under:
 * 1. Value Added Tax Proclamation No. 285/2002 (15% standard rate)
 * 2. Turnover Tax Proclamation No. 308/2002 (2% goods, 10% services)
 * 3. Federal Income Tax Proclamation No. 979/2016 Art. 92 (3% WHT on goods >= 10k, services >= 3k; 30% non-TIN penalty)
 * 4. Ethiopian Public Procurement Directive No. 433/2021 (3-way vendor comparison & technical/commercial bid evaluation)
 * 5. MoWUD / PPA Standard Conditions of Contract (5% - 10% retention)
 */

export interface TaxConfigSummary {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  rate: number;
  taxType: string; // VAT, WITHHOLDING, TOT, RETENTION, CUSTOMS, STAMP_DUTY, OTHER
  applicableTo: string;
  thresholdAmount: number | null;
  isStatutory: boolean;
  legalArticle: string | null;
  description: string | null;
  isActive: boolean;
}

export interface TaxCalculationResult {
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  taxName: string;
  whtRate: number;
  whtAmount: number;
  whtName: string;
  retentionRate: number;
  retentionAmount: number;
  grandTotal: number;
  netPayable: number;
}

/**
 * Calculates accurate tax breakdown for POs, Quotations, and Invoices
 */
export function calculateTaxBreakdown(
  subtotal: number,
  selectedTax?: TaxConfigSummary | null,
  selectedWht?: TaxConfigSummary | null,
  selectedRetention?: TaxConfigSummary | null,
  hasValidTin: boolean = true
): TaxCalculationResult {
  const safeSubtotal = Math.max(0, subtotal || 0);

  // 1. Primary Tax (VAT, TOT, Customs, etc.)
  let taxRate = 15.0; // Default VAT 15%
  let taxName = "Value Added Tax (15%)";
  let taxAmount = (safeSubtotal * taxRate) / 100;

  if (selectedTax) {
    taxRate = Number(selectedTax.rate);
    taxName = selectedTax.name;
    taxAmount = (safeSubtotal * taxRate) / 100;
  }

  const grandTotal = safeSubtotal + taxAmount;

  // 2. Withholding Tax (WHT)
  let whtRate = 0;
  let whtName = "No Withholding";
  let whtAmount = 0;

  if (!hasValidTin) {
    // Statutory 30% penalty for unverified / non-TIN suppliers under Art. 92(4)
    whtRate = 30.0;
    whtName = "Non-TIN Penalty Withholding (30%)";
    whtAmount = (safeSubtotal * whtRate) / 100;
  } else if (selectedWht) {
    const threshold = selectedWht.thresholdAmount || 0;
    if (safeSubtotal >= threshold) {
      whtRate = Number(selectedWht.rate);
      whtName = selectedWht.name;
      whtAmount = (safeSubtotal * whtRate) / 100;
    } else {
      whtName = `${selectedWht.name} (Below ETB ${threshold.toLocaleString()} threshold - 0%)`;
      whtRate = 0;
      whtAmount = 0;
    }
  } else {
    // Default 3% WHT if >= 10,000 ETB
    if (safeSubtotal >= 10000) {
      whtRate = 3.0;
      whtName = "Withholding Tax (3%)";
      whtAmount = (safeSubtotal * whtRate) / 100;
    }
  }

  // 3. Retention (e.g. 5% or 10%)
  let retentionRate = 0;
  let retentionAmount = 0;
  if (selectedRetention) {
    retentionRate = Number(selectedRetention.rate);
    retentionAmount = (safeSubtotal * retentionRate) / 100;
  }

  // Net payable to supplier = Grand Total - Withheld amounts
  const netPayable = Math.max(0, grandTotal - whtAmount - retentionAmount);

  return {
    subtotal: Math.round(safeSubtotal * 100) / 100,
    taxRate,
    taxAmount: Math.round(taxAmount * 100) / 100,
    taxName,
    whtRate,
    whtAmount: Math.round(whtAmount * 100) / 100,
    whtName,
    retentionRate,
    retentionAmount: Math.round(retentionAmount * 100) / 100,
    grandTotal: Math.round(grandTotal * 100) / 100,
    netPayable: Math.round(netPayable * 100) / 100,
  };
}

/**
 * Standard Ethiopian currency formatter
 */
export function formatETB(amount: number | string | null | undefined): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (num === null || num === undefined || isNaN(num)) return "ETB 0.00";
  return `ETB ${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Converts standard Gregorian date to approximate Ethiopian calendar date representation
 */
export function formatEthiopianDate(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "ቀን አልተገለጸም";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "ቀን አልተገለጸም";

  const ethMonths = [
    "መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ", "ጥር", "የካቲት",
    "መጋቢት", "ሚያዝያ", "ግንቦት", "ሰኔ", "ሐምሌ", "ነሐሴ", "ጳጉሜ"
  ];

  const year = date.getFullYear();
  const month = date.getMonth(); // 0-11
  const day = date.getDate();

  let ethYear = year - 8;
  let ethMonthIndex = (month + 4) % 12;
  if (month >= 8 && day >= 11) {
    ethYear = year - 7;
  }
  const ethDay = ((day + 20) % 30) + 1;
  const monthName = ethMonths[ethMonthIndex] || "መስከረም";

  return `${monthName} ${ethDay} ቀን ${ethYear} ዓ.ም`;
}
