import { prisma } from "@/lib/prisma";
import { Plus, ArrowUpRight, ArrowDownRight } from "lucide-react";
import Link from "next/link";

export default async function FinancePage() {
  const accounts = await prisma.account.findMany({
    orderBy: {
      accountCode: "asc"
    }
  });

  const transactions = await prisma.transaction.findMany({
    take: 10,
    orderBy: {
      transactionDate: "desc"
    },
    include: {
      account: true,
      project: true
    }
  });

  const totalAssets = accounts
    .filter(a => a.type === 'ASSET')
    .reduce((sum, a) => sum + Number(a.balance), 0);
    
  const totalRevenue = accounts
    .filter(a => a.type === 'REVENUE')
    .reduce((sum, a) => sum + Number(a.balance), 0);

  return (
    <div>
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Budget & Finance</h1>
          <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
            Chart of accounts, general ledger, and project budgets.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex flex-wrap gap-3">
          <Link
            href="/finance/statements"
            className="inline-flex items-center justify-center rounded-md border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-4 py-2 text-sm font-semibold text-blue-700 dark:text-blue-300 shadow-xs hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
          >
            Financial Statements (P&L / BS)
          </Link>
          <Link
            href="/finance/ledger"
            className="inline-flex items-center justify-center rounded-md border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 shadow-xs hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
          >
            General Ledger
          </Link>
          <Link
            href="/finance/budget"
            className="inline-flex items-center justify-center rounded-md border border-gray-300 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/60 px-4 py-2 text-sm font-medium text-indigo-700 dark:text-indigo-300 shadow-xs hover:bg-indigo-100 transition-colors"
          >
            Budget Control
          </Link>
          <Link
            href="/finance/ledger/new"
            className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 transition-colors"
          >
            <Plus className="-ml-1 mr-2 h-4 w-4" />
            New Transaction
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6 border-l-4 border-green-500">
          <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Assets</h2>
          <div className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">
            {totalAssets.toLocaleString('en-US', { style: 'currency', currency: 'ETB' })}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6 border-l-4 border-blue-500">
          <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Revenue</h2>
          <div className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">
            {totalRevenue.toLocaleString('en-US', { style: 'currency', currency: 'ETB' })}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6 border-l-4 border-gray-500">
          <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Accounts</h2>
          <div className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">
            {accounts.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chart of Accounts */}
        <div>
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Chart of Accounts</h2>
          <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50 dark:bg-slate-950">
                <tr>
                  <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Code</th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Name</th>
                  <th scope="col" className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900 dark:text-white">Balance (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white dark:bg-slate-900">
                {accounts.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                      No accounts configured.
                    </td>
                  </tr>
                ) : accounts.map((account) => (
                  <tr key={account.id}>
                    <td className="whitespace-nowrap py-3 pl-4 pr-3 text-sm font-medium text-gray-900 dark:text-white">
                      {account.accountCode}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {account.accountName} <span className="text-xs text-gray-400">({account.type})</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-900 dark:text-white text-right font-medium">
                      {Number(account.balance).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Transactions */}
        <div>
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Recent Transactions</h2>
          <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {transactions.length === 0 ? (
                <li className="px-4 py-4 sm:px-6 text-center text-sm text-gray-500 dark:text-gray-400">
                  No recent transactions.
                </li>
              ) : transactions.map((t) => (
                <li key={t.id}>
                  <div className="px-4 py-4 sm:px-6 hover:bg-gray-50 dark:bg-slate-950">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-blue-600 truncate">{t.description}</p>
                      <div className="ml-2 flex-shrink-0 flex">
                        <p className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          t.type === 'CREDIT' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {t.type === 'CREDIT' ? <ArrowUpRight className="w-4 h-4 mr-1"/> : <ArrowDownRight className="w-4 h-4 mr-1"/>}
                          {Number(t.amount).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 sm:flex sm:justify-between">
                      <div className="sm:flex">
                        <p className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          {t.account.accountName}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400 sm:mt-0">
                        <p>
                          {t.transactionDate.toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
