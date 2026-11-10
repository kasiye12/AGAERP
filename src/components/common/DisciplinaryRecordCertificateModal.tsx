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
  Gavel,
  ShieldAlert,
  Clock,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  STATUTORY_OFFENSE_CATEGORIES,
  STATUTORY_SANCTION_TIERS,
  calculateStatutoryDailyWage,
} from "@/lib/statutoryDiscipline";

export interface DisciplinaryRecordCertificateData {
  id: string;
  recordNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  basicSalary: number;
  projectName?: string | null;
  location: string;
  incidentDate: string;
  incidentDateEth?: string | null;
  offenseCategory: string;
  statutoryArticle: string;
  offenseDetails: string;
  witnesses?: string | null;
  employeeStatement?: string | null;
  plea: string;
  sanctionType: string;
  fineAmount?: number | null;
  suspensionDays?: number | null;
  committeeChair: string;
  unionRepName?: string | null;
  status: string;
  hearingDate?: string | null;
  effectiveDate: string;
  appealDeadline?: string | null;
  createdAt: string;
}

interface DisciplinaryRecordCertificateModalProps {
  data: DisciplinaryRecordCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function DisciplinaryRecordCertificateModal({
  data,
  isOpen,
  onClose,
}: DisciplinaryRecordCertificateModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const offenseInfo = Object.values(STATUTORY_OFFENSE_CATEGORIES).find(
    (o) => o.category === data.offenseCategory
  );
  const sanctionInfo = STATUTORY_SANCTION_TIERS[data.sanctionType];
  const dailyWage = calculateStatutoryDailyWage(data.basicSalary);
  const fine = data.fineAmount ? Number(data.fineAmount) : 0;

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `Disciplinary Order Ref: ${data.recordNo}\nEmployee: ${data.employeeName} (${data.employeeCode})\nSanction: ${data.sanctionType}\nArticle: ${data.statutoryArticle}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-4 print:my-0 print:border-none print:shadow-none print:w-full print:max-w-none text-slate-800 dark:text-slate-100">
        
        {/* ACTION BAR (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-400 rounded-lg">
              <Gavel className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>Model DC-01 Disciplinary Order Certificate</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                  {data.recordNo}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                የዲሲፕሊን ምርመራ እና የቅጣት ውሳኔ ትዕዛዝ ሰነድ (አዋጅ ቁጥር 1156/2019)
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
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-red-700 hover:bg-slate-800 dark:hover:bg-red-600 rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Model DC-01</span>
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
                      {settings.companyNameEn}
                    </span>
                    <span className="text-[9px] font-semibold text-slate-600 block leading-tight font-serif">
                      {settings.companyNameAm}
                    </span>
                  </div>
                </div>
                <div className="text-[9px] text-slate-500 font-mono mt-1 space-y-0.5">
                  <div>TIN: {settings.tinNumber}</div>
                  <div>VAT: {settings.vatNumber}</div>
                  <div>P.O. Box {settings.poBox}, {settings.address}</div>
                </div>
              </div>

              {/* Center Column: Formal Title */}
              <div className="col-span-6 text-center space-y-0.5">
                <h4 className="text-[9px] font-bold uppercase tracking-widest text-slate-600 font-serif">
                  Federal Democratic Republic of Ethiopia • Labour Proclamation No. 1156/2019
                </h4>
                <h1 className="text-sm sm:text-base font-black uppercase tracking-wide text-slate-950 font-serif">
                  STATUTORY DISCIPLINARY HEARING &amp; PENALTY ORDER
                </h1>
                <h2 className="text-xs sm:text-sm font-extrabold text-red-900 font-serif">
                  የዲሲፕሊን ምርመራ እና የቅጣት ውሳኔ ትዕዛዝ ሰነድ
                </h2>
                <div className="inline-block px-3 py-0.5 bg-red-100 text-red-900 font-bold text-[9px] rounded-full uppercase tracking-wider mt-1 border border-red-200">
                  Articles 27, 28 &amp; 30 Statutory Compliance
                </div>
              </div>

              {/* Right Column: Reference Box */}
              <div className="col-span-3 text-right">
                <div className="border border-slate-800 rounded p-2 bg-slate-50 text-[9px] space-y-1 inline-block text-left w-full">
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Form Number:</span>
                    <span className="font-mono font-bold text-slate-900">MODEL DC-01 / ሞዴል ዲሲ 01</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Case Order Ref:</span>
                    <span className="font-mono font-extrabold text-red-900">{data.recordNo}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Issue Date:</span>
                    <span className="font-medium text-slate-800">
                      {formatDeterministicDate(data.effectiveDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[8px] uppercase">Ethiopian Date:</span>
                    <span className="font-serif font-bold text-slate-900">
                      {data.incidentDateEth || formatEthiopianDate(new Date(data.effectiveDate))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1: EMPLOYEE & INCIDENT IDENTIFICATION */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-300">
                <User className="w-3.5 h-3.5 text-slate-700" />
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                  Section 1: Appointee Employee &amp; Worksite Identification (የሠራተኛው እና የሥራ ቦታው መረጃ)
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded border border-slate-200 text-[10px]">
                <div>
                  <span className="text-slate-500 block text-[9px]">Employee Name:</span>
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
                  <span className="text-slate-500 block text-[9px]">Basic Salary (ወርሃዊ ደመወዝ):</span>
                  <span className="font-mono font-bold text-slate-900 block">
                    {data.basicSalary.toLocaleString()} ETB
                  </span>
                  <span className="text-slate-500 text-[9px] block">
                    Daily Wage: {dailyWage.toFixed(2)} ETB
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px]">Project Site:</span>
                  <span className="font-bold text-slate-800 block truncate">
                    {data.projectName || "Head Office"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px]">Incident Worksite Location:</span>
                  <span className="font-semibold text-slate-800 block truncate">{data.location}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px]">Incident Date (Gregorian):</span>
                  <span className="font-mono text-slate-800 block">
                    {formatDeterministicDate(data.incidentDate)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px]">Incident Date (Ethiopian):</span>
                  <span className="font-serif font-bold text-slate-800 block">
                    {data.incidentDateEth || formatEthiopianDate(new Date(data.incidentDate))}
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 2: STATUTORY OFFENSE CHARGE & EVIDENCE */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-300">
                <ShieldAlert className="w-3.5 h-3.5 text-red-700" />
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                  Section 2: Statutory Offense Allegation &amp; Legal Citations (የዲሲፕሊን ጥፋት ክስ እና ማስረጃ)
                </h3>
              </div>

              <div className="p-3 bg-red-50/50 rounded border border-red-200 space-y-2 text-[10px]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <span className="text-slate-500 block text-[9px]">Offense Category:</span>
                    <span className="font-bold text-red-950 block">
                      {offenseInfo?.nameEn || data.offenseCategory}
                    </span>
                    <span className="text-red-800 font-serif text-[9px] block">
                      {offenseInfo?.nameAm || data.offenseCategory}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px]">Proclamation 1156/2019 Citation:</span>
                    <span className="font-mono font-bold text-red-900 block">
                      {data.statutoryArticle}
                    </span>
                    <span className="text-slate-600 text-[9px] block">
                      Severity: <span className="font-bold text-red-800">{offenseInfo?.severity || "HIGH"}</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px]">Witnesses / Physical Evidence:</span>
                    <span className="text-slate-800 block italic">
                      {data.witnesses || "Site attendance logs, supervisor testimony & incident reports"}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-red-200/70">
                  <span className="font-bold text-slate-900 block text-[9px] uppercase">
                    Detailed Narrative of Alleged Infraction:
                  </span>
                  <p className="text-slate-800 mt-0.5 leading-relaxed bg-white p-2 rounded border border-red-200">
                    {data.offenseDetails}
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 3: EMPLOYEE DEFENSE & COMMITTEE FINDINGS */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-300">
                <Scale className="w-3.5 h-3.5 text-slate-700" />
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                  Section 3: Statement of Defense &amp; Committee Findings (የሠራተኛው መልስና የኮሚቴው ግኝት)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-[9px] uppercase">
                      Employee Statement of Defense:
                    </span>
                    <span className="px-1.5 py-0.2 bg-slate-200 text-slate-800 rounded text-[8px] font-bold">
                      Plea: {data.plea}
                    </span>
                  </div>
                  <p className="text-slate-700 italic bg-white p-2 rounded border border-slate-200 text-[9px] leading-relaxed min-h-16">
                    {data.employeeStatement || "The employee submitted a verbal explanation during the formal hearing session."}
                  </p>
                </div>

                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-[9px] uppercase">
                      Committee Evaluation &amp; Due Process:
                    </span>
                    <span className="text-[8px] text-slate-500 font-mono">
                      Hearing: {data.hearingDate ? formatDeterministicDate(data.hearingDate) : "Formal Session"}
                    </span>
                  </div>
                  <p className="text-slate-700 bg-white p-2 rounded border border-slate-200 text-[9px] leading-relaxed min-h-16">
                    The Disciplinary Committee, convened under Ethiopian Labour Proclamation No. 1156/2019 Article 30, investigated the physical evidence and heard testimony. The committee verified procedural fairness within the 30-day statutory time limit under Article 27(3).
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 4: APPROVED SANCTION & ECONOMIC ASSESSMENT */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 pb-1 border-b border-slate-300">
                <Gavel className="w-3.5 h-3.5 text-red-800" />
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                  Section 4: Disciplinary Committee Order &amp; Sanction Assessment (የተወሰነው ቅጣት)
                </h3>
              </div>

              <div className="p-3 bg-amber-50/60 rounded border border-amber-300 space-y-2 text-[10px]">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <span className="text-slate-500 block text-[9px]">Approved Sanction Degree:</span>
                    <span className="font-extrabold text-red-900 block text-xs">
                      {sanctionInfo?.nameEn || data.sanctionType}
                    </span>
                    <span className="text-slate-600 font-serif text-[9px] block">
                      {sanctionInfo?.nameAm || data.sanctionType}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[9px]">Statutory Legal Basis:</span>
                    <span className="font-semibold text-slate-800 block">
                      {sanctionInfo?.statutoryBasis || "Article 30"}
                    </span>
                    <span className="text-slate-500 text-[9px]">
                      Validity: {sanctionInfo?.validityMonths || 12} Months
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[9px]">Financial Fine Deduction:</span>
                    <span className="font-mono font-bold text-red-900 block text-xs">
                      {fine > 0 ? `${fine.toLocaleString()} ETB` : "None (0.00 ETB)"}
                    </span>
                    {fine > 0 && (
                      <span className="text-slate-500 text-[9px] block">
                        Equivalent to {(fine / dailyWage).toFixed(1)} Days Wage
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[9px]">Suspension / Effective Period:</span>
                    <span className="font-bold text-slate-900 block">
                      {data.suspensionDays ? `${data.suspensionDays} Working Days` : "Immediate Effect"}
                    </span>
                    <span className="text-slate-500 text-[9px] block">
                      Appeal Window: 30 Working Days
                    </span>
                  </div>
                </div>

                {fine > 0 && (
                  <div className="pt-2 border-t border-amber-200 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <span className="font-bold text-slate-900">Fine in Words (English):</span>
                      <span className="italic">{formatBirrInWordsEn(fine)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700 font-serif">
                      <span className="font-bold text-slate-900">የገንዘብ ቅጣት በቃላት (አማርኛ):</span>
                      <span className="font-semibold text-red-900">{formatBirrInWordsAm(fine)}</span>
                    </div>
                  </div>
                )}

                {data.sanctionType === "SUMMARY_DISMISSAL" && (
                  <div className="p-2 bg-red-100 border border-red-300 rounded text-[10px] text-red-950 flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-700" />
                    <span>
                      Notice of Immediate Employment Termination under Labour Proclamation No. 1156/2019 Article 27. Employment contract ceases without notice or severance pay.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 5: CIRCULAR DISCIPLINARY COMMITTEE SEAL STAMP */}
            <div className="flex justify-center my-3">
              <div className="relative w-36 h-36 rounded-full border-2 border-red-900/80 p-1 flex items-center justify-center text-center shadow-xs">
                <div className="w-full h-full rounded-full border border-dashed border-red-800/60 flex flex-col items-center justify-center p-2 text-red-900">
                  <span className="text-[8px] font-black uppercase tracking-wider">★ {settings.companyNameEn} ★</span>
                  <span className="text-[9px] font-extrabold font-serif mt-0.5">የዲሲፕሊን ኮሚቴ</span>
                  <div className="my-0.5 py-0.5 px-2 bg-red-900 text-white rounded text-[8px] font-black tracking-widest uppercase">
                    DISCIPLINARY SEAL
                  </div>
                  <span className="text-[8px] font-bold font-mono">ORDER VERIFIED</span>
                  <span className="text-[8px] font-black">2016 ዓ.ም</span>
                </div>
              </div>
            </div>

            {/* SECTION 6: 4-PARTY COMMITTEE SIGN-OFF MATRIX */}
            <div className="space-y-2 pt-2 border-t-2 border-slate-900">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-700 text-center">
                Disciplinary Committee Endorsement &amp; Legal Sign-Off Matrix (የኮሚቴው ማረጋገጫ ፊርማዎች)
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                {/* 1. Accused Employee / Union Rep */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Worker / Union Rep</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የሠራተኛ / የሠራተኛ ማኅበር ተወካይ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.unionRepName || "Designated Union Rep"}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 2. Committee Chairperson */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Committee Chairperson</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የዲሲፕሊን ኮሚቴ ሰብሳቢ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.committeeChair}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 3. Department Head / Project Resident Engineer */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Immediate Department Head</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የቅርብ የሥራ ኃላፊ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.department} Manager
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
                    <span className="text-red-900 font-black text-[9px] block mt-1">
                      SANCTION ENDORSED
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
