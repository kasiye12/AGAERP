/**
 * Ethiopian Statutory Accounts Payable, Withholding Tax (WHT) & Payment Voucher Engine
 * Modeled for TNT Construction & Trading Enterprise
 * 
 * Statutory References:
 * 1. Federal Democratic Republic of Ethiopia Income Tax Proclamation No. 979/2016
 *    - Article 92: Withholding of Tax from Payments (ከክፍያዎች ላይ ግብር ቀንሶ ስለማስቀረት)
 *      (1) A resident withholding agent paying an aggregate sum exceeding:
 *          (a) Birr 10,000 for the supply of goods; or
 *          (b) Birr 3,000 for the supply of services,
 *          in any one transaction shall withhold two percent (2%) from the gross amount of the payment.
 *      (2) A withholding agent shall not withhold tax from a payment made to a taxpayer who produces
 *          a tax exemption certificate issued by the Authority.
 *      (3) Where a payee fails to provide a Taxpayer Identification Number (TIN), the withholding agent
 *          shall withhold tax at the statutory penalty rate of thirty percent (30%) of the gross payment!
 * 
 *    - Article 93: Payment of Tax Withheld (የተቀነሰ ግብርን ስለማሳወቅ እና ስለመክፈል)
 *      The withholding agent must pay the tax withheld to the Tax Authority within 30 days
 *      after the end of the month in which the tax was withheld.
 * 
 *    - Article 95: Withholding Tax Receipt (የተቀነሰ ግብር ደረሰኝ)
 *      A withholding agent shall deliver to the payee an official withholding tax receipt (Model WHT-01)
 *      stating the gross payment and the amount of tax withheld.
 * 
 * 2. Value Added Tax (VAT) Proclamation No. 285/2002
 *    - Standard 15% VAT on all non-exempt commercial construction goods and services.
 * 
 * 3. FIDIC Red Book Clause 14.9 & Construction Contract Retention
 *    - Standard 5.0% defect liability retention guarantee withheld from interim payment vouchers.
 */

export const STATUTORY_VAT_RATE = 15.0; // 15% Value Added Tax
export const STATUTORY_WHT_GOODS_RATE = 2.0; // 2% on Goods >= 10,000 ETB
export const STATUTORY_WHT_SERVICES_RATE = 2.0; // 2% on Services >= 3,000 ETB
export const STATUTORY_WHT_NON_TIN_RATE = 30.0; // 30% Penalty if No Valid TIN (Art. 92(3))

export const WHT_GOODS_THRESHOLD_ETB = 10000.0;
export const WHT_SERVICES_THRESHOLD_ETB = 3000.0;

export const WITHHOLDING_AGENT_NAME = "TNT Construction & Trading";
export const WITHHOLDING_AGENT_NAME_AM = "ቲ ኤን ቲ ኮንስትራክሽን እና ትሬዲንግ";
export const WITHHOLDING_AGENT_TIN = "0004589211";
export const WITHHOLDING_AGENT_VAT = "2489110023";
export const WITHHOLDING_AGENT_ADDRESS = "Bole Sub-City, Woreda 03, House No. 819/20, Addis Ababa, Ethiopia";

export interface VoucherFinancialBreakdown {
  grossAmount: number;
  vatRate: number;
  vatAmount: number;
  totalInvoiceAmount: number;
  whtRate: number;
  whtAmount: number;
  isWhtApplicable: boolean;
  whtArticleExplanation: string;
  retentionRate: number;
  retentionAmount: number;
  advanceRecovery: number;
  otherDeductions: number;
  totalDeductions: number;
  netPayable: number;
}

export interface CalculateVoucherParams {
  grossAmount: number;
  category: string; // "MATERIAL_SUPPLY" | "SUBCONTRACT_WORK" | "EQUIPMENT_RENTAL" | "SITE_OPERATIONS" | "PROFESSIONAL_FEES" | "UTILITY"
  applyVat?: boolean;
  vatRate?: number;
  payeeTin?: string | null;
  hasExemptionCert?: boolean;
  retentionRate?: number;
  advanceRecovery?: number;
  otherDeductions?: number;
}

/**
 * Computes exact financial breakdown under Ethiopian Commercial & Tax Codes
 */
export function calculatePaymentVoucherFinancials({
  grossAmount,
  category,
  applyVat = true,
  vatRate = STATUTORY_VAT_RATE,
  payeeTin,
  hasExemptionCert = false,
  retentionRate = 0,
  advanceRecovery = 0,
  otherDeductions = 0,
}: CalculateVoucherParams): VoucherFinancialBreakdown {
  const gross = Math.max(0, grossAmount);
  
  // VAT Computation
  const effectiveVatRate = applyVat ? vatRate : 0;
  const vatAmount = Number(((gross * effectiveVatRate) / 100).toFixed(2));
  const totalInvoiceAmount = Number((gross + vatAmount).toFixed(2));

  // Withholding Tax Assessment under Proclamation 979/2016 Art. 92
  let whtRate = 0;
  let whtArticleExplanation = "";
  let isWhtApplicable = false;

  const isServiceCategory =
    category === "SUBCONTRACT_WORK" ||
    category === "EQUIPMENT_RENTAL" ||
    category === "PROFESSIONAL_FEES";

  const threshold = isServiceCategory
    ? WHT_SERVICES_THRESHOLD_ETB
    : WHT_GOODS_THRESHOLD_ETB;

  const cleanTin = payeeTin?.trim();
  const hasValidTin = Boolean(cleanTin && cleanTin.length >= 8);

  if (hasExemptionCert) {
    whtRate = 0;
    whtArticleExplanation = "Exempt from Withholding Tax (Valid MoREV Tax Exemption Certificate produced under Art. 92(2))";
  } else if (!hasValidTin) {
    whtRate = STATUTORY_WHT_NON_TIN_RATE;
    isWhtApplicable = true;
    whtArticleExplanation = "Statutory 30% Penalty Withholding: Payee failed to provide valid 10-digit TIN (Proclamation 979/2016 Art. 92(3))";
  } else if (gross >= threshold) {
    whtRate = isServiceCategory ? STATUTORY_WHT_SERVICES_RATE : STATUTORY_WHT_GOODS_RATE;
    isWhtApplicable = true;
    whtArticleExplanation = `Statutory 2% Withholding: ${isServiceCategory ? "Services" : "Goods supply"} transaction exceeds threshold of ETB ${threshold.toLocaleString()} (Proclamation 979/2016 Art. 92(1))`;
  } else {
    whtRate = 0;
    whtArticleExplanation = `Below Statutory Threshold (ETB ${threshold.toLocaleString()}): No withholding required under Art. 92(1)`;
  }

  const whtAmount = isWhtApplicable ? Number(((gross * whtRate) / 100).toFixed(2)) : 0;

  // Contractual Retention (calculated on Gross Base)
  const effectiveRetentionRate = Math.max(0, retentionRate);
  const retentionAmount = Number(((gross * effectiveRetentionRate) / 100).toFixed(2));

  const advanceRec = Math.max(0, advanceRecovery);
  const otherDed = Math.max(0, otherDeductions);

  const totalDeductions = Number((whtAmount + retentionAmount + advanceRec + otherDed).toFixed(2));
  const netPayable = Number(Math.max(0, totalInvoiceAmount - totalDeductions).toFixed(2));

  return {
    grossAmount: gross,
    vatRate: effectiveVatRate,
    vatAmount,
    totalInvoiceAmount,
    whtRate,
    whtAmount,
    isWhtApplicable,
    whtArticleExplanation,
    retentionRate: effectiveRetentionRate,
    retentionAmount,
    advanceRecovery: advanceRec,
    otherDeductions: otherDed,
    totalDeductions,
    netPayable,
  };
}

/**
 * Generates official Model PV-01 Payment Voucher number
 * Format: `PV-YYYY-XXXX`
 */
export function generatePaymentVoucherNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `PV-${year}-${padded}`;
}

/**
 * Generates official Model WHT-01 Withholding Tax Receipt number
 * Format: `WHT-YYYY-XXXX`
 */
export function generateWithholdingReceiptNumber(sequence: number = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(4, "0");
  return `WHT-${year}-${padded}`;
}

export const EXPENDITURE_CATEGORIES: Record<
  string,
  { code: string; nameEn: string; nameAm: string; defaultWht: number; badgeClass: string }
> = {
  MATERIAL_SUPPLY: {
    code: "MATERIAL_SUPPLY",
    nameEn: "Construction Material Supply (Rebar, Cement, Aggregates)",
    nameAm: "የግንባታ ዕቃዎችና ጥሬ-ዕቃ አቅርቦት",
    defaultWht: 2.0,
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300",
  },
  SUBCONTRACT_WORK: {
    code: "SUBCONTRACT_WORK",
    nameEn: "Specialized Subcontract Works (Civil, MEP, Structural)",
    nameAm: "የንዑስ-ስራ ተቋራጭ የውል ክፍያ",
    defaultWht: 2.0,
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300",
  },
  EQUIPMENT_RENTAL: {
    code: "EQUIPMENT_RENTAL",
    nameEn: "Heavy Plant & Machinery Commercial Rental",
    nameAm: "የከባድ ማሽነሪዎችና ተሸከርካሪዎች ኪራይ",
    defaultWht: 2.0,
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300",
  },
  SITE_OPERATIONS: {
    code: "SITE_OPERATIONS",
    nameEn: "Project Site Operations, Fuel & General Consumables",
    nameAm: "የግንባታ ሳይት ወጪዎችና የነዳጅ አቅርቦት",
    defaultWht: 2.0,
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300",
  },
  PROFESSIONAL_FEES: {
    code: "PROFESSIONAL_FEES",
    nameEn: "Consulting Engineering, Testing & Architectural Fees",
    nameAm: "የምክር አገልግሎትና የሙያ ክፍያዎች",
    defaultWht: 2.0,
    badgeClass: "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300",
  },
  UTILITY: {
    code: "UTILITY",
    nameEn: "Municipal Utilities (EEU Electricity, AAWSA Water, Telecom)",
    nameAm: "የመንግሥት መብራትና ውሃ አገልግሎት ክፍያ",
    defaultWht: 0.0,
    badgeClass: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300",
  },
};
