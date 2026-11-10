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
  AlertOctagon,
  Activity,
  HeartPulse,
  BadgeAlert,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  INCIDENT_SEVERITY_LEVELS,
  INJURY_NATURE_CATEGORIES,
  BODY_PARTS_AFFECTED,
  IMMEDIATE_CAUSES,
  ROOT_CAUSES,
  checkMoLSANotificationStatus,
} from "@/lib/statutorySafety";

export interface SafetyIncidentCertificateData {
  id: string;
  incidentNo: string;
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
  incidentDate: string;
  incidentDateEth: string;
  timeOfDay: string;
  exactLocation: string;
  shiftType: string;
  severity: string;
  injuryNature: string;
  bodyPartAffected: string;
  incidentDescription: string;
  immediateCauses: string;
  rootCauses: string;
  correctiveActions: string;
  preventativeMeasures: string;
  treatingHospital?: string | null;
  attendingPhysician?: string | null;
  medicalCertificateNo?: string | null;
  disabilityPercentage?: number | null;
  lostWorkDays: number;
  estimatedCompensation?: number | null;
  molsaNotified: boolean;
  molsaNoticeDate?: string | null;
  molsaReferenceNo?: string | null;
  safetyOfficerName: string;
  residentEngineerName: string;
  status: string;
  createdAt: string;
}

interface SafetyIncidentReportModalProps {
  data: SafetyIncidentCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SafetyIncidentReportModal({
  data,
  isOpen,
  onClose,
}: SafetyIncidentReportModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const severityDef = INCIDENT_SEVERITY_LEVELS[data.severity] || INCIDENT_SEVERITY_LEVELS.NEAR_MISS;
  const injuryDef = INJURY_NATURE_CATEGORIES[data.injuryNature];
  const bodyPartDef = BODY_PARTS_AFFECTED[data.bodyPartAffected];
  const immediateCauseDef = IMMEDIATE_CAUSES[data.immediateCauses];
  const rootCauseDef = ROOT_CAUSES[data.rootCauses];

  const molsaStatus = checkMoLSANotificationStatus(
    new Date(data.incidentDate),
    data.molsaNotified,
    data.molsaNoticeDate ? new Date(data.molsaNoticeDate) : null
  );

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `Accident Report Ref: ${data.incidentNo}\nEmployee: ${data.employeeName} (${data.employeeCode})\nSeverity: ${severityDef.nameEn}\nDate: ${data.incidentDateEth} (${data.incidentDate})\nSite: ${data.projectName || data.exactLocation}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const compAmount = data.estimatedCompensation || 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-4 print:my-0 print:border-none print:shadow-none print:w-full print:max-w-none text-slate-800 dark:text-slate-100">
        
        {/* ACTION BAR (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 print:hidden">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-400 rounded-lg">
              <AlertOctagon className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>Model SAF-01 Statutory Accident Notification &amp; Investigation</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                  {data.incidentNo}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                የሥራ ላይ አደጋ እና ጉዳት ሪፖርት ማሳወቂያ ሰነድ (አዋጅ ቁጥር 1156/2019 ክፍል 7)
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
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Model SAF-01</span>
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
                  <div>HSE Dept • Health &amp; Safety Division</div>
                </div>
              </div>

              {/* Center Column: Formal Document Title */}
              <div className="col-span-6 text-center space-y-0.5">
                <h4 className="text-[9px] font-bold uppercase tracking-widest text-slate-600 font-serif">
                  Federal Democratic Republic of Ethiopia • Labour Proclamation No. 1156/2019 Part 7
                </h4>
                <h1 className="text-sm sm:text-base font-black uppercase tracking-wide text-slate-950 font-serif">
                  STATUTORY OCCUPATIONAL ACCIDENT &amp; INJURY REPORT
                </h1>
                <h2 className="text-xs font-bold text-slate-700 font-serif">
                  የሥራ ላይ አደጋ፣ የአካል ጉዳት እና የደህንነት ምርመራ ማሳወቂያ ሠነድ
                </h2>
                <div className="inline-block mt-1 px-3 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 border border-slate-300 text-slate-800">
                  Form Model SAF-01 (ሞዴል ሳፍ 01) • Statutory MoLS Compliance Form
                </div>
              </div>

              {/* Right Column: Serial Number, Issue Date, Reference */}
              <div className="col-span-3 text-right space-y-1 font-mono text-[10px]">
                <div className="p-2 bg-slate-50 rounded border border-slate-200 inline-block text-left w-full">
                  <div className="text-[9px] text-slate-500 uppercase font-sans font-bold">Document Serial</div>
                  <div className="font-bold text-red-900 text-xs">{data.incidentNo}</div>
                  <div className="text-[9px] text-slate-500 mt-1 uppercase font-sans">Occurrence Date</div>
                  <div className="font-bold text-slate-800">{data.incidentDateEth}</div>
                  <div className="text-[9px] text-slate-400">{formatDeterministicDate(data.incidentDate)} • {data.timeOfDay}</div>
                </div>
              </div>
            </div>

            {/* SEVERITY BANNER & STATUTORY CITATION */}
            <div className="p-2.5 rounded border border-red-200 bg-red-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="p-1 bg-red-600 text-white rounded text-xs font-bold">
                  {severityDef.code}
                </span>
                <div>
                  <span className="font-bold text-slate-900 text-xs">
                    {severityDef.nameEn} ({severityDef.nameAm})
                  </span>
                  <span className="text-[10px] text-slate-600 block">
                    Statutory Classification: {severityDef.statutoryArticle}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold border ${molsaStatus.statusBadge.badgeClass}`}>
                  {molsaStatus.statusBadge.labelEn}
                </span>
                <span className="text-[9px] text-slate-500 block font-serif">
                  {molsaStatus.statusBadge.labelAm}
                </span>
              </div>
            </div>

            {/* SECTION 1: INJURED EMPLOYEE & SITE METADATA */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300 pb-0.5">
                <User className="w-3.5 h-3.5 text-blue-700" />
                <span>1. Injured Worker Master Identification • የሠራተኛው መለያና የሥራ ሁኔታ</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50/80 p-2.5 rounded border border-slate-200 text-[10px]">
                <div>
                  <span className="text-slate-500 block">Full Name (English / Amharic):</span>
                  <span className="font-bold text-slate-900">{data.employeeName}</span>
                  {data.employeeNameAmharic && (
                    <span className="block text-slate-600 font-serif">{data.employeeNameAmharic}</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">Employee Badge Code:</span>
                  <span className="font-mono font-bold text-slate-900">{data.employeeCode}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Department &amp; Position:</span>
                  <span className="font-semibold text-slate-900">{data.department}</span>
                  <span className="block text-slate-600">{data.position}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Basic Monthly Salary / Daily Wage:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ETB {data.basicSalary.toLocaleString()} / mo
                  </span>
                  <span className="block font-mono text-slate-600 text-[9px]">
                    (ETB {(data.basicSalary / 26).toFixed(2)} / working day)
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Project Site / Operational Station:</span>
                  <span className="font-semibold text-slate-900 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-red-600" />
                    {data.projectName || "General Operations"}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Exact Incident Location &amp; Shift:</span>
                  <span className="font-semibold text-slate-900">
                    {data.exactLocation} • <span className="font-mono uppercase">{data.shiftType} Shift</span>
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 2: CHRONOLOGY & INCIDENT NARRATIVE */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300 pb-0.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>2. Incident Chronology &amp; Occurrence Details • የአደጋው አፈጣጠርና ሁኔታ</span>
              </div>
              <div className="bg-slate-50/80 p-2.5 rounded border border-slate-200 text-[10px] space-y-2">
                <div>
                  <span className="text-slate-500 block font-semibold mb-0.5">Occurrence Description (የአደጋው ዝርዝር መግለጫ):</span>
                  <p className="text-slate-800 leading-relaxed bg-white p-2 rounded border border-slate-200">
                    {data.incidentDescription}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
                  <div>
                    <span className="text-slate-500 block font-semibold">Immediate Causes (ቀጥተኛ ምክንያቶች):</span>
                    <span className="font-bold text-slate-900">
                      {immediateCauseDef?.nameEn || data.immediateCauses}
                    </span>
                    <span className="block text-slate-600 text-[9px] font-serif">
                      {immediateCauseDef?.nameAm}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block font-semibold">Root / Systemic Causes (መሰረታዊ መንስኤዎች):</span>
                    <span className="font-bold text-slate-900">
                      {rootCauseDef?.nameEn || data.rootCauses}
                    </span>
                    <span className="block text-slate-600 text-[9px] font-serif">
                      {rootCauseDef?.nameAm}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3: CLINICAL DIAGNOSIS, MEDICAL CERTIFICATION & INJURY ASSESSMENT */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300 pb-0.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-600" />
                <span>3. Medical Evaluation &amp; Disability Assessment • የህክምና ምርመራና የአካል ጉዳት መጠን</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50/80 p-2.5 rounded border border-slate-200 text-[10px]">
                <div>
                  <span className="text-slate-500 block">Nature of Injury:</span>
                  <span className="font-bold text-slate-900">{injuryDef?.nameEn || data.injuryNature}</span>
                  <span className="block text-slate-600 text-[9px] font-serif">{injuryDef?.nameAm}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Body Part Affected:</span>
                  <span className="font-bold text-slate-900">{bodyPartDef?.nameEn || data.bodyPartAffected}</span>
                  <span className="block text-slate-600 text-[9px] font-serif">{bodyPartDef?.nameAm}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Treating Medical Facility:</span>
                  <span className="font-semibold text-slate-900">{data.treatingHospital || "On-Site First Aid Facility"}</span>
                  {data.attendingPhysician && (
                    <span className="block text-slate-500 text-[9px]">Dr: {data.attendingPhysician}</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">Medical Certificate No:</span>
                  <span className="font-mono font-bold text-slate-900">{data.medicalCertificateNo || "N/A (Pending)"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Lost Work Days (LTI):</span>
                  <span className="font-mono font-bold text-amber-700 text-xs">{data.lostWorkDays} Working Days</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Medical Board Disability %:</span>
                  <span className="font-mono font-bold text-red-700 text-xs">
                    {data.disabilityPercentage != null ? `${Number(data.disabilityPercentage)}% Incapacity` : "0.00% (No Disability)"}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Proclamation 1156/2019 Incapacity Reference:</span>
                  <span className="font-semibold text-slate-800">
                    Articles 100, 102 &amp; 107–109 (የአካል ጉዳት ደረጃ እና የካሳ ስሌት)
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 4: CORRECTIVE ACTIONS & HAZARD PREVENTION */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300 pb-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>4. Corrective Action Plan &amp; Hazard Elimination • የማስተካከያ እርምጃና የመከላከያ ዕቅድ</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50/80 p-2.5 rounded border border-slate-200 text-[10px]">
                <div>
                  <span className="text-slate-500 block font-semibold mb-0.5">Immediate Corrective Actions Enforced (የተወሰዱ አፋጣኝ እርምጃዎች):</span>
                  <p className="text-slate-800 bg-white p-2 rounded border border-slate-200 min-h-[44px]">
                    {data.correctiveActions}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold mb-0.5">Preventative Engineering / Administrative Controls (ዘላቂ መከላከያ ዘዴዎች):</span>
                  <p className="text-slate-800 bg-white p-2 rounded border border-slate-200 min-h-[44px]">
                    {data.preventativeMeasures}
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 5: STATUTORY COMPENSATION ASSESSMENT & CURRENCY IN WORDS */}
            <div className="p-3 bg-red-50/40 rounded-lg border border-red-200 space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-bold border-b border-red-200 pb-1">
                <span className="text-red-950 uppercase flex items-center gap-1">
                  <Scale className="w-3 h-3 text-red-700" />
                  Statutory Compensation Assessment (Articles 107–109)
                </span>
                <span className="font-mono text-red-900 text-xs">
                  Estimated Total: ETB {compAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-[10px] space-y-0.5">
                <div className="text-slate-700 font-serif italic">
                  <span className="font-semibold not-italic">Amount in Words: </span>
                  {formatBirrInWordsEn(compAmount)}
                </div>
                <div className="text-slate-700 font-serif">
                  <span className="font-semibold">በፊደል የተገለጸ የብር መጠን: </span>
                  {formatBirrInWordsAm(compAmount)}
                </div>
                {data.molsaReferenceNo && (
                  <div className="font-mono text-[9px] text-slate-600 mt-1 pt-1 border-t border-red-100">
                    Ministry of Labour and Skills (MoLS) Filing Ref: <span className="font-bold text-slate-900">{data.molsaReferenceNo}</span>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 6: CIRCULAR SAFETY INSPECTION SEAL STAMP & 4-PARTY SIGN-OFF MATRIX */}
            <div className="pt-2 border-t-2 border-slate-900 grid grid-cols-12 gap-3 items-center">
              
              {/* Circular Seal Stamp */}
              <div className="col-span-3 flex justify-center py-1">
                <div className="w-24 h-24 rounded-full border-2 border-red-800 border-dashed flex flex-col items-center justify-center p-1 text-center relative rotate-[-4deg] shadow-xs">
                  <div className="text-[7px] font-bold text-red-800 tracking-tighter uppercase font-mono">
                    ★ {settings.companyNameEn} ★
                  </div>
                  <div className="text-[9px] font-black text-red-900 my-0.5 font-serif uppercase">
                    የሥራ ደህንነት
                  </div>
                  <div className="text-[8px] font-extrabold text-red-700 tracking-wider">
                    HSE SAFETY SEAL
                  </div>
                  <div className="text-[7px] font-semibold text-red-800 font-mono mt-0.5">
                    2016 ዓ.ም • APPROVED
                  </div>
                </div>
              </div>

              {/* 4-Party Investigation Sign-Off Matrix */}
              <div className="col-span-9 grid grid-cols-4 gap-2 text-center text-[9px]">
                <div className="border border-slate-300 p-1.5 rounded space-y-1">
                  <div className="font-bold text-slate-600 uppercase">Site Safety Officer</div>
                  <div className="font-mono font-bold text-slate-900 truncate">{data.safetyOfficerName}</div>
                  <div className="border-b border-dotted border-slate-400 my-1 pt-3"></div>
                  <div className="text-slate-400 text-[8px]">Signature &amp; Date</div>
                </div>

                <div className="border border-slate-300 p-1.5 rounded space-y-1">
                  <div className="font-bold text-slate-600 uppercase">Resident Engineer</div>
                  <div className="font-mono font-bold text-slate-900 truncate">{data.residentEngineerName}</div>
                  <div className="border-b border-dotted border-slate-400 my-1 pt-3"></div>
                  <div className="text-slate-400 text-[8px]">Signature &amp; Date</div>
                </div>

                <div className="border border-slate-300 p-1.5 rounded space-y-1">
                  <div className="font-bold text-slate-600 uppercase">HSE Director</div>
                  <div className="font-semibold text-slate-800">Eng. Yonas Tadesse</div>
                  <div className="border-b border-dotted border-slate-400 my-1 pt-3"></div>
                  <div className="text-slate-400 text-[8px]">Signature &amp; Date</div>
                </div>

                <div className="border border-slate-300 p-1.5 rounded space-y-1">
                  <div className="font-bold text-slate-600 uppercase">Managing Director / GM</div>
                  <div className="font-semibold text-slate-800">Ato Tesfaye Negash</div>
                  <div className="border-b border-dotted border-slate-400 my-1 pt-3"></div>
                  <div className="text-slate-400 text-[8px]">Seal &amp; Endorsement</div>
                </div>
              </div>

            </div>

            {/* STATUTORY FOOTER LEGAL NOTICE */}
            <div className="pt-2 border-t border-slate-300 text-center text-[8px] text-slate-500 font-serif">
              ይህ ሰነድ በአሰሪና ሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011 አንቀጽ 92፣ 97-109 እና 110 መሠረት የተዘጋጀ ይፋዊ የሥራ ላይ አደጋ እና ጉዳት መዝገብ ነው።
              This official document is executed in compliance with the Federal Democratic Republic of Ethiopia Labour Proclamation No. 1156/2019 Part 7.
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
