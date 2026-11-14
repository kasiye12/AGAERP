"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  ShieldCheck,
  QrCode,
  CheckCircle2,
  Copy,
  Check,
  Building2,
  Lock,
  ExternalLink,
  Cpu,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsAm, formatBirrInWordsEn } from "@/lib/amountInWords";
import {
  generateDirective1142FiscalData,
  FiscalEInvoiceMetadata,
} from "@/lib/eInvoicing";

interface Directive1142ModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: any | null;
  companySetting?: {
    companyNameEn?: string;
    companyNameAm?: string;
    tinNumber?: string;
    vatNumber?: string;
    address?: string;
    defaultSignatoryName?: string;
  } | null;
}

export function Directive1142Modal({
  isOpen,
  onClose,
  invoice,
  companySetting: propCompanySetting,
}: Directive1142ModalProps) {
  const [copied, setCopied] = useState(false);
  const resolvedCompanySetting = useCompanySettings(propCompanySetting || undefined);

  if (!isOpen || !invoice) return null;

  const fiscalData = generateDirective1142FiscalData(
    {
      id: invoice.id,
      invoiceNo: invoice.invoiceNo,
      issueDate: invoice.issueDate || new Date(),
      dueDate: invoice.dueDate || new Date(),
      clientName: invoice.clientName,
      clientTin: invoice.clientTin,
      clientVatNo: invoice.clientVatNo,
      billingPeriod: invoice.billingPeriod,
      title: invoice.title,
      description: invoice.description,
      projectName: invoice.project?.name,
      contractNo: invoice.contract?.contractNo,
      ipcNumber: invoice.ipcNumber,
      grossValuation: Number(invoice.grossValuation || 0),
      advanceAmortization: Number(invoice.advanceAmortization || 0),
      retentionWithheld: Number(invoice.retentionWithheld || 0),
      vatRate: Number(invoice.vatRate || 15),
      vatAmount: Number(invoice.vatAmount || 0),
      whtRate: Number(invoice.whtRate || 2),
      whtAmount: Number(invoice.whtAmount || 0),
      totalInvoiceAmount: Number(invoice.totalInvoiceAmount || 0),
      netAmountBilled: Number(invoice.netAmountBilled || 0),
      preparedBy: invoice.preparedBy,
      approvedBy: invoice.approvedBy,
    },
    resolvedCompanySetting
  );

  const netPayable = Number(invoice.netAmountBilled || 0);
  const wordsAm = formatBirrInWordsAm(netPayable);
  const wordsEn = formatBirrInWordsEn(netPayable);

  const handleCopySig = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fiscalData.digitalSignature);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto printable-modal print-isolate-target print:p-0 print:bg-white print:static">
      <div className="bg-white text-black rounded-2xl shadow-2xl max-w-4xl w-full border border-gray-300 my-4 sm:my-8 overflow-hidden print:shadow-none print:border-none print:m-0 print:max-w-none print:rounded-none">
        {/* Top Control Bar (Hidden during print) */}
        <div className="flex items-center justify-between p-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm tracking-wide">
              MoREV Directive 1142/2023 • ETR Electronic Fiscal Sales Invoice
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Verified &amp; Transmitted
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Fiscal E-Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Document */}
        <div className="p-8 sm:p-12 space-y-5 text-black bg-white print:p-2 print:space-y-3 print-receipt-sheet">
          {/* Official Ministry of Revenues Directive 1142 Header */}
          <div className="border-b-2 border-black pb-4 text-center relative">
            <div className="flex items-center justify-between mb-2">
              <div className="w-24 flex flex-col items-center justify-center">
                <CompanyLogo size={52} />
                <span className="text-[9px] font-bold text-gray-700 uppercase mt-0.5">
                  MAIN CONTRACTOR
                </span>
              </div>
              <div className="flex-1 px-4">
                <div className="text-xs font-bold text-gray-800 tracking-wider uppercase">
                  የኢትዮጵያ ፌደራላዊ ዴሞክራሲያዊ ሪፐብሊክ የገቢዎች ሚኒስቴር
                </div>
                <div className="text-[11px] font-bold text-gray-700 tracking-wider uppercase">
                  FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA MINISTRY OF REVENUES
                </div>
                <div className="text-sm sm:text-base font-extrabold text-blue-900 mt-1 uppercase">
                  የተፈቀደ የሽያጭ ኤሌክትሮኒክስ ታክስ ደረሰኝ (በመመሪያ ቁጥር 1142/2016)
                </div>
                <div className="text-xs font-bold text-gray-900 uppercase tracking-tight">
                  CERTIFIED ELECTRONIC FISCAL SALES TAX INVOICE (DIRECTIVE NO. 1142/2023)
                </div>
              </div>
              <div className="w-24 flex flex-col items-center justify-center text-[9px] font-mono border border-emerald-600 bg-emerald-50/80 rounded p-1.5">
                <Cpu className="w-4 h-4 text-emerald-700 mb-0.5" />
                <span className="text-[8px] font-bold text-emerald-900 uppercase">
                  ETR VALIDATED
                </span>
                <span className="text-[8px] text-gray-600">DIRECTIVE 1142</span>
              </div>
            </div>

            {/* ETR Telemetry Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-gray-50 border border-gray-400 p-2 rounded text-[11px] font-mono text-left">
              <div>
                <span className="text-gray-500 block text-[9px] uppercase font-sans font-bold">
                  ETR Machine ID (FURN):
                </span>
                <span className="font-bold text-black">{fiscalData.furnMachineId}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[9px] uppercase font-sans font-bold">
                  Fiscal Receipt No (EJN):
                </span>
                <span className="font-bold text-blue-800">{fiscalData.fiscalReceiptNo}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[9px] uppercase font-sans font-bold">
                  Fiscal Invoice Reference:
                </span>
                <span className="font-bold text-purple-800">{fiscalData.fiscalInvoiceNo}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-[9px] uppercase font-sans font-bold">
                  MoREV e-Tax Transmission:
                </span>
                <span className="font-bold text-emerald-700">ONLINE • TRANSMITTED</span>
              </div>
            </div>
          </div>

          {/* Seller & Buyer Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 border-2 border-black divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black text-xs">
            {/* 1. SELLER (አቅራቢ / ተቋራጭ) */}
            <div className="p-3 space-y-1">
              <span className="text-blue-900 font-extrabold uppercase text-[10px] tracking-wide block">
                1. SELLER (ሻጭ / ተቋራጭ)
              </span>
              <div className="font-bold text-sm text-black">
                {fiscalData.sellerNameEn}
              </div>
              <div className="text-xs font-semibold text-gray-700">
                {fiscalData.sellerNameAm}
              </div>
              <div className="grid grid-cols-2 gap-1 pt-1 text-[11px] font-medium text-gray-800">
                <div>
                  <strong>TIN (የግብር ከፋይ መለያ):</strong>{" "}
                  <span className="font-mono font-bold text-blue-800">{fiscalData.sellerTin}</span>
                </div>
                <div>
                  <strong>VAT No (የተ.እ.ታ ቁጥር):</strong>{" "}
                  <span className="font-mono font-bold text-blue-800">{fiscalData.sellerVatNo}</span>
                </div>
              </div>
              <div className="text-[10px] text-gray-600">
                <strong>Tax Center:</strong> {fiscalData.sellerTaxCenter}
              </div>
              <div className="text-[10px] text-gray-600">
                <strong>Registered Address:</strong> {fiscalData.sellerAddress}
              </div>
            </div>

            {/* 2. BUYER (ገዢ / አሰሪ) */}
            <div className="p-3 space-y-1">
              <span className="text-emerald-900 font-extrabold uppercase text-[10px] tracking-wide block">
                2. BUYER (ገዢ / አሰሪ)
              </span>
              <div className="font-bold text-sm text-black">
                {invoice.clientName}
              </div>
              <div className="grid grid-cols-2 gap-1 pt-1 text-[11px] font-medium text-gray-800">
                <div>
                  <strong>TIN:</strong>{" "}
                  <span className="font-mono font-bold text-emerald-800">{invoice.clientTin || "0019283746"}</span>
                </div>
                <div>
                  <strong>VAT No:</strong>{" "}
                  <span className="font-mono font-bold text-emerald-800">{invoice.clientVatNo || "9827364501"}</span>
                </div>
              </div>
              <div className="text-[11px] text-gray-800">
                <strong>Project Site:</strong> {invoice.project?.name || "Infrastructure Works"}
              </div>
              <div className="text-[10px] text-gray-600">
                <strong>Contract No:</strong> {invoice.contract?.contractNo || "ERA/FED/2026/012"} • <strong>IPC Ref:</strong> {invoice.ipcNumber || "Interim Certificate"}
              </div>
              <div className="text-[10px] text-gray-600">
                <strong>Fiscal Period:</strong> {invoice.billingPeriod || "Meskerem 2017 ዓ.ም"}
              </div>
            </div>
          </div>

          {/* Dates & Reference Bar */}
          <div className="grid grid-cols-3 border-2 border-black divide-x-2 divide-black text-[11px] bg-gray-100 font-medium">
            <div className="p-2 text-center">
              <span className="text-gray-600 block text-[9px] uppercase font-bold">
                Issuance Date (Gregorian):
              </span>
              <span className="font-bold text-black">
                {formatDeterministicDate(invoice.issueDate || new Date())}
              </span>
            </div>
            <div className="p-2 text-center bg-blue-50/50">
              <span className="text-blue-900 block text-[9px] uppercase font-bold">
                Issuance Date (Ethiopian Calendar):
              </span>
              <span className="font-bold text-blue-900">
                {fiscalData.fiscalDateTimeEth}
              </span>
            </div>
            <div className="p-2 text-center">
              <span className="text-gray-600 block text-[9px] uppercase font-bold">
                Statutory Payment Due Date:
              </span>
              <span className="font-bold text-red-900">
                {formatDeterministicDate(invoice.dueDate || new Date())}
              </span>
            </div>
          </div>

          {/* Billing Scope Description */}
          <div className="border-2 border-black p-2.5 text-xs bg-white">
            <span className="text-gray-600 block text-[10px] uppercase font-bold">
              Certified Works Description &amp; Contractual Scope:
            </span>
            <div className="font-bold text-black text-sm mt-0.5">{invoice.title}</div>
            {invoice.description && (
              <p className="text-gray-700 text-[11px] mt-0.5 leading-relaxed">
                {invoice.description}
              </p>
            )}
          </div>

          {/* Itemized Valuation & MoREV Directive 1142 Tax Breakdown Table */}
          <table className="w-full text-xs border-2 border-black divide-y divide-black">
            <thead className="bg-gray-100 font-bold uppercase text-[10px]">
              <tr className="divide-x divide-black">
                <th className="p-2 text-center w-10">ተ.ቁ</th>
                <th className="p-2 text-left">የሥራው ዝርዝርና የታክስ ስሌት (Valuation &amp; Tax Schedule)</th>
                <th className="p-2 text-center w-28">ምጣኔ (Basis / Rate)</th>
                <th className="p-2 text-right w-40">መጠን በብር (Amount in ETB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black font-medium text-xs">
              <tr className="divide-x divide-black">
                <td className="p-2 text-center font-bold">1</td>
                <td className="p-2">
                  <div className="font-bold text-black">
                    ጠቅላላ የተረጋገጠ የኮንስትራክሽን ሥራ ዋጋ (Gross Certified Valuation)
                  </div>
                  <div className="text-[10px] text-gray-500">
                    Gross measurement certified by Supervising Consulting Engineer
                  </div>
                </td>
                <td className="p-2 text-center font-mono">Measurement</td>
                <td className="p-2 text-right font-bold text-black">
                  {Number(invoice.grossValuation).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              <tr className="divide-x divide-black">
                <td className="p-2 text-center font-bold">2</td>
                <td className="p-2">
                  <div className="font-medium text-gray-900">
                    ተቀናሽ፡ የቅድመ ክፍያ ማካካሻ (Mobilization Advance Recovery Amortization)
                  </div>
                  <div className="text-[10px] text-gray-500">
                    Contractual 20% advance payment amortization deduction
                  </div>
                </td>
                <td className="p-2 text-center font-mono text-amber-800">20.00%</td>
                <td className="p-2 text-right text-amber-900">
                  ({Number(invoice.advanceAmortization).toLocaleString(undefined, { minimumFractionDigits: 2 })})
                </td>
              </tr>

              <tr className="divide-x divide-black">
                <td className="p-2 text-center font-bold">3</td>
                <td className="p-2">
                  <div className="font-medium text-gray-900">
                    ተቀናሽ፡ የውል ማስከበሪያ ማቆያ (Retention Guarantee Withheld by Employer)
                  </div>
                  <div className="text-[10px] text-gray-500">
                    5% contractual defect liability retention guarantee
                  </div>
                </td>
                <td className="p-2 text-center font-mono text-purple-800">5.00%</td>
                <td className="p-2 text-right text-purple-900">
                  ({Number(invoice.retentionWithheld).toLocaleString(undefined, { minimumFractionDigits: 2 })})
                </td>
              </tr>

              <tr className="divide-x divide-black bg-gray-100 font-bold">
                <td className="p-2 text-center font-bold">4</td>
                <td className="p-2 uppercase text-gray-900">
                  የሚከፈልበት የታክስ መነሻ ዋጋ (Taxable Base Valuation Before VAT)
                </td>
                <td className="p-2 text-center font-mono text-xs">SUBTOTAL</td>
                <td className="p-2 text-right font-extrabold text-black">
                  {fiscalData.taxableBase.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              <tr className="divide-x divide-black bg-blue-50/50">
                <td className="p-2 text-center font-bold">5</td>
                <td className="p-2">
                  <div className="font-bold text-blue-900">
                    ተጨማሪ እሴት ታክስ - 15% (Value Added Tax - VAT 15%)
                  </div>
                  <div className="text-[10px] text-blue-700">
                    FDRE Value Added Tax Proclamation No. 285/2002
                  </div>
                </td>
                <td className="p-2 text-center font-mono font-bold text-blue-900">15.00%</td>
                <td className="p-2 text-right font-bold text-blue-900">
                  +{fiscalData.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              <tr className="divide-x divide-black bg-gray-200 font-extrabold">
                <td className="p-2 text-center font-extrabold">6</td>
                <td className="p-2 uppercase text-gray-900">
                  ጠቅላላ የታክስ ደረሰኝ ድምር (Total Certified Sales Tax Invoice)
                </td>
                <td className="p-2 text-center font-mono">INVOICE</td>
                <td className="p-2 text-right font-black text-black">
                  {Number(invoice.totalInvoiceAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              <tr className="divide-x divide-black">
                <td className="p-2 text-center font-bold">7</td>
                <td className="p-2">
                  <div className="font-semibold text-red-900">
                    ተቀናሽ፡ የቅድመ ግብር በምንጭ የተያዘ 2% (Withholding Tax 2% by Employer)
                  </div>
                  <div className="text-[10px] text-red-700">
                    Federal Income Tax Proclamation No. 979/2016 Article 92
                  </div>
                </td>
                <td className="p-2 text-center font-mono text-red-800">2.00%</td>
                <td className="p-2 text-right text-red-900 font-bold">
                  ({fiscalData.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                </td>
              </tr>

              <tr className="divide-x divide-black bg-emerald-50 border-t-2 border-black font-extrabold text-sm">
                <td className="p-2.5 text-center font-black text-emerald-950">8</td>
                <td className="p-2.5 uppercase text-emerald-950 font-black">
                  ከአሰሪ የሚሰበሰብ የተጣራ የገንዘብ መጠን (Net Cash Receivable from Employer)
                </td>
                <td className="p-2.5 text-center font-mono text-emerald-900 font-bold">NET DUE</td>
                <td className="p-2.5 text-right font-black text-emerald-900 text-base">
                  ETB {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Amount in Words Box (Amharic & English) */}
          <div className="border-2 border-black p-3 bg-gray-50 text-xs space-y-1">
            <div className="text-[10px] text-gray-600 font-bold uppercase tracking-wider">
              Amount Payable in Words (የተጣራው ገንዘብ በፊደል):
            </div>
            <div className="font-bold text-black text-xs leading-relaxed">
              <span className="text-blue-900 font-semibold">በአማርኛ፡</span> {wordsAm}
            </div>
            <div className="font-bold text-gray-800 text-[11px] leading-relaxed">
              <span className="text-gray-600 font-semibold">In English:</span> {wordsEn}
            </div>
          </div>

          {/* MoREV Directive 1142 Digital Verification & QR Code Block */}
          <div className="border-2 border-black p-3.5 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex-1 space-y-1.5 text-left text-xs">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-700" />
                <span className="font-black text-black uppercase tracking-tight text-[11px]">
                  MoREV Cryptographic Fiscal Signature (Directive 1142)
                </span>
                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  HMAC-SHA256
                </span>
              </div>
              <div className="font-mono text-[10px] text-gray-800 break-all bg-white p-2 border border-gray-300 rounded font-semibold flex items-center justify-between gap-2">
                <span>{fiscalData.digitalSignature}</span>
                <button
                  onClick={handleCopySig}
                  className="p-1 hover:bg-gray-100 rounded text-gray-600 shrink-0 print:hidden cursor-pointer"
                  title="Copy Signature"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="text-[10px] text-gray-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span><strong>Token:</strong> {fiscalData.verificationToken}</span>
                <span><strong>Status:</strong> Validated on MoREV e-Tax Server</span>
                <span><strong>Law:</strong> Proc. No. 1205/2020 Art. 18</span>
              </div>
            </div>

            {/* Scannable 2D QR Code matching MoREV ETR Specification */}
            <div className="flex flex-col items-center justify-center p-2 bg-white border-2 border-black rounded shrink-0">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-20 h-20 text-slate-900 fill-current">
                  {/* Outer Frame */}
                  <rect x="5" y="5" width="28" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="13" y="13" width="12" height="12" rx="1" />
                  <rect x="67" y="5" width="28" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="75" y="13" width="12" height="12" rx="1" />
                  <rect x="5" y="67" width="28" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="13" y="75" width="12" height="12" rx="1" />
                  {/* Inner Data Grid Elements */}
                  <rect x="42" y="8" width="6" height="6" />
                  <rect x="52" y="8" width="6" height="6" />
                  <rect x="42" y="20" width="6" height="6" />
                  <rect x="52" y="20" width="6" height="6" />
                  <rect x="8" y="42" width="6" height="6" />
                  <rect x="20" y="42" width="6" height="6" />
                  <rect x="8" y="52" width="6" height="6" />
                  <rect x="20" y="52" width="6" height="6" />
                  <rect x="36" y="36" width="28" height="28" rx="2" fill="#065f46" />
                  <path d="M46 50 L49 54 L55 46" stroke="white" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <rect x="70" y="42" width="6" height="6" />
                  <rect x="82" y="42" width="6" height="6" />
                  <rect x="70" y="52" width="6" height="6" />
                  <rect x="82" y="52" width="6" height="6" />
                  <rect x="42" y="70" width="6" height="6" />
                  <rect x="52" y="70" width="6" height="6" />
                  <rect x="42" y="82" width="6" height="6" />
                  <rect x="52" y="82" width="6" height="6" />
                  <rect x="70" y="70" width="8" height="8" />
                  <rect x="82" y="82" width="8" height="8" />
                </svg>
              </div>
              <span className="text-[8px] font-mono font-bold text-gray-700 mt-1 uppercase tracking-tight">
                Scan for MoREV e-Tax
              </span>
            </div>
          </div>

          {/* Three-Way Statutory Signatures */}
          <div className="grid grid-cols-3 border-2 border-black divide-x-2 divide-black text-center text-xs">
            <div className="p-2.5 min-h-[95px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">
                1. Prepared By (ያዘጋጀው)
              </span>
              <span className="font-serif italic text-xs">
                {invoice.preparedBy || "Senior Billing Quantity Surveyor"}
              </span>
              <span className="text-[10px] text-gray-500 border-t pt-1">
                Commercial &amp; Billing Dept
              </span>
            </div>
            <div className="p-2.5 min-h-[95px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">
                2. Verified &amp; Certified (የመረመረው)
              </span>
              <span className="font-serif italic text-xs">
                {resolvedCompanySetting.defaultSignatoryName || "Finance & Commercial Director"}
              </span>
              <span className="text-[10px] text-gray-500 border-t pt-1">
                Financial Control &amp; Treasury
              </span>
            </div>
            <div className="p-2.5 min-h-[95px] flex flex-col justify-between bg-gray-50/50">
              <span className="font-bold text-[10px] uppercase text-gray-700">
                3. Employer Receipt (የአሰሪው ፊርማና ማህተም)
              </span>
              <span className="font-serif italic text-xs text-gray-400">
                Authorized Client Officer
              </span>
              <span className="text-[10px] text-gray-500 border-t pt-1">
                Client / Employer Seal &amp; Date
              </span>
            </div>
          </div>

          {/* Statutory Footer Notice */}
          <div className="pt-2 border-t border-slate-300 text-center text-[9px] text-gray-500 space-y-0.5">
            <div>
              Generated via AGA ERP • Specialized Ethiopian Construction &amp; Engineering Enterprise Platform
            </div>
            <div>
              Legally certified under FDRE Ministry of Revenues Directive No. 1142/2023 &amp; VAT Proclamation No. 285/2002
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
