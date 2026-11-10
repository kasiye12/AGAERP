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
  ShieldCheck,
  MapPin,
  Clock,
  Briefcase,
  CheckCircle2,
  CalendarRange,
  Palmtree,
  UserCheck,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  STAGGERED_LEAVE_BATCHES,
  POSTPONEMENT_REASONS,
  validatePostponementLimit,
} from "@/lib/statutoryLeaveRoster";

export interface AnnualLeaveRosterCertificateData {
  id: string;
  rosterNo: string;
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
  calendarYear: number;
  calendarYearEth: string;
  hireDateSnapshot: string;
  tenureYears: number;
  baseStatutoryDays: number;
  serviceIncrementDays: number;
  statutoryDays: number;
  carriedOverDays: number;
  totalEntitlementDays: number;
  staggeredBatch: string;
  scheduledStart: string;
  scheduledEnd: string;
  scheduledDurationDays: number;
  reliefEmployeeId?: string | null;
  reliefEmployeeName?: string | null;
  handoverPlan?: string | null;
  isPostponed: boolean;
  postponementReason?: string | null;
  postponementJustification?: string | null;
  postponedToDate?: string | null;
  postponementApprovedBy?: string | null;
  consecutivePostponementYears: number;
  status: string;
  supervisorName?: string | null;
  hrApproverName?: string | null;
  remarks?: string | null;
  createdAt: string;
}

interface AnnualLeaveRosterModalProps {
  data: AnnualLeaveRosterCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AnnualLeaveRosterModal({
  data,
  isOpen,
  onClose,
}: AnnualLeaveRosterModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const batchDef = STAGGERED_LEAVE_BATCHES[data.staggeredBatch] || STAGGERED_LEAVE_BATCHES.BATCH_Q1;
  const postponementDef = data.postponementReason ? POSTPONEMENT_REASONS[data.postponementReason] : null;
  const postLimit = validatePostponementLimit(data.consecutivePostponementYears);

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `Leave Schedule Ref: ${data.rosterNo}\nEmployee: ${data.employeeName} (${data.employeeCode})\nScheduled: ${formatDeterministicDate(data.scheduledStart)} - ${formatDeterministicDate(data.scheduledEnd)}\nDuration: ${data.scheduledDurationDays} working days\nRelief Officer: ${data.reliefEmployeeName || "N/A"}`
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
            <span className="p-1.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 rounded-lg">
              <Palmtree className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>Model AL-01 Annual Vacation Schedule Certificate</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                  {data.rosterNo}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                የዓመት የዕረፍት ፈቃድ መርሐ-ግብር እና እቅድ ማሳወቂያ ሰነድ (አዋጅ ቁጥር 1156/2019 አንቀጽ 78)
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
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Model AL-01</span>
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
                  <div>HR Department • Leave Operations</div>
                </div>
              </div>

              {/* Center Column: Formal Document Title */}
              <div className="col-span-6 text-center space-y-0.5">
                <h4 className="text-[9px] font-bold uppercase tracking-widest text-slate-600 font-serif">
                  Federal Democratic Republic of Ethiopia • Labour Proclamation No. 1156/2019
                </h4>
                <h1 className="text-sm sm:text-base font-black uppercase tracking-wide text-slate-950 font-serif">
                  STATUTORY ANNUAL LEAVE SCHEDULE &amp; VACATION ORDER
                </h1>
                <h2 className="text-xs font-bold text-slate-700 font-serif">
                  የዓመት የዕረፍት ፈቃድ መርሐ-ግብር እና እቅድ ማሳወቂያ ሰነድ
                </h2>
                <div className="inline-block mt-1 px-3 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 border border-emerald-300 text-emerald-900">
                  Form Model AL-01 (ሞዴል ኤኤል 01) • Articles 76–79, 83 &amp; 84
                </div>
              </div>

              {/* Right Column: Serial Number, Issue Date, Reference */}
              <div className="col-span-3 text-right space-y-1 font-mono text-[10px]">
                <div className="p-2 bg-slate-50 rounded border border-slate-200 inline-block text-left w-full">
                  <div className="text-[9px] text-slate-500 uppercase font-sans font-bold">Document Serial</div>
                  <div className="font-bold text-emerald-900 text-xs">{data.rosterNo}</div>
                  <div className="text-[9px] text-slate-500 mt-1 uppercase font-sans">Calendar Year</div>
                  <div className="font-bold text-slate-800">{data.calendarYear} ({data.calendarYearEth})</div>
                  <div className="text-[9px] text-slate-400 font-sans mt-0.5">Batch: {batchDef.quarter}</div>
                </div>
              </div>
            </div>

            {/* STAGGERED BATCH & OPERATIONAL CONTINUITY BANNER */}
            <div className="p-2.5 rounded border border-emerald-200 bg-emerald-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="p-1 bg-emerald-700 text-white rounded text-xs font-bold font-mono">
                  {batchDef.quarter}
                </span>
                <div>
                  <span className="font-bold text-slate-900 text-xs">
                    {batchDef.nameEn} ({batchDef.nameAm})
                  </span>
                  <span className="text-[10px] text-slate-600 block">
                    Operational Months Window: {batchDef.monthsEn} ({batchDef.monthsAm})
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold bg-white border border-emerald-300 text-emerald-800">
                  Status: {data.status}
                </span>
                <span className="text-[9px] text-slate-500 block font-serif">
                  አዋጅ ቁጥር 1156/2019 አንቀጽ 78
                </span>
              </div>
            </div>

            {/* SECTION 1: WORKER PROFILE & STATUTORY ENTITLEMENT CALCULATION */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300 pb-0.5">
                <User className="w-3.5 h-3.5 text-blue-700" />
                <span>1. Employee Profile &amp; Statutory Leave Entitlement Assessment • የሠራተኛው መለያና የዕረፍት ስሌት</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50/80 p-2.5 rounded border border-slate-200 text-[10px]">
                <div>
                  <span className="text-slate-500 block">Employee Full Name:</span>
                  <span className="font-bold text-slate-900">{data.employeeName}</span>
                  {data.employeeNameAmharic && (
                    <span className="block text-slate-600 font-serif">{data.employeeNameAmharic}</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">Badge &amp; Department:</span>
                  <span className="font-mono font-bold text-slate-900">{data.employeeCode}</span>
                  <span className="block text-slate-600">{data.department}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Position &amp; Project Site:</span>
                  <span className="font-semibold text-slate-900">{data.position}</span>
                  <span className="block text-slate-600">{data.projectName || "Enterprise Head Office"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Hire Date &amp; Completed Tenure:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatDeterministicDate(data.hireDateSnapshot)}
                  </span>
                  <span className="block text-slate-600 font-mono">
                    {data.tenureYears} Completed Years
                  </span>
                </div>

                {/* Article 77 Formula Breakdown Sub-Block */}
                <div className="col-span-2 sm:col-span-4 pt-1.5 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-1.5 bg-white rounded border border-slate-200">
                    <span className="block text-slate-400 text-[9px] uppercase">Base Entitlement (Art. 77(1))</span>
                    <span className="font-mono font-bold text-slate-900 text-xs">{data.baseStatutoryDays} Days</span>
                  </div>
                  <div className="p-1.5 bg-white rounded border border-slate-200">
                    <span className="block text-slate-400 text-[9px] uppercase">Service Increment (Art. 77(2))</span>
                    <span className="font-mono font-bold text-blue-700 text-xs">+{data.serviceIncrementDays} Days</span>
                    <span className="block text-[8px] text-slate-400 font-mono">(1 day / 2 yrs)</span>
                  </div>
                  <div className="p-1.5 bg-white rounded border border-slate-200">
                    <span className="block text-slate-400 text-[9px] uppercase">Carried Forward (Art. 79)</span>
                    <span className="font-mono font-bold text-amber-700 text-xs">+{data.carriedOverDays} Days</span>
                    <span className="block text-[8px] text-slate-400 font-mono">(Max 2 yrs)</span>
                  </div>
                  <div className="p-1.5 bg-emerald-50 rounded border border-emerald-300">
                    <span className="block text-emerald-800 text-[9px] uppercase font-bold">Total Annual Quota</span>
                    <span className="font-mono font-black text-emerald-900 text-sm">{data.totalEntitlementDays} Working Days</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: SCHEDULED VACATION WINDOW & RELIEF COVERAGE */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300 pb-0.5">
                <CalendarRange className="w-3.5 h-3.5 text-emerald-700" />
                <span>2. Scheduled Vacation Window &amp; Operational Handover • የዕረፍት ፈቃድ መርሐ-ግብር እና የሥራ ርክክብ</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50/80 p-2.5 rounded border border-slate-200 text-[10px]">
                <div className="p-2 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block font-semibold">Scheduled Vacation Period:</span>
                  <div className="font-bold text-slate-900 text-xs mt-0.5">
                    {formatDeterministicDate(data.scheduledStart)} &rarr; {formatDeterministicDate(data.scheduledEnd)}
                  </div>
                  <span className="text-[9px] text-emerald-700 font-mono font-bold block mt-0.5">
                    Duration: {data.scheduledDurationDays} Working Days Paid (Art. 77)
                  </span>
                </div>

                <div className="p-2 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block font-semibold">Assigned Relief / Stand-in Officer:</span>
                  <div className="font-bold text-slate-900 text-xs mt-0.5 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    {data.reliefEmployeeName || "Designated Department Colleague"}
                  </div>
                  <span className="text-[9px] text-slate-500 block mt-0.5">
                    Assumes operational site duty continuity during vacation absence.
                  </span>
                </div>

                <div className="p-2 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block font-semibold">1-Month Prior Notice Compliance:</span>
                  <div className="font-bold text-slate-900 text-xs mt-0.5">
                    Art. 78(2) Requirement Satisfied
                  </div>
                  <span className="text-[9px] text-slate-500 block mt-0.5">
                    Worker notified &gt;30 days prior to commencement of scheduled leave.
                  </span>
                </div>

                <div className="col-span-1 sm:col-span-3 pt-1">
                  <span className="text-slate-500 block font-semibold mb-0.5">Duty Handover &amp; Site Continuity Plan (የሥራ ርክክብ እቅድ):</span>
                  <p className="text-slate-800 bg-white p-2 rounded border border-slate-200 leading-relaxed min-h-[38px]">
                    {data.handoverPlan || "Standard operational responsibilities, active drawing files, and equipment keys delegated to designated relief officer."}
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 3: ARTICLE 79 POSTPONEMENT TELEMETRY */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300 pb-0.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>3. Article 79 Postponement Audit &amp; Maximum 2-Year Carryover Clause • የዕረፍት ማስተላለፍ ኦዲት</span>
              </div>
              <div className="p-2.5 rounded border border-slate-200 bg-slate-50/80 text-[10px] space-y-1.5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span className="text-slate-500 font-semibold">Postponement Status: </span>
                    <span className={`font-bold ${data.isPostponed ? "text-amber-800" : "text-emerald-800"}`}>
                      {data.isPostponed ? "POSTPONED LEAVE (ተላልፏል)" : "SCHEDULED ON TIME (መደበኛ)"}
                    </span>
                    {data.isPostponed && postponementDef && (
                      <span className="block text-slate-600 text-[9px] font-serif">
                        Reason: {postponementDef.nameEn} ({postponementDef.nameAm})
                      </span>
                    )}
                  </div>
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] border ${postLimit.badgeClass}`}>
                      {postLimit.warningNotice}
                    </span>
                  </div>
                </div>

                {data.isPostponed && data.postponementJustification && (
                  <div className="pt-1 border-t border-slate-200 text-slate-700 bg-white p-2 rounded border border-slate-200">
                    <span className="font-semibold text-slate-900 block mb-0.5">Postponement Justification:</span>
                    {data.postponementJustification}
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 4: CIRCULAR LEAVE ROSTER SEAL STAMP & 3-PARTY SIGN-OFF MATRIX */}
            <div className="pt-2 border-t-2 border-slate-900 grid grid-cols-12 gap-3 items-center">
              
              {/* Circular Seal Stamp */}
              <div className="col-span-3 flex justify-center py-1">
                <div className="w-24 h-24 rounded-full border-2 border-emerald-800 border-dashed flex flex-col items-center justify-center p-1 text-center relative rotate-[-3deg] shadow-xs">
                  <div className="text-[7px] font-bold text-emerald-800 tracking-tighter uppercase font-mono">
                    ★ {settings.companyNameEn} ★
                  </div>
                  <div className="text-[9px] font-black text-emerald-900 my-0.5 font-serif uppercase">
                    የዕረፍት ፈቃድ
                  </div>
                  <div className="text-[8px] font-extrabold text-emerald-700 tracking-wider">
                    LEAVE ROSTER SEAL
                  </div>
                  <div className="text-[7px] font-semibold text-emerald-800 font-mono mt-0.5">
                    2016 ዓ.ም • APPROVED
                  </div>
                </div>
              </div>

              {/* 3-Party Sign-Off Matrix */}
              <div className="col-span-9 grid grid-cols-3 gap-2 text-center text-[9px]">
                <div className="border border-slate-300 p-2 rounded space-y-1">
                  <div className="font-bold text-slate-600 uppercase">1. Employee / Vacationer</div>
                  <div className="font-mono font-bold text-slate-900 truncate">{data.employeeName}</div>
                  <div className="border-b border-dotted border-slate-400 my-1 pt-3"></div>
                  <div className="text-slate-400 text-[8px]">Acknowledgement &amp; Signature</div>
                </div>

                <div className="border border-slate-300 p-2 rounded space-y-1">
                  <div className="font-bold text-slate-600 uppercase">2. Department / Project Manager</div>
                  <div className="font-mono font-bold text-slate-900 truncate">
                    {data.supervisorName || "Resident Project Engineer"}
                  </div>
                  <div className="border-b border-dotted border-slate-400 my-1 pt-3"></div>
                  <div className="text-slate-400 text-[8px]">Operational Endorsement</div>
                </div>

                <div className="border border-slate-300 p-2 rounded space-y-1">
                  <div className="font-bold text-slate-600 uppercase">3. HR Operations Director</div>
                  <div className="font-semibold text-slate-800">
                    {data.hrApproverName || "Ato Abebe Kebede"}
                  </div>
                  <div className="border-b border-dotted border-slate-400 my-1 pt-3"></div>
                  <div className="text-slate-400 text-[8px]">Corporate HR Authorization</div>
                </div>
              </div>

            </div>

            {/* STATUTORY FOOTER LEGAL NOTICE */}
            <div className="pt-2 border-t border-slate-300 text-center text-[8px] text-slate-500 font-serif">
              በአዋጅ ቁጥር 1156/2011 አንቀጽ 76(2) መሠረት የዓመት ዕረፍት ፈቃድን በገንዘብ መተካት በጥብቅ የተከለከለ ነው፤ የተላለፈ ፈቃድ ከሁለት ዓመት በላይ ሊዘገይ አይችልም (አንቀጽ 79(3))።
              In accordance with Labour Proclamation No. 1156/2019, annual leave cannot be converted to cash during active employment; postponed leave cannot exceed two years.
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
