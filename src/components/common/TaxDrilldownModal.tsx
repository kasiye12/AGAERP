"use client";

import React, { useState } from "react";
import {
  Scale,
  Calculator,
  ShieldCheck,
  ChevronRight,
  Info,
  X,
  Printer,
  DollarSign,
  CheckCircle2,
} from "lucide-react";

export type TaxScaleVersion = "CURRENT_2023" | "PROCLAMATION_979_2016";

export interface IncomeTaxBracket {
  range: string;
  rate: number;
  taxableInBracket: number;
  taxAmount: number;
  deductionConstant: number;
}

export interface TaxCalculationResult {
  scaleVersion: TaxScaleVersion;
  grossEarnings: number;
  basicSalary: number;
  taxableAllowances: number;
  exemptAllowances: number;
  taxableIncome: number;
  incomeTax: number;
  effectiveTaxRate: number;
  employeePension7: number;
  employerPension11: number;
  totalPension18: number;
  totalDeductions: number;
  netPay: number;
  brackets: IncomeTaxBracket[];
}

export function computeEthiopianTax(
  basicSalary: number,
  allowances: number = 0,
  exemptAllowances: number = 0,
  scale: TaxScaleVersion = "CURRENT_2023"
): TaxCalculationResult {
  const taxableAllowances = Math.max(0, allowances - exemptAllowances);
  const taxableIncome = basicSalary + taxableAllowances;
  const grossEarnings = basicSalary + allowances;

  // Bracket definitions
  const current2023Tiers = [
    { min: 0, max: 2000, rate: 0.0, constant: 0, range: "0 - 2,000 ETB (Exempt)" },
    { min: 2000, max: 4000, rate: 0.15, constant: 300, range: "2,001 - 4,000 ETB (15%)" },
    { min: 4000, max: 7000, rate: 0.20, constant: 500, range: "4,001 - 7,000 ETB (20%)" },
    { min: 7000, max: 10000, rate: 0.25, constant: 850, range: "7,001 - 10,000 ETB (25%)" },
    { min: 10000, max: 14000, rate: 0.30, constant: 1350, range: "10,001 - 14,000 ETB (30%)" },
    { min: 14000, max: Infinity, rate: 0.35, constant: 2050, range: "Above 14,000 ETB (35%)" },
  ];

  const proclamation2016Tiers = [
    { min: 0, max: 600, rate: 0.0, constant: 0, range: "0 - 600 ETB (Exempt)" },
    { min: 600, max: 1650, rate: 0.10, constant: 60, range: "601 - 1,650 ETB (10%)" },
    { min: 1650, max: 3200, rate: 0.15, constant: 142.5, range: "1,651 - 3,200 ETB (15%)" },
    { min: 3200, max: 5250, rate: 0.20, constant: 302.5, range: "3,201 - 5,250 ETB (20%)" },
    { min: 5250, max: 7800, rate: 0.25, constant: 565, range: "5,251 - 7,800 ETB (25%)" },
    { min: 7800, max: 10900, rate: 0.30, constant: 955, range: "7,801 - 10,900 ETB (30%)" },
    { min: 10900, max: Infinity, rate: 0.35, constant: 1500, range: "Above 10,900 ETB (35%)" },
  ];

  const tiers = scale === "CURRENT_2023" ? current2023Tiers : proclamation2016Tiers;

  let totalIncomeTax = 0;
  const brackets: IncomeTaxBracket[] = [];

  for (const tier of tiers) {
    if (taxableIncome > tier.min) {
      const taxableInBracket = Math.min(taxableIncome, tier.max) - tier.min;
      const taxAmount = taxableInBracket * tier.rate;
      totalIncomeTax += taxAmount;
      brackets.push({
        range: tier.range,
        rate: tier.rate * 100,
        taxableInBracket,
        taxAmount,
        deductionConstant: tier.constant,
      });
    } else {
      brackets.push({
        range: tier.range,
        rate: tier.rate * 100,
        taxableInBracket: 0,
        taxAmount: 0,
        deductionConstant: tier.constant,
      });
    }
  }

  // Statutory Pension contributions (POEPA Proclamation No. 1268/2022)
  // Strictly calculated on Basic Salary (allowances excluded)
  const employeePension7 = Math.round(basicSalary * 0.07 * 100) / 100;
  const employerPension11 = Math.round(basicSalary * 0.11 * 100) / 100;
  const totalPension18 = Math.round((employeePension7 + employerPension11) * 100) / 100;

  totalIncomeTax = Math.round(totalIncomeTax * 100) / 100;
  const totalDeductions = Math.round((totalIncomeTax + employeePension7) * 100) / 100;
  const netPay = Math.round((grossEarnings - totalDeductions) * 100) / 100;
  const effectiveTaxRate =
    taxableIncome > 0 ? (totalIncomeTax / taxableIncome) * 100 : 0;

  return {
    scaleVersion: scale,
    grossEarnings,
    basicSalary,
    taxableAllowances,
    exemptAllowances,
    taxableIncome,
    incomeTax: totalIncomeTax,
    effectiveTaxRate,
    employeePension7,
    employerPension11,
    totalPension18,
    totalDeductions,
    netPay,
    brackets,
  };
}

export interface TaxDrilldownViewProps {
  basicSalary: number;
  allowances?: number;
  exemptAllowances?: number;
  title?: string;
  showEmployerPension?: boolean;
  className?: string;
  initialScale?: TaxScaleVersion;
  isPensionExempt?: boolean;
  pensionExemptReason?: string;
}

export function TaxDrilldownView({
  basicSalary,
  allowances = 0,
  exemptAllowances = 0,
  title = "FDRE Statutory Tax & Pension Breakdown",
  showEmployerPension = true,
  className = "",
  initialScale = "CURRENT_2023",
  isPensionExempt = false,
  pensionExemptReason,
}: TaxDrilldownViewProps) {
  const [scale, setScale] = useState<TaxScaleVersion>(initialScale);
  const tax = computeEthiopianTax(basicSalary, allowances, exemptAllowances, scale);

  const effEmpPension = isPensionExempt ? 0 : tax.employeePension7;
  const effEmployerPension = isPensionExempt ? 0 : tax.employerPension11;
  const effTotalPension = isPensionExempt ? 0 : tax.totalPension18;
  const effNetPay = Math.round((tax.grossEarnings - tax.incomeTax - effEmpPension) * 100) / 100;

  return (
    <div className={`space-y-4 text-xs ${className}`}>
      {/* Schedule Scale Switcher */}
      <div className="flex items-center justify-between p-2.5 bg-gray-100 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span className="font-bold text-gray-800 dark:text-gray-200 text-xs">
            Tax Bracket Schedule:
          </span>
        </div>
        <div className="inline-flex rounded-lg p-0.5 bg-gray-200 dark:bg-slate-900 border border-gray-300 dark:border-slate-800 text-[11px]">
          <button
            type="button"
            onClick={() => setScale("CURRENT_2023")}
            className={`px-3 py-1 rounded-md font-bold transition-all ${
              scale === "CURRENT_2023"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            Current Scale (Standard 2023 • 2,000 ETB Exemption)
          </button>
          <button
            type="button"
            onClick={() => setScale("PROCLAMATION_979_2016")}
            className={`px-3 py-1 rounded-md font-bold transition-all ${
              scale === "PROCLAMATION_979_2016"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            Proclamation 979/2016 (600 ETB Exemption)
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
          <span className="text-gray-500 dark:text-gray-400 block">Gross Income</span>
          <span className="text-sm font-bold text-gray-900 dark:text-white">
            {tax.grossEarnings.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            ETB
          </span>
          <div className="text-[10px] text-gray-400 mt-0.5">
            Taxable: {tax.taxableIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
        </div>
        <div className="p-3 bg-red-50 dark:bg-red-950/40 rounded-lg border border-red-200 dark:border-red-900/50">
          <span className="text-red-700 dark:text-red-400 block">
            Income Tax ({tax.effectiveTaxRate.toFixed(1)}%)
          </span>
          <span className="text-sm font-bold text-red-700 dark:text-red-300">
            {tax.incomeTax.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            ETB
          </span>
          <div className="text-[10px] text-red-500 mt-0.5 font-mono">
            {scale === "CURRENT_2023" ? "35% max - 2,050" : "35% max - 1,500"}
          </div>
        </div>
        <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-lg border border-blue-200 dark:border-blue-900/50">
          <span className="text-blue-700 dark:text-blue-400 block">
            Employee Pension (7%)
          </span>
          <span className="text-sm font-bold text-blue-700 dark:text-blue-300">
            {effEmpPension.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            ETB
          </span>
          <div className="text-[10px] text-blue-500 mt-0.5">
            {isPensionExempt ? "Statutory Exempt (0%)" : "On Basic Salary"}
          </div>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-900/50">
          <span className="text-emerald-700 dark:text-emerald-400 block">
            Net Take-Home Pay
          </span>
          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
            {effNetPay.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            ETB
          </span>
          <div className="text-[10px] text-emerald-600 mt-0.5 font-bold">
            Gross - Tax - Pension
          </div>
        </div>
      </div>

      {/* Progressive Tax Tiers Table */}
      <div className="overflow-hidden border border-gray-200 dark:border-slate-800 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-[11px]">
          <thead className="bg-gray-100 dark:bg-slate-850">
            <tr>
              <th className="py-2 px-3 text-left font-semibold text-gray-700 dark:text-gray-300">
                Income Bracket ({scale === "CURRENT_2023" ? "Enterprise Operational Scale" : "Proclamation No. 979/2016"})
              </th>
              <th className="py-2 px-2 text-center font-semibold text-gray-700 dark:text-gray-300">
                Rate
              </th>
              <th className="py-2 px-2 text-center font-semibold text-gray-700 dark:text-gray-300">
                Deduction Constant
              </th>
              <th className="py-2 px-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                Taxable Amount
              </th>
              <th className="py-2 px-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                Bracket Tax
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {tax.brackets.map((b, idx) => (
              <tr
                key={idx}
                className={
                  b.taxableInBracket > 0
                    ? "bg-blue-50/30 dark:bg-blue-950/20 font-medium"
                    : "text-gray-400"
                }
              >
                <td className="py-1.5 px-3">{b.range}</td>
                <td className="py-1.5 px-2 text-center">{b.rate}%</td>
                <td className="py-1.5 px-2 text-center font-mono">
                  {b.deductionConstant > 0 ? `${b.deductionConstant.toLocaleString()} ETB` : "0.00"}
                </td>
                <td className="py-1.5 px-3 text-right font-mono">
                  {b.taxableInBracket > 0
                    ? b.taxableInBracket.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : "-"}
                </td>
                <td className="py-1.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-white">
                  {b.taxAmount > 0
                    ? b.taxAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 dark:bg-slate-800/80 font-bold border-t border-gray-200 dark:border-slate-700">
            <tr>
              <td colSpan={4} className="py-2 px-3 text-right">
                Total Schedule &apos;A&apos; Income Tax:
              </td>
              <td className="py-2 px-3 text-right font-mono text-red-600 dark:text-red-400 text-xs">
                {tax.incomeTax.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                ETB
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Pension & Social Security Drilldown */}
      {showEmployerPension && (
        <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg border border-purple-200 dark:border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
              POEPA Pension Proclamation No. 1268/2022
              {isPensionExempt && (
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-purple-200 dark:bg-purple-900 text-purple-900 dark:text-purple-100 font-bold">
                  EXEMPT (0%)
                </span>
              )}
            </span>
            <p className="text-[11px] text-purple-700 dark:text-purple-400">
              {isPensionExempt
                ? "Statutory Exemption: Both Employee Pension (0.00 ETB) and Pension From Company (0.00 ETB) are zero."
                : `Employee 7% (${effEmpPension.toFixed(2)} ETB) + Employer 11% (${effEmployerPension.toFixed(2)} ETB)`}
            </p>
          </div>
          <span className="font-mono font-bold text-purple-900 dark:text-purple-200 text-sm">
            Total Fund: {effTotalPension.toFixed(2)} ETB
          </span>
        </div>
      )}
    </div>
  );
}

export function TaxDrilldownModal({
  basicSalary,
  allowances = 0,
  exemptAllowances = 0,
  employeeName = "Employee",
  initialScale = "CURRENT_2023",
  isPensionExempt = false,
  pensionExemptReason,
}: {
  basicSalary: number;
  allowances?: number;
  exemptAllowances?: number;
  employeeName?: string;
  initialScale?: TaxScaleVersion;
  isPensionExempt?: boolean;
  pensionExemptReason?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
        title="View progressive tax brackets & statutory pension drilldown"
      >
        <Calculator className="w-3.5 h-3.5" />
        Tax Drilldown
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Statutory Tax Drilldown
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {employeeName} • Ethiopian Employment Tax & Pension
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <TaxDrilldownView
              basicSalary={basicSalary}
              allowances={allowances}
              exemptAllowances={exemptAllowances}
              initialScale={initialScale}
              isPensionExempt={isPensionExempt}
              pensionExemptReason={pensionExemptReason}
            />

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
