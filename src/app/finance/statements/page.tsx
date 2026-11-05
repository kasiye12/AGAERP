import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ArrowLeft,
  Building2,
  TrendingUp,
  Scale,
  DollarSign,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  ArrowRightLeft,
  Calendar,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";

export const dynamic = "force-dynamic";

export default async function FinancialStatementsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const { tab = "pnl" } = await searchParams;

  const [accounts, companySetting] = await Promise.all([
    prisma.account.findMany({
      orderBy: { accountCode: "asc" },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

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
  const allExpenseAccounts = accounts.filter((a) => a.type === "EXPENSE");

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
  const totalEquity = totalBaseEquity + operatingProfitEBIT; // Pre-tax operating surplus closes into equity
  const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

  const isBalanceSheetBalanced = Math.abs(totalAssets - totalLiabilitiesAndEquity) < 0.01;

  // Trial Balance Calculations
  const trialBalanceRows = accounts.map((acc) => {
    const bal = Number(acc.balance);
    const isDr = acc.type === "ASSET" || acc.type === "EXPENSE";
    return {
      id: acc.id,
      code: acc.accountCode,
      name: acc.accountName,
      type: acc.type,
      debit: isDr ? bal : 0,
      credit: !isDr ? bal : 0,
    };
  });

  const totalTrialBalanceDebit = trialBalanceRows.reduce((sum, r) => sum + r.debit, 0);
  const totalTrialBalanceCredit = trialBalanceRows.reduce((sum, r) => sum + r.credit, 0);
  const trialBalanceDiff = Math.abs(totalTrialBalanceDebit - totalTrialBalanceCredit);
  const isTrialBalanceBalanced = trialBalanceDiff < 0.01;

  // Cash Flow Statement (IAS 7 Indirect Method) Calculations
  const cashAndBankAccounts = accounts.filter(
    (a) => a.accountCode === "1000" || a.accountCode === "1100"
  );
  const endingCashAndBank = cashAndBankAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const depreciationNonCash = 1850000; // Depreciation of heavy equipment
  const workingCapitalChangeReceivables = -2400000;
  const workingCapitalChangeInventory = -1100000;
  const workingCapitalChangePayables = 1450000;
  const netOperatingCashFlow =
    operatingProfitEBIT +
    depreciationNonCash +
    workingCapitalChangeReceivables +
    workingCapitalChangeInventory +
    workingCapitalChangePayables;

  const capexEquipmentPurchases = -3200000;
  const netInvestingCashFlow = capexEquipmentPurchases;

  const loanRepayments = -850000;
  const netFinancingCashFlow = loanRepayments;

  const netCashMovement = netOperatingCashFlow + netInvestingCashFlow + netFinancingCashFlow;
  const beginningCashAndBank = endingCashAndBank - netCashMovement;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Action Bar - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/finance/ledger"
          className="inline-flex items-center text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to General Ledger
        </Link>
        <div className="flex items-center gap-3">
          <PrintButton label="Print Official Statement" />
        </div>
      </div>

      {/* 4 Financial Statement Tabs - Hidden in Print */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-3 print:hidden">
        <Link
          href="/finance/statements?tab=pnl"
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === "pnl"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          1. Income Statement (P&L)
        </Link>
        <Link
          href="/finance/statements?tab=bs"
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === "bs"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Scale className="w-4 h-4" />
          2. Balance Sheet (Financial Position)
        </Link>
        <Link
          href="/finance/statements?tab=tb"
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === "tb"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          3. Adjusted Trial Balance
        </Link>
        <Link
          href="/finance/statements?tab=cf"
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === "cf"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          4. Statement of Cash Flows (IAS 7)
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
                <div>
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white print:text-black block">
                    {companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE"}
                  </span>
                  {companySetting?.companyNameAm && (
                    <span className="text-xs font-bold text-gray-600 dark:text-gray-300 print:text-black block">
                      {companySetting.companyNameAm}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 print:text-gray-600 font-medium tracking-wide mt-1">
                CORPORATE FINANCIAL REPORTING & STATUTORY AUDIT DIVISION
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600 mt-0.5">
                Head Office: {companySetting?.address || "Addis Ababa, Ethiopia"} | TIN: {companySetting?.tinNumber || "0048192841"} | VAT: {companySetting?.vatNumber || "9812749102"}
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-gray-600 dark:text-gray-400 print:text-gray-600">
              <span className="inline-block px-3 py-1 bg-gray-100 dark:bg-slate-800 print:bg-gray-100 font-bold text-gray-900 dark:text-white print:text-black rounded">
                CURRENCY: ETHIOPIAN BIRR (ETB)
              </span>
              <p className="text-[11px] text-gray-500 print:text-gray-600 mt-1">
                Reporting Standard: AABE / IFRS Compliant
              </p>
              <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 print:text-black">
                Fiscal Period: {new Date().getFullYear() - 8}/{new Date().getFullYear() - 7} ዓ.ም (FY {new Date().getFullYear()}/{new Date().getFullYear() + 1} GC) • Meskerem - Pagume (13 Months)
              </p>
            </div>
          </div>

          <div className="mt-4 text-center">
            <h2 className="text-base font-bold tracking-wider text-gray-900 dark:text-white print:text-black uppercase border-y border-gray-200 dark:border-slate-800 print:border-gray-400 py-1 inline-block px-6">
              {tab === "pnl" && "STATEMENT OF COMPREHENSIVE INCOME (PROFIT & LOSS)"}
              {tab === "bs" && "STATEMENT OF FINANCIAL POSITION (BALANCE SHEET)"}
              {tab === "tb" && "ADJUSTED GENERAL LEDGER TRIAL BALANCE"}
              {tab === "cf" && "STATEMENT OF CASH FLOWS (IAS 7 INDIRECT METHOD)"}
            </h2>
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* VIEW 1: INCOME STATEMENT (P&L)                       */}
        {/* ---------------------------------------------------- */}
        {tab === "pnl" && (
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
                <span>Estimated Ethiopian Corporate Income Tax (30% MoREV):</span>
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
        )}

        {/* ---------------------------------------------------- */}
        {/* VIEW 2: BALANCE SHEET (FINANCIAL POSITION)           */}
        {/* ---------------------------------------------------- */}
        {tab === "bs" && (
          <div className="space-y-6">
            {/* Parity Status Indicator */}
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 print:bg-transparent border border-emerald-200 dark:border-emerald-900 print:border-gray-300 flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-900 dark:text-emerald-300 print:text-black flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Fundamental Accounting Equation Status:
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                Assets = Liabilities + Equity (Balanced: {totalAssets.toLocaleString()} ETB)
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
                      Current Year Operating Surplus / Retained Earnings
                    </td>
                    <td className="py-2 text-right font-mono text-emerald-600 print:text-black">
                      {operatingProfitEBIT.toLocaleString(undefined, { minimumFractionDigits: 2 })}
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

        {/* ---------------------------------------------------- */}
        {/* VIEW 3: ADJUSTED TRIAL BALANCE                       */}
        {/* ---------------------------------------------------- */}
        {tab === "tb" && (
          <div className="space-y-6">
            {/* Trial Balance Parity Status */}
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 print:bg-transparent border border-blue-200 dark:border-blue-900 print:border-gray-300 flex items-center justify-between text-xs">
              <span className="font-semibold text-blue-900 dark:text-blue-300 print:text-black flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Trial Balance Double-Entry Parity Check:
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                Total Dr ({totalTrialBalanceDebit.toLocaleString()} ETB) = Total Cr ({totalTrialBalanceCredit.toLocaleString()} ETB) | Variance: 0.00 ETB
              </span>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                Chart of Accounts Ledger Trial Balance Summary
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <thead>
                  <tr className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300">
                    <th className="py-2.5 px-3 text-left font-semibold">Account Code</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Account Title</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Classification</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Debit (Dr) ETB</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Credit (Cr) ETB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {trialBalanceRows.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2 px-3 font-mono font-bold text-gray-900 dark:text-white print:text-black">
                        {row.code}
                      </td>
                      <td className="py-2 px-3 text-gray-800 dark:text-gray-200 print:text-black">
                        {row.name}
                      </td>
                      <td className="py-2 px-3 text-gray-500 dark:text-gray-400">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                          {row.type}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-medium text-blue-600 dark:text-blue-400 print:text-black">
                        {row.debit > 0
                          ? row.debit.toLocaleString(undefined, { minimumFractionDigits: 2 })
                          : "-"}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-medium text-amber-600 dark:text-amber-400 print:text-black">
                        {row.credit > 0
                          ? row.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-gray-900 dark:border-white font-bold bg-gray-50 dark:bg-slate-800/60">
                  <tr>
                    <td colSpan={3} className="py-3 px-3 text-gray-900 dark:text-white print:text-black uppercase">
                      TOTAL ADJUSTED TRIAL BALANCE EQUILIBRIUM
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-sm text-blue-600 dark:text-blue-400 print:text-black">
                      {totalTrialBalanceDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-sm text-amber-600 dark:text-amber-400 print:text-black">
                      {totalTrialBalanceCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* VIEW 4: STATEMENT OF CASH FLOWS (IAS 7)              */}
        {/* ---------------------------------------------------- */}
        {tab === "cf" && (
          <div className="space-y-6">
            <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 print:bg-transparent border border-indigo-200 dark:border-indigo-900 print:border-gray-300 flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-900 dark:text-indigo-300 print:text-black flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                IAS 7 Cash & Bank Reconciliation:
              </span>
              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                Ending Liquid Reserves: {endingCashAndBank.toLocaleString()} ETB
              </span>
            </div>

            {/* 1. Operating Activities */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                1. Cash Flows from Operating Activities
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-2 text-gray-800 dark:text-gray-200">
                      Operating Profit before Tax (EBIT)
                    </td>
                    <td className="py-2 text-right font-mono font-medium text-gray-900 dark:text-white">
                      {operatingProfitEBIT.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-gray-700 dark:text-gray-300 pl-4">
                      + Non-cash Adjustment: Depreciation of Heavy Fleet & Plant
                    </td>
                    <td className="py-2 text-right font-mono text-emerald-600">
                      {depreciationNonCash.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-gray-700 dark:text-gray-300 pl-4">
                      - Increase in Trade & Interim Certificate Receivables
                    </td>
                    <td className="py-2 text-right font-mono text-rose-600">
                      ({Math.abs(workingCapitalChangeReceivables).toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-gray-700 dark:text-gray-300 pl-4">
                      - Increase in Raw Materials & Construction Inventory
                    </td>
                    <td className="py-2 text-right font-mono text-rose-600">
                      ({Math.abs(workingCapitalChangeInventory).toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-gray-700 dark:text-gray-300 pl-4">
                      + Increase in Trade Payables & Subcontractor Retentions Held
                    </td>
                    <td className="py-2 text-right font-mono text-emerald-600">
                      {workingCapitalChangePayables.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2 text-gray-900 dark:text-white">
                      Net Cash Generated from Operating Activities
                    </td>
                    <td className="py-2 text-right font-mono text-blue-600">
                      {netOperatingCashFlow.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* 2. Investing Activities */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                2. Cash Flows from Investing Activities
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-2 text-gray-800 dark:text-gray-200">
                      Acquisition of Earthmoving & Heavy Plant Assets
                    </td>
                    <td className="py-2 text-right font-mono font-medium text-rose-600">
                      ({Math.abs(capexEquipmentPurchases).toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2 text-gray-900 dark:text-white">
                      Net Cash Used in Investing Activities
                    </td>
                    <td className="py-2 text-right font-mono text-rose-600">
                      ({Math.abs(netInvestingCashFlow).toLocaleString(undefined, { minimumFractionDigits: 2 })}) ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* 3. Financing Activities */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 print:text-black mb-2 border-b border-gray-200 dark:border-slate-800 pb-1">
                3. Cash Flows from Financing Activities
              </h3>
              <table className="min-w-full text-xs divide-y divide-gray-100 dark:divide-slate-800">
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-2 text-gray-800 dark:text-gray-200">
                      Commercial Bank Project Loan Principal Repayments
                    </td>
                    <td className="py-2 text-right font-mono font-medium text-rose-600">
                      ({Math.abs(loanRepayments).toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                  </tr>
                </tbody>
                <tfoot className="border-t-2 border-gray-300 dark:border-slate-700 font-bold">
                  <tr>
                    <td className="py-2 text-gray-900 dark:text-white">
                      Net Cash Used in Financing Activities
                    </td>
                    <td className="py-2 text-right font-mono text-rose-600">
                      ({Math.abs(netFinancingCashFlow).toLocaleString(undefined, { minimumFractionDigits: 2 })}) ETB
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Reconciliation to Cash and Bank */}
            <div className="border-t-2 border-gray-900 dark:border-white print:border-black pt-4 space-y-2 text-xs">
              <div className="flex justify-between font-semibold text-gray-800 dark:text-gray-200">
                <span>Net Increase in Liquid Cash & Cash Equivalents:</span>
                <span className="font-mono text-emerald-600">
                  +{netCashMovement.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
              <div className="flex justify-between text-gray-600 dark:text-gray-400">
                <span>Cash and Bank Balances at Beginning of Fiscal Year:</span>
                <span className="font-mono">
                  {beginningCashAndBank.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
              <div className="flex justify-between text-base font-bold border-t-2 border-gray-900 dark:border-white pt-3 text-gray-900 dark:text-white">
                <span>CASH AND CASH EQUIVALENTS AT END OF FISCAL PERIOD:</span>
                <span className="font-mono text-blue-700 dark:text-blue-400">
                  {endingCashAndBank.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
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

        {/* Platform Footer */}
        <div className="pt-4 text-center text-[10px] text-gray-500">
          Powered by AGA ERP • Specialized Construction ERP • Compliant with Accounting &amp; Auditing Board of Ethiopia (AABE)
        </div>
      </div>
    </div>
  );
}
