"use client";

import React from "react";
import {
  CheckTemplateConfig,
  CheckTemplateFieldPositions,
  splitAmountInWords,
  formatDateForCheck,
  formatAmountInWordsForCheque,
} from "@/lib/checkPrinting";
import { formatAmountInWordsEn } from "@/lib/amountInWords";

export interface CheckPrintData {
  id?: string;
  checkNumber: string;
  payeeName: string;
  amount: number;
  checkDate: string | Date;
  memo?: string | null;
  voucherRef?: string | null;
  bankName?: string;
  branchName?: string;
  accountNumber?: string;
  signatories?: string | null;
  isAccountPayee?: boolean;
  isNonNegotiable?: boolean;
  isBearerStruck?: boolean;
  printBranchName?: boolean;
}

interface CheckPrintLeafProps {
  check: CheckPrintData;
  template: {
    name?: string;
    checkWidthMm: number;
    checkHeightMm: number;
    orientation?: string;
    feedDirection?: string;
    fontFamily?: string;
    currency?: string;
    currencyWords?: string;
    fractionWords?: string;
    amountPrefix?: string;
    amountSuffix?: string;
    wordsPrefix?: string;
    wordsSuffix?: string;
    accountPayeeCross?: boolean;
    accountPayeeText?: string;
    strikeBearer?: boolean;
    printCheckNumber?: boolean;
    printVoucherRef?: boolean;
    printSignatoryLabels?: boolean;
    fieldPositions: CheckTemplateFieldPositions;
  };
  isReprint?: boolean;
  reprintAuthToken?: string | null;
  printCount?: number;
  showCalibrationGrid?: boolean;
  showCheckBorder?: boolean;
  showMarginGuides?: boolean;
  cleanLeafMode?: boolean;
  offsetXMm?: number;
  offsetYMm?: number;
  className?: string;
}

export const CheckPrintLeaf: React.FC<CheckPrintLeafProps> = ({
  check,
  template,
  isReprint = false,
  reprintAuthToken,
  printCount = 1,
  showCalibrationGrid = false,
  showCheckBorder = true,
  showMarginGuides = true,
  cleanLeafMode = false,
  offsetXMm = 0,
  offsetYMm = 0,
  className = "",
}) => {
  const { fieldPositions } = template;
  const widthMm = template.checkWidthMm || 205;
  const heightMm = template.checkHeightMm || 85;
  const x = (mm: number) => mm + offsetXMm;
  const y = (mm: number) => mm + offsetYMm;

  // Format date (Clean Pre-Printed Leaf always uses crisp MMM DD,YYYY unless explicitly overridden)
  const dateInfo = formatDateForCheck(
    check.checkDate,
    cleanLeafMode ? ("MMM DD,YYYY" as any) : fieldPositions.date.format || "SEPARATED_BOXES"
  );

  // Format amount in words
  const isCbeStyle =
    cleanLeafMode ||
    template.name?.includes("CBE") ||
    (template as any).code?.includes("CBE") ||
    fieldPositions.amountWordsLine1?.prefix === "";

  let wordsLine1 = "";
  let wordsLine2 = "";

  if (isCbeStyle) {
    const splitWords = formatAmountInWordsForCheque(
      Number(check.amount || 0),
      42
    );
    wordsLine1 = splitWords.line1;
    wordsLine2 = splitWords.line2;
  } else {
    const fullAmountInWords = formatAmountInWordsEn(
      Number(check.amount || 0)
    );
    const splitWords = splitAmountInWords(fullAmountInWords, 45);
    wordsLine1 = splitWords.line1;
    wordsLine2 = splitWords.line2;
  }

  // Format numbers
  const formattedNumber = Number(check.amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const fontStyle = {
    fontFamily: cleanLeafMode
      ? "'Consolas', 'Lucida Console', 'DejaVu Sans Mono', monospace"
      : template.fontFamily || "'Consolas', 'Courier Prime', 'Courier New', Courier, monospace",
  };

  return (
    <div
      className={`check-print-leaf relative select-none bg-white text-slate-900 overflow-hidden print:border-none! print:shadow-none! print:bg-transparent! print:text-black! ${
        showCheckBorder ? "border border-slate-300 shadow-lg" : ""
      } ${className}`}
      style={{
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
        minWidth: `${widthMm}mm`,
        minHeight: `${heightMm}mm`,
        maxWidth: `${widthMm}mm`,
        maxHeight: `${heightMm}mm`,
        ...fontStyle,
        printColorAdjust: "exact",
        WebkitPrintColorAdjust: "exact",
      }}
    >
      {/* Dynamic Page Sizing for Bank Check Leaf */}
      <style>{`
        @page {
          size: ${widthMm}mm ${heightMm}mm;
          margin: 0;
        }
      `}</style>

      {/* Printable Margin Dotted Alignment Guides (Screen Only, Hidden on Physical Print) */}
      {showMarginGuides && (
        <div className="print:hidden pointer-events-none absolute inset-0 z-10">
          <div className="absolute left-0 right-0 border-t border-dashed border-slate-400/75" style={{ top: "6.5mm" }} />
          <div className="absolute left-0 right-0 border-b border-dashed border-slate-400/75" style={{ bottom: "6.5mm" }} />
          <div className="absolute top-0 bottom-0 border-l border-dashed border-slate-400/75" style={{ left: "4.5mm" }} />
          <div className="absolute top-0 bottom-0 border-r border-dashed border-slate-400/75" style={{ right: "12.5mm" }} />
        </div>
      )}

      {/* Calibration Grid (Visible only when requested for alignment) */}
      {showCalibrationGrid && (
        <div className="absolute inset-0 pointer-events-none z-30 opacity-40">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="smallGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#94a3b8" strokeWidth="0.5" />
              </pattern>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <rect width="50" height="50" fill="url(#smallGrid)" />
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#64748b" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
          {/* Millimeter Rulers */}
          <div className="absolute top-0 left-0 bg-blue-600 text-white text-[8px] font-mono px-1">
            0,0 (mm)
          </div>
          <div className="absolute top-0 right-0 bg-blue-600 text-white text-[8px] font-mono px-1">
            {widthMm}mm
          </div>
          <div className="absolute bottom-0 left-0 bg-blue-600 text-white text-[8px] font-mono px-1">
            {heightMm}mm
          </div>
        </div>
      )}

      {/* AUTHORIZED REPRINT WATERMARK (Security Control) */}
      {isReprint && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 overflow-hidden">
          {/* Diagonal Watermark Banner */}
          <div
            className="transform -rotate-25 border-4 border-dashed border-red-500/30 dark:border-red-600/30 px-6 py-2 rounded-xl text-center"
            style={{ minWidth: "120mm" }}
          >
            <span className="block text-2xl font-black tracking-widest text-red-600/25 uppercase">
              REPRINT COPY
            </span>
            <span className="block text-[8px] font-mono font-bold tracking-wider text-red-700/40 uppercase mt-0.5">
              Print Attempt #{printCount} • Auth: {reprintAuthToken || "AUTHORIZED"}
            </span>
            <span className="block text-[7px] font-mono text-red-600/35">
              Strictly Non-Negotiable Duplicate • Original Spoiled/Reported
            </span>
          </div>

          {/* Top-Right Micro Security Header */}
          <div className="absolute top-1.5 right-2 text-right">
            <span className="text-[7.5px] font-mono font-black text-red-700 uppercase bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
              REPRINT #{printCount} • {reprintAuthToken || "AUTHORIZED"}
            </span>
          </div>
        </div>
      )}

      {/* 1. "A/C PAYEE ONLY" CROSSING (Top-Left Parallel Diagonal Lines) */}
      {(cleanLeafMode ? check.isAccountPayee === true : (check.isAccountPayee ?? template.accountPayeeCross)) &&
        fieldPositions.accountPayee?.enabled !== false && (
          <div
            className="absolute z-10 pointer-events-none"
            style={{
              left: `${x(fieldPositions.accountPayee.xMm)}mm`,
              top: `${y(fieldPositions.accountPayee.yMm)}mm`,
              transform: `rotate(${fieldPositions.accountPayee.angleDeg ?? -25}deg)`,
              transformOrigin: "center center",
            }}
          >
            <div className="flex flex-col items-center">
              <div className="w-14 h-[1.5px] bg-slate-900" />
              <span className="text-[7.5pt] font-black uppercase tracking-wider text-slate-900 my-[1.5px] whitespace-nowrap">
                {fieldPositions.accountPayee.text || template.accountPayeeText || "A/C PAYEE ONLY"}
              </span>
              <div className="w-14 h-[1.5px] bg-slate-900" />
            </div>
          </div>
        )}

      {/* 1b. "NON NEGOTIABLE" STAMP */}
      {check.isNonNegotiable && (
        <div
          className="absolute z-10 pointer-events-none"
          style={{
            left: `${x(fieldPositions.accountPayee?.xMm || 22)}mm`,
            top: `${y((fieldPositions.accountPayee?.yMm || 12) + 10)}mm`,
            transform: `rotate(${fieldPositions.accountPayee?.angleDeg ?? -25}deg)`,
            transformOrigin: "center center",
          }}
        >
          <span className="text-[7pt] font-black uppercase tracking-wider text-slate-900 border-y border-slate-900 px-1 py-0.5 whitespace-nowrap">
            NON NEGOTIABLE
          </span>
        </div>
      )}

      {/* 2. DATE FIELD */}
      {fieldPositions.date?.enabled !== false && (
        <div
          className="absolute z-10 flex items-center"
          style={{
            left: `${x(cleanLeafMode ? 162 : fieldPositions.date.xMm)}mm`,
            top: `${y(cleanLeafMode ? 22 : fieldPositions.date.yMm)}mm`,
            fontSize: `${fieldPositions.date.fontSizePt || 10}pt`,
            fontWeight: cleanLeafMode ? "500" : fieldPositions.date.fontWeight || "bold",
          }}
        >
          {!cleanLeafMode && fieldPositions.date.isBoxed ? (
            <div
              className="flex items-center"
              style={{ gap: `${fieldPositions.date.boxGapMm ?? 1.5}mm` }}
            >
              {dateInfo.characters.map((char, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-center font-bold font-mono"
                  style={{
                    width: `${fieldPositions.date.boxWidthMm ?? 5}mm`,
                    height: "5.5mm",
                    lineHeight: "1",
                  }}
                >
                  {char}
                </div>
              ))}
            </div>
          ) : (
            <span className={cleanLeafMode ? "tracking-tight" : "tracking-wider font-bold"}>
              {dateInfo.formattedString}
            </span>
          )}
        </div>
      )}

      {/* 2b. BRANCH NAME (Optional & Editable - No hardcoded fallback) */}
      {(check.printBranchName ?? (!cleanLeafMode && fieldPositions.branch?.enabled && !!check.branchName?.trim())) && check.branchName?.trim() && (
        <div
          className="absolute z-10 whitespace-nowrap font-serif font-black uppercase text-slate-900 select-none tracking-wider leading-none"
          style={{
            left: `${x(fieldPositions.branch?.xMm || 108)}mm`,
            top: `${y(fieldPositions.branch?.yMm || 22)}mm`,
            fontSize: `${fieldPositions.branch?.fontSizePt || 13}pt`,
            fontWeight: fieldPositions.branch?.fontWeight || "bold",
          }}
        >
          {check.branchName.trim().replace(/\s+branch$/i, "")}
        </div>
      )}

      {/* 3. PAYEE NAME */}
      {fieldPositions.payee?.enabled !== false && (
        <div
          className="absolute z-10 whitespace-nowrap overflow-hidden text-ellipsis"
          style={{
            left: `${x(cleanLeafMode ? 67 : fieldPositions.payee.xMm)}mm`,
            top: `${y(cleanLeafMode ? 41 : fieldPositions.payee.yMm)}mm`,
            maxWidth: `${fieldPositions.payee.maxWidthMm ?? 130}mm`,
            fontSize: `${fieldPositions.payee.fontSizePt || 10.5}pt`,
            fontWeight: cleanLeafMode ? "500" : fieldPositions.payee.fontWeight || "bold",
          }}
        >
          {!cleanLeafMode && (fieldPositions.payee.prefix ?? template.wordsPrefix) && (
            <span className="mr-1">{fieldPositions.payee.prefix ?? template.wordsPrefix}</span>
          )}
          <span>{check.payeeName}</span>
          {!cleanLeafMode && (fieldPositions.payee.suffix ?? template.wordsSuffix) && (
            <span className="ml-1">{fieldPositions.payee.suffix ?? template.wordsSuffix}</span>
          )}
        </div>
      )}

      {/* 4. "OR BEARER" STRIKE-THROUGH (ወይም ላመጣው) */}
      {(cleanLeafMode ? check.isBearerStruck === true : (check.isBearerStruck ?? template.strikeBearer)) &&
        fieldPositions.bearerStrike?.enabled !== false && (
          <div
            className="absolute z-10 pointer-events-none select-none font-mono font-bold tracking-widest text-slate-900 leading-none"
            style={{
              left: `${x(fieldPositions.bearerStrike.xMm)}mm`,
              top: `${y(fieldPositions.bearerStrike.yMm)}mm`,
              fontSize: `${fieldPositions.bearerStrike.fontSizePt || 9.5}pt`,
            }}
          >
            {fieldPositions.bearerStrike.text || "XXXXXXX"}
          </div>
        )}

      {/* 5. AMOUNT IN WORDS - LINE 1 */}
      {fieldPositions.amountWordsLine1?.enabled !== false && (
        <div
          className="absolute z-10 whitespace-nowrap"
          style={{
            left: `${x(cleanLeafMode ? 63 : fieldPositions.amountWordsLine1.xMm)}mm`,
            top: `${y(cleanLeafMode ? 52 : fieldPositions.amountWordsLine1.yMm)}mm`,
            maxWidth: `${fieldPositions.amountWordsLine1.maxWidthMm ?? 135}mm`,
            fontSize: `${fieldPositions.amountWordsLine1.fontSizePt || 10}pt`,
            fontWeight: cleanLeafMode ? "500" : fieldPositions.amountWordsLine1.fontWeight || "bold",
          }}
        >
          {!cleanLeafMode && (fieldPositions.amountWordsLine1.prefix ?? template.wordsPrefix) && (
            <span className="mr-1">{fieldPositions.amountWordsLine1.prefix ?? template.wordsPrefix}</span>
          )}
          <span>{wordsLine1}</span>
          {!cleanLeafMode && !wordsLine2 && (fieldPositions.amountWordsLine1.suffix ?? template.wordsSuffix) && (
            <span className="ml-1">{fieldPositions.amountWordsLine1.suffix ?? template.wordsSuffix}</span>
          )}
        </div>
      )}

      {/* 6. AMOUNT IN WORDS - LINE 2 */}
      {fieldPositions.amountWordsLine2?.enabled !== false && wordsLine2 && (
        <div
          className="absolute z-10 whitespace-nowrap"
          style={{
            left: `${x(cleanLeafMode ? 63 : fieldPositions.amountWordsLine2.xMm)}mm`,
            top: `${y(cleanLeafMode ? 58 : fieldPositions.amountWordsLine2.yMm)}mm`,
            maxWidth: `${fieldPositions.amountWordsLine2.maxWidthMm ?? 120}mm`,
            fontSize: `${fieldPositions.amountWordsLine2.fontSizePt || 10}pt`,
            fontWeight: cleanLeafMode ? "500" : fieldPositions.amountWordsLine2.fontWeight || "bold",
          }}
        >
          {!cleanLeafMode && fieldPositions.amountWordsLine2.prefix && (
            <span className="mr-1">{fieldPositions.amountWordsLine2.prefix}</span>
          )}
          <span>{wordsLine2}</span>
          {!cleanLeafMode && (fieldPositions.amountWordsLine2.suffix ?? template.wordsSuffix) && (
            <span className="ml-1">{fieldPositions.amountWordsLine2.suffix ?? template.wordsSuffix}</span>
          )}
        </div>
      )}

      {/* 7. AMOUNT IN NUMBERS (INLINE SUFFIX WITH SECURITY ASTERISKS: e.g. 7,458.00 **) */}
      {fieldPositions.amountNumbers?.enabled !== false && (
        <div
          className="absolute z-10 whitespace-nowrap text-right"
          style={{
            left: `${x(cleanLeafMode ? 158 : fieldPositions.amountNumbers.xMm)}mm`,
            top: `${y(cleanLeafMode ? 53 : fieldPositions.amountNumbers.yMm)}mm`,
            fontSize: `${fieldPositions.amountNumbers.fontSizePt || 11}pt`,
            fontWeight: cleanLeafMode ? "600" : fieldPositions.amountNumbers.fontWeight || "bold",
          }}
        >
          {!cleanLeafMode && (fieldPositions.amountNumbers.prefix ?? template.amountPrefix) ? (
            <span>{fieldPositions.amountNumbers.prefix ?? template.amountPrefix}</span>
          ) : null}
          <span>{formattedNumber}</span>
          {(cleanLeafMode ? "**" : fieldPositions.amountNumbers.suffix ?? template.amountSuffix) ? (
            <span className="ml-1.5">
              {cleanLeafMode ? "**" : fieldPositions.amountNumbers.suffix ?? template.amountSuffix}
            </span>
          ) : null}
        </div>
      )}

      {/* 8. SIGNATORIES AREA */}
      {!cleanLeafMode && fieldPositions.signatories?.enabled !== false && (
        <div
          className="absolute z-10 text-center font-medium"
          style={{
            left: `${x(fieldPositions.signatories.xMm)}mm`,
            top: `${y(fieldPositions.signatories.yMm)}mm`,
            maxWidth: `${fieldPositions.signatories.maxWidthMm ?? 60}mm`,
            fontSize: `${fieldPositions.signatories.fontSizePt || 8}pt`,
          }}
        >
          {check.signatories && (
            <span className="block font-bold text-[8pt] leading-tight">
              {check.signatories}
            </span>
          )}
          {template.printSignatoryLabels && (
            <span className="block text-[7pt] text-slate-500 uppercase tracking-wider mt-0.5">
              Authorized Signatory
            </span>
          )}
        </div>
      )}

      {/* 9. VOUCHER REFERENCE / MEMO (Bottom Left) */}
      {!cleanLeafMode &&
        template.printVoucherRef &&
        fieldPositions.voucherRef?.enabled !== false &&
        (check.voucherRef || check.memo) && (
          <div
            className="absolute z-10 text-[7.5pt] font-mono text-slate-600 truncate"
            style={{
              left: `${x(fieldPositions.voucherRef.xMm)}mm`,
              top: `${y(fieldPositions.voucherRef.yMm)}mm`,
              maxWidth: `${fieldPositions.voucherRef.maxWidthMm ?? 80}mm`,
            }}
          >
            {check.voucherRef && <span className="font-bold mr-2">Ref: {check.voucherRef}</span>}
            {check.memo && <span className="italic">({check.memo})</span>}
          </div>
        )}

      {/* 10. CHECK NUMBER (Optional override or top-corner printing) */}
      {!cleanLeafMode &&
        template.printCheckNumber &&
        fieldPositions.checkNumber &&
        fieldPositions.checkNumber.enabled !== false && (
          <div
            className="absolute z-10 font-mono font-bold"
            style={{
              left: `${x(fieldPositions.checkNumber.xMm)}mm`,
              top: `${y(fieldPositions.checkNumber.yMm)}mm`,
              fontSize: `${fieldPositions.checkNumber.fontSizePt || 10}pt`,
            }}
          >
            № {check.checkNumber}
          </div>
        )}
    </div>
  );
};
