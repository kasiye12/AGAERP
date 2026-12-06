/**
 * Dynamic Bank Check Printing Engine & Template Definitions
 * Supports millimeter-precise positioning for Ethiopian and International Bank Checks.
 */

import { formatAmountInWordsEn, formatAmountInWordsAm } from "./amountInWords";

export interface CheckFieldPosition {
  xMm: number;
  yMm: number;
  fontSizePt?: number;
  fontWeight?: "normal" | "bold" | "600" | "700";
  fontFamily?: string;
  prefix?: string;
  suffix?: string;
  maxWidthMm?: number;
  enabled?: boolean;
}

export interface DateFieldPosition extends CheckFieldPosition {
  format: "DD/MM/YYYY" | "YYYY-MM-DD" | "DD-MMM-YYYY" | "ETHIOPIAN" | "SEPARATED_BOXES";
  isBoxed?: boolean;
  boxWidthMm?: number;
  boxGapMm?: number;
  boxCount?: number;
}

export interface AccountPayeePosition extends CheckFieldPosition {
  angleDeg?: number;
  text?: string;
}

export interface BearerStrikePosition extends CheckFieldPosition {
  widthMm?: number;
  text?: string;
}

export interface CheckTemplateFieldPositions {
  date: DateFieldPosition;
  branch?: CheckFieldPosition;
  payee: CheckFieldPosition;
  amountWordsLine1: CheckFieldPosition;
  amountWordsLine2: CheckFieldPosition;
  amountNumbers: CheckFieldPosition;
  accountPayee: AccountPayeePosition;
  bearerStrike: BearerStrikePosition;
  signatories: CheckFieldPosition;
  voucherRef: CheckFieldPosition;
  memo: CheckFieldPosition;
  checkNumber?: CheckFieldPosition;
}

export interface CheckTemplateConfig {
  code: string;
  name: string;
  bankName: string;
  description: string;
  isDefault: boolean;
  checkWidthMm: number;
  checkHeightMm: number;
  orientation: "LANDSCAPE" | "PORTRAIT";
  feedDirection: "RIGHT_FIRST" | "LEFT_FIRST" | "CENTER_SLOT";
  fontFamily: string;
  currency: string;
  currencyWords: string;
  fractionWords: string;
  amountPrefix: string;
  amountSuffix: string;
  wordsPrefix: string;
  wordsSuffix: string;
  accountPayeeCross: boolean;
  accountPayeeText: string;
  strikeBearer: boolean;
  printCheckNumber: boolean;
  printVoucherRef: boolean;
  printSignatoryLabels: boolean;
  fieldPositions: CheckTemplateFieldPositions;
}

/**
 * Standard Bank Check Layouts in Ethiopia
 * Dimensions and field alignments calibrated to physical check leaves.
 */
export const STANDARD_ETHIOPIAN_CHECK_TEMPLATES: CheckTemplateConfig[] = [
  {
    code: "CBE",
    name: "Print Templates\\Cheques\\CBE.repx",
    bankName: "Commercial Bank of Ethiopia",
    description: "Clean Pre-Printed Bank Cheque Leaf Overlay (205mm × 85mm) — Date, Payee, Words & Amount only.",
    isDefault: true,
    checkWidthMm: 205,
    checkHeightMm: 85,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Consolas', 'Lucida Console', 'DejaVu Sans Mono', monospace",
    currency: "ETB",
    currencyWords: "",
    fractionWords: "100",
    amountPrefix: "",
    amountSuffix: "**",
    wordsPrefix: "",
    wordsSuffix: "",
    accountPayeeCross: false,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: false,
    printCheckNumber: false,
    printVoucherRef: false,
    printSignatoryLabels: false,
    fieldPositions: {
      date: {
        xMm: 162,
        yMm: 22,
        fontSizePt: 10,
        fontWeight: "normal",
        format: "MMM DD,YYYY" as any,
        isBoxed: false,
        enabled: true,
      },
      branch: {
        xMm: 108,
        yMm: 22,
        fontSizePt: 13,
        fontWeight: "bold",
        enabled: false,
      },
      payee: {
        xMm: 67,
        yMm: 41,
        maxWidthMm: 130,
        fontSizePt: 10.5,
        fontWeight: "normal",
        prefix: "",
        suffix: "",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 63,
        yMm: 52,
        maxWidthMm: 100,
        fontSizePt: 10,
        fontWeight: "normal",
        prefix: "",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 63,
        yMm: 58,
        maxWidthMm: 100,
        fontSizePt: 10,
        fontWeight: "normal",
        prefix: "",
        suffix: "",
        enabled: true,
      },
      amountNumbers: {
        xMm: 158,
        yMm: 53,
        maxWidthMm: 45,
        fontSizePt: 11,
        fontWeight: "normal",
        prefix: "",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 12,
        yMm: 10,
        angleDeg: -35,
        text: "A/C PAYEE ONLY",
        enabled: false,
      },
      bearerStrike: {
        xMm: 165,
        yMm: 30,
        widthMm: 20,
        text: "XXXXXXX",
        fontSizePt: 9,
        enabled: false,
      },
      signatories: {
        xMm: 130,
        yMm: 68,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: false,
      },
      voucherRef: {
        xMm: 22,
        yMm: 72,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: false,
      },
      memo: {
        xMm: 22,
        yMm: 66,
        maxWidthMm: 80,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: false,
      },
    },
  },
  {
    code: "TPL-CBE-STD-01",
    name: "Commercial Bank of Ethiopia (CBE) - Standard Cheque",
    bankName: "Commercial Bank of Ethiopia",
    description: "Official layout for Commercial Bank of Ethiopia (CBE) 205mm × 85mm standard corporate cheque leaves.",
    isDefault: false,
    checkWidthMm: 205,
    checkHeightMm: 85,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    currency: "ETB",
    currencyWords: "Birr",
    fractionWords: "Cents",
    amountPrefix: "**",
    amountSuffix: "**",
    wordsPrefix: "**",
    wordsSuffix: " Only**",
    accountPayeeCross: true,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: true,
    printCheckNumber: false,
    printVoucherRef: true,
    printSignatoryLabels: true,
    fieldPositions: {
      date: {
        xMm: 142,
        yMm: 15,
        fontSizePt: 10,
        fontWeight: "bold",
        format: "SEPARATED_BOXES",
        isBoxed: true,
        boxWidthMm: 5,
        boxGapMm: 1.5,
        boxCount: 8,
        enabled: true,
      },
      branch: {
        xMm: 108,
        yMm: 22,
        fontSizePt: 13,
        fontWeight: "bold",
        enabled: true,
      },
      payee: {
        xMm: 28,
        yMm: 28,
        maxWidthMm: 135,
        fontSizePt: 11,
        fontWeight: "bold",
        prefix: "**",
        suffix: "**",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 28,
        yMm: 38,
        maxWidthMm: 140,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "**",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 16,
        yMm: 46,
        maxWidthMm: 125,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "",
        suffix: " Only**",
        enabled: true,
      },
      amountNumbers: {
        xMm: 150,
        yMm: 44,
        maxWidthMm: 45,
        fontSizePt: 12,
        fontWeight: "bold",
        prefix: "**",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 12,
        yMm: 10,
        angleDeg: -35,
        text: "A/C PAYEE ONLY",
        enabled: true,
      },
      bearerStrike: {
        xMm: 165,
        yMm: 30,
        widthMm: 20,
        text: "XXXXXXX",
        fontSizePt: 9,
        enabled: true,
      },
      signatories: {
        xMm: 130,
        yMm: 68,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Auth. Signatories: ",
        enabled: true,
      },
      voucherRef: {
        xMm: 22,
        yMm: 72,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Voucher Ref: ",
        enabled: true,
      },
      memo: {
        xMm: 22,
        yMm: 66,
        maxWidthMm: 80,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: true,
      },
      checkNumber: {
        xMm: 150,
        yMm: 7,
        fontSizePt: 9,
        fontWeight: "bold",
        enabled: false,
      },
    },
  },
  {
    code: "TPL-AWASH-STD-01",
    name: "Awash Bank S.C. - Corporate Cheque",
    bankName: "Awash Bank",
    description: "Official layout for Awash International Bank S.C. 200mm × 85mm standard check stock.",
    isDefault: false,
    checkWidthMm: 200,
    checkHeightMm: 85,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    currency: "ETB",
    currencyWords: "Birr",
    fractionWords: "Cents",
    amountPrefix: "**ETB ",
    amountSuffix: "**",
    wordsPrefix: "***",
    wordsSuffix: "ONLY ***",
    accountPayeeCross: true,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: true,
    printCheckNumber: false,
    printVoucherRef: true,
    printSignatoryLabels: true,
    fieldPositions: {
      date: {
        xMm: 148,
        yMm: 14,
        fontSizePt: 10,
        fontWeight: "bold",
        format: "SEPARATED_BOXES",
        isBoxed: true,
        boxWidthMm: 5,
        boxGapMm: 1.2,
        boxCount: 8,
        enabled: true,
      },
      payee: {
        xMm: 32,
        yMm: 26,
        maxWidthMm: 150,
        fontSizePt: 11,
        fontWeight: "bold",
        prefix: "***",
        suffix: "***",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 32,
        yMm: 35,
        maxWidthMm: 150,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "***",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 20,
        yMm: 42,
        maxWidthMm: 115,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "",
        suffix: " ONLY ***",
        enabled: true,
      },
      amountNumbers: {
        xMm: 145,
        yMm: 40,
        maxWidthMm: 45,
        fontSizePt: 12,
        fontWeight: "bold",
        prefix: "**ETB ",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 12,
        yMm: 11,
        angleDeg: -45,
        text: "A/C PAYEE ONLY",
        enabled: true,
      },
      bearerStrike: {
        xMm: 168,
        yMm: 27,
        widthMm: 20,
        enabled: true,
      },
      signatories: {
        xMm: 125,
        yMm: 68,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Signatures: ",
        enabled: true,
      },
      voucherRef: {
        xMm: 20,
        yMm: 72,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "PV: ",
        enabled: true,
      },
      memo: {
        xMm: 20,
        yMm: 66,
        maxWidthMm: 75,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: true,
      },
    },
  },
  {
    code: "TPL-DASHEN-STD-01",
    name: "Dashen Bank S.C. - Corporate Cheque",
    bankName: "Dashen Bank",
    description: "Official layout for Dashen Bank S.C. 200mm × 88mm commercial cheques.",
    isDefault: false,
    checkWidthMm: 200,
    checkHeightMm: 88,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    currency: "ETB",
    currencyWords: "Birr",
    fractionWords: "Cents",
    amountPrefix: "**ETB ",
    amountSuffix: "**",
    wordsPrefix: "***",
    wordsSuffix: "ONLY ***",
    accountPayeeCross: true,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: true,
    printCheckNumber: false,
    printVoucherRef: true,
    printSignatoryLabels: true,
    fieldPositions: {
      date: {
        xMm: 147,
        yMm: 16,
        fontSizePt: 10,
        fontWeight: "bold",
        format: "SEPARATED_BOXES",
        isBoxed: true,
        boxWidthMm: 5.2,
        boxGapMm: 1.2,
        boxCount: 8,
        enabled: true,
      },
      payee: {
        xMm: 35,
        yMm: 28,
        maxWidthMm: 148,
        fontSizePt: 11,
        fontWeight: "bold",
        prefix: "***",
        suffix: "***",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 35,
        yMm: 37,
        maxWidthMm: 148,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "***",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 22,
        yMm: 44,
        maxWidthMm: 115,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "",
        suffix: " ONLY ***",
        enabled: true,
      },
      amountNumbers: {
        xMm: 146,
        yMm: 43,
        maxWidthMm: 45,
        fontSizePt: 12,
        fontWeight: "bold",
        prefix: "**ETB ",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 14,
        yMm: 12,
        angleDeg: -45,
        text: "A/C PAYEE ONLY",
        enabled: true,
      },
      bearerStrike: {
        xMm: 169,
        yMm: 29,
        widthMm: 20,
        enabled: true,
      },
      signatories: {
        xMm: 128,
        yMm: 70,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Signatories: ",
        enabled: true,
      },
      voucherRef: {
        xMm: 22,
        yMm: 73,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "PV: ",
        enabled: true,
      },
      memo: {
        xMm: 22,
        yMm: 67,
        maxWidthMm: 80,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: true,
      },
    },
  },
  {
    code: "TPL-ABYSSINIA-STD-01",
    name: "Bank of Abyssinia (BoA) - Standard Cheque",
    bankName: "Bank of Abyssinia",
    description: "Official layout for Bank of Abyssinia 200mm × 85mm standard check leaves.",
    isDefault: false,
    checkWidthMm: 200,
    checkHeightMm: 85,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    currency: "ETB",
    currencyWords: "Birr",
    fractionWords: "Cents",
    amountPrefix: "**ETB ",
    amountSuffix: "**",
    wordsPrefix: "***",
    wordsSuffix: "ONLY ***",
    accountPayeeCross: true,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: true,
    printCheckNumber: false,
    printVoucherRef: true,
    printSignatoryLabels: true,
    fieldPositions: {
      date: {
        xMm: 150,
        yMm: 15,
        fontSizePt: 10,
        fontWeight: "bold",
        format: "SEPARATED_BOXES",
        isBoxed: true,
        boxWidthMm: 5,
        boxGapMm: 1.2,
        boxCount: 8,
        enabled: true,
      },
      payee: {
        xMm: 33,
        yMm: 27,
        maxWidthMm: 150,
        fontSizePt: 11,
        fontWeight: "bold",
        prefix: "***",
        suffix: "***",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 33,
        yMm: 36,
        maxWidthMm: 150,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "***",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 20,
        yMm: 43,
        maxWidthMm: 118,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "",
        suffix: " ONLY ***",
        enabled: true,
      },
      amountNumbers: {
        xMm: 147,
        yMm: 41,
        maxWidthMm: 45,
        fontSizePt: 12,
        fontWeight: "bold",
        prefix: "**ETB ",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 13,
        yMm: 12,
        angleDeg: -45,
        text: "A/C PAYEE ONLY",
        enabled: true,
      },
      bearerStrike: {
        xMm: 170,
        yMm: 28,
        widthMm: 20,
        enabled: true,
      },
      signatories: {
        xMm: 126,
        yMm: 68,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Authorized: ",
        enabled: true,
      },
      voucherRef: {
        xMm: 20,
        yMm: 72,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "PV Ref: ",
        enabled: true,
      },
      memo: {
        xMm: 20,
        yMm: 66,
        maxWidthMm: 80,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: true,
      },
    },
  },
  {
    code: "TPL-HIBRET-STD-01",
    name: "Hibret Bank S.C. - Corporate Cheque",
    bankName: "Hibret Bank",
    description: "Layout for Hibret Bank S.C. (United Bank) 195mm × 85mm cheque leaves.",
    isDefault: false,
    checkWidthMm: 195,
    checkHeightMm: 85,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    currency: "ETB",
    currencyWords: "Birr",
    fractionWords: "Cents",
    amountPrefix: "**ETB ",
    amountSuffix: "**",
    wordsPrefix: "***",
    wordsSuffix: "ONLY ***",
    accountPayeeCross: true,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: true,
    printCheckNumber: false,
    printVoucherRef: true,
    printSignatoryLabels: true,
    fieldPositions: {
      date: {
        xMm: 145,
        yMm: 14,
        fontSizePt: 10,
        fontWeight: "bold",
        format: "SEPARATED_BOXES",
        isBoxed: true,
        boxWidthMm: 4.8,
        boxGapMm: 1.2,
        boxCount: 8,
        enabled: true,
      },
      payee: {
        xMm: 30,
        yMm: 26,
        maxWidthMm: 145,
        fontSizePt: 11,
        fontWeight: "bold",
        prefix: "***",
        suffix: "***",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 30,
        yMm: 35,
        maxWidthMm: 145,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "***",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 18,
        yMm: 42,
        maxWidthMm: 115,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "",
        suffix: " ONLY ***",
        enabled: true,
      },
      amountNumbers: {
        xMm: 142,
        yMm: 40,
        maxWidthMm: 45,
        fontSizePt: 12,
        fontWeight: "bold",
        prefix: "**ETB ",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 12,
        yMm: 11,
        angleDeg: -45,
        text: "A/C PAYEE ONLY",
        enabled: true,
      },
      bearerStrike: {
        xMm: 165,
        yMm: 27,
        widthMm: 20,
        enabled: true,
      },
      signatories: {
        xMm: 122,
        yMm: 68,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Signatures: ",
        enabled: true,
      },
      voucherRef: {
        xMm: 18,
        yMm: 72,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "PV: ",
        enabled: true,
      },
      memo: {
        xMm: 18,
        yMm: 66,
        maxWidthMm: 80,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: true,
      },
    },
  },
  {
    code: "TPL-NIB-STD-01",
    name: "Nib International Bank (NIB) - Cheque",
    bankName: "Nib International Bank",
    description: "Layout for Nib International Bank 200mm × 85mm standard cheque format.",
    isDefault: false,
    checkWidthMm: 200,
    checkHeightMm: 85,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    currency: "ETB",
    currencyWords: "Birr",
    fractionWords: "Cents",
    amountPrefix: "**ETB ",
    amountSuffix: "**",
    wordsPrefix: "***",
    wordsSuffix: "ONLY ***",
    accountPayeeCross: true,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: true,
    printCheckNumber: false,
    printVoucherRef: true,
    printSignatoryLabels: true,
    fieldPositions: {
      date: {
        xMm: 148,
        yMm: 15,
        fontSizePt: 10,
        fontWeight: "bold",
        format: "SEPARATED_BOXES",
        isBoxed: true,
        boxWidthMm: 5,
        boxGapMm: 1.2,
        boxCount: 8,
        enabled: true,
      },
      payee: {
        xMm: 32,
        yMm: 27,
        maxWidthMm: 150,
        fontSizePt: 11,
        fontWeight: "bold",
        prefix: "***",
        suffix: "***",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 32,
        yMm: 36,
        maxWidthMm: 150,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "***",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 20,
        yMm: 43,
        maxWidthMm: 118,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "",
        suffix: " ONLY ***",
        enabled: true,
      },
      amountNumbers: {
        xMm: 146,
        yMm: 41,
        maxWidthMm: 45,
        fontSizePt: 12,
        fontWeight: "bold",
        prefix: "**ETB ",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 13,
        yMm: 12,
        angleDeg: -45,
        text: "A/C PAYEE ONLY",
        enabled: true,
      },
      bearerStrike: {
        xMm: 169,
        yMm: 28,
        widthMm: 20,
        enabled: true,
      },
      signatories: {
        xMm: 125,
        yMm: 68,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Signatories: ",
        enabled: true,
      },
      voucherRef: {
        xMm: 20,
        yMm: 72,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "PV: ",
        enabled: true,
      },
      memo: {
        xMm: 20,
        yMm: 66,
        maxWidthMm: 80,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: true,
      },
    },
  },
  {
    code: "TPL-ZEMEN-STD-01",
    name: "Zemen Bank S.C. - Corporate Cheque",
    bankName: "Zemen Bank",
    description: "Layout for Zemen Bank S.C. 200mm × 82mm corporate cheque leaves.",
    isDefault: false,
    checkWidthMm: 200,
    checkHeightMm: 82,
    orientation: "LANDSCAPE",
    feedDirection: "RIGHT_FIRST",
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    currency: "ETB",
    currencyWords: "Birr",
    fractionWords: "Cents",
    amountPrefix: "**ETB ",
    amountSuffix: "**",
    wordsPrefix: "***",
    wordsSuffix: "ONLY ***",
    accountPayeeCross: true,
    accountPayeeText: "A/C PAYEE ONLY",
    strikeBearer: true,
    printCheckNumber: false,
    printVoucherRef: true,
    printSignatoryLabels: true,
    fieldPositions: {
      date: {
        xMm: 150,
        yMm: 14,
        fontSizePt: 10,
        fontWeight: "bold",
        format: "SEPARATED_BOXES",
        isBoxed: true,
        boxWidthMm: 5,
        boxGapMm: 1.2,
        boxCount: 8,
        enabled: true,
      },
      payee: {
        xMm: 33,
        yMm: 26,
        maxWidthMm: 150,
        fontSizePt: 11,
        fontWeight: "bold",
        prefix: "***",
        suffix: "***",
        enabled: true,
      },
      amountWordsLine1: {
        xMm: 33,
        yMm: 35,
        maxWidthMm: 150,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "***",
        suffix: "",
        enabled: true,
      },
      amountWordsLine2: {
        xMm: 20,
        yMm: 42,
        maxWidthMm: 118,
        fontSizePt: 10,
        fontWeight: "bold",
        prefix: "",
        suffix: " ONLY ***",
        enabled: true,
      },
      amountNumbers: {
        xMm: 147,
        yMm: 40,
        maxWidthMm: 45,
        fontSizePt: 12,
        fontWeight: "bold",
        prefix: "**ETB ",
        suffix: "**",
        enabled: true,
      },
      accountPayee: {
        xMm: 13,
        yMm: 11,
        angleDeg: -45,
        text: "A/C PAYEE ONLY",
        enabled: true,
      },
      bearerStrike: {
        xMm: 170,
        yMm: 27,
        widthMm: 20,
        enabled: true,
      },
      signatories: {
        xMm: 126,
        yMm: 66,
        maxWidthMm: 65,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "Signatures: ",
        enabled: true,
      },
      voucherRef: {
        xMm: 20,
        yMm: 70,
        maxWidthMm: 60,
        fontSizePt: 8,
        fontWeight: "normal",
        prefix: "PV: ",
        enabled: true,
      },
      memo: {
        xMm: 20,
        yMm: 64,
        maxWidthMm: 80,
        fontSizePt: 8,
        fontWeight: "normal",
        enabled: true,
      },
    },
  },
];

/**
 * Splits Amount in Words gracefully across Line 1 and Line 2 without cutting words
 */
export function splitAmountInWords(
  fullWords: string,
  maxCharsLine1: number = 55
): { line1: string; line2: string } {
  const trimmed = fullWords.trim();
  if (trimmed.length <= maxCharsLine1) {
    return { line1: trimmed, line2: "" };
  }

  const words = trimmed.split(/\s+/);
  let line1 = "";
  let line2 = "";

  for (const word of words) {
    if ((line1 + (line1 ? " " : "") + word).length <= maxCharsLine1) {
      line1 += (line1 ? " " : "") + word;
    } else {
      line2 += (line2 ? " " : "") + word;
    }
  }

  return { line1, line2 };
}

/**
 * Formats amount in words for bank cheque leaves (Axolon & Ethiopian banking standard)
 * Example: 509120.00 ->
 *   Line 1: "Five Hundred Nine Thousand One Hundred"
 *   Line 2: "Twenty and 00/ 100"
 */
export function formatAmountInWordsForCheque(
  amount: number,
  maxCharsLine1: number = 42
): { line1: string; line2: string } {
  const absAmount = Math.abs(amount || 0);
  const integerPart = Math.floor(absAmount);
  const cents = Math.round((absAmount - integerPart) * 100);

  const rawWords = formatAmountInWordsEn(integerPart)
    .replace(/\s+Birr\s+Only$/i, "")
    .trim();

  const centsText = `and ${String(cents).padStart(2, "0")}/ 100`;

  // If integer words fit cleanly on line 1, place "and XX/ 100" neatly on line 2
  if (rawWords.length <= maxCharsLine1 && `${rawWords} ${centsText}`.length > maxCharsLine1 - 6) {
    return { line1: rawWords, line2: centsText };
  }

  return splitAmountInWords(`${rawWords} ${centsText}`, maxCharsLine1);
}

/**
 * Formats date into individual characters for pre-printed boxes (e.g. [D][D][M][M][Y][Y][Y][Y])
 */
export function formatDateForCheck(
  date: Date | string,
  format: "DD/MM/YYYY" | "YYYY-MM-DD" | "DD-MMM-YYYY" | "ETHIOPIAN" | "SEPARATED_BOXES" = "SEPARATED_BOXES"
): { formattedString: string; characters: string[] } {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = String(d.getFullYear());

  if (format === "SEPARATED_BOXES") {
    const chars = `${day}${month}${year}`.split("");
    return {
      formattedString: `${day} - ${month} - ${year}`,
      characters: chars, // 8 characters
    };
  }

  if (format === "YYYY-MM-DD") {
    return {
      formattedString: `${year}-${month}-${day}`,
      characters: `${year}${month}${day}`.split(""),
    };
  }

  const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (format === "DD-MMM-YYYY" || (format as any) === "MMM DD,YYYY") {
    const formatted = `${MONTHS_SHORT[d.getMonth()]} ${day},${year}`;
    return {
      formattedString: formatted,
      characters: formatted.split(""),
    };
  }

  return {
    formattedString: `${day}/${month}/${year}`,
    characters: `${day}${month}${year}`.split(""),
  };
}

/**
 * Generates an authorized secure one-time reprint token
 */
export function generateReprintAuthToken(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let token = "AUTH-";
  for (let i = 0; i < 4; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  token += "-";
  for (let i = 0; i < 4; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}
