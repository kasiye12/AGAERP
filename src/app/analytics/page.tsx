import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { BarChart3, AlertTriangle, TrendingUp, DollarSign, Activity } from "lucide-react";

export default async function AnalyticsPage() {
  const alerts = await prisma.systemAlert.findMany({
    include: { project: true },
    orderBy: { createdAt: 'desc' }
  });

  const projects = await prisma.project.findMany({
    include: {
      budgets: true,
      transactions: true
    }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Business Intelligence (BI-BA)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Real-time KPI dashboards, variance analysis, and early warnings.</p>
        </div>
        <button className="flex items-center justify-center p-3 border border-gray-300 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-slate-950 font-medium text-sm">
          Download Reports
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-lg shadow border border-gray-100 flex items-center justify-between">
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Active Projects</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{projects.length}</div>
          </div>
          <div className="bg-blue-100 p-3 rounded-lg"><Activity className="w-5 h-5 text-blue-600" /></div>
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-5 rounded-lg shadow border border-gray-100 flex items-center justify-between">
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Budget Allocated</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {Number(projects.reduce((acc, p) => acc + p.budgets.reduce((bAcc, b) => bAcc + Number(b.totalAmount), 0), 0)).toLocaleString()} ETB
            </div>
          </div>
          <div className="bg-green-100 p-3 rounded-lg"><DollarSign className="w-5 h-5 text-green-600" /></div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-lg shadow border border-gray-100 flex items-center justify-between">
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Spent</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {Number(projects.reduce((acc, p) => acc + p.transactions.filter(t => t.type === 'DEBIT').reduce((tAcc, t) => tAcc + Number(t.amount), 0), 0)).toLocaleString()} ETB
            </div>
          </div>
          <div className="bg-orange-100 p-3 rounded-lg"><TrendingUp className="w-5 h-5 text-orange-600" /></div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-lg shadow border border-gray-100 flex items-center justify-between">
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Critical Alerts</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{alerts.filter(a => a.severity === 'CRITICAL').length}</div>
          </div>
          <div className="bg-red-100 p-3 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Variance Analysis */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-indigo-600" /> Project Variance Analysis
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 px-3 font-medium">Project</th>
                  <th className="py-2 px-3 font-medium text-right">Budget</th>
                  <th className="py-2 px-3 font-medium text-right">Actual Spent</th>
                  <th className="py-2 px-3 font-medium text-right">Variance (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {projects.map(p => {
                  const budget = p.budgets.reduce((acc, b) => acc + Number(b.totalAmount), 0);
                  const spent = p.transactions.filter(t => t.type === 'DEBIT').reduce((acc, t) => acc + Number(t.amount), 0);
                  const variance = budget > 0 ? (spent / budget) * 100 : 0;
                  return (
                    <tr key={p.id} className="hover:bg-gray-50 dark:bg-slate-950">
                      <td className="py-3 px-3 font-medium text-gray-900 dark:text-white">{p.name}</td>
                      <td className="py-3 px-3 text-right text-gray-600">{Number(budget).toLocaleString()}</td>
                      <td className="py-3 px-3 text-right text-gray-600">{Number(spent).toLocaleString()}</td>
                      <td className="py-3 px-3 text-right">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                          variance > 100 ? 'bg-red-100 text-red-700' :
                          variance > 80 ? 'bg-orange-100 text-orange-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {variance.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Early Warnings / Alerts */}
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2 text-red-600" /> Early Warnings
          </h3>
          <div className="space-y-4">
            {alerts.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">No system alerts generated.</p>
            ) : alerts.map(alert => (
              <div key={alert.id} className="border-l-4 rounded-r-lg p-3 bg-gray-50 dark:bg-slate-950 border-gray-300" 
                style={{ borderColor: alert.severity === 'CRITICAL' ? '#ef4444' : alert.severity === 'WARNING' ? '#f97316' : '#3b82f6' }}>
                <div className="flex justify-between items-start">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">{alert.title}</h4>
                  <span className="text-[10px] font-bold text-gray-400 bg-white dark:bg-slate-900 px-1 border border-gray-200 dark:border-slate-800 rounded">{alert.category}</span>
                </div>
                <p className="text-xs text-gray-600 mt-1">{alert.description}</p>
                {alert.project && (
                  <div className="text-[10px] font-medium text-gray-400 mt-2 uppercase tracking-wider">
                    Project: {alert.project.name}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
