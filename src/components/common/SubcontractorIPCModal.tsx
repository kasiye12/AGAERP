"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Printer,
  X,
  FileText,
  Download,
  Share2,
  Check,
  ShieldCheck,
  Calendar,
  Building,
  DollarSign,
  Briefcase,
  ExternalLink,
  Layers,
  Percent,
  CheckCircle2,
  Clock,
  UserCheck,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

export interface SubcontractorIPCData {
  id: string;
  certificateNo: string;
  documentNo?: string;
  issueNo?: string;
  pageNo?: string;
  issueDate: string | Date;
  status: "PENDING" | "APPROVED" | "PAID" | string;
  project: {
    id?: string;
    name: string;
    code?: string;
    location?: string;
    client?: string;
    consultant?: string;
    budget?: number;
  };
  subContractor: {
    id?: string;
    name: string;
    trade: string;
    tinNumber?: string | null;
    vatNumber?: string | null;
    contractSum?: number | null;
    agreementDate?: string | null;
    contactPerson?: string | null;
    contactPhone?: string | null;
  };
  scopeOfWork: string;
  boqItemRef?: string;
  unit?: string;
  contractQty?: number;
  rate?: number;
  previousQty?: number;
  currentQty?: number;
  cumulativeQty?: number;
  executedAmount?: number;
  mainContractSum?: number;
  supplementarySum?: number;
  variationOrderSum?: number;
  advanceDeduction?: number;
  materialsFuelDeduction?: number;
  otherDeductions?: number;
  previousPaymentsCertified?: number;
  preparedBy?: { name: string; title: string; date?: string };
  checkedBy?: { name: string; title: string; date?: string };
  verifiedBy?: { name: string; title: string; date?: string };
  approvedBy?: { name: string; title: string; date?: string };
}

interface SubcontractorIPCModalProps {
  ipc: SubcontractorIPCData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SubcontractorIPCModal({
  ipc,
  isOpen,
  onClose,
}: SubcontractorIPCModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !ipc) return null;

  // Valuation computations
  const executedAmount =
    Number(ipc.executedAmount) > 0
      ? Number(ipc.executedAmount)
      : Number(ipc.currentQty || 0) * Number(ipc.rate || 0);

  const mainContract = Number(ipc.mainContractSum || ipc.subContractor.contractSum || executedAmount);
  const suppContract = Number(ipc.supplementarySum || 0);
  const variationOrders = Number(ipc.variationOrderSum || 0);
  const totalRevisedContract = mainContract + suppContract + variationOrders;

  const vat15 = executedAmount * 0.15;
  const grossWithVat = executedAmount + vat15;

  // 5% Total FIDIC Retention Guarantee
  const retentionTotal = executedAmount * 0.05;
  const retentionTranche1 = retentionTotal * 0.5; // 2.5% Taking-over
  const retentionTranche2 = retentionTotal * 0.5; // 2.5% DLP 365 days

  // 2% Statutory Withholding Tax on Services (MoREV Proclamation 979/2016)
  const wht2 = executedAmount * 0.02;

  const advanceDeduction = Number(ipc.advanceDeduction || 0);
  const materialFuelDeduction = Number(ipc.materialsFuelDeduction || 0);
  const otherDeductions = Number(ipc.otherDeductions || 0);
  const previousPayments = Number(ipc.previousPaymentsCertified || 0);

  const totalDeductions =
    retentionTotal +
    wht2 +
    advanceDeduction +
    materialFuelDeduction +
    otherDeductions +
    previousPayments;

  const netPayable = Math.max(0, grossWithVat - totalDeductions);

  // Amount in words
  const amountInWordsEn = formatAmountInWordsEn(netPayable);
  const amountInWordsAm = formatAmountInWordsAm(netPayable);

  // Dates
  const ethDate = formatEthiopianDate(ipc.issueDate);
  const gregDate = formatDeterministicDate(ipc.issueDate);

  const docNo = ipc.documentNo || `TNT/CON/${ipc.certificateNo}`;
  const issueNo = ipc.issueNo || "01/2016";
  const pageNo = ipc.pageNo || "1 of 1";

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(
        `${window.location.origin}/contracts/certificates/${ipc.id}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportCSV = () => {
    const csvContent = [
      ["TNT CONSTRUCTION & TRADING - SUB-CONTRACT PAYMENT CERTIFICATE"],
      ["Certificate No", ipc.certificateNo],
      ["Document No", docNo],
      ["Ethiopian Date", ethDate],
      ["Gregorian Date", gregDate],
      ["Project Name", ipc.project.name],
      ["Project Location", ipc.project.location || "Addis Ababa"],
      ["Subcontractor Name", ipc.subContractor.name],
      ["Trade Specialty", ipc.subContractor.trade],
      ["TIN Number", ipc.subContractor.tinNumber || "0048192841"],
      ["VAT Registration", ipc.subContractor.vatNumber || "9812749102"],
      ["Scope / Description", `"${ipc.scopeOfWork.replace(/"/g, '""')}"`],
      ["Original Subcontract Sum (ETB)", mainContract.toFixed(2)],
      ["Approved Variations (ETB)", variationOrders.toFixed(2)],
      ["Revised Contract Sum (ETB)", totalRevisedContract.toFixed(2)],
      ["Executed Amount without VAT (ETB)", executedAmount.toFixed(2)],
      ["15% VAT Addition (ETB)", vat15.toFixed(2)],
      ["Total Gross with VAT (ETB)", grossWithVat.toFixed(2)],
      ["5% Retention Deduction (ETB)", retentionTotal.toFixed(2)],
      ["  - Tranche 1: 2.5% Taking-over (ETB)", retentionTranche1.toFixed(2)],
      ["  - Tranche 2: 2.5% DLP 365d (ETB)", retentionTranche2.toFixed(2)],
      ["2% Withholding Tax Deduction (ETB)", wht2.toFixed(2)],
      ["Advance Repayment Deduction (ETB)", advanceDeduction.toFixed(2)],
      ["Materials & Fuel Deduction (ETB)", materialFuelDeduction.toFixed(2)],
      ["Previous Payments Certified (ETB)", previousPayments.toFixed(2)],
      ["Total Deductions (ETB)", totalDeductions.toFixed(2)],
      ["NET AMOUNT DUE TO SUBCONTRACTOR (ETB)", netPayable.toFixed(2)],
      ["Amount in Words (EN)", `"${amountInWordsEn}"`],
      ["Amount in Words (AM)", `"${amountInWordsAm}"`],
      ["Certification Status", ipc.status],
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Payment_Certificate_${ipc.certificateNo}_${ethDate.replace(/\s+/g, "_")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:static print:bg-white print:z-auto">
      {/* Container */}
      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[95vh] print:max-h-none print:border-none print:shadow-none print:rounded-none">
        {/* Modal Toolbar (Hidden on print) */}
        <div className="p-4 bg-gray-50 dark:bg-slate-800/90 border-b border-gray-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-bold">
              <FileText className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white text-base">
                  Subcontractor Interim Payment Certificate ({ipc.certificateNo})
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    ipc.status === "PAID"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                      : ipc.status === "APPROVED"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                  }`}
                >
                  {ipc.status}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Official ISO 9001:2015 &amp; FIDIC Red Book Subcontract Payment Voucher &bull; Model IPC-01
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-xs font-semibold transition"
              title="Export Financial Breakdown to CSV"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-xs font-semibold transition"
              title="Copy Certificate Link"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              <span>{copied ? "Copied" : "Share"}</span>
            </button>

            <Link
              href={`/contracts/certificates/${ipc.id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-xs font-semibold transition"
              title="Open full page certificate"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Full Page</span>
            </Link>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Canvas */}
        <div className="overflow-y-auto p-4 sm:p-8 bg-gray-100 dark:bg-slate-950 flex justify-center print:p-0 print:bg-white">
          <div className="bg-white text-black w-full max-w-[210mm] p-6 sm:p-10 shadow-lg rounded-xl border border-gray-300 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black print:rounded-none">
            
            {/* 1. Official 3-Column Header Box */}
            <div className="border-2 border-black flex mb-3">
              {/* Column 1: Logo & Company Name */}
              <div className="w-44 sm:w-48 border-r-2 border-black p-3 flex flex-col items-center justify-center text-center shrink-0">
                <svg
                  className="w-14 h-14"
                  viewBox="0 0 100 100"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="50" cy="50" r="46" stroke="#1d4ed8" strokeWidth="4" fill="white" />
                  <path
                    d="M 22 36 L 78 36 M 38 36 L 38 18 L 62 36 M 38 18 L 26 36"
                    stroke="#1d4ed8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path d="M 72 36 L 72 44" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" />
                  <path d="M 20 76 L 80 76 L 80 54 Q 50 46 20 54 Z" fill="#dc2626" />
                  <path
                    d="M 32 76 L 32 60 M 44 76 L 44 58 M 56 76 L 56 58 M 68 76 L 68 60"
                    stroke="white"
                    strokeWidth="2.5"
                  />
                </svg>
                <div className="text-[11px] font-black tracking-wider text-black mt-1 uppercase font-serif">
                  TNT CONSTRUCTION
                </div>
                <div className="text-[9px] font-bold text-gray-700 tracking-widest uppercase">
                  &amp; TRADING
                </div>
              </div>

              {/* Column 2: Document Titles (Amharic & English) */}
              <div className="flex-1 p-2 flex flex-col items-center justify-center text-center border-r-2 border-black">
                <div className="text-[12px] font-bold text-gray-800 uppercase tracking-wide">
                  ቲ ኤን ቲ ኮንስትራክሽን ኤንድ ትሬዲንግ
                </div>
                <div className="text-[10px] font-bold text-gray-600 uppercase tracking-wider">
                  TNT CONSTRUCTION &amp; TRADING
                </div>
                <div className="text-[11px] font-bold text-black mt-1">
                  የጥራት ማኔጅመንት ስርዓት / Quality Management System
                </div>
                <div className="text-[14px] sm:text-[15px] font-black uppercase tracking-wide text-black border-t-2 border-black w-full pt-1 mt-1 font-serif">
                  የንዑስ ተቋራጭ የክፍያ ማረጋገጫ ሰነድ
                </div>
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-black">
                  Sub-Contract Payment Certificate
                </div>
              </div>

              {/* Column 3: Document Control Metadata */}
              <div className="w-40 sm:w-44 p-2 text-[10px] flex flex-col justify-center divide-y divide-black shrink-0">
                <div className="py-0.5">
                  <span className="font-bold">Doc No:</span> {docNo}
                </div>
                <div className="py-0.5">
                  <span className="font-bold">Issue No:</span> {issueNo}
                </div>
                <div className="py-0.5">
                  <span className="font-bold">Page No:</span> {pageNo}
                </div>
                <div className="py-0.5 font-bold text-[9px] text-gray-700">
                  ISO 9001:2015 Ref
                </div>
              </div>
            </div>

            {/* 2. Certificate Banner & Dates */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gray-100 border-2 border-black px-4 py-2 mb-3 gap-2">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-black uppercase tracking-wide font-serif">
                  Certificate of Payment No:
                </span>
                <span className="font-mono text-sm font-black px-3 py-0.5 bg-black text-white rounded">
                  {ipc.certificateNo}
                </span>
              </div>
              <div className="text-right text-[11px]">
                <div>
                  <span className="font-bold">ቀን (Ethiopian):</span>{" "}
                  <span className="font-semibold text-blue-900">{ethDate}</span>
                </div>
                <div className="text-gray-600 text-[10px]">
                  <span className="font-bold">Date (Gregorian):</span> {gregDate}
                </div>
              </div>
            </div>

            {/* 3. Subcontract & Project Profile Matrix */}
            <div className="border-2 border-black p-3 mb-3 text-[11px] space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5">
                <div>
                  <span className="font-bold">Sub-Contractor (ንዑስ ተቋራጭ):</span>{" "}
                  <span className="font-black underline text-sm">{ipc.subContractor.name}</span>
                </div>
                <div>
                  <span className="font-bold">Trade Specialization (የሥራ ዘርፍ):</span>{" "}
                  <span className="font-semibold">{ipc.subContractor.trade}</span>
                </div>
                <div>
                  <span className="font-bold">Sub-Contractor TIN (የግብር ከፋይ ቁጥር):</span>{" "}
                  <span className="font-mono font-bold">{ipc.subContractor.tinNumber || "0048192841"}</span>
                </div>
                <div>
                  <span className="font-bold">VAT Reg. No (የተጨማሪ እሴት ታክስ ቁጥር):</span>{" "}
                  <span className="font-mono font-bold">{ipc.subContractor.vatNumber || "9812749102"}</span>
                </div>
                <div>
                  <span className="font-bold">Project Name (የፕሮጀክቱ ስም):</span>{" "}
                  <span className="font-semibold">{ipc.project.name}</span>
                </div>
                <div>
                  <span className="font-bold">Project Site / Location (ቦታ):</span>{" "}
                  <span>{ipc.project.location || "Addis Ababa, Ethiopia"}</span>
                </div>
                <div>
                  <span className="font-bold">Employer / Client (አሰሪው መ/ቤት):</span>{" "}
                  <span>{ipc.project.client || "Addis Ababa City Transport & Road Bureau"}</span>
                </div>
                <div>
                  <span className="font-bold">Supervising Consultant (አማካሪ መሃንዲስ):</span>{" "}
                  <span>{ipc.project.consultant || "CORE Consulting Engineers PLC"}</span>
                </div>
                <div className="col-span-full pt-1 border-t border-gray-300">
                  <span className="font-bold">Scope of Works (የተከናወነው ሥራ ዝርዝር):</span>{" "}
                  <span className="italic">{ipc.scopeOfWork}</span>
                </div>
              </div>
            </div>

            {/* 4. Financial Valuation & Side-by-Side Computation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
              {/* Left Column: Contract Sums & Cumulative Progress */}
              <div className="border-2 border-black text-[10px]">
                <div className="bg-gray-200 border-b-2 border-black font-black p-1.5 uppercase text-center tracking-wider">
                  1. Contract Sums &amp; Addendums (የውል ዋጋ ማጠቃለያ)
                </div>
                <table className="w-full border-collapse">
                  <tbody>
                    <tr className="border-b border-black">
                      <td className="p-1.5 font-bold">1.1 Main Subcontract Sum (የመጀመሪያ ውል ዋጋ):</td>
                      <td className="p-1.5 text-right font-mono font-bold">
                        {mainContract.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="p-1.5">1.2 Supplementary Contract (ተጨማሪ ውል):</td>
                      <td className="p-1.5 text-right font-mono">
                        {suppContract.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="p-1.5">1.3 Approved Variation Orders (የፀደቁ ለውጦች):</td>
                      <td className="p-1.5 text-right font-mono">
                        {variationOrders.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="border-b-2 border-black bg-gray-100">
                      <td className="p-1.5 font-black uppercase">Total Revised Contract Sum:</td>
                      <td className="p-1.5 text-right font-mono font-black">
                        {totalRevisedContract.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Multi-Tranche Retention Guarantee Policy Box */}
                <div className="p-2 border-t-2 border-black bg-purple-50/70 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-black text-purple-900">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
                      FIDIC 5% Retention Guarantee Breakdown:
                    </span>
                    <span className="font-mono">{retentionTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[9px] text-gray-700">
                    <div className="p-1.5 bg-white rounded border border-purple-200">
                      <div className="font-bold text-purple-800">Tranche 1 (2.5%):</div>
                      <div className="font-mono font-semibold">{retentionTranche1.toLocaleString(undefined, { maximumFractionDigits: 2 })} ETB</div>
                      <div className="text-[8px] text-gray-500">Released at Substantial Completion</div>
                    </div>
                    <div className="p-1.5 bg-white rounded border border-purple-200">
                      <div className="font-bold text-purple-800">Tranche 2 (2.5%):</div>
                      <div className="font-mono font-semibold">{retentionTranche2.toLocaleString(undefined, { maximumFractionDigits: 2 })} ETB</div>
                      <div className="text-[8px] text-gray-500">Released after 365d DLP Final Certificate</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Executed Valuation & Net Due Computation */}
              <div className="border-2 border-black text-[10px]">
                <div className="bg-gray-200 border-b-2 border-black font-black p-1.5 uppercase text-center tracking-wider">
                  2. Current Valuation &amp; Deductions (የአሁኑ ክፍያ ስሌት)
                </div>
                <table className="w-full border-collapse">
                  <tbody>
                    <tr className="border-b border-black">
                      <td className="p-1.5 font-bold">2.1 Value of Work Executed (ያለ ተጨማሪ እሴት ታክስ):</td>
                      <td className="p-1.5 text-right font-mono font-bold">
                        {executedAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="p-1.5">2.2 15% VAT Addition (የተጨማሪ እሴት ታክስ 15%):</td>
                      <td className="p-1.5 text-right font-mono text-blue-900 font-semibold">
                        +{vat15.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="border-b-2 border-black bg-gray-50">
                      <td className="p-1.5 font-black">Total Gross Value including 15% VAT:</td>
                      <td className="p-1.5 text-right font-mono font-black">
                        {grossWithVat.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="p-1.5 text-purple-800">
                        &bull; Less 5% FIDIC Retention Guarantee:
                      </td>
                      <td className="p-1.5 text-right font-mono text-purple-900 font-semibold">
                        -{retentionTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="p-1.5 text-indigo-800">
                        &bull; Less 2% Withholding Tax (MoREV Procl. 979/2016):
                      </td>
                      <td className="p-1.5 text-right font-mono text-indigo-900 font-semibold">
                        -{wht2.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    {advanceDeduction > 0 && (
                      <tr className="border-b border-black">
                        <td className="p-1.5">&bull; Less Advance Payment Recovery:</td>
                        <td className="p-1.5 text-right font-mono text-rose-700">
                          -{advanceDeduction.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    )}
                    {materialFuelDeduction > 0 && (
                      <tr className="border-b border-black">
                        <td className="p-1.5">&bull; Less Supplied Materials / Diesel Fuel:</td>
                        <td className="p-1.5 text-right font-mono text-rose-700">
                          -{materialFuelDeduction.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    )}
                    {previousPayments > 0 && (
                      <tr className="border-b border-black">
                        <td className="p-1.5">&bull; Less Cumulative Previous Payments Certified:</td>
                        <td className="p-1.5 text-right font-mono font-semibold">
                          -{previousPayments.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    )}
                    <tr className="border-b-2 border-black bg-rose-50/70">
                      <td className="p-1.5 font-bold uppercase">Total Deductions (ጠቅላላ ተቀናሽ):</td>
                      <td className="p-1.5 text-right font-mono font-bold text-rose-900">
                        -{totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/80 border-t-2 border-black">
                      <td className="p-2 font-black text-[11px] uppercase tracking-wide text-emerald-950 font-serif">
                        Net Amount Due to Subcontractor:
                      </td>
                      <td className="p-2 text-right font-mono font-black text-[13px] text-emerald-950">
                        {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. Written Amount in Words Block */}
            <div className="border-2 border-black p-3 bg-gray-50 mb-3 text-[11px] space-y-1">
              <div className="flex items-start gap-2">
                <span className="font-black uppercase tracking-wider text-black shrink-0">
                  Amount in Words:
                </span>
                <span className="font-serif italic font-bold text-gray-900">
                  {amountInWordsEn}
                </span>
              </div>
              <div className="flex items-start gap-2 pt-1 border-t border-gray-300">
                <span className="font-black uppercase tracking-wider text-black shrink-0">
                  በፊደል የተገለፀው ገንዘብ መጠን:
                </span>
                <span className="font-serif font-bold text-gray-900">
                  {amountInWordsAm}
                </span>
              </div>
            </div>

            {/* 6. Bank Account & Remittance Instruction */}
            <div className="border border-black p-2 mb-3 bg-blue-50/40 text-[10px] flex justify-between items-center">
              <div>
                <span className="font-bold">Direct Bank Remittance:</span> Commercial Bank of Ethiopia (CBE) / Awash Bank &bull; Account Payee:{" "}
                <span className="font-bold">{ipc.subContractor.name}</span>
              </div>
              <div className="font-mono text-gray-600">
                TIN: {ipc.subContractor.tinNumber || "0048192841"}
              </div>
            </div>

            {/* 7. Official 4-Party Sign-off Matrix & Digital Stamp */}
            <div className="border-2 border-black p-4 mb-2">
              <div className="text-[10px] font-black uppercase text-center tracking-widest text-gray-700 border-b border-black pb-1 mb-4">
                Official Certification, Review &amp; Statutory Authorization Matrix
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[10px] relative">
                {/* Signatory 1: Quantity Surveyor */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Prepared By (ያዘጋጀው):
                    </div>
                    <div className="text-[9px] text-gray-500">Site Quantity Surveyor</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {ipc.preparedBy?.name || "Kiros Gebremeskel"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{ipc.preparedBy?.date || gregDate}</span>
                  </div>
                </div>

                {/* Signatory 2: Project Manager / Resident Engineer */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Checked By (ያረጋገጠው):
                    </div>
                    <div className="text-[9px] text-gray-500">Project Resident Engineer</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {ipc.checkedBy?.name || "Eng. Gashaw Debela"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{ipc.checkedBy?.date || gregDate}</span>
                  </div>
                </div>

                {/* Signatory 3: Commercial & Contracts Director */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Verified By (የመረመረው):
                    </div>
                    <div className="text-[9px] text-gray-500">Commercial &amp; Contracts Dir.</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {ipc.verifiedBy?.name || "Samuel Amare"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{ipc.verifiedBy?.date || gregDate}</span>
                  </div>
                </div>

                {/* Signatory 4: General Manager */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50 relative">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Approved By (ያፀደቀው):
                    </div>
                    <div className="text-[9px] text-gray-500">General Manager / CEO</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {ipc.approvedBy?.name || "Selam H/Michael"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{ipc.approvedBy?.date || gregDate}</span>
                  </div>

                  {/* Circular Subcontract Seal Stamp */}
                  <div className="absolute -top-3 -right-3 w-20 h-20 rounded-full border-2 border-red-600/80 text-red-600 flex flex-col items-center justify-center p-1 pointer-events-none rotate-[-12deg] bg-white/40">
                    <span className="text-[6px] font-black uppercase tracking-tighter text-center leading-none">
                      TNT CONSTRUCTION
                    </span>
                    <span className="text-[8px] font-black my-0.5 border-y border-red-600/80 px-1 uppercase tracking-tight">
                      CERTIFIED
                    </span>
                    <span className="text-[6px] font-bold">SUBCONTRACT</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Notice */}
            <div className="text-[8px] text-gray-500 flex justify-between items-center pt-1 border-t border-gray-200">
              <span>
                Standard Form of Subcontract Agreement &bull; Ethiopian Ministry of Urban Development &amp; Construction (MoUDC)
              </span>
              <span>
                Retention: 5% FIDIC Clause 14.9 &bull; Withholding: 2% MoREV Procl. 979/2016
              </span>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
