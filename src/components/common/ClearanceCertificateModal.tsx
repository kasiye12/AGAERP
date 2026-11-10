"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Share2,
  Check,
  Building,
  Calendar,
  AlertTriangle,
  FileText,
  User,
  Scale,
  DollarSign,
  ShieldCheck,
  MapPin,
  Clock,
  Briefcase,
  CheckCircle2,
  Award,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  STATUTORY_TERMINATION_TYPES,
  CLEARANCE_DEPARTMENTS,
} from "@/lib/statutoryClearance";

export interface ClearanceCertificateData {
  id: string;
  clearanceNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  projectName?: string | null;
  basicSalary: number;
  hireDate: string;
  terminationDate: string;
  terminationDateEth?: string | null;
  terminationType: string;
  reasonDescription?: string | null;
  tenureYears: number;
  tenureMonths: number;
  dailyWage: number;
  severanceDays: number;
  severancePay: number;
  unusedLeaveDays: number;
  unusedLeavePayout: number;
  noticePay: number;
  grossTerminalBenefit: number;
  deductions: number;
  netTerminalPay: number;
  siteToolsCleared: boolean;
  siteToolsOfficer?: string | null;
  storeInventoryCleared: boolean;
  storeKeeperOfficer?: string | null;
  fleetTransportCleared: boolean;
  fleetOfficer?: string | null;
  financeSettled: boolean;
  financeOfficer?: string | null;
  itAccessRevoked: boolean;
  itOfficer?: string | null;
  securityPassReturned: boolean;
  securityOfficer?: string | null;
  jobSummary?: string | null;
  conductGrade?: string;
  certificateNotes?: string | null;
  status: string;
  disbursedAt?: string | null;
  approvedBy?: string | null;
  createdAt: string;
}

interface ClearanceCertificateModalProps {
  data: ClearanceCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
  companySetting?: any;
}

export function ClearanceCertificateModal({
  data,
  isOpen,
  onClose,
  companySetting: propCompanySetting,
}: ClearanceCertificateModalProps) {
  const [copied, setCopied] = useState(false);
  const companySetting = useCompanySettings(propCompanySetting);

  if (!isOpen || !data) return null;

  const termDef = STATUTORY_TERMINATION_TYPES[data.terminationType];

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `Service Certificate Ref: ${data.clearanceNo}\nEmployee: ${data.employeeName} (${data.employeeCode})\nPosition: ${data.position}\nTenure: ${data.tenureYears} yrs ${data.tenureMonths} mos\nNet Terminal Pay: ${data.netTerminalPay.toLocaleString()} ETB`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const allDeptsCleared =
    data.siteToolsCleared &&
    data.storeInventoryCleared &&
    data.fleetTransportCleared &&
    data.financeSettled &&
    data.itAccessRevoked &&
    data.securityPassReturned;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-4 print:my-0 print:border-none print:shadow-none print:w-full print:max-w-none text-slate-800 dark:text-slate-100">
        
        {/* ACTION BAR (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400 rounded-lg">
              <Award className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>Model TC-01 Service Certificate &amp; Clearance Voucher</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                  {data.clearanceNo}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                የሥራ ልምድ እና የስንብት ማጣሪያ ምስክር ወረቀት (አዋጅ ቁጥር 1156/2019)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy Ref"}</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Model TC-01</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE CERTIFICATE CANVAS */}
        <div className="p-6 sm:p-8 text-slate-900 bg-white print:p-4 text-xs font-sans print:text-black">
          <div className="border-2 border-slate-800 p-5 rounded-lg space-y-4 print:border-black print:p-3">
            
            {/* 3-COLUMN BOUNDED HEADER */}
            <div className="grid grid-cols-12 gap-2 pb-3 border-b-2 border-slate-900 items-center">
              {/* Left Column: Logo & Corporate Metadata */}
              <div className="col-span-3 flex flex-col items-start gap-1">
                <div className="flex items-center gap-2">
                  <CompanyLogo size={44} className="shrink-0 shadow-xs" />
                  <div>
                    <span className="font-black text-slate-900 text-xs tracking-tight block leading-none">
                      {companySetting.companyNameEn}
                    </span>
                    <span className="text-[9px] font-semibold text-slate-600 block leading-tight font-serif">
                      {companySetting.companyNameAm}
                    </span>
                  </div>
                </div>
                <div className="text-[9px] text-slate-500 font-mono mt-1 space-y-0.5">
                  <div>TIN: {companySetting.tinNumber}</div>
                  <div>VAT: {companySetting.vatNumber}</div>
                  <div>P.O. Box {companySetting.poBox}, {companySetting.address}</div>
                </div>
              </div>

              {/* Center Column: Formal Document Title */}
              <div className="col-span-6 text-center space-y-0.5">
                <h4 className="text-[9px] font-bold uppercase tracking-widest text-slate-600 font-serif">
                  Federal Democratic Republic of Ethiopia • Labour Proclamation No. 1156/2019
                </h4>
                <h1 className="text-sm sm:text-base font-black uppercase tracking-wide text-slate-950 font-serif">
                  STATUTORY SERVICE CERTIFICATE &amp; CLEARANCE ORDER
                </h1>
                <h2 className="text-xs sm:text-sm font-extrabold text-blue-900 font-serif">
                  የሥራ ልምድ እና የስንብት ማጣሪያ ምስክር ወረቀት
                </h2>
                <div className="inline-block px-3 py-0.5 bg-blue-100 text-blue-900 font-bold text-[9px] rounded-full uppercase tracking-wider mt-1 border border-blue-200">
                  Articles 39, 40, 45 &amp; 80 Statutory Compliance
                </div>
              </div>

              {/* Right Column: Reference Box */}
              <div className="col-span-3 text-right">
                <div className="border border-slate-800 rounded p-2 bg-slate-50 text-[9px] space-y-1 inline-block text-left w-full">
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Form Number:</span>
                    <span className="font-mono font-bold text-slate-900">MODEL TC-01 / ሞዴል ቲሲ 01</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Certificate Ref:</span>
                    <span className="font-mono font-extrabold text-blue-900">{data.clearanceNo}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Issue Date:</span>
                    <span className="font-medium text-slate-800">
                      {formatDeterministicDate(data.createdAt)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Ethiopian Date:</span>
                    <span className="font-serif font-bold text-slate-900">
                      {data.terminationDateEth || formatEthiopianDate(new Date(data.terminationDate))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1: EMPLOYEE SERVICE PROFILE & TENURE */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-300">
                <User className="w-3.5 h-3.5 text-slate-700" />
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                  Section 1: Exiting Employee Service Profile &amp; Tenure (የሠራተኛው መረጃ እና የአገልግሎት ዘመን)
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded border border-slate-200 text-[10px]">
                <div>
                  <span className="text-slate-500 block text-[9px]">Full Name (የሠራተኛው ስም):</span>
                  <span className="font-bold text-slate-900 block">{data.employeeName}</span>
                  {data.employeeNameAmharic && (
                    <span className="text-slate-600 font-serif text-[9px] block">
                      {data.employeeNameAmharic}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">Badge / ID Code:</span>
                  <span className="font-mono font-bold text-slate-900 block">{data.employeeCode}</span>
                  <span className="text-slate-500 text-[9px]">TIN: 0039281924</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">Department / Position:</span>
                  <span className="font-semibold text-slate-900 block">{data.department}</span>
                  <span className="text-slate-600 text-[9px] block truncate">{data.position}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">Final Basic Monthly Salary:</span>
                  <span className="font-mono font-bold text-slate-900 block">
                    {data.basicSalary.toLocaleString()} ETB
                  </span>
                  <span className="text-slate-500 text-[9px] block">
                    Daily Wage: {data.dailyWage.toFixed(2)} ETB
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">Hire Date (የቅጥር ቀን):</span>
                  <span className="font-mono font-medium text-slate-800 block">
                    {formatDeterministicDate(data.hireDate)}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">Exit Date (የስንብት ቀን):</span>
                  <span className="font-mono font-medium text-slate-800 block">
                    {formatDeterministicDate(data.terminationDate)}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">Total Service Tenure (የአገልግሎት ዘመን):</span>
                  <span className="font-bold text-blue-900 block">
                    {data.tenureYears} Years, {data.tenureMonths} Months
                  </span>
                  <span className="text-slate-500 text-[9px] font-serif">
                    {data.tenureYears} ዓመት ከ{data.tenureMonths} ወር
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">Exit Category (የስንብት ምክንያት):</span>
                  <span className="font-bold text-slate-900 block truncate">
                    {termDef?.nameEn || data.terminationType}
                  </span>
                  <span className="text-slate-600 font-serif text-[9px] block truncate">
                    {termDef?.nameAm}
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 2: STATUTORY TERMINAL BENEFITS & SEVERANCE SETTLEMENT */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-300">
                <DollarSign className="w-3.5 h-3.5 text-emerald-700" />
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                  Section 2: Statutory Severance Pay &amp; Terminal Benefits (የስንብትና የዕረፍት ሂሳብ ስሌት)
                </h3>
              </div>

              <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-2 text-[10px]">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2 bg-white rounded border border-slate-200">
                    <span className="text-slate-500 block text-[9px]">Severance Entitlement (Art. 40):</span>
                    <span className="font-mono font-bold text-slate-900 block">
                      {data.severanceDays} Days Wage
                    </span>
                    <span className="text-emerald-700 font-mono font-bold block text-xs mt-0.5">
                      {data.severancePay.toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="p-2 bg-white rounded border border-slate-200">
                    <span className="text-slate-500 block text-[9px]">Unused Annual Leave (Art. 80):</span>
                    <span className="font-mono font-bold text-slate-900 block">
                      {data.unusedLeaveDays} Days Accrued
                    </span>
                    <span className="text-blue-700 font-mono font-bold block text-xs mt-0.5">
                      {data.unusedLeavePayout.toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="p-2 bg-white rounded border border-slate-200">
                    <span className="text-slate-500 block text-[9px]">Notice Pay / Adjustments:</span>
                    <span className="font-mono font-medium text-slate-700 block">
                      {data.noticePay > 0 ? `${data.noticePay.toLocaleString()} ETB` : "0.00 ETB"}
                    </span>
                    <span className="text-slate-400 text-[9px] block">
                      Deductions: -{data.deductions.toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="p-2 bg-emerald-50 rounded border border-emerald-300">
                    <span className="text-emerald-800 block text-[9px] font-bold uppercase">
                      Net Payable Terminal Pay:
                    </span>
                    <span className="text-emerald-950 font-mono font-black text-sm block">
                      {data.netTerminalPay.toLocaleString()} ETB
                    </span>
                    <span className="text-emerald-700 text-[9px] block">
                      Disbursement: {data.status === "TERMINAL_PAY_DISBURSED" ? "Paid / ተከፍሏል" : "Pending"}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <span className="font-bold text-slate-900">Total Net Amount in Words (English):</span>
                    <span className="italic">{formatBirrInWordsEn(data.netTerminalPay)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700 font-serif">
                    <span className="font-bold text-slate-900">የተጣራ የክፍያ መጠን በቃላት (አማርኛ):</span>
                    <span className="font-semibold text-emerald-900">{formatBirrInWordsAm(data.netTerminalPay)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3: 6-DEPARTMENT PROPERTY HANDOVER CLEARANCE CHECKLIST */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between pb-1 border-b border-slate-300">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-700" />
                  <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                    Section 3: Six-Department Property &amp; Financial Clearance Checklist (የዕቃና የሂሳብ ማጣሪያ)
                  </h3>
                </div>
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    allDeptsCleared
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-amber-100 text-amber-800 border border-amber-300"
                  }`}
                >
                  {allDeptsCleared ? "ALL 6 DEPARTMENTS CLEARED ✓" : "CLEARANCE IN PROGRESS"}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px]">
                {/* 1. Site Tools */}
                <div className="p-2 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">1. Site Tools &amp; PPE</span>
                    <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${data.siteToolsCleared ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {data.siteToolsCleared ? "CLEARED" : "PENDING"}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-serif block">የሳይት መሣሪያዎችና PPE</span>
                  <div className="border-t border-slate-200 pt-1 text-[8px] text-slate-600">
                    Officer: {data.siteToolsOfficer || "Site Resident Eng."}
                  </div>
                </div>

                {/* 2. Warehouse Store */}
                <div className="p-2 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">2. Warehouse &amp; Store</span>
                    <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${data.storeInventoryCleared ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {data.storeInventoryCleared ? "CLEARED" : "PENDING"}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-serif block">የግንባታ ዕቃ መጋዘን</span>
                  <div className="border-t border-slate-200 pt-1 text-[8px] text-slate-600">
                    Officer: {data.storeKeeperOfficer || "Storekeeper"}
                  </div>
                </div>

                {/* 3. Machinery & Fleet */}
                <div className="p-2 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">3. Machinery &amp; Fleet</span>
                    <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${data.fleetTransportCleared ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {data.fleetTransportCleared ? "CLEARED" : "PENDING"}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-serif block">ማሽነሪና ተሽከርካሪ</span>
                  <div className="border-t border-slate-200 pt-1 text-[8px] text-slate-600">
                    Officer: {data.fleetOfficer || "Fleet Supervisor"}
                  </div>
                </div>

                {/* 4. Finance & Accounts */}
                <div className="p-2 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">4. Finance &amp; Accounts</span>
                    <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${data.financeSettled ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {data.financeSettled ? "CLEARED" : "PENDING"}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-serif block">ፋይናንስና ሂሳብ ክፍል</span>
                  <div className="border-t border-slate-200 pt-1 text-[8px] text-slate-600">
                    Officer: {data.financeOfficer || "Senior Accountant"}
                  </div>
                </div>

                {/* 5. ICT Systems */}
                <div className="p-2 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">5. ICT &amp; Systems</span>
                    <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${data.itAccessRevoked ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {data.itAccessRevoked ? "CLEARED" : "PENDING"}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-serif block">ኢንፎርሜሽን ቴክኖሎጂ</span>
                  <div className="border-t border-slate-200 pt-1 text-[8px] text-slate-600">
                    Officer: {data.itOfficer || "IT Systems Admin"}
                  </div>
                </div>

                {/* 6. Security & Compound */}
                <div className="p-2 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">6. Security &amp; Passes</span>
                    <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${data.securityPassReturned ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {data.securityPassReturned ? "CLEARED" : "PENDING"}
                    </span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-serif block">ጠቅላላ አገልግሎትና ደህንነት</span>
                  <div className="border-t border-slate-200 pt-1 text-[8px] text-slate-600">
                    Officer: {data.securityOfficer || "Security Head"}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 4: STATUTORY ARTICLE 45 CERTIFICATE OF SERVICE */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-300">
                <Award className="w-3.5 h-3.5 text-blue-900" />
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                  Section 4: Official Certificate of Service (የሥራ ልምድ ምስክር ወረቀት - አንቀጽ 45)
                </h3>
              </div>

              <div className="p-3 bg-blue-50/60 rounded border border-blue-200 text-[10px] space-y-2">
                <p className="leading-relaxed text-slate-800 italic">
                  &ldquo;This is to officially certify that <strong>{data.employeeName}</strong> was employed with <strong>{companySetting.companyNameEn}</strong> from <strong>{formatDeterministicDate(data.hireDate)}</strong> up to <strong>{formatDeterministicDate(data.terminationDate)}</strong>, serving in the capacity of <strong>{data.position}</strong> ({data.department} Department). During the final period of employment, their regular monthly basic salary was <strong>{data.basicSalary.toLocaleString()} ETB</strong>. This certificate is furnished in strict accordance with Article 45 of Ethiopian Labour Proclamation No. 1156/2019 without any prejudicial remarks.&rdquo;
                </p>

                <p className="leading-relaxed text-slate-800 font-serif">
                  ይህ ይፋዊ ምስክር ወረቀት <strong>{data.employeeName}</strong> ከ<strong>{formatDeterministicDate(data.hireDate)}</strong> እስከ <strong>{formatDeterministicDate(data.terminationDate)}</strong> ድረስ በ<strong>{companySetting.companyNameAm}</strong> በ<strong>{data.position}</strong> የሥራ መደብ ላይ ሲያገለግሉ የቆዩ ሲሆን፤ ወርሃዊ መደበኛ ደመወዛቸው <strong>{data.basicSalary.toLocaleString()} ብር</strong> እንደነበር ይመሰክራል።
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-blue-200/80 text-[9px] text-slate-600">
                  <span>General Conduct Assessment: <strong className="text-blue-900">{data.conductGrade || "EXCELLENT"}</strong></span>
                  <span>Legal Guarantee: Proclamation 1156/2019 Art. 45(2) Compliance</span>
                </div>
              </div>
            </div>

            {/* SECTION 5: CIRCULAR ENTERPRISE EXIT & CLEARANCE SEAL STAMP */}
            <div className="flex justify-center my-3">
              <div className="relative w-36 h-36 rounded-full border-2 border-blue-900/80 p-1 flex items-center justify-center text-center shadow-xs">
                <div className="w-full h-full rounded-full border border-dashed border-blue-800/60 flex flex-col items-center justify-center p-2 text-blue-900">
                  <span className="text-[8px] font-black uppercase tracking-wider">★ {companySetting.companyNameEn} ★</span>
                  <span className="text-[9px] font-extrabold font-serif mt-0.5">የስራ ስንብትና ማጣሪያ</span>
                  <div className="my-0.5 py-0.5 px-2 bg-blue-900 text-white rounded text-[8px] font-black tracking-widest uppercase">
                    CLEARANCE SEAL
                  </div>
                  <span className="text-[8px] font-bold font-mono">ORDER VERIFIED</span>
                  <span className="text-[8px] font-black">2016 ዓ.ም</span>
                </div>
              </div>
            </div>

            {/* SECTION 6: 4-PARTY EXECUTIVE ENDORSEMENT SIGN-OFF MATRIX */}
            <div className="space-y-2 pt-2 border-t-2 border-slate-900">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-700 text-center">
                Statutory Endorsement &amp; Handover Sign-Off Matrix (የማጣሪያና የስንብት ፊርማዎች)
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                {/* 1. Exiting Employee */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Exiting Employee</span>
                    <span className="text-slate-500 font-serif text-[9px] block">ተሰናባች ሠራተኛ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.employeeName}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 2. Department Head / Project Resident Engineer */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Department Head</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የቅርብ ኃላፊ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.department} Manager
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 3. Finance Controller */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Finance Controller</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የፋይናንስ ኃላፊ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      Chief Accountant
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 4. Corporate HR Director */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Corporate HR Director</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የሰው ኃብት ዳይሬክተር</span>
                    <span className="text-blue-900 font-black text-[9px] block mt-1">
                      EXIT ENDORSED
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Seal &amp; Date</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
