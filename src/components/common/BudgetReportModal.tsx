"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  PieChart,
  Download,
  Share2,
  Check,
  Building,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  BadgeCheck,
  FileText,
  Calendar,
  Layers,
  ArrowRightLeft,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";

export interface BudgetReportItem {
  id: string;
  budgetCode: string;
  fiscalYear: string;
  department: string | null;
  totalAmount: number;
  allocatedAmount: number;
  utilizedAmount: number;
  status: string;
  projectId: string | null;
  targetName: string;
  projectName?: string | null;
  projectCode?: string | null;
}

interface BudgetReportModalProps {
  budgets: BudgetReportItem[];
  isOpen: boolean;
  onClose: () => void;
  fiscalYear?: string;
  onSelectBudgetForRevision?: (budget: BudgetReportItem) => void;
}

export function BudgetReportModal({
  budgets,
  isOpen,
  onClose,
  fiscalYear = "2024",
  onSelectBudgetForRevision,
}: BudgetReportModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen) return null;

  const today = new Date();
  const ethiopianDateStr = formatEthiopianDate(today, "long");
  const gregorianDateStr = formatDeterministicDate(today);

  // Financial aggregates
  const totalCeiling = budgets.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
  const totalUtilized = budgets.reduce((sum, b) => sum + Number(b.utilizedAmount || 0), 0);
  const totalHeadroom = totalCeiling - totalUtilized;
  const overallBurnRate = totalCeiling > 0 ? (totalUtilized / totalCeiling) * 100 : 0;

  const amountInWordsEn = totalCeiling > 0 ? formatAmountInWordsEn(totalCeiling) : null;
  const amountInWordsAm = totalCeiling > 0 ? formatAmountInWordsAm(totalCeiling) : null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Budget Code",
      "Cost Center / Target",
      "Classification",
      "Fiscal Year",
      "Approved Ceiling (ETB)",
      "Disbursed / Utilized (ETB)",
      "Remaining Headroom (ETB)",
      "Burn Rate (%)",
      "Approval Status",
    ];

    const rows = budgets.map((b) => {
      const remaining = Number(b.totalAmount) - Number(b.utilizedAmount);
      const burn = b.totalAmount > 0 ? (Number(b.utilizedAmount) / Number(b.totalAmount)) * 100 : 0;
      return [
        b.budgetCode,
        `"${b.targetName.replace(/"/g, '""')}"`,
        b.projectId ? "Project-Specific" : "Corporate Department",
        b.fiscalYear,
        String(b.totalAmount),
        String(b.utilizedAmount),
        String(remaining),
        burn.toFixed(1),
        b.status,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [
        [`${settings.companyNameEn} - CORPORATE BUDGET PERFORMANCE REPORT (MODEL BPR-01)`],
        [`Report Date (GC): ${gregorianDateStr}`, `Report Date (EC): ${ethiopianDateStr}`],
        [`Total Approved Ceiling: ${totalCeiling.toFixed(2)} ETB`, `Total Utilized: ${totalUtilized.toFixed(2)} ETB`],
        [],
        headers,
        ...rows,
      ]
        .map((e) => e.join(","))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = today.toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("download", `AGA_BUDGET_REPORT_BPR01_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:inset-auto">
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl flex flex-col my-auto print:shadow-none print:w-full print:max-w-none print:rounded-none">
        {/* HEADER CONTROLS (Screen Only) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-200 dark:border-slate-800 print:hidden bg-slate-50 dark:bg-slate-950 rounded-t-2xl">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider font-mono bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
              ሞዴል ቢፒአር 01 &bull; MODEL BPR-01
            </span>
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-gray-900 dark:text-white block font-mono">
                OF/AGA/FIN/BPR-{fiscalYear}
              </span>
              <span className="text-[10px] text-gray-400">
                Corporate Budget Performance &amp; Variance Report
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 text-xs font-semibold transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-600 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 text-xs font-semibold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Report (A4)</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE A4 REPORT BODY */}
        <div className="p-6 sm:p-8 space-y-6 text-slate-800 font-sans print:p-0 print:text-black">
          {/* 3-COLUMN BOUNDED HEADER */}
          <div className="border-2 border-slate-900 rounded-xs overflow-hidden">
            <div className="grid grid-cols-12 border-b-2 border-slate-900 bg-slate-50">
              {/* Left Column: Enterprise Identity */}
              <div className="col-span-3 p-3 flex flex-col items-center justify-center border-r-2 border-slate-900 text-center">
                <CompanyLogo size={48} className="mb-1 shadow-xs" />
                <div className="font-black text-[11px] text-slate-900 tracking-wider">
                  {settings.companyNameAm}
                </div>
                <div className="text-[9px] font-bold text-slate-600 uppercase">
                  {settings.companyNameEn}
                </div>
                <div className="text-[8px] font-mono text-slate-500 mt-0.5">
                  TIN: {settings.tinNumber} • VAT: {settings.vatNumber}
                </div>
              </div>

              {/* Center Column: Report Title */}
              <div className="col-span-6 p-3 flex flex-col items-center justify-center text-center border-r-2 border-slate-900">
                <h2 className="text-xs font-amharic font-black text-slate-800">
                  የበጀት አፈጻጸምና የወጪ ልዩነት ኦፊሴላዊ ሪፖርት
                </h2>
                <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 uppercase mt-0.5">
                  Corporate Budget Performance &amp; Variance Report
                </h1>
                <div className="mt-1 px-3 py-0.5 rounded-full bg-slate-200 text-slate-900 text-[10px] font-mono font-black border border-slate-400">
                  MODEL BPR-01 • ሞዴል ቢፒአር 01
                </div>
              </div>

              {/* Right Column: Reference Control */}
              <div className="col-span-3 p-2 text-[10px] font-mono flex flex-col justify-center space-y-1">
                <div>
                  <span className="font-bold text-slate-600">Doc No: </span>
                  <span className="font-black text-blue-900">OF/AGA/FIN/BPR-{fiscalYear}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">EC Date: </span>
                  <span className="font-bold">{ethiopianDateStr}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">GC Date: </span>
                  <span>{gregorianDateStr}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">Period: </span>
                  <span className="font-bold text-indigo-900">FY {fiscalYear} EFY</span>
                </div>
              </div>
            </div>

            {/* SECTION 1: EXECUTIVE MACRO-BUDGET SUMMARY */}
            <div className="p-3 bg-white border-b-2 border-slate-900 text-xs">
              <div className="font-bold text-slate-900 uppercase tracking-wider mb-2 text-[11px] flex items-center justify-between border-b border-slate-200 pb-1">
                <span>1. Macro-Budget Ceiling &amp; Cumulative Absorption / አጠቃላይ የበጀት ጣሪያና የአፈጻጸም ማጠቃለያ</span>
                <span className="font-mono text-[10px] text-blue-800 font-bold">
                  {budgets.length} ENVELOPES CONSOLIDATED
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2 bg-slate-50 rounded border border-slate-200">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Approved Ceiling (ጠቅላላ የተፈቀደ):</div>
                  <div className="font-mono font-black text-slate-900 text-sm mt-0.5">
                    {totalCeiling.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                </div>

                <div className="p-2 bg-slate-50 rounded border border-slate-200">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Cumulative Spend (የተከናወነ ወጪ):</div>
                  <div className="font-mono font-black text-indigo-700 text-sm mt-0.5">
                    {totalUtilized.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                </div>

                <div className="p-2 bg-slate-50 rounded border border-slate-200">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Remaining Headroom (ቀሪ በጀት):</div>
                  <div className="font-mono font-black text-emerald-700 text-sm mt-0.5">
                    {totalHeadroom.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                </div>

                <div className="p-2 bg-blue-50/70 rounded border border-blue-200">
                  <div className="text-[10px] text-blue-900 uppercase font-bold">Burn Rate (የአጠቃቀም ምጣኔ):</div>
                  <div className="font-mono font-black text-blue-950 text-sm mt-0.5 flex items-center gap-1.5">
                    <span>{overallBurnRate.toFixed(1)}%</span>
                    <span className="text-[10px] font-normal text-slate-600">
                      ({overallBurnRate >= 90 ? "Critical" : overallBurnRate >= 75 ? "Alert" : "Normal"})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: DETAILED BUDGET ENVELOPES & VARIANCE SCHEDULE */}
            <div className="p-3 bg-white border-b-2 border-slate-900 text-xs">
              <div className="font-bold text-slate-900 uppercase tracking-wider mb-2 text-[11px] flex items-center justify-between border-b border-slate-200 pb-1">
                <span>2. Budget Envelopes, Cost Centers &amp; Variance Ledger / የበጀት ኮድ፣ የወጪ ማዕከላትና የልዩነት ዝርዝር</span>
                <span className="text-[10px] text-slate-500">
                  Figures in Ethiopian Birr (ETB)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse border border-slate-300">
                  <thead className="bg-slate-100 font-bold text-slate-800 text-[11px]">
                    <tr>
                      <th className="p-2 border border-slate-300 text-center w-8">#</th>
                      <th className="p-2 border border-slate-300">Budget Code</th>
                      <th className="p-2 border border-slate-300">Cost Center / Project Site</th>
                      <th className="p-2 border border-slate-300">Classification</th>
                      <th className="p-2 border border-slate-300 text-right">Approved Ceiling</th>
                      <th className="p-2 border border-slate-300 text-right">Actual Spend</th>
                      <th className="p-2 border border-slate-300 text-right">Variance / Balance</th>
                      <th className="p-2 border border-slate-300 text-center w-20">Burn %</th>
                      <th className="p-2 border border-slate-300 text-center w-24">Status</th>
                      {onSelectBudgetForRevision && (
                        <th className="p-2 border border-slate-300 text-center w-16 print:hidden">Update</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="font-mono text-slate-900 divide-y divide-slate-200 text-xs">
                    {budgets.map((b, idx) => {
                      const total = Number(b.totalAmount || 0);
                      const utilized = Number(b.utilizedAmount || 0);
                      const variance = total - utilized;
                      const burn = total > 0 ? (utilized / total) * 100 : 0;
                      const isHigh = burn >= 75;
                      const isCritical = burn >= 90;

                      return (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="p-2 border border-slate-300 text-center text-slate-500 font-normal">
                            {idx + 1}
                          </td>
                          <td className="p-2 border border-slate-300 font-bold text-blue-900">
                            {b.budgetCode}
                          </td>
                          <td className="p-2 border border-slate-300 font-sans font-semibold text-slate-900">
                            {b.targetName}
                          </td>
                          <td className="p-2 border border-slate-300 font-sans text-[11px] text-slate-600">
                            {b.projectId ? "Project-Specific" : "Corporate Department"}
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-bold">
                            {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-2 border border-slate-300 text-right text-indigo-900 font-semibold">
                            {utilized.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td
                            className={`p-2 border border-slate-300 text-right font-bold ${
                              variance < 0 ? "text-red-700" : "text-emerald-800"
                            }`}
                          >
                            {variance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-bold">
                            <span
                              className={`${
                                isCritical ? "text-red-700" : isHigh ? "text-amber-700" : "text-slate-800"
                              }`}
                            >
                              {burn.toFixed(1)}%
                            </span>
                          </td>
                          <td className="p-2 border border-slate-300 text-center">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                b.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : b.status === "REVISED"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                          {onSelectBudgetForRevision && (
                            <td className="p-1 border border-slate-300 text-center print:hidden">
                              <button
                                type="button"
                                onClick={() => onSelectBudgetForRevision(b)}
                                className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition"
                              >
                                Revise
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-400 font-mono text-xs">
                    <tr>
                      <td colSpan={4} className="p-2 text-right uppercase border border-slate-300 font-sans">
                        ጠቅላላ ድምር / Grand Totals:
                      </td>
                      <td className="p-2 text-right border border-slate-300 font-black text-slate-900">
                        {totalCeiling.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="p-2 text-right border border-slate-300 font-black text-indigo-950">
                        {totalUtilized.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="p-2 text-right border border-slate-300 font-black text-emerald-900">
                        {totalHeadroom.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="p-2 text-center border border-slate-300 font-black">
                        {overallBurnRate.toFixed(1)}%
                      </td>
                      <td className="p-2 text-center border border-slate-300 font-sans text-[10px]">
                        ACTIVE
                      </td>
                      {onSelectBudgetForRevision && <td className="p-2 border border-slate-300 print:hidden"></td>}
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* AMOUNT IN WORDS CALLOUT */}
              {amountInWordsEn && (
                <div className="mt-3 p-3 bg-slate-50 border border-slate-300 rounded-xs space-y-1">
                  <div className="text-[11px] text-slate-700">
                    <span className="font-bold text-slate-900">Approved Ceiling in Words: </span>
                    <span className="font-bold italic text-slate-900">&ldquo;{amountInWordsEn}&rdquo;</span>
                  </div>
                  {amountInWordsAm && (
                    <div className="text-[11px] text-slate-700">
                      <span className="font-bold text-slate-900">በቃላት (የተፈቀደ ጣሪያ)፡ </span>
                      <span className="font-medium italic text-slate-900">&laquo;{amountInWordsAm}&raquo;</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* SECTION 3: STATUTORY & FINANCIAL GOVERNANCE NOTES */}
            <div className="p-3 bg-slate-50 border-b-2 border-slate-900 text-xs leading-relaxed space-y-1.5">
              <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-300 pb-1">
                3. Statutory Compliance &amp; Internal Audit Mandate / የታክስና የፋይናንስ አስተዳደር ደንብ ማረጋገጫ
              </div>
              <p className="text-slate-700 text-[11px]">
                ይህ የበጀት አፈጻጸም ሪፖርት በኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ የፋይናንስ አስተዳደር አዋጅ ቁጥር 648/2001 እና በአለም አቀፍ የፋይናንስ ሪፖርት አቀራረብ
                ደረጃዎች (IFRS IAS 1) መሰረት ተዘጋጅቶ የቀረበ ነው። ማናቸውም የበጀት ዝውውር (Virement) የተፈቀደውን የኮርፖሬት ስልጣን ውክልና (DoA) ደንብ
                ያሟላ መሆን አለበት።
              </p>
              <div className="flex items-center gap-4 text-[10px] text-slate-500 font-mono pt-1">
                <span>&bull; Statutory Mandate: MoFED Procl. 648/2009</span>
                <span>&bull; Accounting Standards: IFRS / IPSAS</span>
                <span>&bull; Internal Audit Audit Trail Ref: PG-AUDIT-2024-0491</span>
              </div>
            </div>

            {/* 4-PARTY SIGN-OFF MATRIX WITH AUTHENTIC DIGITAL STAMP */}
            <div className="p-4 bg-slate-50 text-xs">
              <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-3">
                4. Executive Verification &amp; Authorization Signatures / የኃላፊዎች ማረጋገጫ ፊርማ
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {/* 1. Budget Analyst */}
                <div className="border border-slate-300 p-2.5 bg-white rounded-xs space-y-1">
                  <div className="text-[9px] font-bold text-slate-500 uppercase">
                    Prepared By (ያዘጋጀው):
                  </div>
                  <div className="font-bold text-slate-900">Ermias Mekonnen</div>
                  <div className="text-[10px] text-slate-600 truncate">
                    Senior Budget Analyst (የበጀት ባለሙያ)
                  </div>
                  <div className="pt-4 border-b border-dashed border-slate-400"></div>
                  <div className="text-[9px] text-slate-400 font-mono">Date: {gregorianDateStr}</div>
                </div>

                {/* 2. Internal Audit */}
                <div className="border border-slate-300 p-2.5 bg-white rounded-xs space-y-1">
                  <div className="text-[9px] font-bold text-slate-500 uppercase">
                    Verified By (ያረጋገጠው):
                  </div>
                  <div className="font-bold text-slate-900">Wondwossen Tadesse</div>
                  <div className="text-[10px] text-slate-600 truncate">
                    Internal Audit Director (የውስጥ ኦዲት)
                  </div>
                  <div className="pt-4 border-b border-dashed border-slate-400"></div>
                  <div className="text-[9px] text-slate-400 font-mono">Date: {gregorianDateStr}</div>
                </div>

                {/* 3. CFO */}
                <div className="border border-slate-300 p-2.5 bg-white rounded-xs space-y-1">
                  <div className="text-[9px] font-bold text-slate-500 uppercase">
                    Checked By (የፈተሸው):
                  </div>
                  <div className="font-bold text-slate-900">Ato Berhanu Zewde</div>
                  <div className="text-[10px] text-slate-600 truncate">
                    Chief Financial Officer (የፋይናንስ ኃላፊ)
                  </div>
                  <div className="pt-4 border-b border-dashed border-slate-400"></div>
                  <div className="text-[9px] text-slate-400 font-mono">Date: {gregorianDateStr}</div>
                </div>

                {/* 4. Managing Director + Seal Stamp */}
                <div className="border-2 border-blue-900 p-2.5 bg-blue-50/40 rounded-xs space-y-1 relative overflow-hidden">
                  <div className="text-[9px] font-bold text-blue-900 uppercase">
                    Approved By (ያፀደቀው):
                  </div>
                  <div className="font-black text-slate-900">{settings.defaultSignatoryName}</div>
                  <div className="text-[10px] text-slate-600 truncate">
                    {settings.defaultSignatoryTitle}
                  </div>

                  {/* Circular Official Seal Stamp */}
                  <div className="my-1 flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-blue-800 flex flex-col items-center justify-center text-center p-1 text-[8px] font-mono font-bold text-blue-900 leading-tight transform -rotate-12 bg-white/60">
                      <span>★ {settings.companyNameEn} ★</span>
                      <span className="font-black text-[9px] text-blue-950">
                        BUDGET AUDITED
                      </span>
                      <span>{ethiopianDateStr.slice(0, 10)}</span>
                    </div>
                  </div>

                  <div className="border-b border-dashed border-blue-800"></div>
                  <div className="text-[9px] text-blue-800 font-mono text-center">
                    Corporate Financial Seal
                  </div>
                </div>
              </div>
            </div>

            {/* Statutory Authentication & Verification Footer */}
            <div className="pt-3 mt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[9px] text-slate-500 font-mono">
              <div>
                Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
              </div>
              <div className="text-right">
                Doc Ref: OF/AGA/FIN/BPR-{fiscalYear} • AABE Compliant
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
