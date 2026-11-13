"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Share2,
  Check,
  Building,
  Calendar,
  FileText,
  Scale,
  ShieldCheck,
  MapPin,
  Clock,
  Landmark,
  CheckCircle2,
  Receipt,
  FileCheck,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  WITHHOLDING_AGENT_NAME,
  WITHHOLDING_AGENT_NAME_AM,
  WITHHOLDING_AGENT_TIN,
  WITHHOLDING_AGENT_VAT,
  WITHHOLDING_AGENT_ADDRESS,
} from "@/lib/statutoryPayables";

export interface WithholdingTaxReceiptCertificateData {
  id: string;
  receiptNo: string;
  receiptDate: string;
  receiptDateEth: string;
  paymentVoucherNo: string;
  withholdingAgentName: string;
  withholdingAgentTin: string;
  payeeName: string;
  payeeNameAmharic?: string | null;
  payeeTin?: string | null;
  taxReason: string;
  statutoryArticle: string;
  grossBase: number;
  taxRate: number;
  taxWithheld: number;
  remittedToMoREV: boolean;
  remittanceDate?: string | null;
  morevBatchRef?: string | null;
  certifiedBy: string;
  createdAt: string;
}

interface WithholdingTaxReceiptModalProps {
  data: WithholdingTaxReceiptCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function WithholdingTaxReceiptModal({
  data,
  isOpen,
  onClose,
}: WithholdingTaxReceiptModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const agentNameEn = !data.withholdingAgentName || data.withholdingAgentName === WITHHOLDING_AGENT_NAME
    ? settings.companyNameEn
    : data.withholdingAgentName;
  const agentTin = !data.withholdingAgentTin || data.withholdingAgentTin === WITHHOLDING_AGENT_TIN
    ? settings.tinNumber
    : data.withholdingAgentTin;

  const taxWordsEn = formatBirrInWordsEn(data.taxWithheld);
  const taxWordsAm = formatBirrInWordsAm(data.taxWithheld);

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `Withholding Tax Receipt Ref: ${data.receiptNo}\nPayee: ${data.payeeName} (TIN: ${data.payeeTin || "NON-TIN"})\nGross Base: ${data.grossBase.toLocaleString()} ETB\nWithheld Rate: ${data.taxRate}%\nTax Withheld: ${data.taxWithheld.toLocaleString()} ETB\nAgent: ${agentNameEn} (TIN: ${agentTin})`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 printable-modal print-isolate-target print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-4 print:my-0 print:border-none print:shadow-none print:w-full print:max-w-none text-slate-800 dark:text-slate-100">
        
        {/* ACTION BAR (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400 rounded-lg">
              <FileCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>Model WHT-01 Statutory Withholding Tax Receipt</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                  {data.receiptNo}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                የቅድመ ግብር ተቀናሽ ደረሰኝ (የገቢዎች ሚኒስቴር አዋጅ ቁ. 979/2016 አንቀጽ 95)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md border border-slate-300 dark:border-slate-600 transition-colors shadow-xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print WHT Receipt</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE RECEIPT CONTAINER */}
        <div className="p-8 sm:p-10 print:p-6 bg-white dark:bg-slate-900 print:bg-white text-slate-900 dark:text-slate-100 print:text-black space-y-6">
          
          {/* BOUNDED HEADER */}
          <div className="border-2 border-slate-800 dark:border-slate-300 print:border-black rounded-lg p-4 grid grid-cols-12 gap-3 items-center">
            
            {/* Col 1: Government / Agent Brand */}
            <div className="col-span-3 flex flex-col items-center justify-center border-r border-slate-300 dark:border-slate-700 print:border-black pr-3">
              <div className="w-10 h-10 bg-blue-900 text-white rounded-lg flex items-center justify-center font-black text-lg border border-blue-700 shadow-xs print:bg-black print:text-white">
                MoR
              </div>
              <div className="text-[10px] font-black tracking-tight text-slate-900 dark:text-white print:text-black uppercase text-center mt-1">
                FEDERAL TAX AUTHORITY
              </div>
              <div className="text-[8px] font-serif text-slate-600 dark:text-slate-400 print:text-gray-600 text-center">
                የገቢዎች ሚኒስቴር
              </div>
            </div>

            {/* Col 2: Title */}
            <div className="col-span-6 text-center px-2">
              <h1 className="text-base font-black tracking-wider text-slate-900 dark:text-white print:text-black font-serif uppercase">
                የተቀነሰ ግብር ደረሰኝ (ሞዴል 1)
              </h1>
              <h2 className="text-xs font-bold tracking-widest text-slate-800 dark:text-slate-200 print:text-black uppercase mt-0.5">
                WITHHOLDING TAX RECEIPT (MODEL WHT-01)
              </h2>
              <div className="inline-block mt-1 px-2.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                FDRE INCOME TAX PROCLAMATION NO. 979/2016 ART. 95
              </div>
            </div>

            {/* Col 3: Serial & Date */}
            <div className="col-span-3 border-l border-slate-300 dark:border-slate-700 print:border-black pl-3 text-right text-[10px] space-y-1">
              <div>
                <span className="text-slate-500 font-medium">Receipt No:</span>{" "}
                <strong className="font-mono text-blue-900 dark:text-blue-300 print:text-black font-bold">
                  {data.receiptNo}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Date (G.C):</span>{" "}
                <strong className="font-mono">{formatDeterministicDate(data.receiptDate)}</strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Date (E.C):</span>{" "}
                <strong className="font-serif font-bold">{data.receiptDateEth}</strong>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Voucher Ref:</span>{" "}
                <strong className="font-mono text-[9px]">{data.paymentVoucherNo}</strong>
              </div>
            </div>

          </div>

          {/* SECTION 1: WITHHOLDING AGENT PARTICULARS */}
          <div className="border border-slate-300 dark:border-slate-700 print:border-black rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-gray-200 px-4 py-1.5 font-bold uppercase text-[10px] tracking-wider border-b border-slate-300 dark:border-slate-700 print:border-black">
              Part I: Withholding Agent Particulars (የግብር ቀንሶ አስቀሪው አሠሪ መረጃ)
            </div>
            <div className="p-3 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] text-slate-500">Withholding Agent Name / የድርጅቱ ስም:</div>
                <strong className="text-slate-900 dark:text-white font-semibold">
                  {agentNameEn} ({settings.companyNameAm})
                </strong>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Agent TIN / የግብር ከፋይ መለያ ቁጥር:</div>
                <strong className="font-mono text-blue-800 dark:text-blue-300 font-bold">
                  {agentTin}
                </strong>
              </div>
              <div className="col-span-2 text-[10px] text-slate-600 dark:text-slate-400">
                Registered Address: {settings.address} • VAT Reg: {settings.vatNumber}
              </div>
            </div>
          </div>

          {/* SECTION 2: PAYEE / TAXPAYER PARTICULARS */}
          <div className="border border-slate-300 dark:border-slate-700 print:border-black rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-gray-200 px-4 py-1.5 font-bold uppercase text-[10px] tracking-wider border-b border-slate-300 dark:border-slate-700 print:border-black">
              Part II: Payee / Taxpayer Particulars (የተከፋይ / የግብር ከፋይ መረጃ)
            </div>
            <div className="p-3 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] text-slate-500">Payee Business / Name:</div>
                <strong className="text-slate-900 dark:text-white font-semibold">
                  {data.payeeName}
                </strong>
                {data.payeeNameAmharic && (
                  <div className="font-serif text-[11px] text-slate-700 dark:text-slate-300">
                    {data.payeeNameAmharic}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Payee TIN / የግብር ከፋይ መለያ ቁጥር:</div>
                <strong className="font-mono text-slate-900 dark:text-white">
                  {data.payeeTin ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">{data.payeeTin}</span>
                  ) : (
                    <span className="text-red-600 font-bold">NON-TIN (Art. 92(3) 30% Penalty)</span>
                  )}
                </strong>
              </div>
            </div>
          </div>

          {/* SECTION 3: TAX COMPUTATION & BASE */}
          <div className="border border-slate-300 dark:border-slate-700 print:border-black rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-gray-200 px-4 py-1.5 font-bold uppercase text-[10px] tracking-wider border-b border-slate-300 dark:border-slate-700 print:border-black flex justify-between">
              <span>Part III: Statutory Tax Deduction Computation (የተቀነሰ ግብር ስሌት)</span>
              <span className="font-mono">ETB</span>
            </div>

            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300 font-sans">
                <tr>
                  <th className="py-2 px-4">Transaction Nature / Category</th>
                  <th className="py-2 px-4 text-center">Gross Payment Base (ETB)</th>
                  <th className="py-2 px-4 text-center">Statutory Rate (%)</th>
                  <th className="py-2 px-4 text-right">Tax Withheld (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-900 dark:text-white">
                    {data.taxReason.replace(/_/g, " ")}
                    <span className="block text-[10px] text-slate-500 font-mono">
                      {data.statutoryArticle}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center font-bold">
                    {data.grossBase.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2.5 px-4 text-center font-bold text-blue-700 dark:text-blue-400">
                    {data.taxRate}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-black text-blue-900 dark:text-blue-300 text-sm">
                    {data.taxWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* CURRENCY WORDS */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex items-start gap-2">
                <span className="font-bold text-slate-600 dark:text-slate-400 text-[10px] uppercase shrink-0">
                  Tax Withheld in Words:
                </span>
                <span className="font-semibold text-slate-900 dark:text-white font-mono">
                  {taxWordsEn}
                </span>
              </div>
              <div className="flex items-start gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                <span className="font-serif font-bold text-slate-600 dark:text-slate-400 text-[10px] shrink-0">
                  በአማርኛ ፊደላት:
                </span>
                <span className="font-serif font-bold text-slate-900 dark:text-white">
                  {taxWordsAm}
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 4: LEGAL REMITTANCE & AUDIT CLAUSE */}
          <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-lg border border-blue-200 dark:border-blue-800 text-[10px] text-blue-900 dark:text-blue-300 space-y-1">
            <div className="font-bold uppercase tracking-wide">
              Statutory Remittance Notice (አዋጅ ቁጥር 979/2016 አንቀጽ 93)
            </div>
            <p>
              Pursuant to Article 93 of the Federal Income Tax Proclamation No. 979/2016, the withholding agent
              is legally obligated to pay the withheld tax of <strong>{data.taxWithheld.toLocaleString()} ETB</strong> to the
              Ministry of Revenues within 30 days after the end of the month of deduction. The payee is entitled to credit this
              withholding against their annual income tax assessment.
            </p>
            {data.remittedToMoREV && (
              <div className="font-mono text-emerald-800 dark:text-emerald-300 font-bold pt-1">
                ✓ Remitted to Ministry of Revenues (Batch Ref: {data.morevBatchRef || "MoREV-ELECTRONIC-REMITTANCE"}) on {data.remittanceDate ? formatDeterministicDate(data.remittanceDate) : "Current Cycle"}
              </div>
            )}
          </div>

          {/* SECTION 5: SEAL STAMP & SIGN-OFF MATRIX */}
          <div className="pt-2 grid grid-cols-12 gap-4 items-center">
            
            {/* Circular Seal Stamp */}
            <div className="col-span-3 flex flex-col items-center justify-center p-2">
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-blue-700 dark:border-blue-500 flex flex-col items-center justify-center text-center p-1 transform rotate-2 text-blue-800 dark:text-blue-400 font-bold select-none">
                <span className="text-[7px] font-mono tracking-widest uppercase">★ WITHHOLDING AGENT ★</span>
                <span className="text-[9px] font-serif font-black my-0.5 leading-tight">የግብር ተቀናሽ ማረጋገጫ</span>
                <span className="text-[7px] font-mono tracking-tighter">TAX DEDUCTION SEAL</span>
                <span className="text-[7px] font-bold font-mono">TIN: {agentTin}</span>
              </div>
              <span className="text-[8px] text-slate-400 font-mono mt-1">Authorized Tax Seal</span>
            </div>

            {/* 3-Party Sign-Off Matrix */}
            <div className="col-span-9 grid grid-cols-3 gap-3 text-center text-[10px]">
              
              {/* 1. Authorized Officer */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-md p-2 flex flex-col justify-between h-24 bg-white dark:bg-slate-900">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Authorized Tax Officer<br />
                  <span className="font-serif font-normal text-[9px]">የግብር ኃላፊ</span>
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-900 dark:text-white">
                  {data.certifiedBy}
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 pt-0.5 text-[8px] text-slate-500">
                  Signature &amp; Date
                </div>
              </div>

              {/* 2. Finance Director */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-md p-2 flex flex-col justify-between h-24 bg-white dark:bg-slate-900">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Finance Director<br />
                  <span className="font-serif font-normal text-[9px]">የፋይናንስ ዳይሬክተር</span>
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-900 dark:text-white">
                  Ato Girma Wolde
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 pt-0.5 text-[8px] text-slate-500">
                  Endorsement Stamp
                </div>
              </div>

              {/* 3. Payee Acknowledgement */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-md p-2 flex flex-col justify-between h-24 bg-white dark:bg-slate-900">
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  Payee Received<br />
                  <span className="font-serif font-normal text-[9px]">የተከፋይ ፊርማ</span>
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-900 dark:text-white">
                  {data.payeeName}
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 pt-0.5 text-[8px] text-slate-500">
                  Taxpayer Signature
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
