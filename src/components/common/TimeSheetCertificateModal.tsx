"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Share2,
  Check,
  Building,
  Clock,
  Calendar,
  AlertTriangle,
  FileText,
  User,
  Scale,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  MapPin,
} from "lucide-react";
import { CompanyLogo } from "./CompanyLogo";
import { useCompanySettings } from "./useCompanySettings";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  STATUTORY_OVERTIME_TIERS,
  calculateStatutoryOvertime,
  calculateRegularHourlyRate,
} from "@/lib/statutoryOvertime";

export interface TimeSheetCertificateData {
  id: string;
  timesheetNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  projectName?: string | null;
  workLocation?: string | null;
  month: number;
  year: number;
  periodName: string;
  basicSalary: number;
  scheduledDays: number;
  daysPresent: number;
  daysOnLeave: number;
  daysAbsent: number;
  regularHours: number;
  dayOtHours: number;
  nightOtHours: number;
  restDayOtHours: number;
  holidayOtHours: number;
  totalOtHours: number;
  hourlyRate: number;
  dayOtPay: number;
  nightOtPay: number;
  restDayOtPay: number;
  holidayOtPay: number;
  grossOtPay: number;
  dutyDescription?: string | null;
  timekeeperName?: string | null;
  supervisorName?: string | null;
  remarks?: string | null;
  status: string;
  syncedToPayroll: boolean;
  dateGenerated: string;
}

interface TimeSheetCertificateModalProps {
  data: TimeSheetCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TimeSheetCertificateModal({
  data,
  isOpen,
  onClose,
}: TimeSheetCertificateModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const calculation = calculateStatutoryOvertime(data.basicSalary, {
    dayOtHours: data.dayOtHours,
    nightOtHours: data.nightOtHours,
    restDayOtHours: data.restDayOtHours,
    holidayOtHours: data.holidayOtHours,
  });

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `OF/AGA/HR/01 Timesheet: ${data.timesheetNo} - ${data.employeeName} (${data.employeeCode}) - Period: ${data.periodName} - OT: ${data.totalOtHours} hrs (${data.grossOtPay.toLocaleString()} ETB)`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Action Bar (Hidden in print) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white print:hidden border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-amber-600/30 rounded-lg text-amber-400">
              <Clock className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-wide">
                MODEL TS-01 • Monthly Site Timesheet &amp; Overtime Certificate
              </h2>
              <p className="text-[11px] text-slate-400">
                Labour Proclamation No. 1156/2019 Articles 61–68 Statutory Code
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors ml-1"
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
                <span className="inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-amber-50 text-amber-900 rounded border border-amber-200">
                  MODEL TS-01 • ሞዴል ቲኤስ 01
                </span>
                <h1 className="text-xs sm:text-sm font-black text-slate-900 leading-tight uppercase">
                  Monthly Site Timesheet &amp; Overtime Voucher
                </h1>
                <p className="text-[11px] font-bold text-slate-700 font-serif leading-tight">
                  የወርሃዊ የሥራ ሰዓት መቆጣጠሪያ እና የትርፍ ሰዓት ክፍያ ማረጋገጫ ሰነድ
                </p>
                <p className="text-[9px] font-semibold text-amber-800">
                  Labour Proclamation No. 1156/2019 Articles 61–68 Statutory Code
                </p>
              </div>

              {/* Right Column: Bounded Document Control Box */}
              <div className="col-span-3 text-right space-y-1 text-[10px]">
                <div className="bg-slate-50 border border-slate-300 rounded p-1.5 space-y-0.5 font-mono">
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Timesheet No:</span>
                    <span className="font-bold text-slate-900">{data.timesheetNo}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Period:</span>
                    <span className="font-bold text-amber-900">{data.periodName}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Date (G.C.):</span>
                    <span className="font-semibold text-slate-800">{formatDeterministicDate(data.dateGenerated)}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500 font-serif">ቀን (ዓ.ም):</span>
                    <span className="font-bold text-emerald-800">{formatEthiopianDate(data.dateGenerated, "short")}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1: EMPLOYEE MASTER & SITE ASSIGNMENT */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-700" />
                  1. Appointee Employee &amp; Site Assignment (የሠራተኛው እና የሥራ ቦታው መረጃ)
                </h4>
                <span className="text-[10px] font-semibold text-slate-500 font-mono">
                  Month {data.month}/{data.year}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Employee Full Name</span>
                  <span className="font-bold text-slate-900">{data.employeeName}</span>
                  {data.employeeNameAmharic && (
                    <span className="text-[10px] text-slate-600 block font-serif">{data.employeeNameAmharic}</span>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Badge / Payroll ID</span>
                  <span className="font-bold text-amber-800 font-mono">{data.employeeCode}</span>
                  <span className="text-[10px] text-slate-500 block">{data.position}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Project Site &amp; Station</span>
                  <span className="font-semibold text-slate-800">{data.projectName || "General Site Operations"}</span>
                  <span className="text-[10px] text-slate-600 block truncate">{data.workLocation || "Main Project Compound"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Basic Salary &amp; Rate</span>
                  <span className="font-mono font-bold text-slate-900">
                    {data.basicSalary.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-emerald-700 font-mono font-semibold block">
                    {data.hourlyRate.toFixed(2)} ETB/Hr (208 Hr Divisor)
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 2: ATTENDANCE & REGULAR HOURS SUMMARY */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-700" />
                  2. Attendance &amp; Productive Hours Summary (የመደበኛ የሥራ ቀናትና ሰዓታት ማጠቃለያ)
                </h4>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100/60 px-2 py-0.5 rounded">
                  Statutory 8 Hrs/Day (Art. 61)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono text-xs">
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                  <span className="text-[9px] text-slate-500 uppercase block">Scheduled Days</span>
                  <span className="font-bold text-slate-900 text-sm">{data.scheduledDays} Days</span>
                </div>
                <div className="p-2.5 bg-emerald-50/60 rounded border border-emerald-200">
                  <span className="text-[9px] text-emerald-800 uppercase block">Days Present</span>
                  <span className="font-bold text-emerald-900 text-sm">{data.daysPresent} Days</span>
                </div>
                <div className="p-2.5 bg-blue-50/60 rounded border border-blue-200">
                  <span className="text-[9px] text-blue-800 uppercase block">Approved Leave</span>
                  <span className="font-bold text-blue-900 text-sm">{data.daysOnLeave} Days</span>
                </div>
                <div className="p-2.5 bg-rose-50/60 rounded border border-rose-200">
                  <span className="text-[9px] text-rose-800 uppercase block">Absent Days</span>
                  <span className="font-bold text-rose-900 text-sm">{data.daysAbsent} Days</span>
                </div>
                <div className="p-2.5 bg-amber-50/60 rounded border border-amber-200 col-span-2 sm:col-span-1">
                  <span className="text-[9px] text-amber-800 uppercase block">Productive Hours</span>
                  <span className="font-black text-amber-950 text-sm">{Number(data.regularHours).toFixed(1)} Hrs</span>
                </div>
              </div>
            </div>

            {/* SECTION 3: 4-TIER STATUTORY OVERTIME MULTIPLIER MATRIX */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-amber-700" />
                  3. 4-Tier Statutory Overtime Multiplier Matrix (የትርፍ ሰዓት ክፍያ ስሌት ሰንጠረዥ)
                </h4>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100/60 px-2 py-0.5 rounded">
                  Proclamation 1156/2019 Art. 68
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <table className="min-w-full text-xs text-left divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[9px] font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Statutory Overtime Category (የትርፍ ሰዓት ዓይነት)</th>
                      <th className="py-2.5 px-2">Legal Basis / Window</th>
                      <th className="py-2.5 px-2 text-center">Multiplier</th>
                      <th className="py-2.5 px-2 text-center">Logged Hours</th>
                      <th className="py-2.5 px-2 text-center">Effective Weighted</th>
                      <th className="py-2.5 px-3 text-right">Overtime Pay (ETB)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {/* Tier 1: Day OT */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="py-2 px-3">
                        <span className="font-bold text-slate-900 font-sans block">{STATUTORY_OVERTIME_TIERS.DAY.nameEn}</span>
                        <span className="text-[10px] text-slate-500 font-serif block">{STATUTORY_OVERTIME_TIERS.DAY.nameAm}</span>
                      </td>
                      <td className="py-2 px-2 text-[10px] text-slate-600 font-sans">
                        <span className="font-semibold text-blue-700 block">{STATUTORY_OVERTIME_TIERS.DAY.statutoryArticle}</span>
                        <span>06:00 AM – 10:00 PM</span>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800">
                        1.25x (125%)
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-blue-800">
                        {Number(data.dayOtHours).toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-700">
                        {calculation.tiers.day.effectiveWeightedHours.toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-3 text-right font-black text-slate-900">
                        {calculation.tiers.day.totalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>

                    {/* Tier 2: Night OT */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="py-2 px-3">
                        <span className="font-bold text-slate-900 font-sans block">{STATUTORY_OVERTIME_TIERS.NIGHT.nameEn}</span>
                        <span className="text-[10px] text-slate-500 font-serif block">{STATUTORY_OVERTIME_TIERS.NIGHT.nameAm}</span>
                      </td>
                      <td className="py-2 px-2 text-[10px] text-slate-600 font-sans">
                        <span className="font-semibold text-purple-700 block">{STATUTORY_OVERTIME_TIERS.NIGHT.statutoryArticle}</span>
                        <span>10:00 PM – 06:00 AM</span>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800">
                        1.50x (150%)
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-purple-800">
                        {Number(data.nightOtHours).toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-700">
                        {calculation.tiers.night.effectiveWeightedHours.toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-3 text-right font-black text-slate-900">
                        {calculation.tiers.night.totalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>

                    {/* Tier 3: Rest Day OT */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="py-2 px-3">
                        <span className="font-bold text-slate-900 font-sans block">{STATUTORY_OVERTIME_TIERS.REST_DAY.nameEn}</span>
                        <span className="text-[10px] text-slate-500 font-serif block">{STATUTORY_OVERTIME_TIERS.REST_DAY.nameAm}</span>
                      </td>
                      <td className="py-2 px-2 text-[10px] text-slate-600 font-sans">
                        <span className="font-semibold text-amber-700 block">{STATUTORY_OVERTIME_TIERS.REST_DAY.statutoryArticle}</span>
                        <span>Sundays / Weekly Rest</span>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800">
                        2.00x (200%)
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-amber-800">
                        {Number(data.restDayOtHours).toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-700">
                        {calculation.tiers.restDay.effectiveWeightedHours.toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-3 text-right font-black text-slate-900">
                        {calculation.tiers.restDay.totalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>

                    {/* Tier 4: Public Holiday OT */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="py-2 px-3">
                        <span className="font-bold text-slate-900 font-sans block">{STATUTORY_OVERTIME_TIERS.HOLIDAY.nameEn}</span>
                        <span className="text-[10px] text-slate-500 font-serif block">{STATUTORY_OVERTIME_TIERS.HOLIDAY.nameAm}</span>
                      </td>
                      <td className="py-2 px-2 text-[10px] text-slate-600 font-sans">
                        <span className="font-semibold text-rose-700 block">{STATUTORY_OVERTIME_TIERS.HOLIDAY.statutoryArticle}</span>
                        <span>Gazetted National Holidays</span>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800">
                        2.50x (250%)
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-rose-800">
                        {Number(data.holidayOtHours).toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-700">
                        {calculation.tiers.holiday.effectiveWeightedHours.toFixed(1)} hrs
                      </td>
                      <td className="py-2 px-3 text-right font-black text-slate-900">
                        {calculation.tiers.holiday.totalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>

                    {/* Cumulative Totals Row */}
                    <tr className="bg-amber-50/70 font-sans font-bold border-t-2 border-slate-900 text-xs">
                      <td className="py-2.5 px-3 uppercase text-amber-950 font-black">
                        Total Statutory Overtime Payable (ጠቅላላ የትርፍ ሰዓት ክፍያ ድምር)
                      </td>
                      <td className="py-2.5 px-2 text-[10px] text-amber-800">
                        Weighted Index: {calculation.averageMultiplier}x
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-amber-900">
                        Composite
                      </td>
                      <td className="py-2.5 px-2 text-center font-black font-mono text-amber-950">
                        {calculation.totalRawOtHours.toFixed(1)} hrs
                      </td>
                      <td className="py-2.5 px-2 text-center font-black font-mono text-slate-900">
                        {calculation.totalEffectiveHours.toFixed(1)} hrs
                      </td>
                      <td className="py-2.5 px-3 text-right font-black font-mono text-sm text-emerald-800">
                        {calculation.grossOtPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* SECTION 4: REMUNERATION TOTALS & WRITTEN BIRR CERTIFICATION */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-amber-700" />
                  4. Remuneration Integration &amp; Written Amount (የክፍያ ማረጋገጫ በቃላት)
                </h4>
                <span className="text-[10px] font-semibold text-emerald-700">
                  {data.syncedToPayroll ? "✓ Synchronized to Monthly Payroll" : "Pending Payroll Run"}
                </span>
              </div>

              <div className="p-3.5 bg-amber-50/40 rounded-xl border border-amber-200 text-xs space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-center">
                  <div className="bg-white p-2.5 rounded border border-amber-100">
                    <span className="text-[9px] text-slate-500 uppercase block">Basic Monthly Salary</span>
                    <span className="font-bold text-slate-900 text-sm">
                      {data.basicSalary.toLocaleString()} ETB
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded border border-amber-100">
                    <span className="text-[9px] text-amber-800 uppercase block font-bold">Gross Overtime Pay</span>
                    <span className="font-black text-amber-900 text-sm">
                      +{calculation.grossOtPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded border border-amber-100">
                    <span className="text-[9px] text-emerald-800 uppercase block font-bold">Total Gross Earnings</span>
                    <span className="font-black text-emerald-700 text-sm">
                      {calculation.totalEarningsWithSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>

                <div className="p-2.5 bg-white rounded border border-amber-100 space-y-1 text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <span className="font-bold text-slate-900">Overtime Amount (EN):</span>
                    <span className="italic">{formatBirrInWordsEn(calculation.grossOtPay)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700 font-serif">
                    <span className="font-bold text-slate-900">የትርፍ ሰዓት ክፍያ በቃላት (አማርኛ):</span>
                    <span className="font-semibold text-amber-900">{formatBirrInWordsAm(calculation.grossOtPay)}</span>
                  </div>
                </div>

                {calculation.complianceWarning && (
                  <div className="p-2 bg-amber-100/70 border border-amber-300 rounded text-[10px] text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                    <span>{calculation.complianceWarning}</span>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 5: CIRCULAR SITE TIMEKEEPING SEAL STAMP */}
            <div className="flex justify-center my-3">
              <div className="relative w-36 h-36 rounded-full border-2 border-amber-900/80 p-1 flex items-center justify-center text-center shadow-xs">
                <div className="w-full h-full rounded-full border border-dashed border-amber-800/60 flex flex-col items-center justify-center p-2 text-amber-900">
                  <span className="text-[8px] font-black uppercase tracking-wider">★ {settings.companyNameEn} ★</span>
                  <span className="text-[9px] font-extrabold font-serif mt-0.5">የሥራ ሰዓትና ትርፍ ሰዓት</span>
                  <div className="my-0.5 py-0.5 px-2 bg-amber-900 text-white rounded text-[8px] font-black tracking-widest uppercase">
                    TIMESHEET VERIFIED
                  </div>
                  <span className="text-[8px] font-bold font-mono">SITE TIMEKEEPING</span>
                  <span className="text-[8px] font-black">2016 ዓ.ም</span>
                </div>
              </div>
            </div>

            {/* SECTION 6: 4-PARTY SITE & EXECUTIVE SIGN-OFF MATRIX */}
            <div className="space-y-2 pt-2 border-t-2 border-slate-900">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-700 text-center">
                Site Attendance Verification &amp; Statutory Approval Matrix (የሰነዱ ማረጋገጫ ፊርማዎች)
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                {/* 1. Appointee Worker */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Appointee Employee</span>
                    <span className="text-slate-500 font-serif text-[9px] block">ሠራተኛ / ኦፕሬተር</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.employeeName}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 2. Site Timekeeper */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Site Timekeeper</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የሳይት ሰዓት መዛኝ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.timekeeperName || "Site Attendance Clerk"}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 3. Project Resident Engineer */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Project Resident Engineer</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የፕሮጀክት መሃንዲስ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.supervisorName || "Senior Project Manager"}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature &amp; Date</span>
                  </div>
                </div>

                {/* 4. HR Payroll Director */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Corporate Payroll Director</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የደመወዝ አስተዳደር</span>
                    <span className="text-amber-900 font-black text-[9px] block mt-1">
                      PAYROLL ENDORSED
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Seal &amp; Date</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Statutory Authentication & Verification Footer */}
            <div className="pt-3 mt-2 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[9px] text-slate-500 font-mono">
              <div>
                Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
              </div>
              <div className="text-right">
                Doc Ref: {data.timesheetNo} • Labor Procl. 1156/2019
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
