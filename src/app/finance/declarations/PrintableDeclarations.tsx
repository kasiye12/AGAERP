"use client";

import React, { useEffect } from "react";
import { X, Printer, Download, ShieldCheck, Building2 } from "lucide-react";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";
import { useCompanySettings } from "@/components/common/useCompanySettings";

export interface Pit01Data {
  taxPeriod: string;
  month: number;
  year: number;
  headcount: number;
  totalGross: number;
  totalExemptTransport: number;
  totalTaxable: number;
  totalTax: number;
  totalNet: number;
  bracketsDistribution: Array<{
    label: string;
    rate: string;
    count: number;
    taxableInTier: number;
    taxInTier: number;
  }>;
  staffSchedule: Array<{
    employeeCode: string;
    employeeName: string;
    employeeNameAmharic?: string | null;
    tinNumber?: string | null;
    department: string;
    basicSalary: number;
    allowances: number;
    taxExemptTransport: number;
    taxableIncome: number;
    taxAmount: number;
    netPay: number;
  }>;
}

export interface Pen01Data {
  taxPeriod: string;
  month: number;
  year: number;
  headcount: number;
  totalBasicSalary: number;
  totalEmployeePension: number; // 7%
  totalEmployerPension: number; // 11%
  totalRemittance: number;      // 18%
  staffSchedule: Array<{
    employeeCode: string;
    employeeName: string;
    employeeNameAmharic?: string | null;
    pensionId?: string | null;
    tinNumber?: string | null;
    department: string;
    basicSalary: number;
    employeePension: number;
    employerPension: number;
    totalPension: number;
  }>;
}

interface PrintablePit01ModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: Pit01Data;
  companySetting: any;
}

export function PrintablePit01Modal({
  isOpen,
  onClose,
  data,
  companySetting,
}: PrintablePit01ModalProps) {
  const resolvedCompanySetting = useCompanySettings(companySetting || undefined);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 text-left animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-5xl bg-slate-100 dark:bg-slate-950 rounded-2xl shadow-2xl border border-slate-300 dark:border-slate-800 overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Modal Top Bar (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-rose-600 text-white">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              Official MoREV Form PIT-01 Return Preview (የገቢዎች ሚኒስቴር ሰንጠረዥ 'ሀ')
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form (Ctrl+P)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body / Official Printable Document */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-200/50 dark:bg-slate-950 print:p-0 print:bg-white">
          <div className="bg-white text-black p-8 rounded-2xl border border-slate-300 shadow-sm print:border-none print:shadow-none print:p-0 max-w-4xl mx-auto font-sans space-y-5 text-xs">
            <CompanyLetterhead
              settings={resolvedCompanySetting}
              referenceNo={`PIT/${data.year}/${String(data.month).padStart(2, "0")}`}
              dateStr={new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
              className="print:shadow-none print:border-none"
            >
              {/* MoREV Header Block */}
              <div className="text-center my-3 pb-2 border-b-2 border-black">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 block">
                  FDRE MINISTRY OF REVENUES (MoREV) • የኢ.ፌ.ዴ.ሪ የገቢዎች ሚኒስቴር
                </span>
                <h1 className="text-base font-black tracking-wide uppercase mt-0.5">
                  MONTHLY EMPLOYMENT INCOME TAX RETURN (SCHEDULE &apos;A&apos;)
                </h1>
                <p className="text-[11px] font-serif font-bold text-slate-800">
                  የሰራተኞች ወርሃዊ የደመወዝ ገቢ ግብር ማስታወቂያ ሰንጠረዥ &apos;ሀ&apos; • FORM MODEL PIT-01
                </p>
                <div className="inline-block mt-1 px-3 py-0.5 rounded-full bg-slate-100 text-[10px] font-mono font-bold border border-slate-300">
                  Tax Period: {data.taxPeriod} • Income Tax Proclamation No. 979/2016 &amp; Directive No. 1018/2024
                </div>
              </div>

              {/* Taxpayer Particulars Grid */}
              <div className="border border-black p-3 rounded-lg grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-600 block">Withholding Agent / Employer:</span>
                  <span className="font-bold">{resolvedCompanySetting.companyNameEn}</span>
                  <span className="text-[10px] text-slate-600 block">{resolvedCompanySetting.companyNameAm}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-600 block">Taxpayer Identification (TIN):</span>
                  <span className="font-mono font-bold text-sm">{resolvedCompanySetting.tinNumber}</span>
                  <span className="text-[10px] text-slate-600 block">VAT: {resolvedCompanySetting.vatNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-600 block">Statutory Filing Deadline:</span>
                  <span className="font-bold text-rose-700 block">30th Day of Following Month</span>
                  <span className="text-[10px] text-slate-600 block">Category &apos;A&apos; Large Taxpayer Unit</span>
                </div>
              </div>

              {/* Remuneration & Withholding Summary Matrix */}
              <div className="border border-black rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold text-xs border-b border-black">
                  1. Statutory Employment Tax Summary Matrix (የግብር ማጠቃለያ)
                </div>
                <div className="grid grid-cols-4 p-3 gap-3 text-center border-b border-black">
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Total Staff on Payroll</span>
                    <span className="text-sm font-bold font-mono">{data.headcount} Staff</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Total Gross Earnings</span>
                    <span className="text-sm font-bold font-mono">{data.totalGross.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Tax-Exempt Transport (Dir. 1018/2024)</span>
                    <span className="text-sm font-bold font-mono text-emerald-700">{data.totalExemptTransport.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Taxable Emoluments Base</span>
                    <span className="text-sm font-bold font-mono">{data.totalTaxable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                </div>

                <div className="p-3 bg-rose-50 text-center flex items-center justify-between px-6">
                  <div className="text-left">
                    <span className="text-xs font-black uppercase text-rose-900 block">
                      TOTAL WITHHOLDING TAX REMITTANCE DUE TO MoREV:
                    </span>
                    <span className="text-[10px] text-rose-700 font-serif">
                      ወደ ገቢዎች ሚኒስቴር የሚገባ ጠቅላላ የሰራተኞች የደመወዝ ግብር
                    </span>
                  </div>
                  <div className="text-xl font-mono font-black text-rose-950">
                    ETB {data.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* 7-Tier Bracket Distribution */}
              <div className="border border-black rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold text-xs border-b border-black">
                  2. Progressive Tax Bracket Assessment (በግብር እርከኖች ክፍፍል)
                </div>
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-black">
                      <th className="p-2 border-r border-black font-bold">Income Tax Bracket (የገቢ እርከን)</th>
                      <th className="p-2 border-r border-black font-bold text-center">Rate</th>
                      <th className="p-2 border-r border-black font-bold text-center">Staff Count</th>
                      <th className="p-2 border-r border-black font-bold text-right">Taxable Wage in Tier (ETB)</th>
                      <th className="p-2 font-bold text-right">Tax Withheld in Tier (ETB)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bracketsDistribution.map((b, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        <td className="p-2 border-r border-black font-mono">{b.label}</td>
                        <td className="p-2 border-r border-black text-center font-bold">{b.rate}</td>
                        <td className="p-2 border-r border-black text-center font-bold">{b.count}</td>
                        <td className="p-2 border-r border-black text-right font-mono">{b.taxableInTier.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="p-2 text-right font-mono font-bold">{b.taxInTier.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold border-t border-black">
                      <td className="p-2 border-r border-black">TOTAL SCHEDULE &apos;A&apos; TAX</td>
                      <td className="p-2 border-r border-black text-center">—</td>
                      <td className="p-2 border-r border-black text-center font-bold">{data.headcount} Staff</td>
                      <td className="p-2 border-r border-black text-right font-mono">{data.totalTaxable.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="p-2 text-right font-mono text-rose-700">{data.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Staff Schedule List Preview (First 15 staff) */}
              <div className="border border-black rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold text-xs border-b border-black flex justify-between items-center">
                  <span>3. Employee Nominal Schedule (የሰራተኞች ዝርዝር መዝገብ)</span>
                  <span className="text-[10px] font-normal text-slate-600">Showing {Math.min(15, data.staffSchedule.length)} of {data.staffSchedule.length} total staff</span>
                </div>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-black">
                      <th className="p-1.5 border-r border-black font-bold">Emp ID</th>
                      <th className="p-1.5 border-r border-black font-bold">Staff Full Name</th>
                      <th className="p-1.5 border-r border-black font-bold">TIN Number</th>
                      <th className="p-1.5 border-r border-black font-bold text-right">Basic (ETB)</th>
                      <th className="p-1.5 border-r border-black font-bold text-right">Allowances</th>
                      <th className="p-1.5 border-r border-black font-bold text-right">Taxable Base</th>
                      <th className="p-1.5 font-bold text-right">Tax Withheld (ETB)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.staffSchedule.slice(0, 15).map((s, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        <td className="p-1.5 border-r border-black font-mono">{s.employeeCode}</td>
                        <td className="p-1.5 border-r border-black font-bold">
                          {s.employeeName} {s.employeeNameAmharic ? `(${s.employeeNameAmharic})` : ""}
                        </td>
                        <td className="p-1.5 border-r border-black font-mono">{s.tinNumber || "N/A"}</td>
                        <td className="p-1.5 border-r border-black text-right font-mono">{s.basicSalary.toLocaleString()}</td>
                        <td className="p-1.5 border-r border-black text-right font-mono">{s.allowances.toLocaleString()}</td>
                        <td className="p-1.5 border-r border-black text-right font-mono">{s.taxableIncome.toLocaleString()}</td>
                        <td className="p-1.5 text-right font-mono font-bold text-rose-800">{s.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Sign-off Matrix */}
              <div className="pt-6 border-t-2 border-black grid grid-cols-3 gap-6 text-center text-xs">
                <div className="space-y-10">
                  <span className="font-bold block">Prepared By (Payroll Accountant):</span>
                  <div>
                    <div className="border-b border-black mx-4" />
                    <span className="text-[10px] text-slate-600 block mt-1">Signature &amp; Date</span>
                  </div>
                </div>

                <div className="space-y-10">
                  <span className="font-bold block">Verified By (Chief Accountant):</span>
                  <div>
                    <div className="border-b border-black mx-4" />
                    <span className="text-[10px] text-slate-600 block mt-1">Signature &amp; Date</span>
                  </div>
                </div>

                <div className="space-y-10">
                  <span className="font-bold block">Approved By (Finance &amp; Treasury Director):</span>
                  <div>
                    <div className="border-b border-black mx-4" />
                    <span className="text-[10px] text-slate-600 block mt-1">
                      ★ OFFICIAL SEAL &amp; SIGNATURE ★
                    </span>
                  </div>
                </div>
              </div>
            </CompanyLetterhead>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PrintablePen01ModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: Pen01Data;
  companySetting: any;
}

export function PrintablePen01Modal({
  isOpen,
  onClose,
  data,
  companySetting,
}: PrintablePen01ModalProps) {
  const resolvedCompanySetting = useCompanySettings(companySetting || undefined);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 text-left animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-5xl bg-slate-100 dark:bg-slate-950 rounded-2xl shadow-2xl border border-slate-300 dark:border-slate-800 overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-600 text-white">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              Official POEPA Form PEN-01 Pension Fund Schedule (የጡረታ ዋስትና መዋጮ ማስታወቂያ)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form (Ctrl+P)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-200/50 dark:bg-slate-950 print:p-0 print:bg-white">
          <div className="bg-white text-black p-8 rounded-2xl border border-slate-300 shadow-sm print:border-none print:shadow-none print:p-0 max-w-4xl mx-auto font-sans space-y-5 text-xs">
            <CompanyLetterhead
              settings={resolvedCompanySetting}
              referenceNo={`PEN/${data.year}/${String(data.month).padStart(2, "0")}`}
              dateStr={new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
              className="print:shadow-none print:border-none"
            >
              {/* POEPA Header */}
              <div className="text-center my-3 pb-2 border-b-2 border-black">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 block">
                  PRIVATE ORGANIZATIONS EMPLOYEES PENSION AUTHORITY (POEPA)
                </span>
                <span className="text-[10px] font-serif font-bold text-slate-800 block">
                  የግል ድርጅቶች ሠራተኞች የማህበራዊ ዋስትና ኤጀንሲ / የጡረታ ፈንድ
                </span>
                <h1 className="text-base font-black tracking-wide uppercase mt-0.5">
                  MONTHLY SOCIAL SECURITY &amp; PENSION CONTRIBUTION SCHEDULE
                </h1>
                <p className="text-[11px] font-serif font-bold text-slate-800">
                  የሰራተኞች ወርሃዊ የጡረታ ዋስትና መዋጮ ማስታወቂያ ሰንጠረዥ • FORM MODEL PEN-01
                </p>
                <div className="inline-block mt-1 px-3 py-0.5 rounded-full bg-slate-100 text-[10px] font-mono font-bold border border-slate-300">
                  Period: {data.taxPeriod} • Proclamation No. 715/2011 &amp; Amendment No. 1268/2022
                </div>
              </div>

              {/* Employer Details Grid */}
              <div className="border border-black p-3 rounded-lg grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-600 block">Registered Employer:</span>
                  <span className="font-bold">{resolvedCompanySetting.companyNameEn}</span>
                  <span className="text-[10px] text-slate-600 block">{resolvedCompanySetting.companyNameAm}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-600 block">POEPA Scheme / Registration No:</span>
                  <span className="font-mono font-bold text-sm">POEPA/ETH/2011/04918</span>
                  <span className="text-[10px] text-slate-600 block">TIN: {resolvedCompanySetting.tinNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-600 block">Statutory Remittance Rate:</span>
                  <span className="font-bold text-blue-800 block">Total 18% (7% Emp + 11% Org)</span>
                  <span className="text-[10px] text-slate-600 block">Remit by 30th of following month</span>
                </div>
              </div>

              {/* Pension Remittance Totals */}
              <div className="border border-black rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold text-xs border-b border-black">
                  1. Statutory Contribution Assessment (የጡረታ ፈንድ መዋጮ ማጠቃለያ)
                </div>
                <div className="grid grid-cols-4 p-3 gap-3 text-center border-b border-black">
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Pensionable Staff</span>
                    <span className="text-sm font-bold font-mono">{data.headcount} Staff</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Total Basic Salary Base</span>
                    <span className="text-sm font-bold font-mono">{data.totalBasicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Employee Share (7%)</span>
                    <span className="text-sm font-bold font-mono text-blue-700">{data.totalEmployeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-600 block uppercase font-bold">Employer Share (11%)</span>
                    <span className="text-sm font-bold font-mono text-purple-700">{data.totalEmployerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                </div>

                <div className="p-3 bg-blue-50 text-center flex items-center justify-between px-6">
                  <div className="text-left">
                    <span className="text-xs font-black uppercase text-blue-950 block">
                      TOTAL POEPA SOCIAL SECURITY PENSION FUND REMITTANCE (18%):
                    </span>
                    <span className="text-[10px] text-blue-700 font-serif">
                      ወደ ጡረታ ፈንድ የሚገባ ጠቅላላ መዋጮ (7% የሰራተኛ + 11% የአሰሪ)
                    </span>
                  </div>
                  <div className="text-xl font-mono font-black text-blue-950">
                    ETB {data.totalRemittance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* Staff Schedule List Preview */}
              <div className="border border-black rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold text-xs border-b border-black flex justify-between items-center">
                  <span>2. Staff Pension Contribution Register (የሰራተኞች የጡረታ ዝርዝር)</span>
                  <span className="text-[10px] font-normal text-slate-600">Showing {Math.min(15, data.staffSchedule.length)} of {data.staffSchedule.length} total staff</span>
                </div>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-black">
                      <th className="p-1.5 border-r border-black font-bold">Emp ID</th>
                      <th className="p-1.5 border-r border-black font-bold">Staff Full Name</th>
                      <th className="p-1.5 border-r border-black font-bold">Pension ID</th>
                      <th className="p-1.5 border-r border-black font-bold text-right">Basic Salary</th>
                      <th className="p-1.5 border-r border-black font-bold text-right">Employee (7%)</th>
                      <th className="p-1.5 border-r border-black font-bold text-right">Employer (11%)</th>
                      <th className="p-1.5 font-bold text-right">Total Remittance (18%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.staffSchedule.slice(0, 15).map((s, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        <td className="p-1.5 border-r border-black font-mono">{s.employeeCode}</td>
                        <td className="p-1.5 border-r border-black font-bold">
                          {s.employeeName} {s.employeeNameAmharic ? `(${s.employeeNameAmharic})` : ""}
                        </td>
                        <td className="p-1.5 border-r border-black font-mono">{s.pensionId || "PEN-PENDING"}</td>
                        <td className="p-1.5 border-r border-black text-right font-mono">{s.basicSalary.toLocaleString()}</td>
                        <td className="p-1.5 border-r border-black text-right font-mono text-blue-700">{s.employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="p-1.5 border-r border-black text-right font-mono text-purple-700">{s.employerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="p-1.5 text-right font-mono font-bold text-blue-900">{s.totalPension.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Sign-off Matrix */}
              <div className="pt-6 border-t-2 border-black grid grid-cols-3 gap-6 text-center text-xs">
                <div className="space-y-10">
                  <span className="font-bold block">Prepared By (Payroll &amp; Pension Officer):</span>
                  <div>
                    <div className="border-b border-black mx-4" />
                    <span className="text-[10px] text-slate-600 block mt-1">Signature &amp; Date</span>
                  </div>
                </div>

                <div className="space-y-10">
                  <span className="font-bold block">Verified By (Chief Accountant):</span>
                  <div>
                    <div className="border-b border-black mx-4" />
                    <span className="text-[10px] text-slate-600 block mt-1">Signature &amp; Date</span>
                  </div>
                </div>

                <div className="space-y-10">
                  <span className="font-bold block">Approved By (Finance &amp; Treasury Director):</span>
                  <div>
                    <div className="border-b border-black mx-4" />
                    <span className="text-[10px] text-slate-600 block mt-1">
                      ★ OFFICIAL SEAL &amp; SIGNATURE ★
                    </span>
                  </div>
                </div>
              </div>
            </CompanyLetterhead>
          </div>
        </div>
      </div>
    </div>
  );
}
