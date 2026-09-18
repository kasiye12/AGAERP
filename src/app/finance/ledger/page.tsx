import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { BookOpen, FileText, ArrowUpRight, ArrowDownRight, DollarSign } from "lucide-react";

export default async function LedgerPage() {
  const accounts = await prisma.account.findMany({
    orderBy: { accountCode: 'asc' },
    include: {
      transactions: {
        orderBy: { transactionDate: 'desc' },
        take: 5
      }
    }
  });

  const totalAssets = accounts
    .filter((a) => a.type === "ASSET")
    .reduce((sum, a) => sum + Number(a.balance), 0);
  const totalLiabilities = accounts
    .filter((a) => a.type === "LIABILITY")
    .reduce((sum, a) => sum + Number(a.balance), 0);
  const totalEquity = accounts
    .filter((a) => a.type === "EQUITY")
    .reduce((sum, a) => sum + Number(a.balance), 0);

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/finance`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to Finance Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">General Ledger (BF-GL)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Segmented chart of accounts and double-entry transaction journals.</p>
        </div>
        <div className="flex space-x-3">
          <Link
            href="/finance/statements"
            className="flex items-center justify-center p-2.5 px-4 border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800 font-medium text-xs transition-colors"
          >
            <BookOpen className="w-4 h-4 mr-2 text-blue-600" />
            Financial Statements (P&L / BS)
          </Link>
          <Link
            href="/finance/ledger/new"
            className="flex items-center justify-center p-2.5 px-4 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-xs transition-colors"
          >
            <FileText className="w-4 h-4 mr-2" />
            New Journal Entry
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-4">Account Summary</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b dark:border-slate-800">
                <span className="text-gray-600 dark:text-gray-400">Assets</span>
                <span className="font-bold font-mono text-gray-900 dark:text-white">
                  {totalAssets.toLocaleString()} ETB
                </span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b dark:border-slate-800">
                <span className="text-gray-600 dark:text-gray-400">Liabilities</span>
                <span className="font-bold font-mono text-rose-600">
                  {totalLiabilities.toLocaleString()} ETB
                </span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b dark:border-slate-800">
                <span className="text-gray-600 dark:text-gray-400">Equity</span>
                <span className="font-bold font-mono text-indigo-600">
                  {totalEquity.toLocaleString()} ETB
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 border-b border-gray-200 dark:border-slate-800 sm:px-6 flex justify-between items-center bg-gray-50 dark:bg-slate-950">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Chart of Accounts & Ledger</h3>
            </div>
            <ul className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
              {accounts.map(acc => (
                <li key={acc.id} className="p-4 hover:bg-gray-50 dark:bg-slate-950">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="flex items-center">
                        <span className="text-sm font-bold text-gray-900 dark:text-white mr-2">{acc.accountCode}</span>
                        <span className="text-sm text-gray-700 dark:text-gray-300">{acc.accountName}</span>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 uppercase tracking-wider">{acc.type}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-900 dark:text-white flex items-center justify-end">
                        <DollarSign className="w-4 h-4 text-gray-400 mr-1" />
                        {Number(acc.balance).toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{acc.transactions.length} recent transactions</div>
                    </div>
                  </div>
                  
                  {acc.transactions.length > 0 && (
                    <div className="mt-4 pl-4 border-l-2 border-gray-200 dark:border-slate-800">
                      <table className="min-w-full text-xs">
                        <thead>
                          <tr className="text-gray-500 dark:text-gray-400 text-left">
                            <th className="pb-2 font-medium">Date</th>
                            <th className="pb-2 font-medium">Ref / Description</th>
                            <th className="pb-2 font-medium text-right">Debit</th>
                            <th className="pb-2 font-medium text-right">Credit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {acc.transactions.map(tx => (
                            <tr key={tx.id}>
                              <td className="py-2 text-gray-600">{tx.transactionDate.toLocaleDateString()}</td>
                              <td className="py-2 text-gray-900 dark:text-white">{tx.description}</td>
                              <td className="py-2 text-right font-medium text-blue-600">
                                {tx.type === 'DEBIT' ? Number(tx.amount).toLocaleString() : '-'}
                              </td>
                              <td className="py-2 text-right font-medium text-orange-600">
                                {tx.type === 'CREDIT' ? Number(tx.amount).toLocaleString() : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </li>
              ))}
              {accounts.length === 0 && (
                <div className="p-8 text-center text-gray-500 dark:text-gray-400">No accounts found in the Chart of Accounts.</div>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
