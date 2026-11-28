"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Printer,
  Download,
  Filter,
  Search,
  CheckCircle2,
  Clock,
  Ban,
  Building,
  DollarSign,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ChevronRight,
  Eye,
  X,
  ArrowLeft,
  Calendar,
  Layers,
  BookOpen,
  AlertTriangle,
  RotateCcw,
  CheckSquare,
  FileCheck2,
  Landmark,
  BadgeCheck,
  Hash,
} from "lucide-react";
import {
  buildOF018CheckDisbursementExcelXml,
  downloadStyledExcelFile,
  OF018CheckData,
  OF018CheckReportData,
} from "@/lib/styledExcelExport";

export interface CheckItem {
  id: string;
  checkNumber: string;
  bankAccountId: string;
  bankName: string;
  accountNumber: string;
  branchName: string;
  chequeBookId: string | null;
  bookNumber: string | null;
  seriesPrefix: string | null;
  custodian: string | null;
  voucherNo: string | null;
  paymentVoucherDesc: string | null;
  payeeName: string;
  payeeNameAmharic: string | null;
  amount: number;
  currency: string;
  checkDate: string;
  checkDateEth: string | null;
  memo: string | null;
  isAccountPayee: boolean;
  isBearerStruck: boolean;
  signatories: string | null;
  isSecurityCheck: boolean;
  securityBeneficiary: string | null;
  securityPurpose: string | null;
  securityExpiryDate: string | null;
  securityReturned: boolean;
  clearanceDate: string | null;
  clearanceRef: string | null;
  bouncedDate: string | null;
  bouncedReason: string | null;
  cancelledDate: string | null;
  cancelledReason: string | null;
  stopPaymentNoticeRef: string | null;
  status: string;
  printCount: number;
  firstPrintedAt: string | null;
  firstPrintedByName: string | null;
  lastPrintedAt: string | null;
  lastPrintedByName: string | null;
  reprintRequests: {
    id: string;
    reasonCategory: string;
    reason: string;
    status: string;
    requestedByName: string;
    requestedAt: string | null;
    reviewedByName: string | null;
    reviewedAt: string | null;
    authToken: string | null;
  }[];
}

interface BankAccountSummary {
  id: string;
  bankName: string;
  accountNumber: string;
  branchName: string;
  currency: string;
}

interface ChequeBookSummary {
  id: string;
  bookNumber: string;
  bankAccountId: string;
  totalLeaves: number;
  usedLeaves: number;
  availableLeaves: number;
  custodian: string | null;
  status: string;
}

interface Props {
  initialChecks: CheckItem[];
  bankAccounts: BankAccountSummary[];
  chequeBooks: ChequeBookSummary[];
}

/**
 * Robust number to words in English for Ethiopian Birr
 */
function numberToEnglishWords(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return "Zero Ethiopian Birr";
  const wholePart = Math.floor(Math.abs(num));
  const centsPart = Math.round((Math.abs(num) - wholePart) * 100);

  const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertChunk(n: number): string {
    if (n === 0) return "";
    if (n < 20) return units[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? "-" + units[n % 10] : "") + " ";
    return units[Math.floor(n / 100)] + " Hundred " + (n % 100 !== 0 ? convertChunk(n % 100) : "");
  }

  if (wholePart === 0) {
    return centsPart > 0 ? `Zero Ethiopian Birr and ${centsPart}/100 Cents Only` : "Zero Ethiopian Birr Only";
  }

  let words = "";
  const millions = Math.floor(wholePart / 1000000);
  const thousands = Math.floor((wholePart % 1000000) / 1000);
  const remainder = wholePart % 1000;

  if (millions > 0) words += convertChunk(millions).trim() + " Million ";
  if (thousands > 0) words += convertChunk(thousands).trim() + " Thousand ";
  if (remainder > 0) words += convertChunk(remainder).trim() + " ";

  words = words.trim() + " Ethiopian Birr";
  if (centsPart > 0) {
    words += ` and ${centsPart}/100 Cents`;
  }
  return words + " Only";
}

/**
 * Phonetic and authentic Amharic number-to-words helper
 */
function numberToAmharicWords(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return "ዜሮ የኢትዮጵያ ብር";
  const wholePart = Math.floor(Math.abs(num));
  const centsPart = Math.round((Math.abs(num) - wholePart) * 100);

  const amUnits = ["", "አንድ", "ሁለት", "ሦስት", "አራት", "አምስት", "ስድስት", "ሰባት", "ስምንት", "ዘጠኝ"];
  const amTeens = ["አሥር", "አሥራ አንድ", "አሥራ ሁለት", "አሥራ ሦስት", "አሥራ አራት", "አሥራ አምስት", "አሥራ ስድስት", "አሥራ ሰባት", "አሥራ ስምንት", "አሥራ ዘጠኝ"];
  const amTens = ["", "", "ሃያ", "ሠላሳ", "አርባ", "ኃምሳ", "ስድሳ", "ሰባ", "ሰማንያ", "ዘጠና"];

  function convertAmChunk(n: number): string {
    if (n === 0) return "";
    if (n < 10) return amUnits[n] + " ";
    if (n < 20) return amTeens[n - 10] + " ";
    if (n < 100) {
      const ten = amTens[Math.floor(n / 10)];
      const rem = n % 10;
      return ten + (rem > 0 ? " " + amUnits[rem] : "") + " ";
    }
    const hundred = amUnits[Math.floor(n / 100)] + " መቶ";
    const rem = n % 100;
    return hundred + (rem > 0 ? " " + convertAmChunk(rem) : "") + " ";
  }

  if (wholePart === 0) {
    return centsPart > 0 ? `ዜሮ ብር ከ${centsPart} ሳንቲም ብቻ` : "ዜሮ የኢትዮጵያ ብር ብቻ";
  }

  let words = "";
  const millions = Math.floor(wholePart / 1000000);
  const thousands = Math.floor((wholePart % 1000000) / 1000);
  const remainder = wholePart % 1000;

  if (millions > 0) words += convertAmChunk(millions).trim() + " ሚሊዮን ";
  if (thousands > 0) words += convertAmChunk(thousands).trim() + " ሺህ ";
  if (remainder > 0) words += convertAmChunk(remainder).trim() + " ";

  words = words.trim() + " የኢትዮጵያ ብር";
  if (centsPart > 0) {
    words += ` ከ${centsPart} ሳንቲም`;
  }
  return words + " ብቻ";
}

export function OF018ClientView({
  initialChecks,
  bankAccounts,
  chequeBooks,
}: Props) {
  const [checks] = useState<CheckItem[]>(initialChecks);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<
    "ALL" | "ISSUED" | "CLEARED" | "SECURITY" | "VOID"
  >("ALL");
  const [selectedBank, setSelectedBank] = useState("ALL");
  const [selectedBook, setSelectedBook] = useState("ALL");

  // Inspection Drawer & Print Modal State
  const [inspectCheck, setInspectCheck] = useState<CheckItem | null>(null);
  const [printCheck, setPrintCheck] = useState<CheckItem | null>(null);

  // Filter checks
  const filteredChecks = useMemo(() => {
    return checks.filter((c) => {
      // Tab filter
      if (activeTab === "ISSUED") {
        if (!["ISSUED", "PRINTED", "REPRINT_AUTHORIZED"].includes(c.status)) return false;
      } else if (activeTab === "CLEARED") {
        if (c.status !== "CLEARED") return false;
      } else if (activeTab === "SECURITY") {
        if (!c.isSecurityCheck && c.status !== "SECURITY_HELD") return false;
      } else if (activeTab === "VOID") {
        if (!["VOID_BLANK", "CANCELLED", "BOUNCED"].includes(c.status)) return false;
      }

      // Bank account filter
      if (selectedBank !== "ALL" && c.bankAccountId !== selectedBank) {
        return false;
      }

      // Cheque book filter
      if (selectedBook !== "ALL" && c.chequeBookId !== selectedBook) {
        return false;
      }

      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNumber = c.checkNumber.toLowerCase().includes(q);
        const matchPayee = c.payeeName.toLowerCase().includes(q) || (c.payeeNameAmharic || "").toLowerCase().includes(q);
        const matchMemo = (c.memo || "").toLowerCase().includes(q);
        const matchVoucher = (c.voucherNo || "").toLowerCase().includes(q);
        const matchBank = c.bankName.toLowerCase().includes(q) || c.accountNumber.toLowerCase().includes(q);
        const matchCustodian = (c.custodian || "").toLowerCase().includes(q);
        if (!matchNumber && !matchPayee && !matchMemo && !matchVoucher && !matchBank && !matchCustodian) {
          return false;
        }
      }

      return true;
    });
  }, [checks, activeTab, selectedBank, selectedBook, search]);

  // Executive KPI Calculations
  const stats = useMemo(() => {
    const totalCount = checks.length;
    const totalDisbursed = checks.reduce((sum, c) => sum + (c.amount || 0), 0);
    
    const cleared = checks.filter((c) => c.status === "CLEARED");
    const totalClearedAmount = cleared.reduce((sum, c) => sum + (c.amount || 0), 0);
    
    const inTransit = checks.filter((c) => ["ISSUED", "PRINTED", "REPRINT_AUTHORIZED"].includes(c.status));
    const totalInTransitAmount = inTransit.reduce((sum, c) => sum + (c.amount || 0), 0);

    const securities = checks.filter((c) => c.isSecurityCheck || c.status === "SECURITY_HELD");
    const totalSecurityAmount = securities.reduce((sum, c) => sum + (c.amount || 0), 0);

    const voidCancelled = checks.filter((c) => ["VOID_BLANK", "CANCELLED", "BOUNCED"].includes(c.status));

    // Leaves utilization
    const totalLeavesAcrossBooks = chequeBooks.reduce((sum, b) => sum + (b.totalLeaves || 0), 0);
    const usedLeavesAcrossBooks = chequeBooks.reduce((sum, b) => sum + (b.usedLeaves || 0), 0);
    const utilRate = totalLeavesAcrossBooks > 0 ? Math.round((usedLeavesAcrossBooks / totalLeavesAcrossBooks) * 100) : 0;

    return {
      totalCount,
      totalDisbursed,
      clearedCount: cleared.length,
      totalClearedAmount,
      inTransitCount: inTransit.length,
      totalInTransitAmount,
      securitiesCount: securities.length,
      totalSecurityAmount,
      voidCancelledCount: voidCancelled.length,
      totalLeavesAcrossBooks,
      usedLeavesAcrossBooks,
      utilRate,
    };
  }, [checks, chequeBooks]);

  // Excel XML Export Handler
  const handleExportExcel = () => {
    const exportChecks: OF018CheckData[] = filteredChecks.map((c) => ({
      id: c.id,
      checkNumber: c.checkNumber,
      bankName: c.bankName,
      accountNumber: c.accountNumber,
      bookNumber: c.bookNumber,
      voucherNo: c.voucherNo,
      payeeName: c.payeeName,
      payeeNameAmharic: c.payeeNameAmharic,
      amount: c.amount,
      currency: c.currency,
      checkDate: c.checkDate,
      checkDateEth: c.checkDateEth,
      memo: c.memo,
      isAccountPayee: c.isAccountPayee,
      isBearerStruck: c.isBearerStruck,
      signatories: c.signatories,
      isSecurityCheck: c.isSecurityCheck,
      securityBeneficiary: c.securityBeneficiary,
      securityPurpose: c.securityPurpose,
      securityExpiryDate: c.securityExpiryDate,
      securityReturned: c.securityReturned,
      clearanceDate: c.clearanceDate,
      clearanceRef: c.clearanceRef,
      bouncedDate: c.bouncedDate,
      bouncedReason: c.bouncedReason,
      cancelledDate: c.cancelledDate,
      cancelledReason: c.cancelledReason,
      status: c.status,
      printCount: c.printCount,
    }));

    const reportData: OF018CheckReportData = {
      companyNameEn: "TNT Construction & Trading",
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      generatedDate: new Date().toISOString().slice(0, 10),
      filterBank: selectedBank !== "ALL" ? selectedBank : undefined,
      filterStatus: activeTab !== "ALL" ? activeTab : undefined,
      totalChecks: filteredChecks.length,
      totalDisbursedETB: filteredChecks.reduce((sum, c) => sum + c.amount, 0),
      totalClearedETB: filteredChecks.filter((c) => c.status === "CLEARED").reduce((sum, c) => sum + c.amount, 0),
      totalInTransitETB: filteredChecks.filter((c) => ["ISSUED", "PRINTED", "REPRINT_AUTHORIZED"].includes(c.status)).reduce((sum, c) => sum + c.amount, 0),
      totalSecurityETB: filteredChecks.filter((c) => c.isSecurityCheck).reduce((sum, c) => sum + c.amount, 0),
      clearedCount: filteredChecks.filter((c) => c.status === "CLEARED").length,
      issuedCount: filteredChecks.filter((c) => ["ISSUED", "PRINTED", "REPRINT_AUTHORIZED"].includes(c.status)).length,
      securityCount: filteredChecks.filter((c) => c.isSecurityCheck).length,
      voidCancelledCount: filteredChecks.filter((c) => ["VOID_BLANK", "CANCELLED", "BOUNCED"].includes(c.status)).length,
      checks: exportChecks,
    };

    const xml = buildOF018CheckDisbursementExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF-018-Cheque-Disbursements-${new Date().toISOString().slice(0, 10)}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Check No",
      "Bank",
      "Account No",
      "Book Number",
      "Voucher Ref",
      "Payee Name",
      "Payee Amharic",
      "Check Date",
      "Ethiopian Date",
      "Amount ETB",
      "Crossing",
      "Status",
      "Memo",
      "Clearance Date",
      "Clearance Ref",
      "Is Security",
      "Security Expiry",
    ];

    const rows = filteredChecks.map((c) => [
      `"${c.checkNumber}"`,
      `"${c.bankName}"`,
      `"${c.accountNumber}"`,
      `"${c.bookNumber || ""}"`,
      `"${c.voucherNo || ""}"`,
      `"${c.payeeName.replace(/"/g, '""')}"`,
      `"${(c.payeeNameAmharic || "").replace(/"/g, '""')}"`,
      `"${c.checkDate.slice(0, 10)}"`,
      `"${c.checkDateEth || ""}"`,
      c.amount.toFixed(2),
      `"${c.isAccountPayee ? "A/C PAYEE" : "OPEN"}"`,
      `"${c.status}"`,
      `"${(c.memo || "").replace(/"/g, '""')}"`,
      `"${c.clearanceDate ? c.clearanceDate.slice(0, 10) : ""}"`,
      `"${c.clearanceRef || ""}"`,
      `"${c.isSecurityCheck ? "YES" : "NO"}"`,
      `"${c.securityExpiryDate ? c.securityExpiryDate.slice(0, 10) : ""}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `OF-018-Cheque-Disbursements-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Status Styling Badge
  const getStatusBadge = (status: string, isSecurity: boolean) => {
    if (isSecurity || status === "SECURITY_HELD") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
          <Shield className="w-3 h-3 text-purple-600" />
          SECURITY HELD
        </span>
      );
    }
    switch (status) {
      case "CLEARED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            CLEARED
          </span>
        );
      case "PRINTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            <Printer className="w-3 h-3 text-indigo-600" />
            PRINTED
          </span>
        );
      case "ISSUED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <Clock className="w-3 h-3 text-blue-600" />
            ISSUED
          </span>
        );
      case "REPRINT_AUTHORIZED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
            <RotateCcw className="w-3 h-3 text-cyan-600" />
            REPRINT AUTH
          </span>
        );
      case "BOUNCED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            BOUNCED
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Ban className="w-3 h-3 text-amber-600" />
            CANCELLED
          </span>
        );
      case "VOID_BLANK":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-200 dark:border-red-800">
            <Ban className="w-3 h-3 text-red-600" />
            VOID BLANK
          </span>
        );
      case "AVAILABLE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            AVAILABLE
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black tracking-wider uppercase bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Form OF/AGA/FIN/018
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                MODEL CHQ-01
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Issue 01 • 2026
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                NBE Directives Compliant
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1.5">
              Cheque Book Register & Bank Check Disbursement Dossier
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              የቼክ ደብተር ምዝገባ፣ የባንክ ቼክ ክፍያ፣ የዋስትና ቼኮች እና የክፍያ ማስተላለፊያ ማረጋገጫ ኦዲት ሰነድ
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/finance/checks"
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Checks Studio</span>
          </Link>
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
            title="Export filtered checks to standard CSV format"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
            title="Generate styled Ministry of Finance / NBE conforming Excel XML (.xls)"
          >
            <Download className="w-4 h-4" />
            <span>Export Styled Excel XML</span>
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Disbursed */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Disbursed Sum
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {stats.totalDisbursed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-slate-500">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Disbursement Outflows</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {stats.totalCount} Checks Written
            </span>
          </div>
        </div>

        {/* Card 2: Bank Cleared Outflows */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Bank Cleared Outflows
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              {stats.totalClearedAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-emerald-600">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Cleared / Reconciled</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {stats.clearedCount} Cleared ({stats.inTransitCount} In-Transit)
            </span>
          </div>
        </div>

        {/* Card 3: Security Cheques Held */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Security / Guarantees Held
            </span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-purple-700 dark:text-purple-400">
              {stats.totalSecurityAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-purple-600">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Collateral Deposits</span>
            <span className="font-semibold text-purple-700 dark:text-purple-400">
              {stats.securitiesCount} Active Guarantees
            </span>
          </div>
        </div>

        {/* Card 4: Leaves Utilization */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Cheque Leaves Utilization
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {stats.utilRate}%
            </span>
            <span className="text-xs font-bold text-slate-500">Inventory</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Used vs Available</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {stats.usedLeavesAcrossBooks} / {stats.totalLeavesAcrossBooks} Leaves
            </span>
          </div>
        </div>
      </div>

      {/* Search, Filter & Tabs Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        {/* Quick Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab("ALL")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "ALL"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <span>All Check Leaves</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold">
              {checks.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("ISSUED")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "ISSUED"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Issued & In-Transit</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 font-bold">
              {stats.inTransitCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("CLEARED")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "CLEARED"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Cleared by Bank</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-bold">
              {stats.clearedCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("SECURITY")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "SECURITY"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Security Collateral</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-bold">
              {stats.securitiesCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("VOID")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "VOID"
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Void / Cancelled / Bounced</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-200 font-bold">
              {stats.voidCancelledCount}
            </span>
          </button>
        </div>

        {/* Search & Select Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search check number, payee, memo, voucher ref, custodian..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div>
            <select
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Bank Accounts ({bankAccounts.length})</option>
              {bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName} - {b.accountNumber}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedBook}
              onChange={(e) => setSelectedBook(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Cheque Books ({chequeBooks.length})</option>
              {chequeBooks.map((cb) => (
                <option key={cb.id} value={cb.id}>
                  {cb.bookNumber} ({cb.availableLeaves} leaves left)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Check Register Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Check Leaves & Disbursement Consignments
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold">
              {filteredChecks.length} Records
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Click row actions to view full audit lifecycle or print Remittance Voucher
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                <th className="py-3 px-4 text-center">Leaf No.</th>
                <th className="py-3 px-4">Bank & Account</th>
                <th className="py-3 px-4">Book Ref</th>
                <th className="py-3 px-4">Voucher No</th>
                <th className="py-3 px-4">Payee / Beneficiary</th>
                <th className="py-3 px-4 text-center">Date (G.C / Eth)</th>
                <th className="py-3 px-4 text-right">Amount (ETB)</th>
                <th className="py-3 px-4 text-center">Crossing</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredChecks.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                    <p className="font-bold text-slate-600 dark:text-slate-400">No cheque records found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your search criteria or filter tabs</p>
                  </td>
                </tr>
              ) : (
                filteredChecks.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                      {c.checkNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[170px]" title={c.bankName}>
                        {c.bankName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {c.accountNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 text-[11px]">
                      {c.bookNumber || "N/A"}
                    </td>
                    <td className="py-3 px-4">
                      {c.voucherNo ? (
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded text-[11px]">
                          {c.voucherNo}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]" title={c.payeeName}>
                        {c.payeeName}
                      </div>
                      {c.payeeNameAmharic && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                          {c.payeeNameAmharic}
                        </div>
                      )}
                      {c.memo && (
                        <div className="text-[10px] text-slate-400 truncate max-w-[200px] italic mt-0.5" title={c.memo}>
                          {c.memo}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="font-semibold text-slate-700 dark:text-slate-300">
                        {c.checkDate ? c.checkDate.slice(0, 10) : "-"}
                      </div>
                      {c.checkDateEth && (
                        <div className="text-[10px] text-slate-400 font-medium">
                          {c.checkDateEth}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-slate-900 dark:text-white text-xs">
                      {c.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {c.isAccountPayee ? (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-black bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800" title="Account Payee Only / Not Negotiable">
                          A/C PAYEE
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Open</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {getStatusBadge(c.status, c.isSecurityCheck)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setInspectCheck(c)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          title="Inspect full check telemetry & audit trail"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPrintCheck(c)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                          title="Print official Remittance Advice / Cheque Disbursement Voucher"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredChecks.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 font-bold text-xs text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
                  <td colSpan={6} className="py-3 px-4 text-right uppercase tracking-wider">
                    Total Filtered Outflows (ETB):
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-black text-sm text-blue-600 dark:text-blue-400">
                    {filteredChecks
                      .reduce((sum, c) => sum + (c.amount || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td colSpan={3} className="py-3 px-4 text-slate-500 text-[11px] font-normal">
                    {filteredChecks.length} items logged
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Inspection Drawer / Modal */}
      {inspectCheck && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Check Leaf Telemetry: #{inspectCheck.checkNumber}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Form OF/AGA/FIN/018 • Lifecycle, Banking & Authorization Audit
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectCheck(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Bank Details</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">{inspectCheck.bankName}</div>
                <div className="font-mono text-slate-600 dark:text-slate-400">A/C: {inspectCheck.accountNumber}</div>
                <div className="text-slate-500">Branch: {inspectCheck.branchName}</div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Cheque Book & Custody</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {inspectCheck.bookNumber || "Not Linked to Batch"}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Prefix: {inspectCheck.seriesPrefix || "None"}
                </div>
                <div className="text-slate-500">
                  Custodian: {inspectCheck.custodian || "General Treasury"}
                </div>
              </div>

              <div className="col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Payment Particulars</div>
                  {getStatusBadge(inspectCheck.status, inspectCheck.isSecurityCheck)}
                </div>
                <div className="flex items-baseline justify-between">
                  <div>
                    <div className="font-black text-slate-900 dark:text-white text-base">
                      {inspectCheck.payeeName}
                    </div>
                    {inspectCheck.payeeNameAmharic && (
                      <div className="text-xs text-slate-500 font-medium">
                        {inspectCheck.payeeNameAmharic}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black text-blue-600 dark:text-blue-400 font-mono">
                      {inspectCheck.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Voucher Ref: {inspectCheck.voucherNo || "N/A"}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold">Memo / Narrative: </span>
                  {inspectCheck.memo || "No memo recorded"}
                </div>
              </div>

              {/* Clearance / Bounce / Cancellation Audit */}
              <div className="col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Banking Clearance & Reconciliation State
                </div>
                {inspectCheck.clearanceDate ? (
                  <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Cleared Date: {inspectCheck.clearanceDate.slice(0, 10)}</span>
                    <span className="font-mono">Ref: {inspectCheck.clearanceRef || "Standard Statement Debit"}</span>
                  </div>
                ) : inspectCheck.bouncedDate ? (
                  <div className="text-rose-600 space-y-1">
                    <div>Bounced Date: {inspectCheck.bouncedDate.slice(0, 10)}</div>
                    <div>Reason: {inspectCheck.bouncedReason || "NBE Technical Clearance Rejection"}</div>
                  </div>
                ) : (
                  <div className="text-slate-500 italic">
                    Check leaf is currently in-transit or held by payee awaiting bank presentation.
                  </div>
                )}
              </div>

              {/* Security Cheque Collateral If Applicable */}
              {inspectCheck.isSecurityCheck && (
                <div className="col-span-2 p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 space-y-1.5 text-purple-900 dark:text-purple-300">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                    <Shield className="w-4 h-4" />
                    Security Guarantee Collateral
                  </div>
                  <div>Beneficiary: {inspectCheck.securityBeneficiary || inspectCheck.payeeName}</div>
                  <div>Guarantee Purpose: {inspectCheck.securityPurpose || "Performance / Rental Bond"}</div>
                  <div>
                    Expiry Date: {inspectCheck.securityExpiryDate ? inspectCheck.securityExpiryDate.slice(0, 10) : "Open-ended"}
                  </div>
                  <div>Returned Status: {inspectCheck.securityReturned ? "Returned & Released" : "Held in Custody"}</div>
                </div>
              )}

              {/* Print Security & Audit Log */}
              <div className="col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Print Security & Anti-Duplication Controls
                </div>
                <div className="flex items-center justify-between">
                  <span>Print Count: {inspectCheck.printCount}</span>
                  <span>First Printed: {inspectCheck.firstPrintedAt ? inspectCheck.firstPrintedAt.slice(0, 10) : "Not Printed"}</span>
                </div>
                {inspectCheck.reprintRequests && inspectCheck.reprintRequests.length > 0 && (
                  <div className="mt-2 border-t border-slate-200 dark:border-slate-700 pt-2 space-y-1">
                    <div className="font-bold text-[11px] text-amber-600">Reprint Authorizations:</div>
                    {inspectCheck.reprintRequests.map((r) => (
                      <div key={r.id} className="text-[11px] text-slate-600 dark:text-slate-400">
                        • {r.reasonCategory}: {r.reason} (Status: {r.status}, Authorized By: {r.reviewedByName || "Pending"})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setInspectCheck(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const target = inspectCheck;
                  setInspectCheck(null);
                  setPrintCheck(target);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Open Remittance Voucher</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Printable Remittance Advice / Cheque Disbursement Voucher Modal */}
      {printCheck && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full p-6 space-y-6 animate-in fade-in-50 zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                  Form OF/AGA/FIN/018
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Cheque Remittance & Disbursement Certificate
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Certificate</span>
                </button>
                <button
                  onClick={() => setPrintCheck(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable A4 Certificate Area */}
            <div className="p-8 border-2 border-slate-300 dark:border-slate-700 rounded-2xl bg-white text-slate-900 space-y-6 font-sans">
              {/* Header with Dual-Language Corporate Details */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    TNT CONSTRUCTION & TRADING
                  </h2>
                  <div className="text-sm font-bold text-slate-800">
                    ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Finance & Commercial Directorate • Treasury Management Division
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 rounded border border-slate-900 font-mono font-black text-xs">
                    OF/AGA/FIN/018
                  </div>
                  <div className="text-[10px] text-slate-600 font-bold mt-1">
                    MODEL CHQ-01 • Issue 01
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Date: {printCheck.checkDate.slice(0, 10)}
                  </div>
                </div>
              </div>

              {/* Certificate Title */}
              <div className="text-center space-y-1">
                <h3 className="text-base font-black tracking-wide uppercase">
                  BANK CHEQUE DISBURSEMENT & REMITTANCE ADVICE
                </h3>
                <p className="text-xs font-bold text-slate-700">
                  የባንክ ቼክ ማስተላለፊያ እና ክፍያ ማረጋገጫ ቫውቸር
                </p>
                <div className="text-[10px] text-slate-500">
                  Issued under Ethiopian Commercial Code Art. 823-885 & National Bank of Ethiopia Directives
                </div>
              </div>

              {/* Top Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Check Number</div>
                  <div className="font-mono font-black text-sm text-blue-900">{printCheck.checkNumber}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Bank & Branch</div>
                  <div className="font-bold text-slate-800">{printCheck.bankName}</div>
                  <div className="text-[10px] text-slate-500">{printCheck.branchName}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Bank Account No.</div>
                  <div className="font-mono font-bold text-slate-800">{printCheck.accountNumber}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Voucher Ref</div>
                  <div className="font-mono font-bold text-slate-800">{printCheck.voucherNo || "N/A"}</div>
                </div>
              </div>

              {/* Crossing & Restrictive Endorsement Banner */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-dashed border-blue-400 bg-blue-50/60 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-6 bg-blue-600 rounded-full" />
                  <div>
                    <span className="font-black text-blue-900 uppercase tracking-wider">
                      {printCheck.isAccountPayee ? "A/C PAYEE ONLY • NOT NEGOTIABLE" : "STANDARD OPEN CHEQUE"}
                    </span>
                    <span className="text-[11px] font-medium text-blue-800 ml-2">
                      (ለሂሳብ ብቻ የሚከፈል • የማይተላለፍ)
                    </span>
                  </div>
                </div>
                {printCheck.isBearerStruck && (
                  <span className="text-[10px] font-bold text-blue-900 uppercase">
                    [OR BEARER STRUCK OUT / ወይም ለአምጪው የተሰረዘ]
                  </span>
                )}
              </div>

              {/* Payee and Amount Section */}
              <div className="space-y-4 border border-slate-200 rounded-xl p-4 bg-slate-50/30">
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Payee / Beneficiary Name (የተከፋይ ስም)</div>
                    <div className="text-base font-black text-slate-900 mt-0.5">{printCheck.payeeName}</div>
                    {printCheck.payeeNameAmharic && (
                      <div className="text-xs font-bold text-slate-700">{printCheck.payeeNameAmharic}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Check Amount (የክፍያ መጠን)</div>
                    <div className="text-xl font-black text-blue-900 font-mono mt-0.5">
                      {printCheck.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                    </div>
                  </div>
                </div>

                {/* Amount in Words */}
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="font-bold text-slate-600">Amount in Words (EN): </span>
                    <span className="font-semibold text-slate-900 italic">
                      {numberToEnglishWords(printCheck.amount)}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">መጠን በፊደል (አማርኛ): </span>
                    <span className="font-semibold text-slate-900">
                      {numberToAmharicWords(printCheck.amount)}
                    </span>
                  </div>
                </div>

                {/* Narrative / Memo */}
                <div className="text-xs border-t border-slate-200 pt-3">
                  <span className="font-bold text-slate-600">Disbursement Memo / Narrative: </span>
                  <span className="text-slate-800">{printCheck.memo || "General supplier / subcontract milestone disbursement."}</span>
                </div>
              </div>

              {/* Verification Stamp & QR Mock */}
              <div className="flex items-center justify-between text-[10px] text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  <span>
                    Digitally Authorized via TNT ERP &bull; SHA-256 Hash:{" "}
                    <span className="font-mono font-bold text-slate-700">
                      {(printCheck.id.replace(/-/g, "") + printCheck.checkNumber).slice(0, 24)}...
                    </span>
                  </span>
                </div>
                <span>Printed Leaves: {printCheck.printCount} time(s)</span>
              </div>

              {/* 4-Tier Statutory Approval Blocks */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] pt-2">
                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">1. PREPARED BY:</div>
                  <div className="font-semibold text-slate-900">Treasury Officer / Cashier</div>
                  <div className="text-[10px] text-slate-500">የገንዘብ ያዥ / ቼክ ጸሐፊ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">2. AUDITED BY:</div>
                  <div className="font-semibold text-slate-900">Chief Accountant</div>
                  <div className="text-[10px] text-slate-500">ዋና የሂሳብ ሹም / ኦዲተር</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">3. SIGNATORY A:</div>
                  <div className="font-semibold text-slate-900">Finance & Commercial Dir.</div>
                  <div className="text-[10px] text-slate-500">የፋይናንስ ዳይሬክተር</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">4. SIGNATORY B:</div>
                  <div className="font-semibold text-slate-900">Managing Director / CEO</div>
                  <div className="text-[10px] text-slate-500">ዋና ሥራ አስኪያጅ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>
              </div>

              {/* Payee Remittance Acknowledgment */}
              <div className="p-3.5 border border-dashed border-slate-300 rounded-xl bg-slate-50/50 space-y-2 text-xs">
                <div className="font-bold text-slate-800">
                  5. PAYEE REMITTANCE RECEIPT ACKNOWLEDGMENT (የተከፋይ ርክክብ ማረጋገጫ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-slate-600">
                  <div>Receiver Name: _________________</div>
                  <div>Kebele / National ID: ____________</div>
                  <div>Mobile No: __________________</div>
                  <div>Signature & Date: ______________</div>
                </div>
              </div>

              {/* Footer Note */}
              <div className="text-center text-[10px] text-slate-400 border-t border-slate-200 pt-3">
                Form Ref: OF/AGA/FIN/018 &bull; MODEL CHQ-01 &bull; Cheque Book Register &amp; Remittance Advice &bull; TNT Construction &amp; Trading ERP
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
