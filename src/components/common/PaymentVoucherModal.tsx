"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Share2,
  Check,
  Building,
  Calendar,
  CreditCard,
  FileText,
  DollarSign,
  Scale,
  ShieldCheck,
  MapPin,
  Clock,
  Briefcase,
  CheckCircle2,
  FileCheck,
  Receipt,
  Landmark,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  EXPENDITURE_CATEGORIES,
  WITHHOLDING_AGENT_NAME,
  WITHHOLDING_AGENT_NAME_AM,
  WITHHOLDING_AGENT_TIN,
  WITHHOLDING_AGENT_VAT,
  WITHHOLDING_AGENT_ADDRESS,
} from "@/lib/statutoryPayables";

export interface PaymentVoucherCertificateData {
  id: string;
  voucherNo: string;
  voucherDate: string;
  voucherDateEth: string;
  payeeType: string;
  payeeName: string;
  payeeNameAmharic?: string | null;
  payeeTin?: string | null;
  payeeVatNo?: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  paymentMethod: string;
  checkOrReferenceNo?: string | null;
  projectName?: string | null;
  projectCode?: string | null;
  supplierName?: string | null;
  subContractorName?: string | null;
  invoiceRef?: string | null;
  poNumber?: string | null;
  ipcNumber?: string | null;
  description: string;
  category: string;
  grossAmount: number;
  vatRate: number;
  vatAmount: number;
  totalInvoiceAmount: number;
  whtRate: number;
  whtAmount: number;
  whtReceiptNo?: string | null;
  retentionRate: number;
  retentionAmount: number;
  advanceRecovery: number;
  otherDeductions: number;
  netPayable: number;
  currency: string;
  status: string;
  preparedBy: string;
  auditedBy?: string | null;
  approvedBy?: string | null;
  disbursedBy?: string | null;
  disbursedAt?: string | null;
  glJournalPosted?: boolean;
  glJournalRef?: string | null;
  remarks?: string | null;
  createdAt: string;
}

interface PaymentVoucherModalProps {
  data: PaymentVoucherCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
  onViewWithholdingReceipt?: (whtReceiptNo: string) => void;
}

export function PaymentVoucherModal({
  data,
  isOpen,
  onClose,
  onViewWithholdingReceipt,
}: PaymentVoucherModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const categoryDef = EXPENDITURE_CATEGORIES[data.category] || EXPENDITURE_CATEGORIES.MATERIAL_SUPPLY;
  const netWordsEn = formatBirrInWordsEn(data.netPayable);
  const netWordsAm = formatBirrInWordsAm(data.netPayable);

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `Payment Voucher Ref: ${data.voucherNo}\nPayee: ${data.payeeName} (TIN: ${data.payeeTin || "N/A"})\nGross Base: ${data.grossAmount.toLocaleString()} ETB\nVAT (15%): ${data.vatAmount.toLocaleString()} ETB\nWithholding Tax: ${data.whtAmount.toLocaleString()} ETB\nNet Payable: ${data.netPayable.toLocaleString()} ETB`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 printable-modal print-isolate-target print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-4 print:my-0 print:border-none print:shadow-none print:w-full print:max-w-none text-slate-800 dark:text-slate-100">
        
        {/* ACTION BAR (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 rounded-lg">
              <Receipt className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>Model PV-01 Payment Voucher &amp; Disbursement Authorization</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                  {data.voucherNo}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                የክፍያ ማዘዣ እና ማረጋገጫ ሰነድ (የኢትዮጵያ ገቢዎች ሚኒስቴር አዋጅ ቁ. 979/2016)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data.whtReceiptNo && onViewWithholdingReceipt && (
              <button
                onClick={() => onViewWithholdingReceipt(data.whtReceiptNo!)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 rounded-md border border-blue-200 dark:border-blue-800 transition-colors"
                title="View linked Model WHT-01 Certificate"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>WHT-01 Receipt</span>
              </button>
            )}

            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md border border-slate-300 dark:border-slate-600 transition-colors shadow-xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Voucher</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE VOUCHER CONTAINER */}
        <div className="p-8 sm:p-10 print:p-6 bg-white dark:bg-slate-900 print:bg-white text-slate-900 dark:text-slate-100 print:text-black space-y-6">
          
          {/* 3-COLUMN BOUNDED HEADER */}
          <div className="border-2 border-slate-800 dark:border-slate-300 print:border-black rounded-lg p-4 grid grid-cols-12 gap-3 items-center">
            
            {/* Col 1: Logo & Company Credentials */}
            <div className="col-span-3 flex flex-col items-center justify-center border-r border-slate-300 dark:border-slate-700 print:border-black pr-3">
              <div className="flex items-center gap-2">
                <CompanyLogo size={44} className="shrink-0 shadow-xs" />
                <div className="text-left">
                  <div className="text-[11px] font-black tracking-tight text-slate-900 dark:text-white print:text-black uppercase">
                    {settings.companyNameEn}
                  </div>
                  <div className="text-[9px] font-serif font-bold text-slate-700 dark:text-slate-300 print:text-black">
                    {settings.companyNameAm}
                  </div>
                </div>
              </div>
              <div className="text-[8px] text-slate-500 print:text-gray-600 text-center mt-1.5 font-mono leading-tight">
                TIN: {settings.tinNumber}<br />
                VAT: {settings.vatNumber}
              </div>
            </div>

            {/* Col 2: Bilingual Titles */}
            <div className="col-span-6 text-center px-2">
              <h1 className="text-lg font-black tracking-wider text-slate-900 dark:text-white print:text-black font-serif uppercase">
                {data.paymentMethod === "CASH"
                  ? "የጥሬ ገንዘብ ክፍያ ማዘዣ እና ማረጋገጫ ሰነድ"
                  : data.paymentMethod === "CHECK" || data.paymentMethod === "CHEQUE"
                  ? "የቼክ ክፍያ ማዘዣ እና ማረጋገጫ ሰነድ"
                  : "የባንክ ማስተላለፊያ እና የክፍያ ማዘዣ ሰነድ"}
              </h1>
              <h2 className="text-xs font-bold tracking-widest text-slate-800 dark:text-slate-200 print:text-black uppercase mt-0.5">
                {data.paymentMethod === "CASH"
                  ? "CASH PAYMENT VOUCHER (MODEL CPV-01)"
                  : data.paymentMethod === "CHECK" || data.paymentMethod === "CHEQUE"
                  ? "CHEQUE DISBURSEMENT VOUCHER (MODEL PV-01 / CHQ)"
                  : "BANK TRANSFER PAYMENT VOUCHER (MODEL BTV-01)"}
              </h2>
              <div className="inline-block mt-1 px-2.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-slate-100 dark:bg-slate-800 print:bg-gray-100 border border-slate-300 dark:border-slate-600 print:border-gray-400">
                {data.paymentMethod === "CASH"
                  ? "MODEL CPV-01 / ሞዴል ሲፒቪ 01 • CASH DISBURSEMENT"
                  : data.paymentMethod === "CHECK" || data.paymentMethod === "CHEQUE"
                  ? "MODEL PV-01 (CHEQUE) • COMMERCIAL BANK CHECK"
                  : "MODEL BTV-01 • ELECTRONIC FUNDS TRANSFER ADVICE"}
              </div>
            </div>

            {/* Col 3: Doc Metadata Box */}
            <div className="col-span-3 border-l border-slate-300 dark:border-slate-700 print:border-black pl-3 text-right text-[10px] space-y-1">
              <div>
                <span className="text-slate-500 font-medium">Voucher No:</span>{" "}
                <strong className="font-mono text-emerald-800 dark:text-emerald-300 print:text-black font-bold">
                  {data.voucherNo}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Date (G.C):</span>{" "}
                <strong className="font-mono">{formatDeterministicDate(data.voucherDate)}</strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Date (E.C):</span>{" "}
                <strong className="font-serif font-bold">{data.voucherDateEth}</strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Category:</span>{" "}
                <strong className="text-[9px] font-semibold">{data.category.replace("_", " ")}</strong>
              </div>
            </div>

          </div>

          {/* SECTION 1: PAYEE & PROJECT PARTICULARS */}
          <div className="border border-slate-300 dark:border-slate-700 print:border-black rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-gray-200 px-4 py-2 font-bold uppercase text-[10px] tracking-wider border-b border-slate-300 dark:border-slate-700 print:border-black flex justify-between items-center">
              <span>Section 1: Payee Identification &amp; Destination Project (የተከፋይ እና የፕሮጀክት መረጃ)</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">
                PAYEE TYPE: {data.payeeType}
              </span>
            </div>
            
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                  <span className="text-slate-500">Payee Name (English):</span>
                  <strong className="text-slate-900 dark:text-white font-semibold">
                    {data.payeeName}
                  </strong>
                </div>
                {data.payeeNameAmharic && (
                  <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                    <span className="text-slate-500 font-serif">የተከፋይ ስም (በአማርኛ):</span>
                    <strong className="font-serif text-slate-900 dark:text-white">
                      {data.payeeNameAmharic}
                    </strong>
                  </div>
                )}
                <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                  <span className="text-slate-500">Tax Identification No (TIN):</span>
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {data.payeeTin ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">{data.payeeTin}</span>
                    ) : (
                      <span className="text-red-600 font-bold">MISSING TIN (30% Penalty Applied)</span>
                    )}
                  </strong>
                </div>
                <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                  <span className="text-slate-500">VAT Registration No:</span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">{data.payeeVatNo || "Non-VAT / Exempt"}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                  <span className="text-slate-500">Project / Site:</span>
                  <strong className="text-slate-900 dark:text-white">
                    {data.projectName || "Corporate Head Office"} {data.projectCode ? `(${data.projectCode})` : ""}
                  </strong>
                </div>
                <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                  <span className="text-slate-500">
                    {data.paymentMethod === "CASH"
                      ? "Disbursing Cash Custodian:"
                      : data.paymentMethod === "BANK_TRANSFER"
                      ? "Beneficiary Bank & Account:"
                      : "Issuing Bank & Account:"}
                  </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {data.paymentMethod === "CASH"
                      ? "Cash on Hand / Main Petty Cash Float (GL 1010)"
                      : `${data.bankName || "Commercial Bank of Ethiopia"} - ${data.bankAccountNo || "N/A"}`}
                  </span>
                </div>
                <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                  <span className="text-slate-500">Payment Instrument:</span>
                  <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                    {data.paymentMethod === "CHECK" || data.paymentMethod === "CHEQUE"
                      ? `Cheque Payment ${data.checkOrReferenceNo ? `(№ ${data.checkOrReferenceNo})` : ""}`
                      : data.paymentMethod === "CASH"
                      ? `Cash Payment (Model CPV-01)${data.checkOrReferenceNo ? ` (Ref: ${data.checkOrReferenceNo})` : ""}`
                      : `Bank Transfer Payment (Model BTV-01)${data.checkOrReferenceNo ? ` (Advice/FT: ${data.checkOrReferenceNo})` : ""}`}
                  </span>
                </div>
                <div className="flex justify-between border-b border-dotted border-slate-200 dark:border-slate-800 pb-1">
                  <span className="text-slate-500">Source Document Match:</span>
                  <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {data.invoiceRef ? `Inv: ${data.invoiceRef}` : ""} {data.poNumber ? `• PO: ${data.poNumber}` : ""} {data.ipcNumber ? `• IPC: ${data.ipcNumber}` : ""}
                  </span>
                </div>
              </div>
            </div>

            {/* Expenditure Narrative */}
            <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-white mr-2">Expenditure Description / የክፍያው ዝርዝር:</span>
              <span>{data.description}</span>
            </div>
          </div>

          {/* SECTION 2: FINANCIAL BREAKDOWN & STATUTORY DEDUCTIONS */}
          <div className="border border-slate-300 dark:border-slate-700 print:border-black rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-gray-200 px-4 py-2 font-bold uppercase text-[10px] tracking-wider border-b border-slate-300 dark:border-slate-700 print:border-black flex justify-between">
              <span>Section 2: Financial Assessment &amp; Statutory Tax Deductions (የክፍያ ስሌት እና የግብር ተቀናሽ)</span>
              <span className="font-mono">CURRENCY: ETB</span>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2 px-4">Line Item Description</th>
                  <th className="py-2 px-3 text-center">Tax / Statutory Rule</th>
                  <th className="py-2 px-4 text-right">Debit / Gross (ETB)</th>
                  <th className="py-2 px-4 text-right">Credit / Deduction (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                <tr>
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-900 dark:text-white">
                    Gross Invoiced Amount / Base Price (የዋጋ መነሻ)
                  </td>
                  <td className="py-2.5 px-3 text-center text-[10px] font-sans text-slate-500">
                    Commercial Contract Base
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                    {data.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2.5 px-4 text-right text-slate-400">—</td>
                </tr>

                {data.vatAmount > 0 && (
                  <tr>
                    <td className="py-2 px-4 font-sans text-slate-700 dark:text-slate-300">
                      + Value Added Tax (VAT 15%) / የተጨማሪ እሴት ታክስ
                    </td>
                    <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-500">
                      VAT Proclamation No. 285/2002
                    </td>
                    <td className="py-2 px-4 text-right font-semibold text-slate-800 dark:text-slate-200">
                      {data.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2 px-4 text-right text-slate-400">—</td>
                  </tr>
                )}

                <tr className="bg-slate-50/50 dark:bg-slate-800/30 font-semibold">
                  <td className="py-2 px-4 font-sans text-slate-900 dark:text-white">
                    Total Gross Invoice (Base + VAT)
                  </td>
                  <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-500">
                    Gross Invoice Total
                  </td>
                  <td className="py-2 px-4 text-right font-bold text-slate-900 dark:text-white">
                    {data.totalInvoiceAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2 px-4 text-right text-slate-400">—</td>
                </tr>

                {/* DEDUCTIONS */}
                {data.whtAmount > 0 && (
                  <tr className="text-red-700 dark:text-red-400">
                    <td className="py-2 px-4 font-sans font-medium">
                      - Statutory Withholding Tax (WHT {data.whtRate}%) / የቅድመ ግብር ተቀናሽ
                      {data.whtReceiptNo && (
                        <span className="block text-[10px] text-slate-500 font-mono">
                          Receipt Ref: {data.whtReceiptNo}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-500">
                      {data.whtRate === 30 ? "Art. 92(3) Non-TIN 30%" : `Art. 92(1) MoREV ${data.whtRate || 3}%`}
                    </td>
                    <td className="py-2 px-4 text-right text-slate-400">—</td>
                    <td className="py-2 px-4 text-right font-bold">
                      ({data.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                )}

                {data.retentionAmount > 0 && (
                  <tr className="text-amber-700 dark:text-amber-400">
                    <td className="py-2 px-4 font-sans font-medium">
                      - Contractual Retention Guarantee ({data.retentionRate}%) / የዋስትና ተቀናሽ
                    </td>
                    <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-500">
                      FIDIC Red Book Clause 14.9
                    </td>
                    <td className="py-2 px-4 text-right text-slate-400">—</td>
                    <td className="py-2 px-4 text-right font-bold">
                      ({data.retentionAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                )}

                {data.advanceRecovery > 0 && (
                  <tr className="text-indigo-700 dark:text-indigo-400">
                    <td className="py-2 px-4 font-sans font-medium">
                      - Mobilization Advance Amortization / የቅድመ ክፍያ ማካካሻ
                    </td>
                    <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-500">
                      Advance Guarantee Recovery
                    </td>
                    <td className="py-2 px-4 text-right text-slate-400">—</td>
                    <td className="py-2 px-4 text-right font-bold">
                      ({data.advanceRecovery.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                )}

                {data.otherDeductions > 0 && (
                  <tr className="text-slate-600 dark:text-slate-400">
                    <td className="py-2 px-4 font-sans font-medium">
                      - Other Authorized Adjustments / ልዩ ልዩ ተቀናሽ
                    </td>
                    <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-500">
                      Internal Adjustments
                    </td>
                    <td className="py-2 px-4 text-right text-slate-400">—</td>
                    <td className="py-2 px-4 text-right font-bold">
                      ({data.otherDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                )}

                {/* NET PAYABLE ROW */}
                <tr className="bg-emerald-50 dark:bg-emerald-950/40 print:bg-gray-100 text-sm font-black border-t-2 border-slate-800 dark:border-slate-300">
                  <td className="py-3 px-4 font-sans text-emerald-900 dark:text-emerald-300 print:text-black uppercase">
                    NET AMOUNT AUTHORIZED FOR PAYMENT (የተጣራ የሚከፈል)
                  </td>
                  <td className="py-3 px-3 text-center text-xs font-sans text-emerald-800 dark:text-emerald-400 print:text-black font-bold">
                    Net Disbursement
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-900 dark:text-emerald-300 print:text-black" colSpan={2}>
                    {data.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* SECTION 3: CURRENCY IN WORDS BANNER */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 print:bg-gray-100 rounded-lg border border-slate-300 dark:border-slate-700 text-xs space-y-1">
            <div className="flex items-start gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide text-[10px] shrink-0">
                Amount in Words (English):
              </span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">
                {netWordsEn}
              </span>
            </div>
            <div className="flex items-start gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
              <span className="font-serif font-bold text-slate-700 dark:text-slate-300 text-[10px] shrink-0">
                በአማርኛ ፊደላት:
              </span>
              <span className="font-serif font-bold text-slate-900 dark:text-white">
                {netWordsAm}
              </span>
            </div>
          </div>

          {/* SECTION 4: SEAL STAMP & 4-PARTY SIGN-OFF MATRIX */}
          <div className="pt-4 grid grid-cols-12 gap-4 items-center">
            
            {/* Circular Seal Stamp */}
            <div className="col-span-3 flex flex-col items-center justify-center p-2">
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-emerald-700 dark:border-emerald-500 flex flex-col items-center justify-center text-center p-1 transform -rotate-3 text-emerald-800 dark:text-emerald-400 font-bold select-none">
                <span className="text-[7px] font-mono tracking-widest uppercase">★ {settings.companyNameEn} ★</span>
                <span className="text-[9px] font-serif font-black my-0.5 leading-tight">የፋይናንስ አስተዳደር</span>
                <span className="text-[7px] font-mono tracking-tighter">ACCOUNTS PAYABLE</span>
                <span className="text-[7px] font-bold font-mono">VERIFIED</span>
              </div>
              <span className="text-[8px] text-slate-400 font-mono mt-1">Official Voucher Seal</span>
            </div>

            {/* 4-Party Sign-Off Matrix */}
            <div className="col-span-9 grid grid-cols-4 gap-2 text-center text-[10px]">
              
              {/* 1. Prepared By */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-md p-2 flex flex-col justify-between h-28 bg-white dark:bg-slate-900">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Prepared By<br />
                  <span className="font-serif font-normal text-[9px]">ያዘጋጀው አካውንታንት</span>
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-900 dark:text-white">
                  {data.preparedBy}
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 pt-1 text-[8px] text-slate-500">
                  Cost / AP Accountant
                </div>
              </div>

              {/* 2. Checked By */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-md p-2 flex flex-col justify-between h-28 bg-white dark:bg-slate-900">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Audited &amp; Checked<br />
                  <span className="font-serif font-normal text-[9px]">የመረመረው ኦዲተር</span>
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-900 dark:text-white">
                  {data.auditedBy || "Internal Audit"}
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 pt-1 text-[8px] text-slate-500">
                  Pre-Audit Clearance
                </div>
              </div>

              {/* 3. Approved By */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-md p-2 flex flex-col justify-between h-28 bg-white dark:bg-slate-900">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Approved By<br />
                  <span className="font-serif font-normal text-[9px]">ያፀደቀው ኃላፊ</span>
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-900 dark:text-white">
                  {data.approvedBy || "General Manager"}
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 pt-1 text-[8px] text-slate-500">
                  Executive Approval
                </div>
              </div>

              {/* 4. Disbursed / Received By */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-md p-2 flex flex-col justify-between h-28 bg-white dark:bg-slate-900">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  {data.paymentMethod === "CASH" ? (
                    <>
                      Received By (Payee)<br />
                      <span className="font-serif font-normal text-[9px]">ተቀባይ / ተከፋይ ፊርማ</span>
                    </>
                  ) : data.paymentMethod === "CHECK" || data.paymentMethod === "CHEQUE" ? (
                    <>
                      Cheque Disbursed &amp; Handed<br />
                      <span className="font-serif font-normal text-[9px]">ቼክ ያስረከበው / ተቀባይ</span>
                    </>
                  ) : (
                    <>
                      Transfer Executed / Verified<br />
                      <span className="font-serif font-normal text-[9px]">የከፈለው / ማረጋገጫ</span>
                    </>
                  )}
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-900 dark:text-white">
                  {data.disbursedBy || "Disbursing Cashier"}
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 pt-1 text-[8px] text-slate-500">
                  {data.disbursedAt ? formatDeterministicDate(data.disbursedAt) : "Date & Sign"}
                </div>
              </div>

            </div>

          </div>

          {/* STATUTORY COMPLIANCE FOOTER */}
          <div className="text-[9px] text-slate-400 font-serif text-center pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <div>
              ይህ የክፍያ ማዘዣ ሰነድ በኢትዮጵያ ገቢዎች ሚኒስቴር አዋጅ ቁጥር 979/2016 እና የተጨማሪ እሴት ታክስ አዋጅ ቁጥር 285/2002 መሠረት የተዘጋጀ ህጋዊ ሰነድ ነው።
            </div>
            <div className="text-[8px] font-mono text-slate-500">
              Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
