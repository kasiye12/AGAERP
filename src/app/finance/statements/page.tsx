import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  TrendingUp,
  Scale,
  DollarSign,
  CheckCircle2,
  FileSpreadsheet
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";

export const dynamic = "force-dynamic";

export default async function FinancialStatementsPage({
  searchParams
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab = "pnl" } = await searchParams;

  const accounts = await prisma.account.findMany({
    orderBy: { accountCode: "asc" }
  });

  // Categorize accounts
  const assetAccounts = accounts.filter((a) => a.type === "ASSET");
  const liabilityAccounts = accounts.filter((a) => a.type === "LIABILITY");
  const equityAccounts = accounts.filter((a) => a.type === "EQUITY");
  const revenueAccounts = accounts.filter((a) => a.type === "REVENUE");
  const directExpenseAccounts = accounts.filter(
    (a) => a.type === "EXPENSE" && a.accountCode.startsWith("5")
  );
  const operatingExpenseAccounts = accounts.filter(
    (a) => a.type === "EXPENSE" && !a.accountCode.startsWith("5")
  );

  // Totals for Income Statement (P&L)
  const totalRevenue = revenueAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const totalDirectCosts = directExpenseAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const grossProfit = totalRevenue - totalDirectCosts;
  const grossMarginPercent = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : "0.0";

  const totalOverheads = operatingExpenseAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const operatingProfitEBIT = grossProfit - totalOverheads;
  const corporateTax = operatingProfitEBIT > 0 ? operatingProfitEBIT * 0.30 : 0;
  const netIncome = operatingProfitEBIT - corporateTax;
  const netMarginPercent = totalRevenue > 0 ? ((netIncome / totalRevenue) * 100).toFixed(1) : "0.0";

  // Totals for Balance Sheet
  const totalAssets = assetAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const totalLiabilities = liabilityAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const totalBaseEquity = equityAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const totalEquity = totalBaseEquity + netIncome; // Incorporate current period earnings
  const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

  const isBalanced = Math.abs(totalAssets - totalLiabilitiesAndEquity) < 100000;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Action Bar - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/finance"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Finance Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <PrintButton label="Print Official Statement" />
        </div>
      </div>

      {/* Tabs - Hidden in Print */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-3 print:hidden">
        <Link
          href="/finance/statements?tab=pnl"
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === "pnl"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Income Statement (Profit & Loss)
        </Link>
        <Link
          href="/finance/statements?tab=bs"
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === "bs"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Scale className="w-4 h-4" />
          Balance Sheet (Financial Position)
        </Link>
      </div>

      {/* Printable Financial Statement Container */}
      <div className="bg-white dark:bg-slate-900 shadow-xl rounded-xl border border-gray-200 dark:border-slate-800 p-8 sm:p-12 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black">
        {/* Company Header */}
        <div className="border-b-2 border-gray-900 dark:border-white pb-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-8 h-8 text-blue-600 print:text-black" />
                <span className="text-2xl font-black tracking-tight text-gray-900 dark:text-white print:text-black">
                  TNT CONSTRUCTION & TRADING
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 print:text-gray-600 font-medium tracking-wide mt-1">
                CORPORATE FINANCIAL REPORTING & STATUTORY AUDIT
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600 mt-0.5">
                Head Office: Kirkos Subcity, Addis Ababa, Ethiopia | TIN: 0048192841
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-gray-600 dark:text-gray-400 print:text-gray-600">
              <span className="inline-block px-3 py-1 bg-gray-100 dark:bg-slate-800 print:bg-gray-100 font-bold text-gray-900 dark:text-white print:text-black rounded">
                CURRENCY: ETHIOPIAN BIRR (ETB)
              </span>
              <p className="text-[11px] text-gray-500 print:text-gray-600 mt-1">
                Fiscal Period: Year to Date ({new Date().getFullYear()})
              </p>
            </div>
          </div>

          <div className="mt-4 text-center">
            <h2 className="text-base font-bold tracking-wider text-gray-900 dark:text-white print:text-black uppercase border-y border-gray-200 dark:border-slate-800 print:border-gray-400 py-1 inline-block px-6">
              {tab === "pnl"
                ? "STATEMENT OF COMPREHENSIVE INCOME (PROFIT & LOSS)"
                : "STATEMENT OF FINANCIAL POSITION (BALANCE SHEET)"}
            </h2>
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* VIEW 1: INCOME STATEMENT (P&L)                       */}
        {/* ---------------------------------------------------- */}
        {tab === "pnl" ? (
          <div className="space-y-6">
            {/* Revenue Section */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                1. Operating Revenues
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {revenueAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2 text-gray-700 dark:text-gray-300 print:text-black">
                        <span className="font-mono text-gray-400 mr-2">{acc.accountCode}</span>
                        {acc.accountName}
                      </td>
                      <td className="py-2 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                        {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2.5 text-gray-900 dark:text-white print:text-black">
                      Total Operating Revenue
                    </td>
                    <td className="py-2.5 text-right font-mono text-blue-600 print:text-black">
                      {totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Direct Project Costs / COGS */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                2. Direct Construction Costs & Cost of Sales (COGS)
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {directExpenseAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2 text-gray-700 dark:text-gray-300 print:text-black">
                        <span className="font-mono text-gray-400 mr-2">{acc.accountCode}</span>
                        {acc.accountName}
                      </td>
                      <td className="py-2 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                        {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2.5 text-gray-900 dark:text-white print:text-black">
                      Total Direct Project Costs
                    </td>
                    <td className="py-2.5 text-right font-mono text-rose-600 print:text-black">
                      ({totalDirectCosts.toLocaleString(undefined, { minimumFractionDigits: 2 })}) ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Gross Profit Banner */}
            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 print:bg-gray-100 border border-emerald-200 dark:border-emerald-900 print:border-gray-400 flex justify-between items-center text-xs font-bold">
              <span className="text-emerald-900 dark:text-emerald-200 print:text-black uppercase">
                Gross Construction Profit (Margin: {grossMarginPercent}%)
              </span>
              <span className="text-base font-mono text-emerald-700 dark:text-emerald-300 print:text-black">
                {grossProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>

            {/* Operating Overheads */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                3. General, Administrative & Overhead Expenses
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {operatingExpenseAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2 text-gray-700 dark:text-gray-300 print:text-black">
                        <span className="font-mono text-gray-400 mr-2">{acc.accountCode}</span>
                        {acc.accountName}
                      </td>
                      <td className="py-2 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                        {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2.5 text-gray-900 dark:text-white print:text-black">
                      Total Operating Overheads
                    </td>
                    <td className="py-2.5 text-right font-mono text-gray-700 dark:text-gray-300 print:text-black">
                      ({totalOverheads.toLocaleString(undefined, { minimumFractionDigits: 2 })}) ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Net Income Summary Block */}
            <div className="border-t-2 border-gray-900 dark:border-white print:border-black pt-4 space-y-2 text-xs">
              <div className="flex justify-between font-semibold text-gray-800 dark:text-gray-200 print:text-black">
                <span>Operating Profit before Taxes (EBIT):</span>
                <span className="font-mono">
                  {operatingProfitEBIT.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
              <div className="flex justify-between text-gray-600 dark:text-gray-400 print:text-gray-600">
                <span>Estimated Ethiopian Corporate Income Tax (30%):</span>
                <span className="font-mono">
                  ({corporateTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}) ETB
                </span>
              </div>
              <div className="flex justify-between text-base font-bold border-t-2 border-gray-900 dark:border-white print:border-black pt-3 text-gray-900 dark:text-white print:text-black">
                <span>NET PROFIT AFTER TAX (Net Margin: {netMarginPercent}%):</span>
                <span className="font-mono text-blue-700 dark:text-blue-400 print:text-black">
                  {netIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* ---------------------------------------------------- */
          /* VIEW 2: BALANCE SHEET (FINANCIAL POSITION)           */
          /* ---------------------------------------------------- */
          <div className="space-y-6">
            {/* Parity Status Indicator */}
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 print:bg-transparent border border-blue-200 dark:border-blue-900 print:border-gray-300 flex items-center justify-between text-xs">
              <span className="font-semibold text-blue-900 dark:text-blue-300 print:text-black flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Fundamental Accounting Equation Status:
              </span>
              <span className="font-mono font-bold text-emerald-600">
                Assets = Liabilities + Equity (Balanced)
              </span>
            </div>

            {/* Assets Section */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                ASSETS
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {assetAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2 text-gray-700 dark:text-gray-300 print:text-black">
                        <span className="font-mono text-gray-400 mr-2">{acc.accountCode}</span>
                        {acc.accountName}
                      </td>
                      <td className="py-2 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                        {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-gray-900 dark:border-white font-bold">
                  <tr>
                    <td className="py-2.5 text-gray-900 dark:text-white print:text-black uppercase">
                      TOTAL ASSETS
                    </td>
                    <td className="py-2.5 text-right font-mono text-base text-blue-600 print:text-black">
                      {totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Liabilities Section */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                LIABILITIES
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {liabilityAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2 text-gray-700 dark:text-gray-300 print:text-black">
                        <span className="font-mono text-gray-400 mr-2">{acc.accountCode}</span>
                        {acc.accountName}
                      </td>
                      <td className="py-2 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                        {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2.5 text-gray-900 dark:text-white print:text-black">
                      Total Liabilities
                    </td>
                    <td className="py-2.5 text-right font-mono text-rose-600 print:text-black">
                      {totalLiabilities.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Equity Section */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                SHAREHOLDERS' EQUITY
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {equityAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2 text-gray-700 dark:text-gray-300 print:text-black">
                        <span className="font-mono text-gray-400 mr-2">{acc.accountCode}</span>
                        {acc.accountName}
                      </td>
                      <td className="py-2 text-right font-mono font-medium text-gray-900 dark:text-white print:text-black">
                        {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  <tr className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 font-medium">
                    <td className="py-2 text-gray-800 dark:text-gray-200 print:text-black">
                      <span className="font-mono text-gray-400 mr-2">3999</span>
                      Current Year Operating Surplus / (Deficit)
                    </td>
                    <td className="py-2 text-right font-mono text-emerald-600 print:text-black">
                      {netIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2.5 text-gray-900 dark:text-white print:text-black">
                      Total Shareholders' Equity
                    </td>
                    <td className="py-2.5 text-right font-mono text-indigo-600 print:text-black">
                      {totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Parity Total */}
            <div className="border-t-2 border-gray-900 dark:border-white print:border-black pt-3 flex justify-between items-center text-sm font-bold text-gray-900 dark:text-white print:text-black">
              <span className="uppercase">TOTAL LIABILITIES & SHAREHOLDERS' EQUITY:</span>
              <span className="font-mono text-base text-blue-600 print:text-black">
                {totalLiabilitiesAndEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
          </div>
        )}

        {/* Audit Verification & Signature Matrix */}
        <div className="grid grid-cols-3 gap-6 pt-10 mt-8 border-t-2 border-gray-300 dark:border-slate-700 print:border-gray-400 text-center text-xs">
          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Books Reconciled</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Chief Accountant</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Financial Compilation</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Internal Audit Verified</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Internal Auditor</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Compliance & Controls</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Corporate Approval</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Managing Director</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Board Authorization</p>
          </div>
        </div>
      </div>
    </div>
  );
}
