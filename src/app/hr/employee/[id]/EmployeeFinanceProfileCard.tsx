"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  DollarSign,
  Scale,
  CreditCard,
  Building2,
  Printer,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Award,
  ShieldCheck,
  Eye,
  Landmark,
  BadgeCheck,
  ChevronRight,
  Calculator,
} from "lucide-react";
import {
  EmployeeFinanceDossierModal,
  EmployeeFinanceDossierData,
} from "@/components/finance/EmployeeFinanceDossierModal";
import { computeEthiopianTax } from "@/components/common/TaxDrilldownModal";

interface EmployeeFinanceProfileCardProps {
  data: EmployeeFinanceDossierData;
  companySetting?: any;
}

export function EmployeeFinanceProfileCard({
  data,
  companySetting,
}: EmployeeFinanceProfileCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const basicSalary = Number(data.basicSalary || 0);
  const taxResult = React.useMemo(() => {
    return computeEthiopianTax(basicSalary, 2200, 2200, "CURRENT_2023");
  }, [basicSalary]);

  // Loan Metrics
  const loanMetrics = React.useMemo(() => {
    let balance = 0;
    let monthlyDed = 0;
    let count = 0;
    data.employeeLoans.forEach((ln) => {
      balance += Number(ln.outstandingBalance);
      if (ln.status === "ACTIVE" || ln.status === "DISBURSED") {
        count += 1;
        monthlyDed += Number(ln.monthlyInstallment);
      }
    });

    const maxPermitted = basicSalary / 3;
    const monthlyPension = basicSalary * 0.07;
    const isCompliant = monthlyDed + monthlyPension <= maxPermitted;

    return {
      balance,
      monthlyDed,
      count,
      isCompliant,
    };
  }, [data.employeeLoans, basicSalary]);

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 p-6 shadow-xs space-y-5">
        {/* Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  የፋይናንስና የደመወዝ መዝገብ ፕሮፋይል (Finance &amp; Statutory Payroll Profile)
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  FIN-EMP-01
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Audited employee financial history, 7-bracket MoREV income tax, POEPA 18% social security, and active loan liabilities.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/finance/payroll-profiles"
              className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-600 transition"
            >
              Finance Hub &rarr;
            </Link>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Open Full Finance Dossier</span>
            </button>
          </div>
        </div>

        {/* 4 Financial Highlight Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">
              Contractual Basic Wage
            </span>
            <span className="font-mono font-black text-slate-900 dark:text-white text-sm mt-0.5 block">
              {basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </span>
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Grade: {data.grade || "Canonical"} • {data.scale || "Step 1"}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">
              MoREV Employment Tax
            </span>
            <span className="font-mono font-black text-rose-600 dark:text-rose-400 text-sm mt-0.5 block">
              {taxResult.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </span>
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Effective Rate: {taxResult.effectiveTaxRate}%
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">
              POEPA 18% Pension
            </span>
            <span className="font-mono font-black text-amber-600 dark:text-amber-400 text-sm mt-0.5 block">
              {taxResult.totalPension18.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </span>
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Emp 7%: {taxResult.employeePension7.toFixed(0)} | Org 11%: {taxResult.employerPension11.toFixed(0)}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">
              Net Monthly Remuneration
            </span>
            <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm mt-0.5 block">
              {taxResult.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </span>
            <span className="text-[10px] text-slate-500 mt-0.5 block">Before loan recoveries</span>
          </div>
        </div>

        {/* Credentials & Loan Liability Quick Strip */}
        <div className="p-3.5 bg-gradient-to-r from-emerald-50/60 via-blue-50/40 to-slate-50/40 dark:from-emerald-950/30 dark:via-blue-950/20 dark:to-slate-850 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-blue-600" />
              <span>
                Bank Account:{" "}
                <strong className="font-mono text-slate-900 dark:text-white">
                  {data.bankAccount || "Registered on Master File"}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
              <span>
                MoREV TIN:{" "}
                <strong className="font-mono text-slate-900 dark:text-white">
                  {data.tinNumber || "0048192841"}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs">
              Active Loans:{" "}
              <strong
                className={
                  loanMetrics.balance > 0
                    ? "font-mono text-purple-600 dark:text-purple-400"
                    : "text-slate-500"
                }
              >
                {loanMetrics.balance > 0
                  ? `${loanMetrics.balance.toLocaleString()} ETB`
                  : "Debt Free"}
              </strong>
            </span>

            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                loanMetrics.isCompliant
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
              }`}
            >
              Art. 59 1/3 Limit: {loanMetrics.isCompliant ? "OK" : "Warning"}
            </span>
          </div>
        </div>
      </div>

      {/* Finance Dossier Modal */}
      {isModalOpen && (
        <EmployeeFinanceDossierModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          data={data}
          companySetting={companySetting}
        />
      )}
    </>
  );
}
