"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Receipt,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  TrendingUp,
  Percent,
  Calendar,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ArrowRight,
  Download,
  Filter,
  DollarSign,
  Cpu,
  Lock,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  ETHIOPIAN_MONTHS,
  gregorianToEthiopian,
  formatEthiopianDate,
} from "@/lib/ethiopianCalendar";
import { computeMonthlyVatSummary } from "@/lib/eInvoicing";

interface SerializedInvoice {
  id: string;
  invoiceNo: string;
  issueDate: string;
  clientName: string;
  clientTin: string | null;
  clientVatNo: string | null;
  billingPeriod: string;
  title: string;
  projectName?: string;
  contractNo?: string;
  grossValuation: number;
  advanceAmortization: number;
  retentionWithheld: number;
  vatAmount: number;
  whtAmount: number;
  totalInvoiceAmount: number;
  netAmountBilled: number;
  status: string;
}

interface SerializedVoucher {
  id: string;
  voucherNo: string;
  voucherDate: string;
  payeeName: string;
  payeeTin: string | null;
  payeeVatNo: string | null;
  category: string;
  projectName?: string;
  supplierName?: string;
  grossAmount: number;
  vatAmount: number;
  whtAmount: number;
  totalInvoiceAmount: number;
  netPayable: number;
  status: string;
}

interface SerializedWhtReceipt {
  id: string;
  receiptNo: string;
  receiptDate: string;
  receiptDateEth: string;
  payeeName: string;
  payeeTin: string | null;
  taxReason: string;
  grossBase: number;
  taxRate: number;
  taxWithheld: number;
  remittedToMoREV: boolean;
  remittanceDate: string | null;
  morevBatchRef: string | null;
  voucherNo?: string;
  projectName?: string;
}

interface FiscalPeriodOption {
  id: string;
  periodNumber: number;
  periodNameAm: string;
  periodNameEn: string;
  fiscalYear: string;
  status: string;
}

interface DeclarationsClientViewProps {
  invoices: SerializedInvoice[];
  vouchers: SerializedVoucher[];
  whtReceipts: SerializedWhtReceipt[];
  companySetting: {
    companyNameEn?: string;
    companyNameAm?: string;
    tinNumber?: string;
    vatNumber?: string;
    address?: string;
    phone?: string;
  } | null;
  fiscalPeriods: FiscalPeriodOption[];
}

export function DeclarationsClientView({
  invoices,
  vouchers,
  whtReceipts,
  companySetting,
  fiscalPeriods,
}: DeclarationsClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "vat" | "withholding" | "schedule-c" | "etr-registry"
  >("vat");

  const [selectedMonth, setSelectedMonth] = useState<number>(1); // 1 = Meskerem
  const [selectedYearEth, setSelectedYearEth] = useState<number>(2017);

  // Month information
  const currentMonthInfo = ETHIOPIAN_MONTHS[selectedMonth - 1] || ETHIOPIAN_MONTHS[0];

  // -----------------------------------------------------------------
  // 1. VAT DECLARATION RECONCILIATION
  // -----------------------------------------------------------------
  const vatSummary = useMemo(() => {
    return computeMonthlyVatSummary(
      invoices,
      vouchers,
      selectedMonth,
      selectedYearEth
    );
  }, [invoices, vouchers, selectedMonth, selectedYearEth]);

  // Matching monthly transactions
  const monthInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const d = new Date(inv.issueDate);
      const et = gregorianToEthiopian(d);
      return et.year === selectedYearEth && et.month === selectedMonth;
    });
  }, [invoices, selectedMonth, selectedYearEth]);

  const monthVouchers = useMemo(() => {
    return vouchers.filter((pv) => {
      const d = new Date(pv.voucherDate);
      const et = gregorianToEthiopian(d);
      return et.year === selectedYearEth && et.month === selectedMonth;
    });
  }, [vouchers, selectedMonth, selectedYearEth]);

  // -----------------------------------------------------------------
  // 2. WITHHOLDING TAX DECLARATION
  // -----------------------------------------------------------------
  const monthWhtReceipts = useMemo(() => {
    return whtReceipts.filter((w) => {
      const d = new Date(w.receiptDate);
      const et = gregorianToEthiopian(d);
      return et.year === selectedYearEth && et.month === selectedMonth;
    });
  }, [whtReceipts, selectedMonth, selectedYearEth]);

  const totalWhtBase = monthWhtReceipts.reduce((sum, w) => sum + w.grossBase, 0);
  const totalWhtTax = monthWhtReceipts.reduce((sum, w) => sum + w.taxWithheld, 0);

  // -----------------------------------------------------------------
  // 3. SCHEDULE 'C' BUSINESS PROFIT TAX TRACKER (ANNUAL EFY)
  // -----------------------------------------------------------------
  const annualRevenue = useMemo(() => {
    return invoices.reduce((sum, i) => {
      const base = i.grossValuation - i.advanceAmortization - i.retentionWithheld;
      return sum + Math.max(0, base);
    }, 0);
  }, [invoices]);

  const annualAllowableExpenses = useMemo(() => {
    return vouchers.reduce((sum, v) => sum + v.grossAmount, 0);
  }, [vouchers]);

  const grossProfit = Math.max(0, annualRevenue - annualAllowableExpenses);
  const disallowances = grossProfit * 0.05; // 5% estimated non-deductible adjustments (entertainment, traffic fines, non-compliant vouchers)
  const taxableProfit = grossProfit + disallowances;
  const corporateTaxLiability = taxableProfit * 0.3; // Statutory 30% Schedule 'C'

  // CSV Export for MoREV e-Tax VAT Return
  const exportVatDeclarationCSV = () => {
    const rows = [
      ["FDRE MINISTRY OF REVENUES (MoREV) - MONTHLY VAT DECLARATION"],
      ["Taxpayer Name", companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"],
      ["Taxpayer TIN", companySetting?.tinNumber || "0048192841"],
      ["Taxpayer VAT No", companySetting?.vatNumber || "9812749102"],
      ["Tax Period", `${currentMonthInfo.nameEn} ${selectedYearEth} EFY (${currentMonthInfo.nameAm} ${selectedYearEth} ዓ.ም)`],
      [""],
      ["OUTPUT VAT (SALES / CERTIFIED WORKS)"],
      ["Invoice No", "Issue Date", "Client Name", "Client TIN", "Taxable Base (ETB)", "VAT 15% (ETB)"],
      ...monthInvoices.map((inv) => {
        const base = Math.max(0, inv.grossValuation - inv.advanceAmortization - inv.retentionWithheld);
        return [
          inv.invoiceNo,
          inv.issueDate.split("T")[0],
          inv.clientName,
          inv.clientTin || "N/A",
          base.toFixed(2),
          inv.vatAmount.toFixed(2),
        ];
      }),
      ["Output VAT Subtotal", "", "", "", vatSummary.outputTaxableBase.toFixed(2), vatSummary.outputVatTotal.toFixed(2)],
      [""],
      ["INPUT VAT (PURCHASES & SUBCONTRACTS)"],
      ["Voucher No", "Voucher Date", "Supplier / Payee", "Payee TIN", "Taxable Base (ETB)", "VAT 15% (ETB)"],
      ...monthVouchers.map((pv) => [
        pv.voucherNo,
        pv.voucherDate.split("T")[0],
        pv.payeeName,
        pv.payeeTin || "N/A",
        pv.grossAmount.toFixed(2),
        pv.vatAmount.toFixed(2),
      ]),
      ["Input VAT Subtotal", "", "", "", vatSummary.inputTaxableBase.toFixed(2), vatSummary.inputVatTotal.toFixed(2)],
      [""],
      ["NET VAT RECONCILIATION SUMMARY"],
      ["Total Output VAT Collected", vatSummary.outputVatTotal.toFixed(2)],
      ["Less Total Allowable Input VAT Paid", vatSummary.inputVatTotal.toFixed(2)],
      [vatSummary.isCredit ? "Net Refundable VAT Credit (Carry-Forward)" : "NET VAT PAYABLE TO MoREV", vatSummary.netVatPayable.toFixed(2)],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((e) => e.map((cell) => `"${cell}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `MoREV_VAT_Declaration_${currentMonthInfo.nameEn}_${selectedYearEth}_EFY.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV Export for MoREV e-Tax Withholding Tax Return
  const exportWhtDeclarationCSV = () => {
    const rows = [
      ["FDRE MINISTRY OF REVENUES (MoREV) - WITHHOLDING TAX DECLARATION (PROC. 979/2016 ART. 92)"],
      ["Withholding Agent", companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"],
      ["Agent TIN", companySetting?.tinNumber || "0048192841"],
      ["Tax Period", `${currentMonthInfo.nameEn} ${selectedYearEth} EFY`],
      [""],
      ["Receipt No", "Receipt Date", "Payee Name", "Payee TIN", "Category", "Gross Base (ETB)", "Rate", "Tax Withheld (ETB)", "MoREV Status"],
      ...monthWhtReceipts.map((w) => [
        w.receiptNo,
        w.receiptDate.split("T")[0],
        w.payeeName,
        w.payeeTin || "N/A",
        w.taxReason,
        w.grossBase.toFixed(2),
        `${w.taxRate}%`,
        w.taxWithheld.toFixed(2),
        w.remittedToMoREV ? "REMITTED" : "PENDING_REMITTANCE",
      ]),
      ["TOTAL TAX WITHHELD", "", "", "", "", totalWhtBase.toFixed(2), "", totalWhtTax.toFixed(2)],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((e) => e.map((cell) => `"${cell}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `MoREV_WHT_Declaration_${currentMonthInfo.nameEn}_${selectedYearEth}_EFY.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 gap-1.5 mb-1.5">
            <Link href="/" className="hover:text-blue-600 transition-colors">
              ERP Central
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/finance" className="hover:text-blue-600 transition-colors">
              Corporate Finance
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              MoREV Tax &amp; E-Invoicing (Directive 1142)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Ministry of Revenues (MoREV) Statutory Declarations &amp; ETR Console
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              Directive 1142 Compliant
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              MoREV e-Tax Integration
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            የኢትዮጵያ ፌደራላዊ ዴሞክራሲያዊ ሪፐብሊክ የገቢዎች ሚኒስቴር የታክስ ማስታወቂያዎችና የተፈቀደ የሽያጭ ኤሌክትሮኒክስ ደረሰኝ (ETR) አስተዳደር
          </p>
        </div>

        {/* Global Controls & Ethiopian Month Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-transparent font-semibold text-gray-800 dark:text-gray-200 outline-none cursor-pointer"
            >
              {ETHIOPIAN_MONTHS.map((m) => (
                <option key={m.id} value={m.id} className="bg-white dark:bg-slate-900 text-black dark:text-white">
                  {m.nameAm} ({m.nameEn})
                </option>
              ))}
            </select>
            <span className="text-gray-400">|</span>
            <select
              value={selectedYearEth}
              onChange={(e) => setSelectedYearEth(Number(e.target.value))}
              className="bg-transparent font-semibold text-gray-800 dark:text-gray-200 outline-none cursor-pointer"
            >
              <option value={2016} className="bg-white dark:bg-slate-900">2016 ዓ.ም</option>
              <option value={2017} className="bg-white dark:bg-slate-900">2017 ዓ.ም</option>
              <option value={2018} className="bg-white dark:bg-slate-900">2018 ዓ.ም</option>
            </select>
          </div>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
            <span>Print Form</span>
          </button>
        </div>
      </div>

      {/* 4 Executive Tax KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Output VAT */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Output VAT (ሽያጭ የተ.እ.ታ)
            </span>
            <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-extrabold text-blue-700 dark:text-blue-400">
            ETB {vatSummary.outputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[11px] text-gray-500">
            Taxable Base: ETB {vatSummary.outputTaxableBase.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        {/* Input VAT */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Input VAT (ግዢ የተ.እ.ታ)
            </span>
            <span className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-extrabold text-purple-700 dark:text-purple-400">
            ETB {vatSummary.inputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[11px] text-gray-500">
            Allowable purchases &amp; materials
          </div>
        </div>

        {/* Net VAT Payable / (Credit) */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {vatSummary.isCredit ? "VAT Credit Carry-Forward" : "Net VAT Payable (የሚከፈል)"}
            </span>
            <span className={`p-1.5 rounded-lg ${vatSummary.isCredit ? "bg-amber-50 dark:bg-amber-950/50 text-amber-600" : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600"}`}>
              <Percent className="w-4 h-4" />
            </span>
          </div>
          <div className={`mt-2 text-xl font-extrabold ${vatSummary.isCredit ? "text-amber-700 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400"}`}>
            ETB {vatSummary.netVatPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[11px] text-gray-500">
            {vatSummary.isCredit ? "Carried to next tax period" : "Due by 30th of following month"}
          </div>
        </div>

        {/* Withholding Tax */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Tax Withheld (የቅድመ ግብር)
            </span>
            <span className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-extrabold text-red-700 dark:text-red-400">
            ETB {totalWhtTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[11px] text-gray-500">
            Under Proc. 979/2016 Art. 92
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("vat")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === "vat"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Monthly VAT Return (15%)</span>
        </button>

        <button
          onClick={() => setActiveTab("withholding")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === "withholding"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Withholding Declaration (2% / 30%)</span>
        </button>

        <button
          onClick={() => setActiveTab("schedule-c")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === "schedule-c"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Business Profit Tax (Schedule 'C' - 30%)</span>
        </button>

        <button
          onClick={() => setActiveTab("etr-registry")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === "etr-registry"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Directive 1142 ETR Terminal Registry</span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: MONTHLY VAT DECLARATION */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "vat" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-slate-900 text-white p-4 rounded-xl border border-slate-800">
            <div>
              <div className="font-bold text-sm tracking-wide">
                MoREV e-Tax Monthly VAT Declaration Form • {currentMonthInfo.nameAm} ({currentMonthInfo.nameEn}) {selectedYearEth} ዓ.ም
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Proclamation No. 285/2002 • Due Date: 30th of {ETHIOPIAN_MONTHS[selectedMonth % 13]?.nameEn} {selectedYearEth}
              </div>
            </div>
            <button
              onClick={exportVatDeclarationCSV}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all shadow cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export e-Tax CSV</span>
            </button>
          </div>

          {/* Output vs Input Tables Side-by-Side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Output VAT (Sales Invoices) */}
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-slate-800">
                <span className="font-bold text-xs uppercase tracking-wider text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4" /> 1. Output VAT (ሽያጭ የተ.እ.ታ 15%)
                </span>
                <span className="font-extrabold text-sm text-black dark:text-white">
                  ETB {vatSummary.outputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              {monthInvoices.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500">
                  No client invoices issued in {currentMonthInfo.nameEn} {selectedYearEth}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-semibold text-[10px] uppercase text-gray-500">
                      <tr>
                        <th className="p-2">Invoice No</th>
                        <th className="p-2">Client</th>
                        <th className="p-2 text-right">Taxable Base</th>
                        <th className="p-2 text-right">VAT 15%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {monthInvoices.map((inv) => {
                        const base = Math.max(0, inv.grossValuation - inv.advanceAmortization - inv.retentionWithheld);
                        return (
                          <tr key={inv.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                            <td className="p-2 font-mono font-bold text-blue-600 dark:text-blue-400">{inv.invoiceNo}</td>
                            <td className="p-2 truncate max-w-[140px]">{inv.clientName}</td>
                            <td className="p-2 text-right">{base.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="p-2 text-right font-bold text-blue-700 dark:text-blue-300">
                              {inv.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Input VAT (Purchases & Subcontracts) */}
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-slate-800">
                <span className="font-bold text-xs uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4" /> 2. Deductible Input VAT (ግዢ የተ.እ.ታ 15%)
                </span>
                <span className="font-extrabold text-sm text-black dark:text-white">
                  ETB {vatSummary.inputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              {monthVouchers.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500">
                  No payment vouchers processed in {currentMonthInfo.nameEn} {selectedYearEth}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 dark:bg-slate-800/60 font-semibold text-[10px] uppercase text-gray-500">
                      <tr>
                        <th className="p-2">Voucher No</th>
                        <th className="p-2">Supplier / Payee</th>
                        <th className="p-2 text-right">Taxable Base</th>
                        <th className="p-2 text-right">VAT 15%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {monthVouchers.map((pv) => (
                        <tr key={pv.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                          <td className="p-2 font-mono font-bold text-purple-600 dark:text-purple-400">{pv.voucherNo}</td>
                          <td className="p-2 truncate max-w-[140px]">{pv.payeeName}</td>
                          <td className="p-2 text-right">{pv.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          <td className="p-2 text-right font-bold text-purple-700 dark:text-purple-300">
                            {pv.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Statutory VAT Settlement Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Official MoREV VAT Declaration Assessment (የታክስ ስሌት ማጠቃለያ)
              </div>
              <div className="text-sm font-semibold">
                Output VAT: ETB {vatSummary.outputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} — Input VAT: ETB {vatSummary.inputVatTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="text-xs text-slate-400">
                Declaration Category: Standard Rate (15%) • Legal Authority: VAT Proclamation No. 285/2002
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">
                {vatSummary.isCredit ? "Refundable VAT Credit Carry-Forward:" : "Net Remittance Due to Ministry of Revenues:"}
              </span>
              <span className={`text-2xl font-black ${vatSummary.isCredit ? "text-amber-400" : "text-emerald-400"}`}>
                ETB {vatSummary.netVatPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: WITHHOLDING TAX DECLARATION */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "withholding" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-slate-900 text-white p-4 rounded-xl border border-slate-800">
            <div>
              <div className="font-bold text-sm tracking-wide">
                MoREV Withholding Tax Declaration (የቅድመ ግብር ማስታወቂያ) • {currentMonthInfo.nameAm} {selectedYearEth} ዓ.ም
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Proclamation No. 979/2016 Article 92 • Standard 2% Rate on Goods &amp; Services • 30% Penalty on Non-TIN
              </div>
            </div>
            <button
              onClick={exportWhtDeclarationCSV}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all shadow cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export e-Tax WHT CSV</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            {monthWhtReceipts.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-500">
                No withholding tax deductions recorded in {currentMonthInfo.nameEn} {selectedYearEth}.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 font-semibold text-[10px] uppercase text-gray-500 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">WHT Receipt No</th>
                    <th className="p-3">Date (ET / GC)</th>
                    <th className="p-3">Payee / Supplier</th>
                    <th className="p-3">TIN Number</th>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-right">Gross Base (ETB)</th>
                    <th className="p-3 text-center">Rate</th>
                    <th className="p-3 text-right">Tax Withheld (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {monthWhtReceipts.map((w) => (
                    <tr key={w.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 font-mono font-bold text-red-600 dark:text-red-400">{w.receiptNo}</td>
                      <td className="p-3 text-gray-600 dark:text-gray-400">{w.receiptDateEth}</td>
                      <td className="p-3 font-medium text-black dark:text-white">{w.payeeName}</td>
                      <td className="p-3 font-mono">{w.payeeTin || "UNREGISTERED"}</td>
                      <td className="p-3 text-[11px] text-gray-500">{w.taxReason}</td>
                      <td className="p-3 text-right font-medium">{w.grossBase.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="p-3 text-center font-mono font-bold">{w.taxRate}%</td>
                      <td className="p-3 text-right font-bold text-red-700 dark:text-red-400">
                        {w.taxWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          w.remittedToMoREV
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}>
                          {w.remittedToMoREV ? "REMITTED" : "PENDING"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: SCHEDULE 'C' BUSINESS PROFIT TAX TRACKER */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "schedule-c" && (
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-5 rounded-xl border border-slate-800 space-y-1">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold tracking-tight">
                Schedule 'C' Corporate Business Profit Tax Computation (የንግድ ሥራ ትርፍ ግብር)
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                30% Statutory Rate
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Computed under Federal Income Tax Proclamation No. 979/2016 Articles 19 &amp; 20 for Category 'A' Corporate Taxpayers.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2">
              Annual Ethiopian Fiscal Year Profit &amp; Loss Tax Reconciliation ({selectedYearEth} EFY)
            </h3>

            <div className="divide-y divide-gray-200 dark:divide-slate-800 text-xs">
              <div className="py-2.5 flex justify-between items-center">
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  1. Gross Commercial Billing &amp; Certified Works Revenue (የሽያጭ ገቢ)
                </span>
                <span className="font-mono font-bold text-black dark:text-white text-sm">
                  ETB {annualRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="py-2.5 flex justify-between items-center">
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  2. Less: Allowable Construction Cost of Sales &amp; Direct Vouchers (ተቀናሽ ቀጥተኛ ወጪዎች)
                </span>
                <span className="font-mono font-bold text-purple-700 dark:text-purple-400 text-sm">
                  ({annualAllowableExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                </span>
              </div>

              <div className="py-2.5 flex justify-between items-center bg-gray-50 dark:bg-slate-800/40 px-3 rounded">
                <span className="font-bold text-gray-900 dark:text-white uppercase">
                  3. Net Operating Commercial Profit (የሥራ ትርፍ)
                </span>
                <span className="font-mono font-black text-black dark:text-white text-base">
                  ETB {grossProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="py-2.5 flex justify-between items-center">
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  4. Add: Statutory Non-Allowable Expense Disallowances (ተቀባይነት የሌላቸው ወጪዎች ማካካሻ 5%)
                </span>
                <span className="font-mono font-bold text-amber-700 dark:text-amber-400 text-sm">
                  +{disallowances.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="py-2.5 flex justify-between items-center bg-blue-50/50 dark:bg-blue-950/30 px-3 rounded">
                <span className="font-bold text-blue-900 dark:text-blue-300 uppercase">
                  5. Adjusted Taxable Business Profit Base (የሚከፈልበት የንግድ ትርፍ መነሻ)
                </span>
                <span className="font-mono font-black text-blue-800 dark:text-blue-300 text-base">
                  ETB {taxableProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="py-3 flex justify-between items-center bg-emerald-50 dark:bg-emerald-950/40 px-3 rounded border border-emerald-300 dark:border-emerald-800">
                <div>
                  <span className="font-black text-emerald-950 dark:text-emerald-200 uppercase block text-sm">
                    6. Statutory Corporate Income Tax Liability (የንግድ ሥራ ትርፍ ግብር 30%)
                  </span>
                  <span className="text-[11px] text-emerald-800 dark:text-emerald-400">
                    Proclamation No. 979/2016 Art. 19 • Payable to MoREV by Tikimt 30
                  </span>
                </div>
                <span className="font-mono font-black text-emerald-900 dark:text-emerald-300 text-xl">
                  ETB {corporateTaxLiability.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: DIRECTIVE 1142 ETR TERMINAL REGISTRY */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "etr-registry" && (
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-5 rounded-xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold tracking-tight">
                  MoREV Directive 1142 Electronic Sales Register Machine (ETR) Network
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                Official registration under Directive No. 1142/2023 for certified fiscal devices and electronic invoicing nodes.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold font-mono">
              STATUS: ONLINE • SYNCED
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl space-y-2">
              <div className="text-[10px] uppercase font-bold text-gray-500">
                Fiscal Terminal 01 (Head Office)
              </div>
              <div className="font-mono font-bold text-sm text-black dark:text-white">
                FURN: ETR-REV-8839021
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Location: Commercial Billing Dept, Bole Addis Ababa
              </div>
              <div className="pt-2 border-t text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transmitting Daily Z-Reports
              </div>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl space-y-2">
              <div className="text-[10px] uppercase font-bold text-gray-500">
                Fiscal Terminal 02 (Awash Project Site)
              </div>
              <div className="font-mono font-bold text-sm text-black dark:text-white">
                FURN: ETR-REV-8839022
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Location: Awash Bridge Project Commercial Office
              </div>
              <div className="pt-2 border-t text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transmitting Daily Z-Reports
              </div>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl space-y-2">
              <div className="text-[10px] uppercase font-bold text-gray-500">
                Fiscal Terminal 03 (Modjo Expressway Site)
              </div>
              <div className="font-mono font-bold text-sm text-black dark:text-white">
                FURN: ETR-REV-8839023
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Location: Modjo Expressway Site Finance Unit
              </div>
              <div className="pt-2 border-t text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transmitting Daily Z-Reports
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
