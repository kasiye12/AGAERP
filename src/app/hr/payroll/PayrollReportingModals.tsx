"use client";

import React, { useState } from "react";
import {
  Printer,
  Download,
  X,
  Landmark,
  Receipt,
  ShieldCheck,
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  BadgeCheck,
  Scale,
  Users,
} from "lucide-react";
import { SerializedPayrollRecord } from "./types";
import {
  getEthiopianPayrollMonthName,
  gregorianToEthiopian,
} from "@/lib/ethiopianCalendar";
import {
  formatAmountInWordsAm,
  formatAmountInWordsEn,
} from "@/lib/amountInWords";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { SearchableSelect } from "@/components/common/SearchableSelect";

interface CompanyInfo {
  nameEn: string;
  nameAm: string;
  tinNumber: string;
  vatNumber?: string;
  grade?: string;
  address: string;
  phone: string;
  logoUrl?: string | null;
  defaultSignatoryName?: string;
  defaultSignatoryTitle?: string;
  hrSignatoryName?: string;
  hrSignatoryTitle?: string;
}

function useResolvedCompanyInfo(propInfo?: CompanyInfo): CompanyInfo {
  const settings = useCompanySettings();
  return {
    nameEn: settings.companyNameEn || propInfo?.nameEn || "",
    nameAm: settings.companyNameAm || propInfo?.nameAm || "",
    tinNumber: settings.tinNumber || propInfo?.tinNumber || "",
    vatNumber: settings.vatNumber || propInfo?.vatNumber || "",
    grade: settings.grade || propInfo?.grade || "",
    address: settings.address || propInfo?.address || "",
    phone: settings.phone || propInfo?.phone || "",
    logoUrl: settings.logoUrl || propInfo?.logoUrl,
    defaultSignatoryName: settings.defaultSignatoryName || propInfo?.defaultSignatoryName,
    defaultSignatoryTitle: settings.defaultSignatoryTitle || propInfo?.defaultSignatoryTitle,
    hrSignatoryName: settings.hrSignatoryName || propInfo?.hrSignatoryName,
    hrSignatoryTitle: settings.hrSignatoryTitle || propInfo?.hrSignatoryTitle,
  };
}

// =========================================================================
// 1. OFFICIAL COMMERCIAL BANK SALARY ADVICE LETTER (MODEL OF/AGA/HR/021)
// =========================================================================
export function OfficialBankLetterModal({
  month,
  year,
  payrolls,
  companyInfo: propCompanyInfo,
}: {
  month: number;
  year: number;
  payrolls: SerializedPayrollRecord[];
  companyInfo?: CompanyInfo;
}) {
  const companyInfo = useResolvedCompanyInfo(propCompanyInfo);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedBank, setSelectedBank] = useState("Commercial Bank of Ethiopia (CBE)");
  const [debitAccount, setDebitAccount] = useState("1000012345678");
  const [branchName, setBranchName] = useState("Finfine Branch, Addis Ababa / ፊንፊኔ ቅርንጫፍ");
  const [referenceNo, setReferenceNo] = useState(
    `AGA/HR/FIN/PR/${year}/${String(month).padStart(2, "0")}-01`
  );

  const monthNameAm = getEthiopianPayrollMonthName(month);
  const monthNameEn =
    month === 1
      ? "Meskerem"
      : month === 2
      ? "Tikimt"
      : month === 3
      ? "Hidar"
      : month === 4
      ? "Tahsas"
      : month === 5
      ? "Tir"
      : month === 6
      ? "Yekatit"
      : month === 7
      ? "Megabit"
      : month === 8
      ? "Miazia"
      : month === 9
      ? "Ginbot"
      : month === 10
      ? "Sene"
      : month === 11
      ? "Hamle"
      : month === 12
      ? "Nehase"
      : "Pagume";

  // Filter staff by selected bank
  const bankStaff = payrolls.filter((p) => {
    if (selectedBank.includes("Awash")) {
      return p.bankAccount?.startsWith("AWASH");
    }
    if (selectedBank.includes("Dashen")) {
      return p.bankAccount?.startsWith("DASHEN");
    }
    if (selectedBank.includes("Telebirr")) {
      return p.bankAccount?.startsWith("TELE");
    }
    if (selectedBank.includes("Commercial Bank of Ethiopia")) {
      return (
        !p.bankAccount ||
        p.bankAccount.startsWith("1000") ||
        (!p.bankAccount.startsWith("AWASH") &&
          !p.bankAccount.startsWith("DASHEN") &&
          !p.bankAccount.startsWith("TELE"))
      );
    }
    return true;
  });

  const totalBeneficiaries = bankStaff.length;
  const totalNetBirr = bankStaff.reduce((sum, p) => sum + p.netPay, 0);

  const amountWordsAm = formatAmountInWordsAm(totalNetBirr);
  const amountWordsEn = formatAmountInWordsEn(totalNetBirr);

  const ethToday = gregorianToEthiopian(new Date());
  const dateFormattedAm = `${ethToday.day}/${ethToday.month}/${ethToday.year} ዓ.ም`;
  const dateFormattedEn = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadText = () => {
    const textContent = `
================================================================================
${companyInfo.nameEn}
${companyInfo.nameAm}
TIN: ${companyInfo.tinNumber} | Phone: ${companyInfo.phone}
================================================================================
Ref No: ${referenceNo}
Model: OF/AGA/HR/021 (Issue No: 01)
Date: ${dateFormattedAm} (${dateFormattedEn})

To: ${selectedBank}
    ${branchName}
    Addis Ababa, Ethiopia

Subject: Authorization for Staff Net Salary Disbursement for the Month of ${monthNameEn} ${year} E.C.
(ጉዳዩ፡- የወር ${monthNameAm} ${year} ዓ.ም የሠራተኞች የተጣራ ደመወዝ ማስተላለፍን ይመለከታል)

Dear Branch Manager,

ከላይ በርእሱ ለመግለጽ እንደተሞከረው፤ የድርጅታችን ሠራተኞች የወር ${monthNameAm} ${year} ዓ.ም ደመወዝ 
የተጣራ ክፍያ ጠቅላላ ድምር ብር ${totalNetBirr.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${amountWordsAm}) 
ሆኖ፤ እባካችሁ በድርጅታችን ስም ከተከፈተው ሂሳብ ቁጥር ${debitAccount} ላይ ተቀናሽ በማድረግ 
ከዚህ ደብዳቤ ጋር በተያያዘው ሠንጠረዥ በተጠቀሱት ${totalBeneficiaries} ሠራተኞች ዝርዝር የባንክ ሂሳብ ቁጥር ገቢ 
እንድታደርጉልን በትህትና እንጠይቃለን።

Kindly authorize the debit of ETB ${totalNetBirr.toLocaleString(undefined, { minimumFractionDigits: 2 })} 
(${amountWordsEn}) from our Company Operating Account No. ${debitAccount} and credit the respective bank accounts 
of the attached ${totalBeneficiaries} employees as detailed in the enclosed salary transfer schedule.

Payment Summary:
- Total Beneficiaries: ${totalBeneficiaries} Staff
- Debit Account: ${debitAccount} (${companyInfo?.nameEn || "AGA Construction"})
- Total Disbursable Net Amount: ETB ${totalNetBirr.toLocaleString(undefined, { minimumFractionDigits: 2 })}
- Narration: Staff Net Salary for ${monthNameEn} ${year}

Signatories:
1. Prepared By: Hanna M. (Jr. HR Officer)
2. Checked By: Menbere Fikadu (Sr. HR Officer)
3. Verified By: Samuel Amare (Head, HR & Admin)
4. Authorized By: ${companyInfo?.defaultSignatoryName || "Eng. Tesfaye Wolde"} (${companyInfo?.defaultSignatoryTitle || "General Manager"})
================================================================================
`;
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `AGA_BANK_ADVICE_LETTER_${year}_${month}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        title="Generate Official Bank Transfer Instruction Letter (OF/AGA/HR/021)"
      >
        <Landmark className="w-3.5 h-3.5" />
        Official Bank Advice Letter (OF/AGA/HR/021)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden my-auto">
            {/* Modal Top Bar (Hidden on print) */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-950/80 border-b border-gray-200 dark:border-slate-800 print:hidden">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-600 text-white rounded-lg">
                  <Landmark className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    Official Bank Transfer Instruction Letter
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold">
                      OF/AGA/HR/021
                    </span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    Period: {monthNameAm} ({monthNameEn}) {year} ዓ.ም • {totalBeneficiaries} Beneficiaries
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadText}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  title="Download letter as plain text"
                >
                  <Download className="w-3.5 h-3.5" />
                  Text
                </button>
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  title="Print official letter"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Letter
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition cursor-pointer"
                  title="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Letter Controls / Parameters Bar (Hidden on print) */}
            <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 border-b border-blue-100 dark:border-blue-900/50 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs print:hidden">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                  Destination Bank:
                </label>
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom
                  searchPlaceholder="Search or type bank name..."
                  value={selectedBank}
                  onChange={setSelectedBank}
                  options={[
                    { value: "Commercial Bank of Ethiopia (CBE)", label: "Commercial Bank of Ethiopia (CBE)" },
                    { value: "Awash Bank S.C.", label: "Awash Bank S.C." },
                    { value: "Dashen Bank S.C.", label: "Dashen Bank S.C." },
                    { value: "Bank of Abyssinia", label: "Bank of Abyssinia" },
                    { value: "Ethio Telecom Telebirr", label: "Ethio Telecom Telebirr" },
                    { value: "All Commercial Banks", label: "All Banks (Consolidated Advice)" },
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                  Branch Name:
                </label>
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                  Company Debit A/C:
                </label>
                <input
                  type="text"
                  value={debitAccount}
                  onChange={(e) => setDebitAccount(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                  Document Reference:
                </label>
                <input
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                />
              </div>
            </div>

            {/* PRINTABLE LETTER BODY (Official Model OF/AGA/HR/021) */}
            <div className="p-8 sm:p-12 space-y-6 text-gray-900 dark:text-gray-100 bg-white dark:bg-slate-900 font-sans print:p-0 print:m-0 print:text-black">
              {/* Letterhead Header */}
              <div className="border-b-2 border-red-700 pb-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {companyInfo.logoUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={companyInfo.logoUrl}
                        alt={companyInfo.nameEn}
                        className="h-16 w-auto object-contain"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    )}
                    <div>
                      <h1 className="text-lg font-black tracking-tight text-red-700 uppercase">
                        {companyInfo.nameEn}
                      </h1>
                      <h2 className="text-sm font-bold text-gray-800 dark:text-gray-200">
                        {companyInfo.nameAm}
                      </h2>
                      <p className="text-[10px] text-gray-500 mt-0.5">
                        {companyInfo.grade} • TIN: {companyInfo.tinNumber} • {companyInfo.address}
                      </p>
                    </div>
                  </div>

                  {/* Document Control Box */}
                  <div className="text-right text-[11px] font-mono border border-gray-300 dark:border-slate-700 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-950/40">
                    <div>
                      <span className="text-gray-400">Doc No: </span>
                      <strong className="text-blue-700 dark:text-blue-400">OF/AGA/HR/021</strong>
                    </div>
                    <div>
                      <span className="text-gray-400">Ref: </span>
                      <strong>{referenceNo}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400">Issue: </span>
                      <strong>01 / 2017</strong>
                    </div>
                    <div>
                      <span className="text-gray-400">Date: </span>
                      <strong>{dateFormattedAm}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Addressee */}
              <div className="space-y-1 text-xs">
                <div className="font-bold text-gray-900 dark:text-white">
                  ለ፡ {selectedBank}
                </div>
                <div className="font-bold text-gray-700 dark:text-gray-300">
                  {branchName}
                </div>
                <div className="font-semibold text-gray-500">
                  አዲስ አበባ / Addis Ababa, Ethiopia
                </div>
              </div>

              {/* Subject */}
              <div className="bg-gray-100 dark:bg-slate-800/60 p-3 rounded-lg border-l-4 border-blue-600">
                <div className="font-bold text-xs text-gray-900 dark:text-white">
                  ጉዳዩ፡- የወር {monthNameAm} {year} ዓ.ም የሠራተኞች የተጣራ ደመወዝ ማስተላለፍን ይመለከታል
                </div>
                <div className="text-[11px] text-gray-600 dark:text-gray-400 italic mt-0.5">
                  Subject: Authorization for Staff Net Salary Disbursement for the Month of {monthNameEn} {year} E.C.
                </div>
              </div>

              {/* Letter Paragraphs (Amharic & English) */}
              <div className="space-y-4 text-xs leading-relaxed text-justify">
                <p>
                  ከላይ በርእሱ ለመግለጽ እንደተሞከረው፤ የድርጅታችን ሠራተኞች የወር <strong>{monthNameAm} {year} ዓ.ም</strong> ደመወዝ 
                  የተጣራ ክፍያ ጠቅላላ ድምር ብር <strong>{totalNetBirr.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</strong> 
                  (<em>{amountWordsAm}</em>) ሆኖ፤ እባካችሁ በድርጅታችን ስም ከተከፈተው ሂሳብ ቁጥር{" "}
                  <strong className="text-blue-700 dark:text-blue-400 font-mono">{debitAccount}</strong> ላይ ተቀናሽ በማድረግ 
                  ከዚህ ደብዳቤ ጋር በተያያዘው ሠንጠረዥ (Attached Schedule) በተጠቀሱት <strong>{totalBeneficiaries}</strong> ሠራተኞች 
                  ዝርዝር የባንክ ሂሳብ ቁጥር ገቢ እንድታደርጉልን በትህትና እንጠይቃለን።
                </p>

                <p className="text-gray-700 dark:text-gray-300">
                  Kindly authorize the debit of <strong>ETB {totalNetBirr.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>{" "}
                  (<em>{amountWordsEn}</em>) from our Company Operating Account No.{" "}
                  <strong className="font-mono">{debitAccount}</strong> and credit the respective bank accounts of 
                  the attached <strong>{totalBeneficiaries} employees</strong> as detailed in the enclosed salary transfer schedule.
                </p>
              </div>

              {/* Disbursement Snapshot Block */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-gray-50 dark:bg-slate-950/60 rounded-xl border border-gray-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Company Debit A/C</span>
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400 text-sm">
                    {debitAccount}
                  </span>
                  <span className="text-[10px] text-gray-500 block">{companyInfo?.nameEn || "AGA Construction"}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Total Beneficiaries</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white text-sm">
                    {totalBeneficiaries} Staff
                  </span>
                  <span className="text-[10px] text-gray-500 block">Enclosed in Attached Schedule</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Total Disbursable Net Amount</span>
                  <span className="font-mono font-black text-emerald-600 text-base">
                    {totalNetBirr.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                  <span className="text-[10px] text-gray-500 block">{amountWordsAm}</span>
                </div>
              </div>

              {/* 4-Tier Signatory Matrix */}
              <div className="pt-4 border-t border-gray-200 dark:border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3 text-center">
                  Official Verification & Approval Matrix (የድርጅቱ ማረጋገጫና ፈቃድ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  {/* Tier 1: Prepared */}
                  <div className="p-3 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/30 text-center">
                    <span className="text-[10px] font-bold text-gray-400 uppercase block">1. Prepared By</span>
                    <div className="h-8 flex items-center justify-center italic text-gray-400 text-[11px]">
                      Hanna M.
                    </div>
                    <div className="font-bold text-gray-900 dark:text-white text-[11px]">Hanna M.</div>
                    <div className="text-[10px] text-gray-500">Jr. HR Officer</div>
                  </div>

                  {/* Tier 2: Checked */}
                  <div className="p-3 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/30 text-center">
                    <span className="text-[10px] font-bold text-gray-400 uppercase block">2. Checked By</span>
                    <div className="h-8 flex items-center justify-center italic text-gray-400 text-[11px]">
                      Menbere F.
                    </div>
                    <div className="font-bold text-gray-900 dark:text-white text-[11px]">Menbere Fikadu</div>
                    <div className="text-[10px] text-gray-500">Sr. HR Officer</div>
                  </div>

                  {/* Tier 3: Verified */}
                  <div className="p-3 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/30 text-center">
                    <span className="text-[10px] font-bold text-gray-400 uppercase block">3. Verified By</span>
                    <div className="h-8 flex items-center justify-center italic text-gray-400 text-[11px]">
                      Samuel A.
                    </div>
                    <div className="font-bold text-gray-900 dark:text-white text-[11px]">Samuel Amare</div>
                    <div className="text-[10px] text-gray-500">Head, HR & Admin</div>
                  </div>

                  {/* Tier 4: Authorized */}
                  <div className="p-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 text-center ring-1 ring-blue-500/20">
                    <span className="text-[10px] font-bold text-blue-600 uppercase block">4. Authorized By</span>
                    <div className="h-8 flex items-center justify-center italic text-blue-400 text-[11px]">
                      Selam H.
                    </div>
                    <div className="font-bold text-gray-900 dark:text-white text-[11px]">
                      {companyInfo?.defaultSignatoryName || "Eng. Tesfaye Wolde"}
                    </div>
                    <div className="text-[10px] text-gray-500">
                      {companyInfo?.defaultSignatoryTitle || "General Manager"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bank Recipient Acknowledgment Slip */}
              <div className="p-3 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl bg-gray-50/40 dark:bg-slate-950/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                    ለባንኩ አገልግሎት ብቻ / For Commercial Bank Use Only
                  </span>
                  <div className="text-[11px] text-gray-600 dark:text-gray-400 mt-1">
                    Debit Authorization Verified • Transfer Processed via EFT/Bulk Credit
                  </div>
                </div>
                <div className="flex items-center gap-6 text-[10px] text-gray-400">
                  <div className="text-center">
                    <div className="w-24 border-b border-gray-300 dark:border-slate-600 pb-4"></div>
                    <span className="mt-1 block">Receiving Officer</span>
                  </div>
                  <div className="text-center">
                    <div className="w-24 border-b border-gray-300 dark:border-slate-600 pb-4"></div>
                    <span className="mt-1 block">Date & Teller Stamp</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// =========================================================================
// 2. OFFICIAL MoREV SCHEDULE 'A' TAX RETURN MODAL (FORM PIT-01)
// =========================================================================
export function MoRevPIT01Modal({
  month,
  year,
  payrolls,
  companyInfo: propCompanyInfo,
}: {
  month: number;
  year: number;
  payrolls: SerializedPayrollRecord[];
  companyInfo?: CompanyInfo;
}) {
  const companyInfo = useResolvedCompanyInfo(propCompanyInfo);
  const [isOpen, setIsOpen] = useState(false);

  const monthNameAm = getEthiopianPayrollMonthName(month);
  const totalTax = payrolls.reduce((sum, p) => sum + p.taxAmount, 0);
  const totalGross = payrolls.reduce((sum, p) => sum + p.grossEarnings, 0);
  const totalBasic = payrolls.reduce((sum, p) => sum + p.basicSalary, 0);
  const totalAllowances = payrolls.reduce((sum, p) => sum + p.allowances, 0);

  // 6 Tax Brackets
  const brackets = [
    { label: "0 - 2,000 ETB (0% Tax-Exempt)", rate: "0%", count: 0, taxableSum: 0, taxSum: 0 },
    { label: "2,001 - 4,000 ETB (15% - 300 ETB)", rate: "15%", count: 0, taxableSum: 0, taxSum: 0 },
    { label: "4,001 - 7,000 ETB (20% - 500 ETB)", rate: "20%", count: 0, taxableSum: 0, taxSum: 0 },
    { label: "7,001 - 10,000 ETB (25% - 850 ETB)", rate: "25%", count: 0, taxableSum: 0, taxSum: 0 },
    { label: "10,001 - 14,000 ETB (30% - 1,350 ETB)", rate: "30%", count: 0, taxableSum: 0, taxSum: 0 },
    { label: "Over 14,000 ETB (35% - 2,050 ETB)", rate: "35%", count: 0, taxableSum: 0, taxSum: 0 },
  ];

  payrolls.forEach((p) => {
    const hasSplit =
      (p.transportAllowance !== undefined && Number(p.transportAllowance) > 0) ||
      (p.otherAllowances !== undefined && Number(p.otherAllowances) > 0);
    const transportExempt = hasSplit
      ? Number(p.transportAllowance || 0)
      : Math.min(p.allowances, 2200);
    const otherTaxableAllowances = hasSplit
      ? Number(p.otherAllowances || 0)
      : Math.max(0, p.allowances - transportExempt);
    const effectiveBasic = Math.max(0, p.basicSalary - (p.absenceDeduction || 0));
    const taxable =
      effectiveBasic +
      otherTaxableAllowances +
      (p.overtimePay || 0) +
      (p.bonusAmount || 0) +
      ((p as any).taxablePerDiemExcess || 0);
    const tax = p.taxAmount;
    if (taxable <= 2000) {
      brackets[0].count++;
      brackets[0].taxableSum += taxable;
      brackets[0].taxSum += tax;
    } else if (taxable <= 4000) {
      brackets[1].count++;
      brackets[1].taxableSum += taxable;
      brackets[1].taxSum += tax;
    } else if (taxable <= 7000) {
      brackets[2].count++;
      brackets[2].taxableSum += taxable;
      brackets[2].taxSum += tax;
    } else if (taxable <= 10000) {
      brackets[3].count++;
      brackets[3].taxableSum += taxable;
      brackets[3].taxSum += tax;
    } else if (taxable <= 14000) {
      brackets[4].count++;
      brackets[4].taxableSum += taxable;
      brackets[4].taxSum += tax;
    } else {
      brackets[5].count++;
      brackets[5].taxableSum += taxable;
      brackets[5].taxSum += tax;
    }
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        title="View & Print Official Ministry of Revenues Schedule 'A' PIT-01 Form"
      >
        <Receipt className="w-3.5 h-3.5" />
        View & Print Official MoREV PIT-01 Form
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden my-auto">
            {/* Top Bar (Hidden on print) */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-950/80 border-b border-gray-200 dark:border-slate-800 print:hidden">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-rose-600 text-white rounded-lg">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    Ministry of Revenues (MoREV) Schedule &apos;A&apos; Declaration Form
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold">
                      FORM PIT-01
                    </span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    Proclamation No. 979/2016 • Period: {monthNameAm} {year} ዓ.ም
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print PIT-01
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* PRINTABLE FORM BODY (MoREV Form PIT-01) */}
            <div className="p-8 sm:p-10 space-y-6 text-gray-900 dark:text-gray-100 bg-white dark:bg-slate-900 font-sans print:p-0 print:m-0 print:text-black">
              {/* MoREV Header */}
              <div className="text-center border-b-2 border-rose-700 pb-4">
                <div className="text-xs font-black uppercase text-rose-700 tracking-wider">
                  FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA • MINISTRY OF REVENUES (MoREV)
                </div>
                <div className="text-sm font-black text-gray-900 dark:text-white mt-0.5">
                  የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ የገቢዎች ሚኒስቴር
                </div>
                <div className="text-xs font-bold text-gray-700 dark:text-gray-300 mt-1 underline">
                  የሠራተኞች የሥራ ግብር ወርሃዊ ማስታወቂያ ቅጽ (Monthly Declaration of Employment Income Tax Withholding - Form PIT-01)
                </div>
              </div>

              {/* Taxpayer Information Card */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-gray-50 dark:bg-slate-950/60 rounded-xl border border-gray-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Taxpayer Name</span>
                  <strong className="text-gray-900 dark:text-white block">{companyInfo.nameEn}</strong>
                  <span className="text-[10px] text-gray-500">{companyInfo.nameAm}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Taxpayer TIN</span>
                  <strong className="text-rose-600 font-mono text-sm block">{companyInfo.tinNumber}</strong>
                  <span className="text-[10px] text-gray-500">VAT: {companyInfo.vatNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Tax Center / Office</span>
                  <strong className="text-gray-900 dark:text-white block">Large Taxpayers Office (LTO)</strong>
                  <span className="text-[10px] text-gray-500">ከፍተኛ ግብር ከፋዮች ቅ/ጽ/ቤት</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Tax Period</span>
                  <strong className="text-gray-900 dark:text-white block">{monthNameAm} {year} ዓ.ም</strong>
                  <span className="text-[10px] text-gray-500">Due: 30th of Next Month</span>
                </div>
              </div>

              {/* SECTION A: Tax Brackets Summary */}
              <div className="space-y-2">
                <span className="text-xs font-black uppercase text-gray-900 dark:text-white block">
                  ክፍል 1፡ የሥራ ግብር ምድቦችና የተሰበሰበ ግብር ማጠቃለያ (Section 1: Brackets Summary)
                </span>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-left divide-y divide-gray-200 dark:divide-slate-800 border border-gray-200 dark:border-slate-800">
                    <thead className="bg-gray-50 dark:bg-slate-950/60 font-semibold uppercase text-gray-600 dark:text-gray-400">
                      <tr>
                        <th className="py-2 px-3">Taxable Income Bracket (ETB)</th>
                        <th className="py-2 px-3 text-center">Rate</th>
                        <th className="py-2 px-3 text-center">Staff Count</th>
                        <th className="py-2 px-3 text-right">Taxable Gross Base (ETB)</th>
                        <th className="py-2 px-3 text-right">Tax Withheld (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-mono">
                      {brackets.map((b, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50">
                          <td className="py-2 px-3 font-sans font-medium text-gray-900 dark:text-white">
                            {b.label}
                          </td>
                          <td className="py-2 px-3 text-center font-bold text-gray-600 dark:text-gray-400">
                            {b.rate}
                          </td>
                          <td className="py-2 px-3 text-center font-bold">
                            {b.count}
                          </td>
                          <td className="py-2 px-3 text-right text-gray-700 dark:text-gray-300">
                            {b.taxableSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-rose-600">
                            {b.taxSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50 dark:bg-slate-950 font-bold border-t-2 border-gray-300 dark:border-slate-700">
                      <tr>
                        <td colSpan={2} className="py-2.5 px-3 font-sans uppercase">
                          ጠቅላላ ድምር (Total PIT-01 Return)
                        </td>
                        <td className="py-2.5 px-3 text-center text-blue-600 font-mono">
                          {payrolls.length} Staff
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-900 dark:text-white">
                          {brackets.reduce((sum, b) => sum + b.taxableSum, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-rose-600 text-sm">
                          {totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* SECTION B: Statutory Taxpayer Declaration & Legal Undertaking */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/30 space-y-3 text-xs">
                <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-rose-600" />
                  የግብር ከፋዩ ሕጋዊ ማረጋገጫ (Taxpayer Legal Declaration Under Oath)
                </div>
                <p className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-400 text-justify">
                  በዚህ የሥራ ግብር ማስታወቂያ ቅጽ (Form PIT-01) እና በተያያዘው ሠንጠረዥ ላይ የተመለከተው መረጃ በሙሉ ትክክለኛና የተሟላ መሆኑን፤ 
                  እንዲሁም በፌዴራል የገቢ ግብር አዋጅ ቁጥር 979/2016 እና አግባብ ባላቸው መመሪያዎች መሠረት የተቀነሰ መሆኑን በሕግ ስም አረጋግጣለሁ።
                  <br />
                  <em>
                    I hereby declare under penalty of perjury that the information provided on this return and the attached Schedule &apos;A&apos; 
                    is true, correct and complete in accordance with Federal Income Tax Proclamation No. 979/2016.
                  </em>
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-200 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Authorized Declarant</span>
                    <strong className="text-gray-900 dark:text-white text-[11px]">
                      {companyInfo?.defaultSignatoryName || "Eng. Tesfaye Wolde"}
                    </strong>
                    <span className="text-[10px] text-gray-500 block">
                      {companyInfo?.defaultSignatoryTitle || "General Manager"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Date of Declaration</span>
                    <strong className="text-gray-900 dark:text-white text-[11px]">{new Date().toLocaleDateString("en-GB")}</strong>
                    <span className="text-[10px] text-gray-500 block">{monthNameAm} {year} ዓ.ም</span>
                  </div>
                  <div className="text-center sm:text-right">
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Enterprise Seal</span>
                    <div className="inline-block border border-dashed border-gray-300 dark:border-slate-700 px-4 py-2 rounded text-[10px] text-gray-400 italic">
                      [ Official Stamp &amp; Seal ]
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// =========================================================================
// 3. OFFICIAL POEPA PENSION DECLARATION MODAL (FORM PEN-01)
// =========================================================================
export function PoepaPEN01Modal({
  month,
  year,
  payrolls,
  companyInfo: propCompanyInfo,
}: {
  month: number;
  year: number;
  payrolls: SerializedPayrollRecord[];
  companyInfo?: CompanyInfo;
}) {
  const companyInfo = useResolvedCompanyInfo(propCompanyInfo);
  const [isOpen, setIsOpen] = useState(false);

  const monthNameAm = getEthiopianPayrollMonthName(month);
  const activeContributors = payrolls.filter((p) => p.employeePension > 0);
  const exemptStaff = payrolls.filter((p) => p.employeePension === 0);
  const totalBasic = payrolls.reduce((sum, p) => sum + p.basicSalary, 0);
  const totalEmpPension = payrolls.reduce((sum, p) => sum + p.employeePension, 0);
  const totalEmployerPension = payrolls.reduce((sum, p) => sum + p.employerPension, 0);
  const totalPension18 = totalEmpPension + totalEmployerPension;

  const amountWordsAm = formatAmountInWordsAm(totalPension18);
  const amountWordsEn = formatAmountInWordsEn(totalPension18);

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        title="View & Print Official POEPA Pension Form PEN-01"
      >
        <ShieldCheck className="w-3.5 h-3.5" />
        View & Print Official POEPA PEN-01 Form
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden my-auto">
            {/* Top Bar (Hidden on print) */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-950/80 border-b border-gray-200 dark:border-slate-800 print:hidden">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-600 text-white rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    POEPA Pension Remittance Declaration Form
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold">
                      FORM PEN-01
                    </span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    Proclamation No. 1268/2022 • Period: {monthNameAm} {year} ዓ.ም
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print PEN-01
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* PRINTABLE FORM BODY (POEPA Form PEN-01) */}
            <div className="p-8 sm:p-10 space-y-6 text-gray-900 dark:text-gray-100 bg-white dark:bg-slate-900 font-sans print:p-0 print:m-0 print:text-black">
              {/* POEPA Header */}
              <div className="text-center border-b-2 border-amber-600 pb-4">
                <div className="text-xs font-black uppercase text-amber-600 tracking-wider">
                  FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA
                </div>
                <div className="text-sm font-black text-gray-900 dark:text-white mt-0.5">
                  የግል ድርጅቶች ሠራተኞች የጡረታ ዋስትና ባለሥልጣን (POEPA)
                </div>
                <div className="text-xs font-bold text-gray-700 dark:text-gray-300 mt-1 underline">
                  ወርሃዊ የጡረታ ዋስትና መዋጮ ማስታወቂያና መክፈያ ቅጽ (Form PEN-01 • Proclamation No. 1268/2022)
                </div>
              </div>

              {/* Employer & Scheme Profile */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-gray-50 dark:bg-slate-950/60 rounded-xl border border-gray-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Employer Name</span>
                  <strong className="text-gray-900 dark:text-white block">{companyInfo.nameEn}</strong>
                  <span className="text-[10px] text-gray-500">{companyInfo.nameAm}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">POEPA Employer Reg No</span>
                  <strong className="text-amber-600 font-mono text-sm block">POEPA-ET-048291</strong>
                  <span className="text-[10px] text-gray-500">TIN: {companyInfo.tinNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">POEPA Collection Account</span>
                  <strong className="text-gray-900 dark:text-white block">CBE Acc: 1000007382910</strong>
                  <span className="text-[10px] text-gray-500">POEPA Pension Trust Fund</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Contribution Month</span>
                  <strong className="text-gray-900 dark:text-white block">{monthNameAm} {year} ዓ.ም</strong>
                  <span className="text-[10px] text-gray-500">Mandatory 18% Remittance</span>
                </div>
              </div>

              {/* SECTION A: Statutory Rates & Remittance Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-gray-50 dark:bg-slate-950/60 rounded-xl border border-gray-200 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Total Insured Staff</span>
                  <span className="text-lg font-black font-mono text-gray-900 dark:text-white mt-1 block">
                    {activeContributors.length} Contributors
                  </span>
                  <span className="text-[10px] text-gray-500">
                    {exemptStaff.length > 0 ? `${exemptStaff.length} Exempt (Age >60 / Other Co.)` : "All Active Contributors"}
                  </span>
                </div>

                <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40">
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase block">Employee Share (7%)</span>
                  <span className="text-lg font-black font-mono text-amber-600 mt-1 block">
                    {totalEmpPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                  <span className="text-[10px] text-gray-500">Deducted from basic salary</span>
                </div>

                <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900/40">
                  <span className="text-[10px] text-blue-700 dark:text-blue-400 font-bold uppercase block">Employer Share (11%)</span>
                  <span className="text-lg font-black font-mono text-blue-600 mt-1 block">
                    {totalEmployerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                  <span className="text-[10px] text-gray-500">Enterprise contribution</span>
                </div>

                <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-900/40">
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold uppercase block">Total Remittance (18%)</span>
                  <span className="text-lg font-black font-mono text-emerald-600 mt-1 block">
                    {totalPension18.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">Payable to POEPA Fund</span>
                </div>
              </div>

              {/* Written In Words Box */}
              <div className="p-3.5 bg-gray-50 dark:bg-slate-950/60 rounded-xl border border-gray-200 dark:border-slate-800 text-xs">
                <div className="font-bold text-gray-900 dark:text-white mb-1">
                  የክፍያው ድምር በፊደል (Total Remittance Amount in Words):
                </div>
                <div className="text-emerald-700 dark:text-emerald-400 font-bold">
                  {amountWordsAm}
                </div>
                <div className="text-gray-500 italic mt-0.5">
                  ({amountWordsEn})
                </div>
              </div>

              {/* SECTION B: Statutory POEPA Employer Certification */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/30 space-y-3 text-xs">
                <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  የአሰሪው ድርጅት ሕጋዊ ማረጋገጫ (Employer Certification)
                </div>
                <p className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-400 text-justify">
                  በዚህ የጡረታ መዋጮ ማስታወቂያ ቅጽ (Form PEN-01) ላይ የተመለከተው የሠራተኞች ቁጥር፣ የመሰረታዊ ደመወዝ ድምር እና የ 7% የሠራተኛና የ 11% የአሰሪ መዋጮ 
                  በግል ድርጅቶች ሠራተኞች የጡረታ አዋጅ ቁጥር 1268/2022 መሠረት በትክክል ተሰልቶ ወደ ባለሥልጣኑ የባንክ ሂሳብ ገቢ የሚደረግ መሆኑን በኃላፊነት አረጋግጣለሁ።
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-200 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Authorized Officer</span>
                    <strong className="text-gray-900 dark:text-white text-[11px]">
                      {companyInfo?.hrSignatoryName || "Samuel Amare"}
                    </strong>
                    <span className="text-[10px] text-gray-500 block">
                      {companyInfo?.hrSignatoryTitle || "Head, HR & Administration"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Executive Approval</span>
                    <strong className="text-gray-900 dark:text-white text-[11px]">
                      {companyInfo?.defaultSignatoryName || "Eng. Tesfaye Wolde"}
                    </strong>
                    <span className="text-[10px] text-gray-500 block">
                      {companyInfo?.defaultSignatoryTitle || "General Manager"}
                    </span>
                  </div>
                  <div className="text-center sm:text-right">
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Official Stamp</span>
                    <div className="inline-block border border-dashed border-gray-300 dark:border-slate-700 px-4 py-2 rounded text-[10px] text-gray-400 italic">
                      [ POEPA Employer Seal ]
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
