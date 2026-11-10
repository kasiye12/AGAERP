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
  Clock,
  ShieldCheck,
  User,
  Scale,
  Award,
  DollarSign,
  HeartPulse,
  Baby,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  LEAVE_REGULATIONS_PROCLAMATION_1156,
  calculateAnnualLeaveEntitlement,
  calculateSickLeavePayTiers,
  calculateTerminationLeavePayout,
} from "@/lib/statutoryLeave";

export interface LeaveCertificateData {
  id: string;
  certificateNo: string;
  appliedAt: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  gender?: string | null;
  hireDate: string;
  basicSalary: number;
  leaveType: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  reason?: string | null;
  status: string;
  // Statutory Medical / Hospital Details
  medicalCertNo?: string | null;
  hospitalName?: string | null;
  isSuspended?: boolean;
  suspendedDate?: string | null;
  suspensionRemarks?: string | null;
  payTierBreakdown?: string | null;
  statutoryArticle?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  remarks?: string | null;
  // Summary balances for the employee
  annualLeaveDaysTaken?: number;
  sickLeaveDaysTaken?: number;
}

interface LeaveRequestCertificateModalProps {
  data: LeaveCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function LeaveRequestCertificateModal({
  data,
  isOpen,
  onClose,
}: LeaveRequestCertificateModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const category = LEAVE_REGULATIONS_PROCLAMATION_1156[data.leaveType] || {
    code: data.leaveType,
    nameEn: data.leaveType,
    nameAm: data.leaveType,
    legalArticle: "Labour Proclamation 1156/2019",
    proclamationRef: "Proclamation No. 1156/2019",
    payPercentage: 100,
    isConsecutiveDays: false,
    statutoryRules: [],
  };

  // Statutory Annual Accrual Calculation
  const tenure = calculateAnnualLeaveEntitlement(data.hireDate, data.startDate || new Date());
  const dailyWage = Number((data.basicSalary / 26).toFixed(2));

  // If Sick Leave, compute 3-tier pay split
  const priorSick = data.sickLeaveDaysTaken || 0;
  const sickTiers =
    data.leaveType === "SICK"
      ? calculateSickLeavePayTiers(priorSick, data.durationDays, data.basicSalary)
      : null;

  // Wage payable for the leave duration
  let estimatedPayableAmount = 0;
  if (data.leaveType === "SICK" && sickTiers) {
    estimatedPayableAmount = sickTiers.estimatedWagePayable;
  } else if (category.payPercentage > 0) {
    estimatedPayableAmount = Number(((dailyWage * data.durationDays * category.payPercentage) / 100).toFixed(2));
  }

  // Termination Payout Assessment for reference
  const remainingAnnualBalance = Math.max(0, tenure.statutoryDays - (data.annualLeaveDaysTaken || 0));
  const terminationPayout = calculateTerminationLeavePayout(data.basicSalary, remainingAnnualBalance);

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `AGA Model LR-01 Certificate: ${data.certificateNo} - ${data.employeeName} (${data.employeeCode}) - ${data.leaveType} (${data.durationDays} Days)`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Action Bar (Hidden during printing) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white print:hidden border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-600/30 rounded-lg text-blue-400">
              <FileText className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-wide">
                MODEL LR-01 • Statutory Leave Application & Approval Order
              </h2>
              <p className="text-[11px] text-slate-400">
                Official Ethiopian Labour Proclamation No. 1156/2019 Document Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy Reference"}
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-sm transition-colors cursor-pointer"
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

        {/* Printable Document Container */}
        <div className="overflow-y-auto p-6 sm:p-8 bg-white print:p-0 print:overflow-visible text-slate-900 font-sans">
          <div className="space-y-6 max-w-3xl mx-auto border border-slate-300 p-6 sm:p-8 rounded-xl shadow-xs print:border-none print:shadow-none print:p-0">

            {/* 3-COLUMN BOUNDED HEADER */}
            <div className="grid grid-cols-12 gap-3 items-center border-b-2 border-slate-900 pb-5">
              {/* Left Column: Corporate Logo & Master Info */}
              <div className="col-span-4 space-y-1">
                <div className="flex items-center gap-2">
                  <CompanyLogo size={40} className="shrink-0 shadow-xs" />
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
                  <p>{settings.address} | Head Office HRM</p>
                </div>
              </div>

              {/* Center Column: Bilingual Document Title */}
              <div className="col-span-5 text-center space-y-1 border-x border-slate-200 px-2">
                <span className="inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-blue-50 text-blue-900 rounded border border-blue-200">
                  MODEL LR-01 • ሞዴል ኤልአር 01
                </span>
                <h1 className="text-xs sm:text-sm font-black text-slate-900 leading-tight uppercase">
                  Statutory Leave Application & Approval Certificate
                </h1>
                <p className="text-[11px] font-bold text-slate-700 font-serif leading-tight">
                  የሠራተኛ ሕጋዊ ፈቃድ ማመልከቻ፣ የአገልግሎት ስሌትና የፈቃድ አሰጣጥ ትእዛዝ ሰነድ
                </p>
                <p className="text-[9px] font-semibold text-blue-700">
                  Ethiopian Labour Proclamation No. 1156/2019 (Articles 76–88)
                </p>
              </div>

              {/* Right Column: Bounded Document Control Box */}
              <div className="col-span-3 text-right space-y-1 text-[10px]">
                <div className="bg-slate-50 border border-slate-300 rounded p-1.5 space-y-0.5 font-mono">
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Order No:</span>
                    <span className="font-bold text-slate-900">{data.certificateNo}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Date (G.C.):</span>
                    <span className="font-semibold text-slate-800">{formatDeterministicDate(data.appliedAt)}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500 font-serif">ቀን (ዓ.ም):</span>
                    <span className="font-bold text-emerald-800">{formatEthiopianDate(data.appliedAt, "short")}</span>
                  </div>
                  <div className="flex justify-between text-[9px] pt-0.5 border-t border-slate-200">
                    <span className="text-slate-500">Status:</span>
                    <span
                      className={`font-black uppercase ${
                        data.status === "APPROVED"
                          ? "text-emerald-700"
                          : data.status === "REJECTED"
                          ? "text-rose-700"
                          : "text-amber-700"
                      }`}
                    >
                      {data.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1: EMPLOYEE MASTER PROFILE & STATUTORY TENURE ACCRUAL */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-700" />
                  1. Employee Profile & Statutory Tenure (የሠራተኛው መረጃና የአገልግሎት ዘመን)
                </h4>
                <span className="text-[10px] font-semibold text-slate-500 font-mono">
                  Labour Code Art. 77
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
                  <span className="font-bold text-blue-800 font-mono">{data.employeeCode}</span>
                  <span className="text-[10px] text-slate-500 block">Gender: {data.gender || "Unspecified"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Department & Role</span>
                  <span className="font-semibold text-slate-800">{data.department}</span>
                  <span className="text-[10px] text-slate-600 block">{data.position}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Engagement / Hire Date</span>
                  <span className="font-mono text-slate-900">{formatDeterministicDate(data.hireDate)}</span>
                  <span className="text-[10px] font-bold text-emerald-800 block">
                    {formatEthiopianDate(data.hireDate, "short")} ዓ.ም
                  </span>
                </div>
              </div>

              {/* Service Accrual Matrix */}
              <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-200/80 text-xs space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    Completed Service Length: <strong>{tenure.tenureYears} Years, {tenure.completedMonths % 12} Months</strong>
                  </span>
                  <span className="font-bold text-blue-900 font-mono">
                    Basic Monthly Wage: {data.basicSalary.toLocaleString()} ETB ({dailyWage.toLocaleString()} ETB/Day)
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1 border-t border-blue-200/60 text-center font-mono">
                  <div className="bg-white p-1.5 rounded border border-blue-100">
                    <span className="text-[9px] text-slate-500 block">Base Quota (Yr 1)</span>
                    <span className="font-bold text-slate-900">16 Working Days</span>
                  </div>
                  <div className="bg-white p-1.5 rounded border border-blue-100">
                    <span className="text-[9px] text-slate-500 block">Tenure Bonus (+1d/2yrs)</span>
                    <span className="font-bold text-blue-700">+{tenure.tenureBonusDays} Days</span>
                  </div>
                  <div className="bg-white p-1.5 rounded border border-blue-100">
                    <span className="text-[9px] text-slate-500 block">Total Statutory Quota</span>
                    <span className="font-black text-blue-900">{tenure.statutoryDays} Working Days</span>
                  </div>
                  <div className="bg-white p-1.5 rounded border border-blue-100">
                    <span className="text-[9px] text-slate-500 block">Available Remaining</span>
                    <span className="font-black text-emerald-700">{remainingAnnualBalance} Days</span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-600 italic">
                  <strong>Statutory Basis:</strong> {tenure.formulaExplanation}
                </p>
              </div>
            </div>

            {/* SECTION 2: LEAVE REQUISITION & STATUTORY CLASSIFICATION */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-700" />
                  2. Leave Requisition & Legal Classification (የፈቃድ ጥያቄና ሕጋዊ ምደባ)
                </h4>
                <span className="text-[10px] font-bold text-blue-800 bg-blue-100/60 px-2 py-0.5 rounded">
                  {category.proclamationRef}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                  <span className="text-[10px] font-medium text-slate-500 block">Requested Leave Type</span>
                  <span className="font-bold text-slate-900 text-xs block">{category.nameEn}</span>
                  <span className="text-[10px] font-semibold text-blue-900 font-serif block">{category.nameAm}</span>
                  <span className="text-[9px] text-slate-500 font-mono block mt-0.5">Code: {data.leaveType}</span>
                </div>

                <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                  <span className="text-[10px] font-medium text-slate-500 block">Absence Schedule (G.C.)</span>
                  <span className="font-mono font-bold text-slate-900 block">
                    {formatDeterministicDate(data.startDate)} to {formatDeterministicDate(data.endDate)}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-800 block mt-0.5 font-serif">
                    ከ {formatEthiopianDate(data.startDate, "short")} እስከ {formatEthiopianDate(data.endDate, "short")} ዓ.ም
                  </span>
                </div>

                <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-center flex flex-col justify-center">
                  <span className="text-[10px] font-medium text-slate-500 block">Duration of Absence</span>
                  <span className="text-lg font-black text-blue-900 font-mono">
                    {data.durationDays} {data.durationDays === 1 ? "Day" : "Days"}
                  </span>
                  <span className="text-[9px] text-slate-500 block">
                    {category.isConsecutiveDays ? "Consecutive Days (ተከታታይ ቀናት)" : "Working Days (የሥራ ቀናት)"}
                  </span>
                </div>
              </div>

              {/* Justification & Duty Handover */}
              <div className="bg-slate-50/50 p-2.5 rounded border border-slate-200 text-xs space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-600 block">
                  Handover Notes & Absence Justification (የሥራ ርክክብ እና ምክንያት):
                </span>
                <p className="text-slate-800 italic leading-relaxed">
                  &ldquo;{data.reason || "Standard statutory leave requested in compliance with company HR schedule and Labour Proclamation No. 1156/2019."}&rdquo;
                </p>
              </div>

              {/* SICK LEAVE MEDICAL CERTIFICATE ATTESTATION (Art. 85) */}
              {data.leaveType === "SICK" && (
                <div className="p-3 bg-rose-50/60 rounded border border-rose-200 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-rose-800 font-bold text-[11px]">
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>Statutory Medical Certification under Article 85(2)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-mono text-[10px]">
                    <div>
                      <span className="text-slate-500 block">Medical Certificate No:</span>
                      <span className="font-bold text-slate-900">{data.medicalCertNo || "MED-CERT-VERIFIED"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Recognized Facility:</span>
                      <span className="font-semibold text-slate-900">{data.hospitalName || "General Hospital / Accredited Clinic"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">12-Month Sickness Record:</span>
                      <span className="font-bold text-rose-700">{priorSick + data.durationDays} / 180 Days Cap</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ARTICLE 84 INPATIENT HOSPITALIZATION SUSPENSION NOTICE */}
              {data.isSuspended && (
                <div className="p-3 bg-amber-50 rounded border border-amber-300 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-900 font-bold text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                    <span>Article 84: Inpatient Hospitalization Leave Suspension Applied</span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-tight">
                    Annual leave suspended on {data.suspendedDate ? formatDeterministicDate(data.suspendedDate) : "hospital admission date"} due to certified inpatient hospital treatment. Converted to Sick Leave with equivalent annual leave balance preserved.
                  </p>
                  {data.suspensionRemarks && (
                    <p className="text-[10px] text-slate-600 italic">Medical Note: {data.suspensionRemarks}</p>
                  )}
                </div>
              )}
            </div>

            {/* SECTION 3: STATUTORY REMUNERATION & WAGE ASSESSMENT */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-blue-700" />
                  3. Statutory Remuneration & Wage Assessment (የደመወዝ ክፍያና የፋይናንስ ስሌት)
                </h4>
                <span className="text-[10px] font-semibold text-slate-500">
                  Labour Code Art. 80, 86 & 88
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2 text-xs">
                {/* Sick Leave 3-Tier Breakdown if SICK */}
                {data.leaveType === "SICK" && sickTiers ? (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-600 block">
                      Article 86 Statutory 3-Tier Pay Allocation:
                    </span>
                    <div className="grid grid-cols-3 gap-2 text-center font-mono">
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-[9px] text-slate-500 block">Tier 1 (100% Pay)</span>
                        <span className="font-bold text-emerald-700">{sickTiers.tier1Days100Percent} Days</span>
                        <span className="text-[9px] text-slate-400 block">1st Month</span>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-[9px] text-slate-500 block">Tier 2 (50% Pay)</span>
                        <span className="font-bold text-amber-700">{sickTiers.tier2Days50Percent} Days</span>
                        <span className="text-[9px] text-slate-400 block">Next 2 Months</span>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-[9px] text-slate-500 block">Tier 3 (0% Unpaid)</span>
                        <span className="font-bold text-rose-700">{sickTiers.tier3DaysUnpaid} Days</span>
                        <span className="text-[9px] text-slate-400 block">Next 3 Months</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-600">Statutory Compensation Rate:</span>
                    <span className="font-bold text-slate-900">
                      {category.payPercentage}% Regular Wage ({category.payPercentage === 100 ? "Full Pay / ሙሉ ደመወዝ" : "Unpaid / ያለ ደመወዝ"})
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <div>
                    <span className="text-slate-600">Estimated Wages Payable during Leave:</span>
                    <span className="text-sm font-black text-slate-900 font-mono block sm:inline sm:ml-2">
                      {estimatedPayableAmount.toLocaleString()} ETB
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 italic">
                    Daily Wage Base: {dailyWage.toLocaleString()} ETB / Day
                  </div>
                </div>

                {/* Amount in words */}
                {estimatedPayableAmount > 0 && (
                  <div className="p-2 bg-white rounded border border-slate-200 space-y-0.5 text-[10px]">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <span className="font-bold text-slate-900">Amount in Words (EN):</span>
                      <span className="italic">{formatBirrInWordsEn(estimatedPayableAmount)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700 font-serif">
                      <span className="font-bold text-slate-900">በቃላት (አማርኛ):</span>
                      <span className="font-semibold text-blue-900">{formatBirrInWordsAm(estimatedPayableAmount)}</span>
                    </div>
                  </div>
                )}

                {/* Statutory Article 80(1) Notice */}
                <div className="text-[10px] text-slate-500 bg-white p-2 rounded border border-slate-200 leading-tight">
                  <strong>Statutory Guarantee (Article 80(1)):</strong> Under Ethiopian Labour Proclamation No. 1156/2019, any agreement by a worker to waive annual leave or replace it with a cash payout during active service is <strong>strictly null and void</strong>. Cash compensation ({terminationPayout.formula}) is legally restricted exclusively to final contract termination under Article 80(2).
                </div>
              </div>
            </div>

            {/* SECTION 4: CIRCULAR SEAL STAMP */}
            <div className="flex justify-center my-3">
              <div className="relative w-36 h-36 rounded-full border-2 border-blue-900/80 p-1 flex items-center justify-center text-center shadow-xs">
                <div className="w-full h-full rounded-full border border-dashed border-blue-800/60 flex flex-col items-center justify-center p-2 text-blue-900">
                  <span className="text-[8px] font-black uppercase tracking-wider">★ {settings.companyNameEn} ★</span>
                  <span className="text-[9px] font-extrabold font-serif mt-0.5">የሰው ኃብት አስተዳደር</span>
                  <div className="my-0.5 py-0.5 px-2 bg-blue-900 text-white rounded text-[8px] font-black tracking-widest uppercase">
                    {data.status === "APPROVED" ? "APPROVED" : "REVIEWED"}
                  </div>
                  <span className="text-[8px] font-bold font-mono">LABOUR CODE 1156/2019</span>
                  <span className="text-[8px] font-black">2016 ዓ.ም</span>
                </div>
              </div>
            </div>

            {/* SECTION 5: 4-PARTY EXECUTIVE SIGN-OFF MATRIX */}
            <div className="space-y-2 pt-2 border-t-2 border-slate-900">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-700 text-center">
                Statutory Sign-Off & Verification Matrix (የስምምነትና የማረጋገጫ ፊርማዎች)
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                {/* 1. Applicant */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Applicant Employee</span>
                    <span className="text-slate-500 font-serif text-[9px] block">ያመለከተው ሠራተኛ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.employeeName}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature & Date</span>
                  </div>
                </div>

                {/* 2. Site / Dept Supervisor */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Immediate Supervisor</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የሥራ ቦታ ኃላፊ / መሃንዲስ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.department} Head
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature & Date</span>
                  </div>
                </div>

                {/* 3. HR Operations Officer */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">HR Accrual Officer</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የሰው ኃብት ኦፊሰር</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.reviewedBy || "HR Officer"}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature & Date</span>
                  </div>
                </div>

                {/* 4. HR Director / General Manager */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">HR Director / GM</span>
                    <span className="text-slate-500 font-serif text-[9px] block">ዋና ሥራ አስኪያጅ</span>
                    <span className="text-emerald-700 font-black text-[9px] block mt-1">
                      {data.status === "APPROVED" ? "AUTHORIZATION GRANTED" : "PENDING"}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Seal & Date</span>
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
