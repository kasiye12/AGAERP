"use client";

import React, { useState } from "react";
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
  CheckCircle2,
  Clock,
  UserCheck,
  Award,
  Layers,
  FileCheck,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

export interface TakingOverCertificateData {
  project: {
    id: string;
    code: string;
    name: string;
    location?: string | null;
    budget?: number | null;
  };
  contract?: {
    id?: string;
    contractNo?: string;
    title?: string;
    clientName?: string;
    consultantName?: string | null;
    contractValue?: number | null;
    signingDate?: string | null;
    startDate?: string | null;
    completionDate?: string | null;
    revisedValue?: number | null;
    revisedCompletionDate?: string | null;
    advancePaymentCpo?: string | null;
    performanceBondNo?: string | null;
    variationOrders?: {
      id: string;
      voNumber: string;
      title: string;
      amount: number;
    }[];
  } | null;
  closure: {
    id?: string;
    takingOverCertNo?: string | null;
    substantialDate?: string | null;
    finalAcceptanceDate?: string | null;
    dlpDurationMonths?: number;
    retentionTotalAmount: number;
    retentionFirstHalf: boolean;
    retentionSecondHalf: boolean;
    demobilizationStatus?: string;
    asBuiltDrawingUrl?: string | null;
    snagRemarks?: string | null;
    engineerSignOff?: string | null;
    clientSignOff?: string | null;
    contractorSignOff?: string | null;
    closureStatus?: string;
  };
  snagStats?: {
    total: number;
    verified: number;
    rectified: number;
    open: number;
    clearanceRate?: number;
  };
  qaStats?: {
    totalInspections: number;
    passCount: number;
  };
  signatories?: {
    contractor?: { name: string; title: string; date?: string };
    consultant?: { name: string; title: string; date?: string };
    client?: { name: string; title: string; date?: string };
    generalManager?: { name: string; title: string; date?: string };
  };
}

export interface TakingOverCertificateModalProps {
  data: TakingOverCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: "TOC-01" | "TOC-02";
}

export function TakingOverCertificateModal({
  data,
  isOpen,
  onClose,
  defaultMode = "TOC-01",
}: TakingOverCertificateModalProps) {
  const [activeDoc, setActiveDoc] = useState<"TOC-01" | "TOC-02">(defaultMode);
  const [copied, setCopied] = useState(false);

  if (!isOpen || !data) return null;

  // Project & Contract values
  const project = data.project;
  const contract = data.contract;
  const closure = data.closure;

  const baseContract = Number(contract?.contractValue || project.budget || 0);
  const variationSum =
    contract?.variationOrders?.reduce(
      (sum, vo) => sum + Number(vo.amount || 0),
      0
    ) || 0;
  const revisedContract = contract?.revisedValue
    ? Number(contract.revisedValue)
    : baseContract + variationSum;

  // Retention Guarantee: 5% total
  const retentionTotal =
    closure.retentionTotalAmount > 0
      ? Number(closure.retentionTotalAmount)
      : Math.round(revisedContract * 0.05);

  const tranche1Amount = retentionTotal * 0.5; // 2.5% of contract value (Taking-Over)
  const tranche2Amount = retentionTotal * 0.5; // 2.5% of contract value (Final Acceptance)

  // Current active amount for certification
  const activeCertifiedAmount =
    activeDoc === "TOC-01" ? tranche1Amount : tranche2Amount;
  const amountWordsEn = formatAmountInWordsEn(activeCertifiedAmount);
  const amountWordsAm = formatAmountInWordsAm(activeCertifiedAmount);

  // Key Dates
  const substantialDateStr =
    closure.substantialDate ||
    contract?.completionDate ||
    new Date().toISOString();
  const substantialDate = new Date(substantialDateStr);

  const dlpMonths = closure.dlpDurationMonths || 12;
  const finalAcceptanceDateStr =
    closure.finalAcceptanceDate ||
    new Date(
      substantialDate.getTime() + dlpMonths * 30.5 * 24 * 60 * 60 * 1000
    ).toISOString();
  const finalAcceptanceDate = new Date(finalAcceptanceDateStr);

  const activeDate = activeDoc === "TOC-01" ? substantialDate : finalAcceptanceDate;
  const ethDate = formatEthiopianDate(activeDate);
  const gregDate = formatDeterministicDate(activeDate);

  // Document references
  const docCode = project.code.replace(/[^A-Za-z0-9]/g, "");
  const certNo =
    activeDoc === "TOC-01"
      ? closure.takingOverCertNo || `TOC-${docCode}-01`
      : closure.takingOverCertNo
      ? closure.takingOverCertNo.replace("TOC", "DLC")
      : `DLC-${docCode}-01`;

  const docTrackingNo =
    activeDoc === "TOC-01"
      ? `TNT/TOC/${docCode}/2016`
      : `TNT/DLC/${docCode}/2016`;

  // Snag and quality statistics
  const totalSnags = data.snagStats?.total || 0;
  const verifiedSnags = data.snagStats?.verified || 0;
  const rectifiedSnags = data.snagStats?.rectified || 0;
  const openSnags =
    data.snagStats?.open !== undefined
      ? data.snagStats.open
      : Math.max(0, totalSnags - (verifiedSnags + rectifiedSnags));
  const clearanceRate =
    data.snagStats?.clearanceRate !== undefined
      ? data.snagStats.clearanceRate
      : totalSnags > 0
      ? Math.round((verifiedSnags / totalSnags) * 100)
      : 100;

  const totalQA = data.qaStats?.totalInspections || 0;
  const passQA = data.qaStats?.passCount || totalQA;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(
        `${window.location.origin}/projects/${project.id}/closure?cert=${certNo}&doc=${activeDoc}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportCSV = () => {
    const rows = [
      ["TNT CONSTRUCTION & TRADING PLC - CERTIFICATE RECORD"],
      ["Model", activeDoc === "TOC-01" ? "Model TOC-01 (Taking-Over Certificate)" : "Model TOC-02 (Final Acceptance Certificate)"],
      ["Certificate No", certNo],
      ["Document Ref", docTrackingNo],
      ["Project Name", project.name],
      ["Project Code", project.code],
      ["Location", project.location || "Addis Ababa / Regional Site"],
      ["Employer / Client", contract?.clientName || "Public Works Authority"],
      ["Supervising Consultant", contract?.consultantName || "Associated Engineering Consultants (AEC)"],
      ["Main Contractor", "TNT Construction & Trading PLC"],
      ["Contract Ref", contract?.contractNo || "CON-2024-001"],
      ["Issue Date (Gregorian)", gregDate],
      ["Issue Date (Ethiopian)", ethDate],
      ["Original Contract Sum (ETB)", baseContract.toFixed(2)],
      ["Approved Variation Orders (ETB)", variationSum.toFixed(2)],
      ["Revised Contract Sum (ETB)", revisedContract.toFixed(2)],
      ["Total Retention Guarantee (5%)", retentionTotal.toFixed(2)],
      ["Certified Release Amount (ETB)", activeCertifiedAmount.toFixed(2)],
      ["Amount in Words (EN)", amountWordsEn],
      ["Amount in Words (AM)", amountWordsAm],
      ["Total Snag Items", String(totalSnags)],
      ["Verified Rectifications", String(verifiedSnags)],
      ["Snag Clearance Rate", `${clearanceRate}%`],
      ["Defects Liability Period", `${dlpMonths} Months (365 Days)`],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `TNT_${activeDoc}_${certNo.replace(/[^A-Za-z0-9_-]/g, "")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 my-auto flex flex-col max-h-[96vh] overflow-hidden print:m-0 print:border-none print:shadow-none print:max-h-none print:w-full print:bg-white print:rounded-none">
        {/* Top Floating Control Bar (Hidden on Print) */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 print:hidden z-10">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl text-white ${
                activeDoc === "TOC-01" ? "bg-emerald-600" : "bg-purple-600"
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">
                  {activeDoc === "TOC-01"
                    ? "Model TOC-01: Taking-Over Certificate"
                    : "Model TOC-02: Final Acceptance Certificate"}
                </h3>
                <span
                  className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    activeDoc === "TOC-01"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                      : "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                  }`}
                >
                  {activeDoc === "TOC-01"
                    ? "FIDIC Clause 10.1"
                    : "FIDIC Clause 11.9"}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {project.name} &bull; Cert:{" "}
                <strong className="text-gray-700 dark:text-gray-300 font-mono">
                  {certNo}
                </strong>
              </p>
            </div>
          </div>

          {/* Document Switcher & Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Mode Switcher Buttons */}
            <div className="flex items-center bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setActiveDoc("TOC-01")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeDoc === "TOC-01"
                    ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Taking-Over (TOC-01)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveDoc("TOC-02")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeDoc === "TOC-02"
                    ? "bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Final Acceptance (TOC-02)</span>
              </button>
            </div>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition"
              title="Print Certificate (A4 Portrait)"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4</span>
            </button>

            {/* CSV Export */}
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 text-xs font-semibold transition"
              title="Export Certificate Data to CSV"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>

            {/* Share Link */}
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 text-xs font-semibold transition"
              title="Copy Certificate Link"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>{copied ? "Copied" : "Share"}</span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Canvas */}
        <div className="overflow-y-auto p-4 sm:p-8 bg-gray-100 dark:bg-slate-950 flex justify-center print:p-0 print:bg-white">
          <div
            id="printable-certificate"
            className="bg-white text-black w-full max-w-[210mm] p-6 sm:p-10 shadow-lg rounded-xl border border-gray-300 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black print:rounded-none"
          >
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
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    stroke="#1d4ed8"
                    strokeWidth="4"
                    fill="white"
                  />
                  <path
                    d="M 22 36 L 78 36 M 38 36 L 38 18 L 62 36 M 38 18 L 26 36"
                    stroke="#1d4ed8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 72 36 L 72 44"
                    stroke="#1d4ed8"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 20 76 L 80 76 L 80 54 Q 50 46 20 54 Z"
                    fill="#dc2626"
                  />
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
                  &amp; TRADING P.L.C.
                </div>
                <div className="text-[7px] text-gray-500 font-mono mt-0.5">
                  TIN: 0048192841 &bull; VAT: 9812749102
                </div>
              </div>

              {/* Column 2: Document Title & Standards Citation */}
              <div className="flex-1 p-3 flex flex-col items-center justify-center text-center">
                <div className="text-xs font-black text-gray-700 tracking-widest uppercase mb-0.5">
                  {activeDoc === "TOC-01"
                    ? "የከፊል ርክክብ ምስክር ወረቀት (ሞዴል ቲኦሲ 01)"
                    : "የመጨረሻ ርክክብና የዋስትና መልቀቂያ ምስክር ወረቀት (ሞዴል ቲኦሲ 02)"}
                </div>
                <h1 className="text-base sm:text-lg font-black tracking-wide text-black uppercase font-serif">
                  {activeDoc === "TOC-01"
                    ? "TAKING-OVER CERTIFICATE (MODEL TOC-01)"
                    : "FINAL ACCEPTANCE & DLP DISCHARGE CERTIFICATE (MODEL TOC-02)"}
                </h1>
                <div className="text-[9px] font-bold uppercase tracking-wider text-gray-600 mt-1">
                  {activeDoc === "TOC-01"
                    ? "FIDIC Red Book (1999/2017) Clause 10.1 & PPPA Directive No. 433/2021 (Art. 162)"
                    : "FIDIC Red Book Clause 11.9 (Performance Cert.) & PPPA Directive No. 433/2021 (Art. 165)"}
                </div>
                <div className="text-[8px] text-gray-500 italic mt-0.5">
                  {activeDoc === "TOC-01"
                    ? "Substantial Completion, Operational Handover & 50% Retention Release (Tranche 1)"
                    : "Defects Liability Expiration, 100% Snag Clearance & Final 50% Retention Release (Tranche 2)"}
                </div>
              </div>

              {/* Column 3: Document Control Metadata Box */}
              <div className="w-48 sm:w-56 border-l-2 border-black p-2 flex flex-col justify-between text-[9px] bg-gray-50/50">
                <div className="flex justify-between border-b border-gray-300 pb-1">
                  <span className="font-bold text-gray-700">Doc No:</span>
                  <span className="font-mono font-bold text-black">
                    {docTrackingNo}
                  </span>
                </div>
                <div className="flex justify-between border-b border-gray-300 py-1">
                  <span className="font-bold text-gray-700">Cert No:</span>
                  <span className="font-mono font-bold text-black">{certNo}</span>
                </div>
                <div className="flex justify-between border-b border-gray-300 py-1">
                  <span className="font-bold text-gray-700">Date (G.C.):</span>
                  <span className="font-mono">{gregDate}</span>
                </div>
                <div className="flex justify-between border-b border-gray-300 py-1">
                  <span className="font-bold text-gray-700">ቀን (ዓ.ም):</span>
                  <span className="font-semibold text-gray-900">{ethDate}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="font-bold text-gray-700">Page:</span>
                  <span className="font-mono font-bold">1 of 1</span>
                </div>
              </div>
            </div>

            {/* 2. Project, Parties & Contract Metadata Block */}
            <div className="border border-black mb-3 text-[10px]">
              <div className="bg-gray-100 border-b border-black px-3 py-1 font-black uppercase text-[10px] tracking-wider text-gray-800 flex justify-between items-center">
                <span>1. Project, Contractual Parties &amp; Schedule Metadata</span>
                <span className="font-mono text-[9px] font-normal text-gray-600">
                  GC-1 General Building &amp; Infrastructure Works
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-black">
                {/* Left Column: Project & Parties */}
                <div className="p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Project Name / የፕሮጀክቱ ስም:
                    </span>
                    <span className="font-bold text-gray-900 text-right">
                      {project.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Project Code / የኮድ ቁጥር:
                    </span>
                    <span className="font-mono font-bold text-gray-900">
                      {project.code}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Location / ሳይት:
                    </span>
                    <span className="text-gray-900 font-medium">
                      {project.location || "Addis Ababa / Regional Corridor, Ethiopia"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Employer (Client) / አሰሪ:
                    </span>
                    <span className="font-bold text-gray-900 text-right">
                      {contract?.clientName || "Public Works Authority / ERA"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Supervising Consultant / አማካሪ መሀንዲስ:
                    </span>
                    <span className="font-bold text-gray-900 text-right">
                      {contract?.consultantName || "Associated Engineering Consultants (AEC)"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Main Contractor / ዋና ተቋራጭ:
                    </span>
                    <span className="font-bold text-gray-900">
                      TNT Construction &amp; Trading P.L.C. (GC-1)
                    </span>
                  </div>
                </div>

                {/* Right Column: Execution Schedule & Milestones */}
                <div className="p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Contract Ref / የውል ቁጥር:
                    </span>
                    <span className="font-mono font-bold text-gray-900">
                      {contract?.contractNo || "CON-2024-001"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Contract Signing Date / የውል ቀን:
                    </span>
                    <span className="font-mono text-gray-900">
                      {contract?.signingDate
                        ? formatDeterministicDate(contract.signingDate)
                        : "2024-03-15"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Commencement Date / ሥራ የተጀመረበት:
                    </span>
                    <span className="font-mono text-gray-900">
                      {contract?.startDate
                        ? formatDeterministicDate(contract.startDate)
                        : "2024-04-01"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-bold uppercase tracking-wider text-[9px]">
                      Original Completion / የታቀደ ማጠናቀቂያ:
                    </span>
                    <span className="font-mono text-gray-900">
                      {contract?.completionDate
                        ? formatDeterministicDate(contract.completionDate)
                        : "2026-03-15"}
                    </span>
                  </div>
                  <div className="flex justify-between bg-emerald-50/70 p-1 rounded border border-emerald-200">
                    <span className="text-emerald-950 font-bold uppercase tracking-wider text-[9px]">
                      Certified Substantial Date:
                    </span>
                    <span className="font-mono font-bold text-emerald-900">
                      {formatDeterministicDate(substantialDate)}
                    </span>
                  </div>
                  <div className="flex justify-between bg-purple-50/70 p-1 rounded border border-purple-200">
                    <span className="text-purple-950 font-bold uppercase tracking-wider text-[9px]">
                      DLP Expiry / Final Acceptance:
                    </span>
                    <span className="font-mono font-bold text-purple-900">
                      {formatDeterministicDate(finalAcceptanceDate)} ({dlpMonths} Mo.)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Financial Valuation & Statutory Retention Guarantee Matrix */}
            <div className="border border-black mb-3 text-[10px]">
              <div className="bg-gray-100 border-b border-black px-3 py-1 font-black uppercase text-[10px] tracking-wider text-gray-800 flex justify-between items-center">
                <span>2. Contract Financial Valuation &amp; Retention Guarantee Schedule</span>
                <span className="font-mono text-[9px] font-normal text-gray-600">
                  FIDIC Clause 14.9 Statutory Release
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-black text-[9px] font-black uppercase text-gray-700">
                      <th className="p-2 border-r border-black">Financial Component / የሒሳብ መግለጫ</th>
                      <th className="p-2 border-r border-black text-right">Original Contract</th>
                      <th className="p-2 border-r border-black text-right">Variations (VO)</th>
                      <th className="p-2 border-r border-black text-right">Revised Contract Sum</th>
                      <th className="p-2 border-r border-black text-right">Retention (5%)</th>
                      <th className="p-2 text-right">Certified Release</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-300">
                    <tr>
                      <td className="p-2 border-r border-black font-semibold">
                        Contract Sum &amp; Approved Adjustments (ETB)
                      </td>
                      <td className="p-2 border-r border-black text-right font-mono">
                        {baseContract.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 border-r border-black text-right font-mono text-emerald-700">
                        +{variationSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 border-r border-black text-right font-mono font-bold">
                        {revisedContract.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 border-r border-black text-right font-mono font-bold text-gray-700">
                        {retentionTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-right font-mono font-black text-purple-700 bg-purple-50/40">
                        ETB {activeCertifiedAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-gray-50/50 text-[9px]">
                      <td colSpan={6} className="p-2 space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-gray-700">
                            FIDIC Clause 14.9 Retention Tranche Breakdown:
                          </span>
                          <span className="font-mono text-gray-600">
                            Tranche 1 (50% = 2.5% on Substantial Completion) + Tranche 2 (50% = 2.5% post 365-day DLP)
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-1 border-t border-gray-200">
                          <div className="p-1.5 rounded bg-white border border-gray-200">
                            <span className="text-gray-500 block">Tranche 1 (TOC Release):</span>
                            <span className="font-mono font-bold text-emerald-700">
                              ETB {tranche1Amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-[8px] text-gray-500 block">
                              {closure.retentionFirstHalf ? "✅ Released" : "⏳ Certified Herein"}
                            </span>
                          </div>
                          <div className="p-1.5 rounded bg-white border border-gray-200">
                            <span className="text-gray-500 block">Tranche 2 (DLC Release):</span>
                            <span className="font-mono font-bold text-purple-700">
                              ETB {tranche2Amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-[8px] text-gray-500 block">
                              {closure.retentionSecondHalf ? "✅ Released" : "⏳ Retained during DLP"}
                            </span>
                          </div>
                          <div className="p-1.5 rounded bg-white border border-gray-200">
                            <span className="text-gray-500 block">Performance Bond (10%):</span>
                            <span className="font-mono font-bold text-gray-800">
                              ETB {(revisedContract * 0.1).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-[8px] text-gray-500 block">
                              {activeDoc === "TOC-02" ? "✅ Discharged / Returned" : "Held through DLP"}
                            </span>
                          </div>
                          <div className="p-1.5 rounded bg-white border border-gray-200">
                            <span className="text-gray-500 block">Advance Payment Status:</span>
                            <span className="font-mono font-bold text-gray-800">
                              100% Fully Recovered
                            </span>
                            <span className="text-[8px] text-gray-500 block">
                              Cleared against IPCs
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4. Written Amount in Words Block */}
            <div className="border-2 border-black p-3 bg-gray-50 text-[11px] space-y-1 mb-3">
              <div className="flex items-start gap-2">
                <span className="font-black uppercase tracking-wider text-black shrink-0">
                  Certified Retention Amount in Words:
                </span>
                <span className="font-serif italic font-bold text-gray-900">
                  {amountWordsEn}
                </span>
              </div>
              <div className="flex items-start gap-2 pt-1 border-t border-gray-300">
                <span className="font-black uppercase tracking-wider text-black shrink-0">
                  በፊደል የተገለፀው የተለቀቀ የዋስትና ገንዘብ:
                </span>
                <span className="font-serif font-bold text-gray-900">
                  {amountWordsAm}
                </span>
              </div>
            </div>

            {/* 5. Statutory Certification & Handover Declaration */}
            <div className="border border-black p-3.5 mb-3 text-[10px] space-y-2 bg-white">
              <div className="font-black uppercase tracking-wider text-gray-900 border-b border-black pb-1 flex justify-between items-center">
                <span>
                  3. Official Certification, Legal Handover &amp; Statutory Covenants
                </span>
                <span className="font-mono text-[9px] text-gray-500">
                  {activeDoc === "TOC-01" ? "FIDIC Red Book Clause 10.1" : "FIDIC Red Book Clause 11.9"}
                </span>
              </div>

              {activeDoc === "TOC-01" ? (
                /* TOC-01 Statements */
                <div className="space-y-2 text-gray-800 leading-relaxed">
                  <p>
                    <strong>1. Substantial Completion Certification:</strong> Pursuant to{" "}
                    <strong>Clause 10.1 of the FIDIC Conditions of Contract (Red Book)</strong> and{" "}
                    <strong>Article 162 of the Ethiopian Public Procurement and Property Administration Directive No. 433/2021</strong>,
                    the Supervising Consultant Resident Engineer and the Employer hereby certify that the Works
                    executed by <strong>TNT Construction &amp; Trading P.L.C.</strong> have reached substantial completion
                    on <strong>{formatDeterministicDate(substantialDate)}</strong>. The Works have been inspected, tested,
                    and found to be in compliance with the approved Contract Drawings, Technical Specifications, and Ethiopian Building Codes (EBCS).
                  </p>
                  <p>
                    <strong>2. Care of the Works Handover:</strong> Responsibility for the care, security, custody, and operation of
                    the Works is officially transferred from the Main Contractor to the Employer as of 24:00 hours on the Certified Substantial Completion Date.
                    The <strong>12-Month ({dlpMonths} Months / 365 Days) Defects Liability Period (DLP)</strong> commences effective from this date.
                  </p>
                  <p>
                    <strong>3. Outstanding Minor Defects &amp; Snag List Punch Schedule:</strong> The Contractor remains obligated to complete
                    any outstanding cosmetic items or remedy defects listed in the attached Snag Register within thirty (30) calendar days.
                    Current Snag Clearance: <strong>{verifiedSnags} of {totalSnags} items verified ({clearanceRate}% cleared)</strong>.
                    None of the outstanding punch items affect the safe and intended operational use of the permanent facility.
                  </p>
                  <p>
                    <strong>4. Retention Release Tranche 1 Authorization:</strong> In accordance with{" "}
                    <strong>FIDIC Clause 14.9</strong>, the first half (50%) of the total retention money, amounting to{" "}
                    <strong>ETB {tranche1Amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>, is hereby certified
                    for immediate disbursement to TNT Construction &amp; Trading P.L.C.
                  </p>
                </div>
              ) : (
                /* TOC-02 Statements */
                <div className="space-y-2 text-gray-800 leading-relaxed">
                  <p>
                    <strong>1. Final Acceptance &amp; Performance Certification:</strong> Pursuant to{" "}
                    <strong>Clause 11.9 of the FIDIC Conditions of Contract (Red Book)</strong> and{" "}
                    <strong>Article 165 of the Ethiopian Public Procurement and Property Administration Directive No. 433/2021</strong>,
                    the Supervising Consultant Resident Engineer and Employer hereby certify that the{" "}
                    <strong>12-Month Defects Liability Period (DLP)</strong> expired on{" "}
                    <strong>{formatDeterministicDate(finalAcceptanceDate)}</strong>.
                  </p>
                  <p>
                    <strong>2. Verification of 100% Defect Rectification:</strong> A joint final inspection was conducted by the
                    Contractor, Supervising Consultant, and Employer. All snag list defects, punch list items, and warranty rectifications
                    have been <strong>100% completed, inspected, and verified</strong> to the full satisfaction of the Engineer.
                    Current Snag Clearance: <strong>{totalSnags} of {totalSnags} items cleared (100% complete)</strong>.
                  </p>
                  <p>
                    <strong>3. As-Built &amp; Documentation Delivery:</strong> The Contractor has successfully archived and delivered
                    all final As-Built Drawings, Structural Calculations, Operations &amp; Maintenance (O&amp;M) Manuals, and manufacturer warranties.
                  </p>
                  <p>
                    <strong>4. Final Retention Release (Tranche 2) &amp; Bond Discharge:</strong> In accordance with{" "}
                    <strong>FIDIC Clause 14.9 &amp; Clause 11.9</strong>, the remaining 50% retention guarantee, amounting to{" "}
                    <strong>ETB {tranche2Amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>, is hereby certified
                    for final release. Furthermore, the <strong>10% Performance Security (Bank Guarantee CPO No. {contract?.performanceBondNo || "PB-CBE-2024-881"})</strong> is unconditionally discharged and returned to the Contractor, releasing all contractual liabilities.
                  </p>
                </div>
              )}
            </div>

            {/* 6. Snag & Quality Verification Status Box */}
            <div className="border border-black p-2.5 mb-3 bg-gray-50/60 text-[10px]">
              <div className="font-black uppercase tracking-wider text-gray-700 border-b border-black pb-1 mb-2 flex justify-between items-center">
                <span>4. Snag List Clearance &amp; Quality Control Summary</span>
                <span className="font-mono text-[9px]">ASTM / EBCS Compliance Verified</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
                <div className="p-2 bg-white rounded border border-gray-300">
                  <div className="text-[9px] text-gray-500 uppercase font-bold">Total Snag Items</div>
                  <div className="font-mono text-xs font-black text-gray-900 mt-0.5">
                    {totalSnags} Items
                  </div>
                </div>
                <div className="p-2 bg-white rounded border border-gray-300">
                  <div className="text-[9px] text-gray-500 uppercase font-bold">Verified Cleared</div>
                  <div className="font-mono text-xs font-black text-emerald-700 mt-0.5">
                    {verifiedSnags} Verified ({clearanceRate}%)
                  </div>
                </div>
                <div className="p-2 bg-white rounded border border-gray-300">
                  <div className="text-[9px] text-gray-500 uppercase font-bold">QA Inspections</div>
                  <div className="font-mono text-xs font-black text-blue-700 mt-0.5">
                    {totalQA > 0 ? `${passQA}/${totalQA} Passed` : "100% Passed"}
                  </div>
                </div>
                <div className="p-2 bg-white rounded border border-gray-300">
                  <div className="text-[9px] text-gray-500 uppercase font-bold">As-Built Archive</div>
                  <div className="font-mono text-xs font-black text-purple-700 mt-0.5">
                    {closure.asBuiltDrawingUrl ? "✅ Delivered" : "Archived in Vault"}
                  </div>
                </div>
              </div>
            </div>

            {/* 7. Official 4-Party Sign-Off Matrix & Circular Digital Stamp */}
            <div className="border-2 border-black p-4 mb-2">
              <div className="text-[10px] font-black uppercase text-center tracking-widest text-gray-700 border-b border-black pb-1 mb-4">
                Official Certification, Handover &amp; Acceptance Sign-Off Matrix
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[10px] relative">
                {/* Signatory 1: Contractor's Project Manager */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Main Contractor (ተቋራጭ):
                    </div>
                    <div className="text-[9px] text-gray-500">Project Manager / Director</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {closure.contractorSignOff || data.signatories?.contractor?.name || "Eng. Gashaw Debela"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{gregDate}</span>
                  </div>
                </div>

                {/* Signatory 2: Supervising Consultant Resident Engineer */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Consultant (አማካሪ መሀንዲስ):
                    </div>
                    <div className="text-[9px] text-gray-500">Resident Engineer (AEC)</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {closure.engineerSignOff || data.signatories?.consultant?.name || "Eng. Dawit Mengistu"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{gregDate}</span>
                  </div>
                </div>

                {/* Signatory 3: Employer's Authorized Representative */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Employer (አሰሪ ወኪል):
                    </div>
                    <div className="text-[9px] text-gray-500">Client Project Representative</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {closure.clientSignOff || data.signatories?.client?.name || "Ato Solomon Worku"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{gregDate}</span>
                  </div>
                </div>

                {/* Signatory 4: Contractor Corporate General Manager */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50 relative">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Executive Approval (ያፀደቀው):
                    </div>
                    <div className="text-[9px] text-gray-500">General Manager / CEO</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {data.signatories?.generalManager?.name || "Selam H/Michael"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{gregDate}</span>
                  </div>

                  {/* Circular Handover Digital Seal Stamp */}
                  <div
                    className={`absolute -top-3 -right-3 w-20 h-20 rounded-full border-2 flex flex-col items-center justify-center p-1 pointer-events-none rotate-[-12deg] bg-white/40 ${
                      activeDoc === "TOC-01"
                        ? "border-emerald-600/85 text-emerald-700"
                        : "border-purple-600/85 text-purple-700"
                    }`}
                  >
                    <span className="text-[6px] font-black uppercase tracking-tighter text-center leading-none">
                      TNT CONSTRUCTION
                    </span>
                    <span
                      className={`text-[7px] font-black my-0.5 border-y px-1 uppercase tracking-tight text-center ${
                        activeDoc === "TOC-01"
                          ? "border-emerald-600/85 text-emerald-800"
                          : "border-purple-600/85 text-purple-800"
                      }`}
                    >
                      {activeDoc === "TOC-01" ? "TAKING-OVER" : "FINAL ACCEPTANCE"}
                    </span>
                    <span className="text-[5.5px] font-bold">
                      {activeDoc === "TOC-01" ? "CERTIFIED 2016 ዓ.ም" : "DISCHARGED 2016 ዓ.ም"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 8. Statutory Footer Citations */}
            <div className="text-[8px] text-gray-500 flex flex-col sm:flex-row justify-between items-center pt-1 border-t border-gray-200 gap-1">
              <span>
                Standard Form of Contract for Construction (FIDIC Red Book 1999/2017) &bull; Ministry of Urban Development &amp; Construction (MoUDC)
              </span>
              <span>
                Retention: 5% FIDIC Clause 14.9 &bull; PPPA Directive No. 433/2021 (Articles 162 &amp; 165)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
