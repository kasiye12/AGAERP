"use client";

import React, { useState } from "react";
import {
  Scale,
  Percent,
  Calculator,
  ShieldCheck,
  ChevronRight,
  Info,
  X,
  Printer,
  DollarSign,
} from "lucide-react";

export interface IncomeTaxBracket {
  range: string;
  rate: number;
  taxableInBracket: number;
  taxAmount: number;
  deductionConstant: number;
}

export interface TaxCalculationResult {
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
  exemptAllowances: number = 0
): TaxCalculationResult {
  const taxableAllowances = Math.max(0, allowances - exemptAllowances);
  const taxableIncome = basicSalary + taxableAllowances;
  const grossEarnings = basicSalary + allowances;

  // Bracket definitions under Proclamation No. 979/2016
  const tiers = [
    { min: 0, max: 600, rate: 0.0, constant: 0, range: "0 - 600 ETB" },
    { min: 600, max: 1650, rate: 0.1, constant: 60, range: "601 - 1,650 ETB" },
    {
      min: 1650,
      max: 3200,
      rate: 0.15,
      constant: 142.5,
      range: "1,651 - 3,200 ETB",
    },
    {
      min: 3200,
      max: 5250,
      rate: 0.2,
      constant: 302.5,
      range: "3,201 - 5,250 ETB",
    },
    {
      min: 5250,
      max: 7800,
      rate: 0.25,
      constant: 565,
      range: "5,251 - 7,800 ETB",
    },
    {
      min: 7800,
      max: 10900,
      rate: 0.3,
      constant: 955,
      range: "7,801 - 10,900 ETB",
    },
    {
      min: 10900,
      max: Infinity,
      rate: 0.35,
      constant: 1500,
      range: "Above 10,900 ETB",
    },
  ];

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
  const employeePension7 = basicSalary * 0.07;
  const employerPension11 = basicSalary * 0.11;
  const totalPension18 = employeePension7 + employerPension11;

  const totalDeductions = totalIncomeTax + employeePension7;
  const netPay = grossEarnings - totalDeductions;
  const effectiveTaxRate =
    taxableIncome > 0 ? (totalIncomeTax / taxableIncome) * 100 : 0;

  return {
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
}

export function TaxDrilldownView({
  basicSalary,
  allowances = 0,
  exemptAllowances = 0,
  title = "FDRE Statutory Tax & Pension Breakdown",
  showEmployerPension = true,
  className = "",
}: TaxDrilldownViewProps) {
  const tax = computeEthiopianTax(basicSalary, allowances, exemptAllowances);

  return (
    <div className={`space-y-4 text-xs ${className}`}>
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
        </div>
        <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-lg border border-blue-200 dark:border-blue-900/50">
          <span className="text-blue-700 dark:text-blue-400 block">
            Employee Pension (7%)
          </span>
          <span className="text-sm font-bold text-blue-700 dark:text-blue-300">
            {tax.employeePension7.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            ETB
          </span>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-900/50">
          <span className="text-emerald-700 dark:text-emerald-400 block">
            Net Take-Home Pay
          </span>
          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
            {tax.netPay.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            ETB
          </span>
        </div>
      </div>

      {/* Progressive Tax Tiers Table */}
      <div className="overflow-hidden border border-gray-200 dark:border-slate-800 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-[11px]">
          <thead className="bg-gray-100 dark:bg-slate-850">
            <tr>
              <th className="py-2 px-3 text-left font-semibold text-gray-700 dark:text-gray-300">
                Income Bracket (Proclamation No. 979/2016)
              </th>
              <th className="py-2 px-2 text-center font-semibold text-gray-700 dark:text-gray-300">
                Rate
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
              <td colSpan={3} className="py-2 px-3 text-right">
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
            <span className="font-bold text-purple-900 dark:text-purple-300">
              POEPA Pension Proclamation No. 1268/2022 (18% Total)
            </span>
            <p className="text-[11px] text-purple-700 dark:text-purple-400">
              Employee 7% ({tax.employeePension7.toFixed(2)} ETB) + Employer 11% (
              {tax.employerPension11.toFixed(2)} ETB)
            </p>
          </div>
          <span className="font-mono font-bold text-purple-900 dark:text-purple-200 text-sm">
            Total Fund: {tax.totalPension18.toFixed(2)} ETB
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
}: {
  basicSalary: number;
  allowances?: number;
  exemptAllowances?: number;
  employeeName?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
        title="View progressive tax brackets & statutory pension drilldown"
      >
        <Calculator className="w-3.5 h-3.5" />
        Tax Drilldown
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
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
                    {employeeName} • FDRE Proclamation No. 979/2016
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
            />

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-lg text-xs font-semibold"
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
