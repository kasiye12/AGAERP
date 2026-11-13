"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Share2,
  Check,
  Compass,
  MapPin,
  Calendar,
  ShieldCheck,
  User,
  Scale,
  DollarSign,
  FileText,
  Clock,
  Car,
  Hotel,
  Award,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { CompanyLogo } from "./CompanyLogo";
import { useCompanySettings } from "./useCompanySettings";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";
import { DocumentSecuritySeal } from "./DocumentSecuritySeal";

export interface PerDiemVoucherData {
  id: string;
  claimNumber: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  basicSalary: number;
  location?: string | null;
  projectName?: string | null;
  month: number;
  year: number;
  destination: string;
  purpose: string;
  distanceKm: number;
  departureDate: string;
  returnDate: string;
  totalDays: number;
  dailyRate: number;
  grossAmount: number;
  accommodationProvided: boolean;
  controlMode: string;
  nonTaxableAmount: number;
  taxableExcessAmount: number;
  isTaxExempt: boolean;
  complianceNote?: string | null;
  settlementMethod: string;
  status: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  syncedToPayroll: boolean;
  dateGenerated?: string;
  remarks?: string | null;
}

interface PerDiemVoucherModalProps {
  data: PerDiemVoucherData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function PerDiemVoucherModal({
  data,
  isOpen,
  onClose,
}: PerDiemVoucherModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const dateGen = data.dateGenerated || data.approvedAt || new Date().toISOString();
  const isQualifying = data.distanceKm > 25;

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `MODEL PD-01 Per Diem Voucher: ${data.claimNumber} - ${data.employeeName} (${data.employeeCode}) - Destination: ${data.destination} - Amount: ${data.grossAmount.toLocaleString()} ETB (Non-Taxable: ${data.nonTaxableAmount.toLocaleString()} ETB)`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const englishWords = formatAmountInWordsEn(data.grossAmount);
  const amharicWords = formatAmountInWordsAm(data.grossAmount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto printable-modal print-isolate-target print:p-0 print:static print:bg-white print:z-auto">
      <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden animate-in fade-in zoom-in-95 duration-150 print:max-h-none print:border-none print:shadow-none print:w-full print:max-w-none">
        
        {/* Action Bar (Hidden in print) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white print:hidden border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-emerald-600/30 rounded-lg text-emerald-400">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-wide">
                MODEL PD-01 • Field Mission Travel &amp; Per Diem Voucher
              </h2>
              <p className="text-[11px] text-slate-400">
                Proc. No. 979/2016 Art. 12 &amp; Reg. No. 410/2017 Art. 8 (Non-Taxable Allowance)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy Ref"}
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="overflow-y-auto p-6 sm:p-8 bg-white print:p-0 print:overflow-visible text-slate-900 font-sans">
          <div className="space-y-6 max-w-3xl mx-auto border border-slate-300 p-6 sm:p-8 rounded-xl shadow-xs print:border-none print:shadow-none print:p-0">

            {/* 3-COLUMN BOUNDED HEADER */}
            <div className="grid grid-cols-12 gap-3 items-center border-b-2 border-slate-900 pb-5">
              {/* Left Column: Corporate Logo & Info */}
              <div className="col-span-4 space-y-1">
                <div className="flex items-center gap-2">
                  <CompanyLogo size={36} className="shadow-xs" />
                  <div>
                    <h3 className="text-xs font-black tracking-tight text-slate-900 leading-tight">
                      {settings.companyNameEn}
                    </h3>
                    <p className="text-[10px] font-semibold text-slate-600 font-serif">
                      {settings.companyNameAm}
                    </p>
                  </div>
                </div>
                <div className="text-[9px] text-slate-500 leading-tight pt-1">
                  <p>TIN: {settings.tinNumber} | VAT: {settings.vatNumber}</p>
                  <p>{settings.address} | Site Operations</p>
                </div>
              </div>

              {/* Center Column: Bilingual Document Title */}
              <div className="col-span-5 text-center space-y-1 border-x border-slate-200 px-2">
                <span className="inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-900 rounded border border-emerald-200">
                  MODEL PD-01 • ሞዴል ፒዲ 01
                </span>
                <h1 className="text-xs sm:text-sm font-black text-slate-900 leading-tight uppercase">
                  Field Mission &amp; Per Diem Voucher
                </h1>
                <p className="text-[11px] font-bold text-slate-700 font-serif leading-tight">
                  የመስክ የሥራ ጉዞ እና የውሎ አበል ማረጋገጫ ሰነድ
                </p>
                <p className="text-[9px] font-semibold text-emerald-800">
                  Income Tax Proclamation No. 979/2016 Art. 12 &amp; Reg. 410/2017 Art. 8
                </p>
              </div>

              {/* Right Column: Bounded Document Control Box */}
              <div className="col-span-3 text-right space-y-1 text-[10px]">
                <div className="bg-slate-50 border border-slate-300 rounded p-1.5 space-y-0.5 font-mono">
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Voucher No:</span>
                    <span className="font-bold text-slate-900">{data.claimNumber}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Period:</span>
                    <span className="font-bold text-emerald-900">Month {data.month}/{data.year}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Date (G.C.):</span>
                    <span className="font-semibold text-slate-800">{formatDeterministicDate(dateGen)}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500 font-serif">ቀን (ዓ.ም):</span>
                    <span className="font-bold text-emerald-800">{formatEthiopianDate(dateGen, "short")}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1: APPOINTEE TRAVELER & SITE ASSIGNMENT */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-700" />
                  1. Appointee Traveler &amp; Assignment (የተጓዡ ሠራተኛ እና የመስክ ጣቢያ መረጃ)
                </h4>
                <span className="text-[10px] font-semibold text-slate-500 font-mono">
                  Month {data.month}/{data.year}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Appointee Full Name</span>
                  <span className="font-bold text-slate-900">{data.employeeName}</span>
                  {data.employeeNameAmharic && (
                    <span className="text-[10px] text-slate-600 block font-serif">{data.employeeNameAmharic}</span>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Badge / Payroll ID</span>
                  <span className="font-bold text-emerald-800 font-mono">{data.employeeCode}</span>
                  <span className="text-[10px] text-slate-500 block">{data.position}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Department &amp; Base Station</span>
                  <span className="font-semibold text-slate-800">{data.department}</span>
                  <span className="text-[10px] text-slate-600 block truncate">{data.location || "Addis Ababa Central Compound"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Basic Salary (ETB)</span>
                  <span className="font-bold text-slate-900 font-mono">{data.basicSalary.toLocaleString()} ETB</span>
                  <span className="text-[10px] text-emerald-700 block font-medium">
                    {(data.basicSalary / 208).toFixed(2)} ETB/Hr (208 Hr Divisor)
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 2: FIELD MISSION ITINERARY & DISTANCE AUDIT */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                  2. Mission Itinerary &amp; Distance Verification (የጉዞ መረጃ እና የርቀት ማረጋገጫ)
                </h4>
                <span className="text-[10px] font-semibold text-slate-500">
                  Statutory 25 km Exemption Threshold
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                <div className="sm:col-span-2 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-slate-500">Destination:</span>
                    <span className="font-bold text-slate-900">{data.destination}</span>
                    {data.projectName && (
                      <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                        {data.projectName}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-slate-500 block">Official Mission Duty Purpose:</span>
                    <p className="text-[11px] text-slate-800 leading-snug italic bg-white p-1.5 rounded border border-slate-200">
                      &quot;{data.purpose}&quot;
                    </p>
                  </div>
                </div>

                <div className="space-y-1 sm:border-l sm:border-slate-200 sm:pl-3">
                  <div className="text-[10px]">
                    <span className="text-slate-500 block">Travel Schedule:</span>
                    <span className="font-semibold text-slate-800">
                      {data.departureDate.slice(0, 10)} → {data.returnDate.slice(0, 10)}
                    </span>
                    <span className="text-slate-500 block text-[9px]">
                      ({data.totalDays} Total Calendar Days)
                    </span>
                  </div>

                  <div className="pt-1">
                    <span className="text-[10px] font-medium text-slate-500 block">Travel Distance:</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-bold text-slate-900 font-mono text-sm">
                        {data.distanceKm} km
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                          isQualifying
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : "bg-amber-50 text-amber-800 border-amber-300"
                        }`}
                      >
                        {isQualifying ? ">25km Qualifying Field" : "<=25km In-City"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Statutory Threshold Compliance Banner */}
              <div
                className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                  isQualifying
                    ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                    : "bg-amber-50/70 border-amber-300 text-amber-950"
                }`}
              >
                <div className="flex items-center gap-2">
                  {isQualifying ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  )}
                  <div>
                    <span className="font-bold">
                      {isQualifying
                        ? "Ethiopian Statutory Non-Taxable Exemption Confirmed (የግብር ነፃ ማረጋገጫ)"
                        : "Local In-City Travel Allowance (ተጨማሪ የከተማ ውስጥ አበል - የግብር ተገዢ)"}
                    </span>
                    <p className="text-[10px] opacity-90">
                      {isQualifying
                        ? "Travel distance exceeds 25 km from duty station. 100% exempt from Schedule 'A' Income Tax and 7% POEPA Pension."
                        : "Travel distance is within 25 km radius. Subject to Schedule 'A' Employment Income Tax."}
                    </p>
                  </div>
                </div>
                <div className="text-right text-[10px] font-medium shrink-0 pl-2">
                  <span>Lodging Provided: </span>
                  <span className="font-bold uppercase">{data.accommodationProvided ? "Yes (Hotel/Camp)" : "No (Full Subsistence)"}</span>
                </div>
              </div>
            </div>

            {/* SECTION 3: STATUTORY PER DIEM SUBSISTENCE COMPUTATION */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-emerald-700" />
                  3. Statutory Per Diem Subsistence Computation (የውሎ አበል ስሌት እና የግብር ነፃ ማረጋገጫ)
                </h4>
                <span className="text-[10px] font-mono text-slate-500 font-semibold">
                  Mode: {data.controlMode.replace(/_/g, " ")}
                </span>
              </div>

              <table className="w-full text-xs border border-slate-300 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 text-[10px]">
                  <tr>
                    <th className="py-2 px-3 text-left">Description (የአበል ዝርዝር)</th>
                    <th className="py-2 px-2 text-center">Days</th>
                    <th className="py-2 px-2 text-right">Daily Rate</th>
                    <th className="py-2 px-3 text-right">Gross Claimed</th>
                    <th className="py-2 px-3 text-right text-emerald-700">Non-Taxable Exempt</th>
                    <th className="py-2 px-3 text-right text-amber-700">Taxable Excess</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white font-mono">
                  <tr>
                    <td className="py-2 px-3 font-sans">
                      <div className="font-bold text-slate-900">Field Mission Subsistence Per Diem</div>
                      <div className="text-[10px] text-slate-500">
                        {data.destination} • {data.distanceKm} km official road travel
                      </div>
                    </td>
                    <td className="py-2 px-2 text-center font-bold">{data.totalDays}</td>
                    <td className="py-2 px-2 text-right">{data.dailyRate.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="py-2 px-3 text-right font-bold text-slate-900">
                      {data.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-emerald-700">
                      {data.nonTaxableAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-amber-700">
                      {data.taxableExcessAmount > 0
                        ? data.taxableExcessAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })
                        : "0.00"}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/80 font-bold text-[11px] border-t-2 border-slate-300">
                    <td colSpan={3} className="py-2 px-3 text-right font-sans uppercase">
                      Total Subsistence Payable (ጠቅላላ ክፍያ):
                    </td>
                    <td className="py-2 px-3 text-right text-slate-900">
                      {data.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-2 px-3 text-right text-emerald-700">
                      {data.nonTaxableAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-2 px-3 text-right text-amber-700">
                      {data.taxableExcessAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Amount in Words */}
              <div className="bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-xs space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Amount in Words:</span>
                  <span className="font-bold text-slate-900 italic">{englishWords}</span>
                </div>
                <div className="flex items-baseline gap-2 font-serif">
                  <span className="text-[10px] font-bold text-slate-500">በቃላት (ብር):</span>
                  <span className="font-bold text-slate-900">{amharicWords}</span>
                </div>
              </div>

              {/* Compliance & Legal Foundation Note */}
              <div className="p-2 bg-emerald-50/40 rounded border border-emerald-200 text-[10px] text-emerald-900 leading-snug">
                <p>
                  <strong>Statutory Authority:</strong> Federal Income Tax Proclamation No. 979/2016 Article 12(1)(a) &amp; Council of Ministers Regulation No. 410/2017 Article 8. 
                  Subsistence traveling allowances paid to employees for journeys exceeding 25 km from their regular duty station are legally excluded from gross employment income and subject to 0% Schedule &apos;A&apos; Income Tax and 0% POEPA Pension deduction.
                </p>
                {data.complianceNote && (
                  <p className="mt-1 font-mono text-[9px] text-slate-600">
                    Audit Verification: {data.complianceNote}
                  </p>
                )}
              </div>
            </div>

            {/* SECTION 4: 3-TIER ADMINISTRATIVE ATTESTATION & SIGN-OFF */}
            <div className="space-y-2 pt-2">
              <div className="border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  4. 3-Tier Administrative Attestation &amp; Sign-off (የማረጋገጫና የተቆጣጣሪዎች ፊርማ)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                {/* 1. Appointee Traveler */}
                <div className="border border-slate-300 rounded-lg p-2.5 space-y-2 bg-slate-50/50">
                  <div className="border-b border-slate-200 pb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">
                      1. Appointee Traveler
                    </span>
                    <span className="text-[9px] text-slate-500 font-serif">ተጓዥ ሠራተኛ</span>
                  </div>
                  <p className="text-[9px] text-slate-500 italic leading-tight">
                    I attest that this travel was undertaken exclusively for official company business.
                  </p>
                  <div className="pt-4 space-y-1 text-[10px]">
                    <div className="border-b border-dashed border-slate-400 pb-0.5">
                      <span className="text-slate-500 text-[9px] block">Name:</span>
                      <span className="font-semibold text-slate-900">{data.employeeName}</span>
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-500 pt-1">
                      <span>Signature: ___________</span>
                      <span>Date: {data.departureDate.slice(0, 10)}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Immediate Supervisor / Project Manager */}
                <div className="border border-slate-300 rounded-lg p-2.5 space-y-2 bg-slate-50/50">
                  <div className="border-b border-slate-200 pb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">
                      2. Authorizing Supervisor
                    </span>
                    <span className="text-[9px] text-slate-500 font-serif">የቅርብ ኃላፊ / የፕሮጀክት ሥራ አስኪያጅ</span>
                  </div>
                  <p className="text-[9px] text-slate-500 italic leading-tight">
                    Verified field deployment, official duties accomplished, and return clearance.
                  </p>
                  <div className="pt-4 space-y-1 text-[10px]">
                    <div className="border-b border-dashed border-slate-400 pb-0.5">
                      <span className="text-slate-500 text-[9px] block">Name:</span>
                      <span className="font-semibold text-slate-900">{data.approvedBy || "Site Project Manager"}</span>
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-500 pt-1">
                      <span>Signature: ___________</span>
                      <span>Date: {formatDeterministicDate(dateGen)}</span>
                    </div>
                  </div>
                </div>

                {/* 3. Internal Audit & Finance Controller */}
                <div className="border border-slate-300 rounded-lg p-2.5 space-y-2 bg-slate-50/50">
                  <div className="border-b border-slate-200 pb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">
                      3. Audit &amp; Finance Controller
                    </span>
                    <span className="text-[9px] text-slate-500 font-serif">የውስጥ ኦዲትና ፋይናንስ ተቆጣጣሪ</span>
                  </div>
                  <p className="text-[9px] text-slate-500 italic leading-tight">
                    Statutory distance verified (&gt;25km), tax exemption certified, and reconciled to payroll.
                  </p>
                  <div className="pt-4 space-y-1 text-[10px]">
                    <div className="border-b border-dashed border-slate-400 pb-0.5">
                      <span className="text-slate-500 text-[9px] block">Name:</span>
                      <span className="font-semibold text-slate-900">{settings.defaultSignatoryName}</span>
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-500 pt-1">
                      <span>Signature: ___________</span>
                      <span>Date: {formatDeterministicDate(dateGen)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Security Seal */}
            <div className="pt-2 border-t border-slate-200">
              <DocumentSecuritySeal
                documentRef={data.claimNumber}
                documentType="MODEL_PD_01_PER_DIEM_VOUCHER"
                issueDate={dateGen}
                securityToken={`AGA-PD-${data.claimNumber.replace(/[^A-Za-z0-9]/g, "")}-${data.totalDays}D`}
              />
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
