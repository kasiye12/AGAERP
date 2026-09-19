import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  PieChart,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowLeft,
  DollarSign,
  TrendingUp,
  Building,
  Briefcase,
  Layers,
  ArrowRightLeft,
  BadgeCheck,
  ShieldAlert,
} from "lucide-react";
import {
  NewBudgetAllocationModal,
  RecordExpenseModal,
  ReviseBudgetModal,
  TransferFundsModal,
} from "./BudgetModals";

export default async function BudgetPage() {
  const [budgets, projects] = await Promise.all([
    prisma.budget.findMany({
      include: { project: true },
      orderBy: { fiscalYear: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // KPI Calculations
  const totalCeiling = budgets.reduce((sum, b) => sum + Number(b.totalAmount), 0);
  const totalUtilized = budgets.reduce((sum, b) => sum + Number(b.utilizedAmount), 0);
  const totalRemaining = totalCeiling - totalUtilized;
  const overallBurnRate = totalCeiling > 0 ? (totalUtilized / totalCeiling) * 100 : 0;

  const criticalBudgets = budgets.filter((b) => {
    const total = Number(b.totalAmount);
    const utilized = Number(b.utilizedAmount);
    return total > 0 && utilized / total >= 0.75;
  }).length;

  const allBudgetsForTransfer = budgets.map((b) => ({
    id: b.id,
    budgetCode: b.budgetCode,
    targetName: b.project ? b.project.name : b.department || "General Budget",
    allocatedAmount: b.allocatedAmount,
    utilizedAmount: b.utilizedAmount,
  }));

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <Link
            href="/finance"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Finance Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              BF-BC • Budgetary Control Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Budget Control, Financial Ceilings & Virement
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enforce corporate fiscal discipline, track project burn rates, authorize fund virements, and prevent over-expenditure.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <TransferFundsModal allBudgets={allBudgetsForTransfer} />
          <NewBudgetAllocationModal projects={projects} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Approved Budget Ceiling</span>
            <DollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {(totalCeiling / 1_000_000).toFixed(2)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Envelopes: <strong>{budgets.length} Accounts</strong></span>
            <span>Total Base: <strong>{totalCeiling.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Disbursed & Utilized</span>
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {(totalUtilized / 1_000_000).toFixed(2)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Overall Burn: <strong>{overallBurnRate.toFixed(1)}%</strong></span>
            <span>Actual Expenses: <strong>{totalUtilized.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Remaining Headroom</span>
            <PieChart className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {(totalRemaining / 1_000_000).toFixed(2)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Unutilized Buffer: <strong>{(100 - overallBurnRate).toFixed(1)}%</strong></span>
            <span>Uncommitted Cash</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Burn Alerts (&ge;75%)</span>
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {criticalBudgets} <span className="text-xs font-normal text-gray-500">Envelopes</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>High Burn Rate</span>
            <span>PO Freeze at 95%</span>
          </div>
        </div>
      </div>

      {/* Budget Envelopes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {budgets.length === 0 ? (
          <div className="col-span-full p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <PieChart className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No Budgets Configured</h3>
            <p className="text-xs text-gray-500 mt-1">
              Click &ldquo;New Budget Allocation&rdquo; above to set up financial ceilings.
            </p>
          </div>
        ) : (
          budgets.map((budget) => {
            const total = Number(budget.totalAmount);
            const utilized = Number(budget.utilizedAmount);
            const percentage = total > 0 ? (utilized / total) * 100 : 0;
            const remaining = total - utilized;
            const targetName = budget.project?.name || budget.department || "General Budget";

            let statusColor = "text-emerald-600 dark:text-emerald-400";
            let statusBg = "bg-emerald-100 dark:bg-emerald-950/60";
            let borderColor = "border-emerald-500";
            let barColor = "bg-emerald-500";
            let Icon = CheckCircle;

            if (percentage >= 90) {
              statusColor = "text-rose-600 dark:text-rose-400";
              statusBg = "bg-rose-100 dark:bg-rose-950/60";
              borderColor = "border-rose-500";
              barColor = "bg-rose-600";
              Icon = AlertTriangle;
            } else if (percentage >= 75) {
              statusColor = "text-amber-600 dark:text-amber-400";
              statusBg = "bg-amber-100 dark:bg-amber-950/60";
              borderColor = "border-amber-500";
              barColor = "bg-amber-500";
              Icon = Clock;
            }

            return (
              <div
                key={budget.id}
                className={`bg-white dark:bg-slate-900 shadow-sm rounded-2xl p-6 border-t-4 ${borderColor} border border-gray-200 dark:border-slate-800 hover:shadow-md transition flex flex-col justify-between`}
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-0.5">
                        {budget.fiscalYear} • <span className="font-mono text-blue-600 dark:text-blue-400">{budget.budgetCode}</span>
                      </div>
                      <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug line-clamp-2">
                        {targetName}
                      </h3>
                      {budget.project && (
                        <span className="text-[10px] text-gray-500 font-mono">
                          Project Code: {budget.project.code}
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider ${statusBg} ${statusColor} shrink-0 ml-2`}
                    >
                      <Icon className="w-3 h-3 mr-1" />
                      {percentage.toFixed(1)}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5 my-4">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-500 dark:text-gray-400">Burn Rate</span>
                      <span className="text-gray-900 dark:text-white font-mono">
                        {utilized.toLocaleString()} / {total.toLocaleString()} ETB
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Financial Grid */}
                  <div className="grid grid-cols-2 gap-3 py-3 border-t border-gray-100 dark:border-slate-800 text-xs">
                    <div>
                      <span className="block text-[11px] text-gray-500 dark:text-gray-400">Approved Ceiling</span>
                      <span className="block font-bold font-mono text-gray-900 dark:text-white text-sm">
                        {total.toLocaleString()} <span className="text-[10px] font-normal text-gray-500">ETB</span>
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-gray-500 dark:text-gray-400">Remaining Headroom</span>
                      <span
                        className={`block font-bold font-mono text-sm ${
                          remaining < 0 ? "text-rose-600" : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {remaining.toLocaleString()} <span className="text-[10px] font-normal text-gray-500">ETB</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2 mt-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      budget.status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                        : budget.status === "EXHAUSTED"
                        ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                    }`}
                  >
                    {budget.status}
                  </span>
                  <div className="flex items-center gap-2">
                    <RecordExpenseModal
                      budget={{
                        id: budget.id,
                        budgetCode: budget.budgetCode,
                        fiscalYear: budget.fiscalYear,
                        totalAmount: budget.totalAmount,
                        allocatedAmount: budget.allocatedAmount,
                        utilizedAmount: budget.utilizedAmount,
                        targetName,
                      }}
                    />
                    <ReviseBudgetModal
                      budget={{
                        id: budget.id,
                        budgetCode: budget.budgetCode,
                        totalAmount: budget.totalAmount,
                        allocatedAmount: budget.allocatedAmount,
                        targetName,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Statutory Guidelines & Ethiopian Financial Administration Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Public Expenditure Management & Fiscal Administration Standards (Proclamation No. 648/2009)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ArrowRightLeft className="w-4 h-4 text-indigo-600" /> Budget Virement Rules
            </div>
            <p className="text-[11px] leading-relaxed">
              Inter-budget transfers between project cost centers require written authorization from the Chief Financial Officer (CFO). Transfers exceeding 10% of the original envelope require Board Executive Committee endorsement.
            </p>
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              Statutory Ref: MoF Directive No. 43/2010
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" /> Expenditure Ceiling Safeguards
            </div>
            <p className="text-[11px] leading-relaxed">
              Automated purchase order freeze is triggered when a project reaches 95% of its allocated ceiling. Any subsequent commitment requires an approved Variation Order (VO) or supplemental budget allocation.
            </p>
            <div className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              ERP Guardrail: TNT-FIN-BC-095
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-emerald-600" /> Contingency Reserve Policy
            </div>
            <p className="text-[11px] leading-relaxed">
              Civil engineering contracts must maintain a mandatory 5% to 10% physical contingency reserve to absorb unexpected site earthwork volume fluctuations and material price inflation.
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Standard: FIDIC Conditions of Contract
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
