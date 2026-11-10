"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Download,
  Share2,
  Check,
  Building,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  BadgeCheck,
  FileText,
  Clock,
  Sparkles,
  ArrowRightLeft,
  DollarSign,
  Landmark,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";

export interface BankGuaranteeData {
  id: string;
  guaranteeNo: string;
  guaranteeType: string;
  issuingBank: string;
  bankBranch: string | null;
  beneficiary: string;
  amount: number;
  amortizedAmount: number;
  issueDate: string;
  effectiveDate: string | null;
  expiryDate: string;
  claimPeriodDays: number;
  status: string;
  cpoNumber: string | null;
  collateralRef: string | null;
  remarks: string | null;
  contractId: string;
  contractNo?: string | null;
  contractTitle?: string | null;
  contractValue?: number | null;
  projectCode?: string | null;
  projectName?: string | null;
  projectLocation?: string | null;
}

interface BankGuaranteeModalProps {
  guarantee: BankGuaranteeData | null;
  isOpen: boolean;
  onClose: () => void;
  allGuarantees?: BankGuaranteeData[];
  onSelectGuarantee?: (g: BankGuaranteeData) => void;
}

export function BankGuaranteeModal({
  guarantee,
  isOpen,
  onClose,
  allGuarantees = [],
  onSelectGuarantee,
}: BankGuaranteeModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !guarantee) return null;

  const today = new Date();
  const ethiopianDateStr = formatEthiopianDate(today, "long");
  const gregorianDateStr = formatDeterministicDate(today);

  const faceValue = Number(guarantee.amount);
  const amortized = Number(guarantee.amortizedAmount);
  const outstandingBalance = Math.max(0, faceValue - amortized);
  const recoveryPct = faceValue > 0 ? (amortized / faceValue) * 100 : 0;

  // Expiry calculation
  const expiryDate = new Date(guarantee.expiryDate);
  const diffTime = expiryDate.getTime() - today.getTime();
  const daysToExpiry = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const isExpired = daysToExpiry < 0;
  const isExpiringSoon = daysToExpiry >= 0 && daysToExpiry <= 60;

  const amountInWordsEn = faceValue > 0 ? formatAmountInWordsEn(faceValue) : null;
  const amountInWordsAm = faceValue > 0 ? formatAmountInWordsAm(faceValue) : null;
  const balanceWordsEn = outstandingBalance > 0 ? formatAmountInWordsEn(outstandingBalance) : null;
  const balanceWordsAm = outstandingBalance > 0 ? formatAmountInWordsAm(outstandingBalance) : null;

  const getGuaranteeTypeLabel = (type: string) => {
    switch (type) {
      case "ADVANCE_PAYMENT":
        return {
          en: "Advance Payment Guarantee (APG)",
          am: "የቅድመ ክፍያ ዋስትና (ጋራንቲ)",
          code: "APG",
        };
      case "PERFORMANCE_BOND":
        return {
          en: "Performance Bond / Guarantee (PB)",
          am: "የውል አፈጻጸም ዋስትና (ጋራንቲ)",
          code: "PB",
        };
      case "RETENTION_MONEY":
        return {
          en: "Retention Money Guarantee (RMG)",
          am: "የይዞታ ገንዘብ ዋስትና (ጋራንቲ)",
          code: "RMG",
        };
      case "BID_BOND":
        return {
          en: "Bid Security / Tender Bond (CPO)",
          am: "የጨረታ ማስከበሪያ ዋስትና (ሲፒኦ)",
          code: "BB",
        };
      default:
        return {
          en: "Maintenance / Commercial Guarantee",
          am: "የጥገና / የንግድ ዋስትና",
          code: "MB",
        };
    }
  };

  const typeMeta = getGuaranteeTypeLabel(guarantee.guaranteeType);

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
      "Guarantee Reference",
      "Guarantee Type",
      "Issuing Bank",
      "Bank Branch",
      "Beneficiary / Employer",
      "Contract Reference",
      "Original Face Value (ETB)",
      "Amortized to Date (ETB)",
      "Outstanding Balance (ETB)",
      "Recovery (%)",
      "Issue Date",
      "Expiry Date",
      "Days to Expiry",
      "Status",
      "CPO Ref",
      "Collateral / Lien",
    ];

    const row = [
      guarantee.guaranteeNo,
      typeMeta.en,
      guarantee.issuingBank,
      guarantee.bankBranch || "Main Branch",
      guarantee.beneficiary,
      guarantee.contractNo || "N/A",
      faceValue.toFixed(2),
      amortized.toFixed(2),
      outstandingBalance.toFixed(2),
      `${recoveryPct.toFixed(1)}%`,
      formatDeterministicDate(guarantee.issueDate),
      formatDeterministicDate(guarantee.expiryDate),
      daysToExpiry.toString(),
      guarantee.status,
      guarantee.cpoNumber || "N/A",
      guarantee.collateralRef || "N/A",
    ];

    const escapeCsv = (str: string) => `"${(str || "").replace(/"/g, '""')}"`;
    const csvContent =
      "data:text/csv;charset=utf-8," +
      headers.map(escapeCsv).join(",") +
      "\n" +
      row.map(escapeCsv).join(",") +
      "\n";

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `aga_bank_guarantee_${guarantee.guaranteeNo}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 my-auto overflow-hidden transition-all text-gray-900 dark:text-gray-100 print:m-0 print:p-0 print:border-none print:shadow-none print:max-w-none print:w-full print:rounded-none">
        {/* Sticky Action Controls (Screen Only) */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800/80">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  MODEL BG-01
                </span>
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  ሞዴል ቢጂ 01
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    guarantee.status === "ACTIVE"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : guarantee.status === "EXTENDED"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                      : guarantee.status === "AMORTIZED"
                      ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                      : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                  }`}
                >
                  {guarantee.status}
                </span>
              </div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">
                Bank Guarantee & CPO Monitoring Certificate
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Switcher dropdown if allGuarantees provided */}
            {allGuarantees.length > 1 && onSelectGuarantee && (
              <select
                value={guarantee.id}
                onChange={(e) => {
                  const target = allGuarantees.find((g) => g.id === e.target.value);
                  if (target) onSelectGuarantee(target);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 font-medium max-w-[190px] truncate"
              >
                {allGuarantees.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.guaranteeNo} ({g.issuingBank})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
              title="Export Guarantee to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
              title="Print official document"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              title="Copy permalink"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8 space-y-6 print:p-0 print:space-y-4">
          {/* ========================================================= */}
          {/* 3-COLUMN BOUNDED OFFICIAL HEADER                          */}
          {/* ========================================================= */}
          <div className="border-2 border-gray-900 dark:border-white p-4 rounded-xl print:border-black print:rounded-none">
            <div className="grid grid-cols-12 gap-3 items-center">
              {/* Left Column: Corporate Logo */}
              <div className="col-span-3 flex flex-col items-center sm:items-start text-center sm:text-left border-b sm:border-b-0 sm:border-r border-gray-300 dark:border-slate-700 pr-3 pb-3 sm:pb-0">
                <div className="flex items-center gap-2">
                  <CompanyLogo size={44} className="shrink-0 shadow-xs" />
                  <div>
                    <span className="font-extrabold text-sm tracking-tight block text-gray-900 dark:text-white leading-tight">
                      {settings.companyNameEn}
                    </span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-semibold">
                      {settings.grade}
                    </span>
                  </div>
                </div>
                <div className="mt-2 text-[9px] text-gray-500 dark:text-gray-400 leading-tight">
                  <div>TIN: <strong>{settings.tinNumber}</strong> | VAT: <strong>{settings.vatNumber}</strong></div>
                  <div>{settings.address}</div>
                </div>
              </div>

              {/* Center Column: Bilingual Amharic/English Title */}
              <div className="col-span-6 text-center px-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-gray-900 dark:text-white uppercase">
                  {settings.companyNameAm}
                </h1>
                <h2 className="text-xs sm:text-sm font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wide mt-0.5">
                  የባንክ ዋስትና (ጋራንቲ) እና ሲፒኦ ክትትል ሰነድ
                </h2>
                <div className="text-[11px] font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mt-0.5">
                  Commercial Bank Guarantee & CPO Monitoring Certificate
                </div>
                <div className="inline-flex items-center gap-2 mt-1 px-3 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-[10px] font-mono font-bold text-purple-800 dark:text-purple-300">
                  <span>MODEL BG-01</span>
                  <span>•</span>
                  <span>ሞዴል ቢጂ 01</span>
                </div>
              </div>

              {/* Right Column: Metadata Box */}
              <div className="col-span-3 text-right text-[10px] font-mono space-y-1 border-t sm:border-t-0 sm:border-l border-gray-300 dark:border-slate-700 pl-3 pt-3 sm:pt-0">
                <div>
                  <span className="text-gray-500">Doc No: </span>
                  <strong className="text-gray-900 dark:text-white">OF/AGA/CON/065</strong>
                </div>
                <div>
                  <span className="text-gray-500">Guarantee Ref: </span>
                  <strong className="text-purple-600 dark:text-purple-400 block font-bold truncate">
                    {guarantee.guaranteeNo}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500">Date (G.C): </span>
                  <strong className="text-gray-800 dark:text-gray-200">{gregorianDateStr}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Date (E.C): </span>
                  <strong className="text-purple-700 dark:text-purple-300">{ethiopianDateStr}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* SECTION 1: CONTRACT & ISSUING BANK IDENTIFICATION          */}
          {/* ========================================================= */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Commercial Contract & Beneficiary */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-gray-200 dark:border-slate-700 text-purple-700 dark:text-purple-400 font-bold uppercase text-[11px]">
                <FileText className="w-3.5 h-3.5" />
                <span>1. Commercial Contract & Employer (Beneficiary)</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Contract No:</span>
                <span className="col-span-2 font-mono font-bold text-blue-600 dark:text-blue-400">
                  {guarantee.contractNo || "CON-2023-001"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Contract Title:</span>
                <span className="col-span-2 font-semibold text-gray-900 dark:text-white">
                  {guarantee.contractTitle || "Awash Bridge Construction Main Contract"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Employer / Beneficiary:</span>
                <span className="col-span-2 font-bold text-gray-900 dark:text-white">
                  {guarantee.beneficiary}
                </span>
              </div>
              {guarantee.projectName && (
                <div className="grid grid-cols-3 gap-1">
                  <span className="text-gray-500">Project Site:</span>
                  <span className="col-span-2 text-gray-700 dark:text-gray-300">
                    [{guarantee.projectCode || "PRJ"}] {guarantee.projectName}
                    {guarantee.projectLocation && ` (${guarantee.projectLocation})`}
                  </span>
                </div>
              )}
            </div>

            {/* Issuing Financial Institution & Security */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-gray-200 dark:border-slate-700 text-purple-700 dark:text-purple-400 font-bold uppercase text-[11px]">
                <Landmark className="w-3.5 h-3.5" />
                <span>2. Issuing Bank & Security Classification</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Issuing Bank:</span>
                <span className="col-span-2 font-bold text-gray-900 dark:text-white">
                  {guarantee.issuingBank}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Branch Name:</span>
                <span className="col-span-2 text-gray-700 dark:text-gray-300 font-medium">
                  {guarantee.bankBranch || "Addis Ababa Main Branch"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Guarantee Type:</span>
                <span className="col-span-2 font-bold text-purple-700 dark:text-purple-400">
                  {typeMeta.en} ({typeMeta.am})
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">CPO / Bond Ref:</span>
                <span className="col-span-2 font-mono text-gray-800 dark:text-gray-200">
                  {guarantee.cpoNumber || "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* SECTION 2: FINANCIAL VALUATION & PROGRESSIVE AMORTIZATION */}
          {/* ========================================================= */}
          <div className="p-4 rounded-xl border-2 border-purple-200 dark:border-purple-900/60 bg-purple-50/30 dark:bg-purple-950/20 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-purple-200 dark:border-purple-800/60">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-purple-900 dark:text-purple-200">
                  3. Guarantee Valuation, Recovery & Exposure Ledger
                </h3>
              </div>
              <span className="text-[10px] font-mono text-purple-700 dark:text-purple-300 font-semibold">
                URDG 758 / FIDIC Clauses 4.2 & 14.2
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Face Value */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-purple-100 dark:border-purple-900 text-center">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase block">
                  Original Face Value
                </span>
                <span className="text-lg font-mono font-black text-gray-900 dark:text-white mt-1 block">
                  {faceValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[9px] text-gray-400 block mt-0.5">
                  100% Guaranteed Sum
                </span>
              </div>

              {/* Progressively Amortized */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-purple-100 dark:border-purple-900 text-center">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase block">
                  Amortized to Date (IPCs)
                </span>
                <span className="text-lg font-mono font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
                  {amortized.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-semibold block mt-0.5">
                  {recoveryPct.toFixed(1)}% Recovered
                </span>
              </div>

              {/* Outstanding Net Liability */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-purple-100 dark:border-purple-900 text-center">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase block">
                  Outstanding Net Exposure
                </span>
                <span className="text-lg font-mono font-black text-purple-700 dark:text-purple-400 mt-1 block">
                  {outstandingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[9px] text-gray-500 block mt-0.5">
                  {(100 - recoveryPct).toFixed(1)}% Active Liability
                </span>
              </div>
            </div>

            {/* Amortization Progress Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-gray-600 dark:text-gray-300">
                <span>Progressive Amortization Recovery Status:</span>
                <span className="font-mono font-bold">{recoveryPct.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-purple-600 h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, recoveryPct))}%` }}
                />
              </div>
            </div>

            {/* Validity, Expiry & Claim Period Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-purple-200/60 dark:border-purple-900/60 text-xs">
              <div>
                <span className="text-[10px] text-gray-400 block">Issue Date:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {formatDeterministicDate(guarantee.issueDate)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Expiry Date:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {formatDeterministicDate(guarantee.expiryDate)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Days to Expiry:</span>
                <span
                  className={`font-mono font-bold ${
                    isExpired
                      ? "text-red-600"
                      : isExpiringSoon
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }`}
                >
                  {isExpired
                    ? `Expired (${Math.abs(daysToExpiry)}d ago)`
                    : `${daysToExpiry} Days Remaining`}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Claim Period:</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {guarantee.claimPeriodDays} Days Grace
                </span>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* SECTION 3: AMOUNT IN WORDS (ENGLISH & AMHARIC)             */}
          {/* ========================================================= */}
          <div className="p-3.5 bg-gray-50 dark:bg-slate-850 rounded-xl border border-gray-200 dark:border-slate-800 space-y-1.5 text-xs">
            <div className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Original Guarantee Amount in Words / የዋስትናው ገንዘብ መጠን በፊደል:
            </div>
            {amountInWordsEn && (
              <div className="font-medium text-gray-800 dark:text-gray-200 italic">
                <strong>English:</strong> {amountInWordsEn}
              </div>
            )}
            {amountInWordsAm && (
              <div className="font-medium text-purple-900 dark:text-purple-300 font-serif">
                <strong>አማርኛ:</strong> {amountInWordsAm}
              </div>
            )}
            {outstandingBalance > 0 && outstandingBalance !== faceValue && (
              <div className="pt-1.5 mt-1.5 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-600 dark:text-gray-400">
                <span>Remaining Net Unrecovered Balance in Words: </span>
                <strong className="text-gray-900 dark:text-white italic">{balanceWordsEn}</strong>
                {balanceWordsAm && (
                  <span className="text-purple-800 dark:text-purple-300 font-serif"> ({balanceWordsAm})</span>
                )}
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* SECTION 4: SECURITY COLLATERAL & CONDITIONS                */}
          {/* ========================================================= */}
          <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
              <span>4. Collateral Security, Counter-Guarantee & Operational Remarks</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-gray-700 dark:text-gray-300">
              <div>
                <span className="text-gray-500 text-[10px] block">Collateral / Margin Lien:</span>
                <span className="font-medium">
                  {guarantee.collateralRef || "Corporate Counter-Guarantee & Floating Asset Debenture"}
                </span>
              </div>
              <div>
                <span className="text-gray-500 text-[10px] block">CPO Payment Reference:</span>
                <span className="font-mono font-medium">
                  {guarantee.cpoNumber || "Direct Unconditional Bank Guarantee Letter"}
                </span>
              </div>
            </div>
            {guarantee.remarks && (
              <div className="mt-1 pt-2 border-t border-gray-100 dark:border-slate-800 text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed">
                <strong>Conditions & Audit Notes:</strong> {guarantee.remarks}
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* SECTION 5: STATUTORY COMPLIANCE & LEGAL UNDERTAKING        */}
          {/* ========================================================= */}
          <div className="p-3 bg-purple-50/60 dark:bg-purple-950/30 rounded-xl border border-purple-200/80 dark:border-purple-900/60 text-[10px] text-purple-900 dark:text-purple-200 leading-relaxed space-y-1">
            <div className="font-bold uppercase tracking-wider flex items-center gap-1">
              <BadgeCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Statutory Compliance & Irrevocable Undertaking:</span>
            </div>
            <p>
              This demand guarantee is subject to the <strong>Uniform Rules for Demand Guarantees (URDG 758)</strong> of the International Chamber of Commerce (ICC), <strong>FIDIC Conditions of Contract (1999/2017 Edition)</strong> Clauses 4.2 & 14.2, and the <strong>Public Procurement and Property Authority (PPPA) Directive No. 433/2021 Article 160</strong>. The Main Contractor undertakes that all amortization deductions are reconciled strictly against interim certificates certified by the Supervising Engineer.
            </p>
          </div>

          {/* ========================================================= */}
          {/* SECTION 6: 4-PARTY SIGN-OFF MATRIX WITH CIRCULAR STAMP    */}
          {/* ========================================================= */}
          <div className="pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs">
              {/* Signatory 1 */}
              <div className="p-3 bg-gray-50/70 dark:bg-slate-850 rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col justify-between h-28">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                    Prepared By
                  </span>
                  <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-0.5 block">
                    Guarantee Officer
                  </span>
                </div>
                <div className="border-t border-dashed border-gray-300 dark:border-slate-700 pt-1 text-[9px] text-gray-500">
                  Signature & Date
                </div>
              </div>

              {/* Signatory 2 */}
              <div className="p-3 bg-gray-50/70 dark:bg-slate-850 rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col justify-between h-28">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                    Checked By
                  </span>
                  <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-0.5 block">
                    Chief Financial Officer
                  </span>
                </div>
                <div className="border-t border-dashed border-gray-300 dark:border-slate-700 pt-1 text-[9px] text-gray-500">
                  Signature & Date
                </div>
              </div>

              {/* Signatory 3: Bank Stamp */}
              <div className="p-3 bg-gray-50/70 dark:bg-slate-850 rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col justify-between h-28 relative overflow-hidden">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                    Verified By
                  </span>
                  <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-0.5 block">
                    Bank Branch Manager
                  </span>
                </div>

                {/* Circular digital stamp watermark */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                  <div className="w-20 h-20 rounded-full border-2 border-dashed border-purple-800 flex items-center justify-center text-[7px] text-center font-bold font-mono text-purple-900 rotate-12">
                    COMMERCIAL BANK<br />BRANCH SEAL<br />VERIFIED
                  </div>
                </div>

                <div className="border-t border-dashed border-gray-300 dark:border-slate-700 pt-1 text-[9px] text-gray-500">
                  Bank Seal & Date
                </div>
              </div>

              {/* Signatory 4: Contractor Seal */}
              <div className="p-3 bg-purple-50/40 dark:bg-purple-950/20 rounded-xl border border-purple-200 dark:border-purple-800 flex flex-col justify-between h-28 relative overflow-hidden">
                <div>
                  <span className="text-[10px] text-purple-600 dark:text-purple-400 uppercase font-bold block">
                    Approved By
                  </span>
                  <span className="text-[11px] font-bold text-gray-900 dark:text-white mt-0.5 block">
                    General Manager / CEO
                  </span>
                </div>

                {/* Circular digital stamp watermark */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85">
                  <div className="w-20 h-20 rounded-full border-2 border-purple-700 dark:border-purple-400 flex flex-col items-center justify-center text-[6px] text-center font-bold font-mono text-purple-800 dark:text-purple-300 rotate-[-10deg] shadow-xs">
                    <span className="text-[5px]">★ {settings.companyNameEn} ★</span>
                    <span className="text-[7px] font-black my-0.5">GUARANTEE</span>
                    <span className="text-[6px]">MONITORED</span>
                    <span className="text-[5px] mt-0.5">2016 ዓ.ም</span>
                  </div>
                </div>

                <div className="border-t border-dashed border-purple-300 dark:border-purple-700 pt-1 text-[9px] text-purple-700 dark:text-purple-300 font-semibold">
                  Official Seal & Signature
                </div>
              </div>
            </div>

            {/* Statutory Authentication & Verification Footer */}
            <div className="pt-3 mt-3 border-t border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between text-[9px] text-gray-500 dark:text-slate-400 font-mono">
              <div>
                Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
              </div>
              <div className="text-right">
                Doc Ref: OF/AGA/CON/065 • Ref: {guarantee.guaranteeNo}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
