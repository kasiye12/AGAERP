import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { PieChart, AlertTriangle, CheckCircle, Clock } from "lucide-react";

export default async function BudgetPage() {
  const budgets = await prisma.budget.findMany({
    include: { project: true },
    orderBy: { fiscalYear: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/finance`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to Finance Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Budget Control (BF-BC)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Monitor project budgets, transfers, and utilization limits.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + New Budget Allocation
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {budgets.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow">No budgets configured.</div>
        ) : budgets.map(budget => {
          const total = Number(budget.totalAmount);
          const utilized = Number(budget.utilizedAmount);
          const percentage = total > 0 ? (utilized / total) * 100 : 0;
          
          let statusColor = "text-green-600";
          let statusBg = "bg-green-100";
          let Icon = CheckCircle;
          
          if (percentage >= 90) {
            statusColor = "text-red-600";
            statusBg = "bg-red-100";
            Icon = AlertTriangle;
          } else if (percentage >= 75) {
            statusColor = "text-yellow-600";
            statusBg = "bg-yellow-100";
            Icon = Clock;
          }

          return (
            <div key={budget.id} className="bg-white dark:bg-slate-900 shadow rounded-lg p-6 border-t-4 border-blue-500">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">{budget.fiscalYear} • {budget.budgetCode}</div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{budget.project?.name || budget.department || 'General Budget'}</h3>
                </div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBg} ${statusColor}`}>
                  <Icon className="w-3 h-3 mr-1" />
                  {percentage.toFixed(1)}% Used
                </span>
              </div>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500 dark:text-gray-400">Utilized</span>
                    <span className="font-bold text-gray-900 dark:text-white">{utilized.toLocaleString()} ETB</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div className={`h-2.5 rounded-full ${percentage >= 90 ? 'bg-red-600' : percentage >= 75 ? 'bg-yellow-500' : 'bg-green-600'}`} style={{ width: `${Math.min(percentage, 100)}%` }}></div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                  <div>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">Total Budget</span>
                    <span className="block text-sm font-bold text-gray-900 dark:text-white">{total.toLocaleString()} ETB</span>
                  </div>
                  <div>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">Remaining</span>
                    <span className="block text-sm font-bold text-gray-900 dark:text-white">{(total - utilized).toLocaleString()} ETB</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
