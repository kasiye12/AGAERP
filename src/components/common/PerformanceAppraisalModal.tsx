"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Share2,
  Check,
  Building,
  Award,
  Calendar,
  AlertTriangle,
  FileText,
  Clock,
  ShieldCheck,
  User,
  Scale,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  COMPETENCY_DIMENSIONS,
  RATING_BRACKETS,
  calculateWeightedAppraisalScore,
  calculateMeritCompensation,
} from "@/lib/performanceAppraisal";

export interface PerformanceAppraisalData {
  id: string;
  appraisalNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  grade?: string | null;
  hireDate: string;
  basicSalary: number;
  reviewPeriod: string;
  cycleType: string;
  score: number;
  overallRating: string;
  qualityScore: number;
  timelinessScore: number;
  safetyScore: number;
  leadershipScore: number;
  resourceScore: number;
  feedback: string;
  strengths?: string | null;
  improvements?: string | null;
  recommendedAction?: string | null;
  incrementPercent?: number | null;
  bonusAmount?: number | null;
  proposedGrade?: string | null;
  reviewerId: string;
  evaluatorName?: string | null;
  evaluatorTitle?: string | null;
  employeeComments?: string | null;
  status: string;
  dateConducted: string;
}

interface PerformanceAppraisalModalProps {
  data: PerformanceAppraisalData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function PerformanceAppraisalModal({
  data,
  isOpen,
  onClose,
}: PerformanceAppraisalModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const scoreCalculation = calculateWeightedAppraisalScore({
    qualityScore: data.qualityScore,
    timelinessScore: data.timelinessScore,
    safetyScore: data.safetyScore,
    leadershipScore: data.leadershipScore,
    resourceScore: data.resourceScore,
  });

  const ratingBracket = scoreCalculation.ratingBracket;
  const merit = calculateMeritCompensation(
    data.basicSalary,
    data.score,
    data.incrementPercent || undefined,
    data.bonusAmount || undefined
  );

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `AGA Model PR-01 Appraisal: ${data.appraisalNo} - ${data.employeeName} (${data.employeeCode}) - Score: ${data.score}/5.0 (${ratingBracket.labelEn})`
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
            <span className="p-1.5 bg-purple-600/30 rounded-lg text-purple-400">
              <Award className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-wide">
                MODEL PR-01 • Employee Performance Appraisal & Merit Certificate
              </h2>
              <p className="text-[11px] text-slate-400">
                Official Enterprise Merit Evaluation & 360° Competency Scorecard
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white rounded-lg shadow-sm transition-colors cursor-pointer"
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
                  <p>{settings.address} | Corporate HRM</p>
                </div>
              </div>

              {/* Center Column: Bilingual Document Title */}
              <div className="col-span-5 text-center space-y-1 border-x border-slate-200 px-2">
                <span className="inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-purple-50 text-purple-900 rounded border border-purple-200">
                  MODEL PR-01 • ሞዴል ፒአር 01
                </span>
                <h1 className="text-xs sm:text-sm font-black text-slate-900 leading-tight uppercase">
                  Employee Performance Appraisal & Merit Certificate
                </h1>
                <p className="text-[11px] font-bold text-slate-700 font-serif leading-tight">
                  የሠራተኞች የሥራ አፈጻጸም ምዘና እና የደረጃ ዕድገት ማረጋገጫ ሰነድ
                </p>
                <p className="text-[9px] font-semibold text-purple-700">
                  Labour Proclamation No. 1156/2019 Performance Management Code
                </p>
              </div>

              {/* Right Column: Bounded Document Control Box */}
              <div className="col-span-3 text-right space-y-1 text-[10px]">
                <div className="bg-slate-50 border border-slate-300 rounded p-1.5 space-y-0.5 font-mono">
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Appraisal No:</span>
                    <span className="font-bold text-slate-900">{data.appraisalNo}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Period:</span>
                    <span className="font-bold text-purple-900">{data.reviewPeriod}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500">Date (G.C.):</span>
                    <span className="font-semibold text-slate-800">{formatDeterministicDate(data.dateConducted)}</span>
                  </div>
                  <div className="flex justify-between text-[9px]">
                    <span className="text-slate-500 font-serif">ቀን (ዓ.ም):</span>
                    <span className="font-bold text-emerald-800">{formatEthiopianDate(data.dateConducted, "short")}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1: EMPLOYEE MASTER PROFILE */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-purple-700" />
                  1. Appraisee Employee Profile (የተገመገመው ሠራተኛ መረጃ)
                </h4>
                <span className="text-[10px] font-semibold text-slate-500 font-mono">
                  Cycle: {data.cycleType}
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
                  <span className="font-bold text-purple-800 font-mono">{data.employeeCode}</span>
                  <span className="text-[10px] text-slate-500 block">Grade: {data.grade || "Standard Scale"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Department & Role</span>
                  <span className="font-semibold text-slate-800">{data.department}</span>
                  <span className="text-[10px] text-slate-600 block">{data.position}</span>
                </div>
                <div>
                  <span className="text-[10px] font-medium text-slate-500 block">Monthly Basic Salary</span>
                  <span className="font-mono font-bold text-slate-900">
                    {data.basicSalary.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-emerald-700 font-semibold block">
                    Hire: {formatDeterministicDate(data.hireDate)}
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 2: 5-DIMENSION COMPETENCY SCORECARD */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-purple-700" />
                  2. Competency Evaluation Matrix (የአፈጻጸም መመዘኛ ነጥቦች ዝርዝር)
                </h4>
                <span className="text-[10px] font-bold text-purple-800 bg-purple-100/60 px-2 py-0.5 rounded">
                  Scale: 1.0 to 5.0
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <table className="min-w-full text-xs text-left divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[9px] font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Evaluation Dimension (የምዘና ዘርፍ)</th>
                      <th className="py-2.5 px-2 text-center">Weight %</th>
                      <th className="py-2.5 px-2 text-center">Raw Score (1-5)</th>
                      <th className="py-2.5 px-3 text-right">Weighted Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {scoreCalculation.weightedBreakdown.map((row) => (
                      <tr key={row.dimension.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3">
                          <span className="font-bold text-slate-900 font-sans block">{row.dimension.nameEn}</span>
                          <span className="text-[10px] text-slate-500 font-serif block">{row.dimension.nameAm}</span>
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-slate-700">
                          {row.dimension.weight}%
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-purple-800">
                          {row.rawScore.toFixed(1)}
                        </td>
                        <td className="py-2 px-3 text-right font-black text-slate-900">
                          {row.weightedScore.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-purple-50/60 font-sans font-bold border-t-2 border-slate-900 text-xs">
                      <td className="py-2.5 px-3 uppercase text-purple-950 font-black">
                        Cumulative Appraisal Score (አጠቃላይ የውጤት ድምር)
                      </td>
                      <td className="py-2.5 px-2 text-center font-black font-mono">100%</td>
                      <td className="py-2.5 px-2 text-center font-black font-mono text-purple-900">
                        {data.score.toFixed(1)} / 5.0
                      </td>
                      <td className="py-2.5 px-3 text-right font-black font-mono text-sm text-purple-900">
                        {scoreCalculation.percentageScore}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* SECTION 3: OVERALL RATING & CLASSIFICATION */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Official Rating Classification (የሥራ አፈጻጸም ምደባ)
                </span>
                <h3 className="text-base font-black text-slate-900 mt-0.5">
                  {ratingBracket.labelEn}
                </h3>
                <p className="text-xs font-semibold text-purple-800 font-serif">
                  {ratingBracket.labelAm}
                </p>
                <p className="text-[11px] text-slate-600 mt-1 italic max-w-md">
                  {ratingBracket.descriptionEn}
                </p>
              </div>

              <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-slate-300 shadow-xs min-w-[130px]">
                <span className="text-[9px] font-bold uppercase text-slate-400 block">Appraisal Grade</span>
                <span className="text-2xl font-black text-purple-900 font-mono">
                  {data.score.toFixed(1)}
                </span>
                <span className={`mt-1 px-2 py-0.5 rounded text-[9px] font-black uppercase border ${ratingBracket.badgeClass}`}>
                  {data.overallRating}
                </span>
              </div>
            </div>

            {/* SECTION 4: NARRATIVE APPRAISAL & DEVELOPMENT */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-purple-700" />
                  3. Evaluator Narrative & Development (የግምገማ ማጠቃለያና የቀጣይ ዕቅድ)
                </h4>
              </div>

              <div className="space-y-2">
                <div className="p-3 bg-slate-50/60 rounded border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-600 block mb-1">
                    Evaluator Assessment & Operational Contribution:
                  </span>
                  <p className="text-slate-800 leading-relaxed italic">
                    &ldquo;{data.feedback}&rdquo;
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-2.5 bg-emerald-50/50 rounded border border-emerald-200">
                    <span className="text-[10px] font-bold uppercase text-emerald-800 block mb-0.5">
                      Key Demonstrated Strengths:
                    </span>
                    <p className="text-slate-700 text-[11px] leading-relaxed">
                      {data.strengths || "Strong technical workmanship, commitment to project milestones, and positive site team spirit."}
                    </p>
                  </div>
                  <div className="p-2.5 bg-blue-50/50 rounded border border-blue-200">
                    <span className="text-[10px] font-bold uppercase text-blue-800 block mb-0.5">
                      Targeted Developmental / Training Needs:
                    </span>
                    <p className="text-slate-700 text-[11px] leading-relaxed">
                      {data.improvements || "Advanced Primavera P6 / CPM scheduling, heavy plant diagnostics, and advanced ASTM concrete testing."}
                    </p>
                  </div>
                </div>

                {data.employeeComments && (
                  <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-600 block mb-0.5">
                      Appraisee Self-Assessment / Acknowledgment Remarks (የሠራተኛው አስተያየት):
                    </span>
                    <p className="text-slate-800 text-[11px] italic">
                      &ldquo;{data.employeeComments}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 5: ADMINISTRATIVE HR RECOMMENDATIONS & MERIT INCENTIVES */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-purple-700" />
                  4. Administrative HR Decisions & Merit Compensation (የደመወዝ ጭማሪና ማበረታቻ)
                </h4>
                <span className="text-[10px] font-semibold text-slate-500">
                  Approved Actions
                </span>
              </div>

              <div className="p-3 bg-purple-50/40 rounded-xl border border-purple-200 text-xs space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-600 block">Recommended Administrative Decision:</span>
                    <span className="font-black text-slate-900 uppercase tracking-wide">
                      {data.recommendedAction?.replace(/_/g, " ") || merit.recommendedAction.replace(/_/g, " ")}
                    </span>
                    {data.proposedGrade && (
                      <span className="text-purple-700 font-bold block text-[11px]">
                        Promotion Target: {data.proposedGrade}
                      </span>
                    )}
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-[10px] text-slate-500 block">Recommended Salary Increment</span>
                    <span className="text-sm font-black text-emerald-700">
                      +{merit.incrementPercent}% (+{merit.monthlySalaryIncrease.toLocaleString()} ETB/Month)
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-purple-200/80 grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-center">
                  <div className="bg-white p-2 rounded border border-purple-100">
                    <span className="text-[9px] text-slate-500 block">Revised Basic Salary</span>
                    <span className="font-bold text-slate-900">{merit.newBasicSalary.toLocaleString()} ETB</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-purple-100">
                    <span className="text-[9px] text-slate-500 block">Performance Bonus</span>
                    <span className="font-bold text-purple-900">{merit.bonusAmount.toLocaleString()} ETB</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-purple-100 col-span-2 sm:col-span-1">
                    <span className="text-[9px] text-slate-500 block">Annual Merit Economic Delta</span>
                    <span className="font-black text-emerald-700">+{merit.annualEconomicGain.toLocaleString()} ETB</span>
                  </div>
                </div>

                {merit.bonusAmount > 0 && (
                  <div className="p-2 bg-white rounded border border-purple-100 space-y-0.5 text-[10px]">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <span className="font-bold text-slate-900">Incentive Words (EN):</span>
                      <span className="italic">{formatBirrInWordsEn(merit.bonusAmount)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700 font-serif">
                      <span className="font-bold text-slate-900">በቃላት (አማርኛ):</span>
                      <span className="font-semibold text-purple-900">{formatBirrInWordsAm(merit.bonusAmount)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 6: CIRCULAR APPRAISAL SEAL STAMP */}
            <div className="flex justify-center my-3">
              <div className="relative w-36 h-36 rounded-full border-2 border-purple-900/80 p-1 flex items-center justify-center text-center shadow-xs">
                <div className="w-full h-full rounded-full border border-dashed border-purple-800/60 flex flex-col items-center justify-center p-2 text-purple-900">
                  <span className="text-[8px] font-black uppercase tracking-wider">★ {settings.companyNameEn} ★</span>
                  <span className="text-[9px] font-extrabold font-serif mt-0.5">የሥራ አፈጻጸም ምዘና</span>
                  <div className="my-0.5 py-0.5 px-2 bg-purple-900 text-white rounded text-[8px] font-black tracking-widest uppercase">
                    APPRAISAL VERIFIED
                  </div>
                  <span className="text-[8px] font-bold font-mono">MERIT RATING {data.reviewPeriod}</span>
                  <span className="text-[8px] font-black">2016 ዓ.ም</span>
                </div>
              </div>
            </div>

            {/* SECTION 7: 4-PARTY EXECUTIVE SIGN-OFF MATRIX */}
            <div className="space-y-2 pt-2 border-t-2 border-slate-900">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-700 text-center">
                Executive Evaluation Endorsement & Approval Sign-Off (የምዘናው ማረጋገጫ ፊርማዎች)
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                {/* 1. Appraisee Employee */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Appraisee Employee</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የተገመገመው ሠራተኛ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.employeeName}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature & Date</span>
                  </div>
                </div>

                {/* 2. Immediate Appraiser */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Immediate Evaluator</span>
                    <span className="text-slate-500 font-serif text-[9px] block">ቀጥተኛ ገምጋሚ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.evaluatorName || "Resident Engineer"}
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature & Date</span>
                  </div>
                </div>

                {/* 3. Department Head */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Department Head</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የመምሪያ ኃላፊ</span>
                    <span className="text-slate-700 font-medium text-[9px] block truncate mt-1">
                      {data.department} Director
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1 text-[9px]">
                    <span className="text-slate-400 block">Signature & Date</span>
                  </div>
                </div>

                {/* 4. HR Director / GM */}
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex flex-col justify-between h-28">
                  <div>
                    <span className="font-bold text-slate-900 block">Corporate HR Director</span>
                    <span className="text-slate-500 font-serif text-[9px] block">የሰው ኃይል ዳይሬክተር</span>
                    <span className="text-purple-900 font-black text-[9px] block mt-1">
                      MERIT CONFIRMED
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
