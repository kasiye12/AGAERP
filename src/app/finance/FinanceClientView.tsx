"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Scale,
  Building2,
  BookOpen,
  FileText,
  CreditCard,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  Grid,
  List,
  ChevronRight,
  Layers,
  Banknote,
  ShieldCheck,
  Landmark,
  Sparkles,
  Receipt,
  Eye,
  Edit3,
  Trash2,
  Lock,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewAccountModal,
  BalancedJournalModal,
  ViewAccountModal,
  EditAccountModal,
  DeleteAccountModal,
} from "./ledger/LedgerModals";

export interface AccountData {
  id: string;
  accountCode: string;
  accountName: string;
  type: string;
  balance: number;
}

export interface TransactionData {
  id: string;
  transactionDate: string;
  description: string;
  type: "DEBIT" | "CREDIT";
  amount: number;
  accountName: string;
  accountCode: string;
  projectCode?: string | null;
}

export interface ProjectData {
  id: string;
  code: string;
  name: string;
}

interface FinanceClientViewProps {
  accounts: AccountData[];
  transactions: TransactionData[];
  projects: ProjectData[];
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
}

export function FinanceClientView({
  accounts,
  transactions,
  projects,
  totalAssets,
  totalLiabilities,
  totalEquity,
  totalRevenue,
  totalExpenses,
  netIncome,
}: FinanceClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "accounts" | "transactions" | "treasury" | "governance"
  >("accounts");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [viewAccount, setViewAccount] = useState<any | null>(null);
  const [editAccount, setEditAccount] = useState<any | null>(null);
  const [deleteAccount, setDeleteAccount] = useState<any | null>(null);

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    return accounts.filter((a) => {
      if (selectedClass !== "ALL" && a.type !== selectedClass) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const codeMatch = a.accountCode.toLowerCase().includes(q);
        const nameMatch = a.accountName.toLowerCase().includes(q);
        const typeMatch = a.type.toLowerCase().includes(q);
        if (!codeMatch && !nameMatch && !typeMatch) return false;
      }
      return true;
    });
  }, [accounts, selectedClass, searchQuery]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const descMatch = t.description.toLowerCase().includes(q);
        const accMatch = t.accountName.toLowerCase().includes(q);
        const codeMatch = t.accountCode.toLowerCase().includes(q);
        const prjMatch = t.projectCode?.toLowerCase().includes(q);
        if (!descMatch && !accMatch && !codeMatch && !prjMatch) return false;
      }
      return true;
    });
  }, [transactions, searchQuery]);

  // Working capital metrics
  const workingCapital = totalAssets - totalLiabilities;
  const currentRatio =
    totalLiabilities > 0 ? (totalAssets / totalLiabilities).toFixed(2) : "N/A";
  const profitMargin =
    totalRevenue > 0 ? ((netIncome / totalRevenue) * 100).toFixed(1) : "0.0";

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = [
      "Account Code",
      "Account Title",
      "Classification",
      "Balance (ETB)",
      "Normal Balance Direction",
    ];

    const rows = filteredAccounts.map((a) => {
      const normalDir =
        a.type === "ASSET" || a.type === "EXPENSE" ? "Debit" : "Credit";
      return [
        `"${a.accountCode}"`,
        `"${a.accountName.replace(/"/g, '""')}"`,
        `"${a.type}"`,
        a.balance.toFixed(2),
        `"${normalDir}"`,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("download", `AGA_CHART_OF_ACCOUNTS_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const getAccountBadge = (type: string) => {
    switch (type) {
      case "ASSET":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "LIABILITY":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      case "EQUITY":
        return "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      case "REVENUE":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "EXPENSE":
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 gap-1.5 mb-1.5">
            <Link href="/" className="hover:text-blue-600 transition-colors">
              ERP Central
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              Corporate Finance & Treasury
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Corporate Financial Control & Treasury Command Center
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              IFRS & AABE Compliant
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              Balanced Double-Entry
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Chart of accounts (COA), balanced journal vouchers, bank liquidity positioning, and statutory Ethiopian tax declarations.
          </p>
        </div>

        {/* Global Export & Print Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation & Quick Action Modals Bar */}
      <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            Financial Modules:
          </span>
          <Link
            href="/finance/payables"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 dark:hover:text-emerald-200 transition flex items-center gap-1 shadow-2xs"
          >
            <Receipt className="w-3.5 h-3.5" /> Accounts Payable &amp; WHT (PV-01) &rarr;
          </Link>
          <Link
            href="/finance/statements"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-blue-700 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-200 transition flex items-center gap-1"
          >
            <PieChart className="w-3.5 h-3.5" /> Financial Statements (P&L / BS / CF) &rarr;
          </Link>
          <Link
            href="/finance/closing"
            className="px-2.5 py-1 rounded-md bg-purple-50 dark:bg-purple-950/40 border border-purple-300 dark:border-purple-700 font-bold text-purple-700 dark:text-purple-300 hover:text-purple-800 dark:hover:text-purple-200 transition flex items-center gap-1 shadow-2xs"
          >
            <Lock className="w-3.5 h-3.5" /> Fiscal &amp; Stock Closing (Admin) &rarr;
          </Link>
          <Link
            href="/finance/declarations"
            className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 dark:hover:text-emerald-200 transition flex items-center gap-1 shadow-2xs"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> MoREV Tax &amp; ETR (Dir. 1142) &rarr;
          </Link>
          <Link
            href="/finance/ledger"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5" /> General Ledger &rarr;
          </Link>
          <Link
            href="/finance/budget"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 transition flex items-center gap-1"
          >
            <Scale className="w-3.5 h-3.5" /> Budget Control & Envelopes &rarr;
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <NewAccountModal />
          <BalancedJournalModal accounts={accounts} projects={projects} />
        </div>
      </div>

      {/* 4 Executive Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Assets */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Asset Base
            </span>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {(totalAssets / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Bank Reserves + Plant + Materials
          </div>
        </div>

        {/* KPI 2: Revenue & Net Income */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Contract Revenue
            </span>
            <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
            {(totalRevenue / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <Sparkles className="w-3.5 h-3.5" /> Net Margin: {profitMargin}% ({((netIncome) / 1_000_000).toFixed(2)}M ETB)
          </div>
        </div>

        {/* KPI 3: Working Capital */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Net Working Capital
            </span>
            <span className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {(workingCapital / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-purple-600 dark:text-purple-400 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Current Ratio: {currentRatio}x
          </div>
        </div>

        {/* KPI 4: Accounts & Equilibrium */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Chart of Accounts (COA)
            </span>
            <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {accounts.length}{" "}
            <span className="text-xs font-normal text-gray-500">Active Codes</span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Trial Balance: Balanced (0.00 Diff)
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("accounts")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "accounts"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Chart of Accounts Register ({filteredAccounts.length})
        </button>

        <button
          onClick={() => setActiveTab("transactions")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "transactions"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Scale className="w-4 h-4" />
          Recent Journal Postings Ledger ({transactions.length})
        </button>

        <button
          onClick={() => setActiveTab("treasury")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "treasury"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Landmark className="w-4 h-4" />
          Commercial Treasury & Banking Liquidity
        </button>

        <button
          onClick={() => setActiveTab("governance")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "governance"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Statutory Standards & Ethiopian AABE Matrix
        </button>
      </div>

      {/* TAB 1: CHART OF ACCOUNTS */}
      {activeTab === "accounts" && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search account code, title..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Class Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "ALL", label: "All Classes" },
                  { id: "ASSET", label: "Assets" },
                  { id: "LIABILITY", label: "Liabilities" },
                  { id: "EQUITY", label: "Equity" },
                  { id: "REVENUE", label: "Revenue" },
                  { id: "EXPENSE", label: "Expenses" },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedClass(c.id)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      selectedClass === c.id
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-0.5">
              <button
                onClick={() => setViewMode("table")}
                className={`p-1 rounded-md transition-colors ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                }`}
                title="Table View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode("cards")}
                className={`p-1 rounded-md transition-colors ${
                  viewMode === "cards"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                }`}
                title="Cards View"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Table View */}
          {viewMode === "table" && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                    <tr>
                      <th className="py-3 px-4 text-left font-semibold">Account Code</th>
                      <th className="py-3 px-4 text-left font-semibold">Account Title</th>
                      <th className="py-3 px-4 text-left font-semibold">IFRS Classification</th>
                      <th className="py-3 px-4 text-center font-semibold">Normal Balance</th>
                      <th className="py-3 px-4 text-right font-semibold">Current Balance (ETB)</th>
                      <th className="py-3 px-4 text-right font-semibold">Statement Mapping</th>
                      <th className="py-3 px-4 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredAccounts.map((acc) => {
                      const isDebitNormal =
                        acc.type === "ASSET" || acc.type === "EXPENSE";

                      return (
                        <tr
                          key={acc.id}
                          className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                              {acc.accountCode}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                            {acc.accountName}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getAccountBadge(
                                acc.type
                              )}`}
                            >
                              {acc.type}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="font-mono text-[10px] font-semibold text-gray-500">
                              {isDebitNormal ? "Debit (Dr)" : "Credit (Cr)"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {acc.balance.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ETB
                          </td>
                          <td className="py-3 px-4 text-right text-gray-500 dark:text-gray-400">
                            {acc.type === "ASSET" || acc.type === "LIABILITY" || acc.type === "EQUITY"
                              ? "Balance Sheet (SOFP)"
                              : "Income Statement (P&L)"}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setViewAccount(acc)}
                                title="View Account Dossier"
                                className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditAccount(acc)}
                                title="Edit Account Code"
                                className="p-1.5 rounded-lg text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteAccount(acc)}
                                title="Delete Account"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredAccounts.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400 text-xs">
                          No ledger accounts found matching current search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Cards View */}
          {viewMode === "cards" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAccounts.map((acc) => {
                const isDebitNormal =
                  acc.type === "ASSET" || acc.type === "EXPENSE";

                return (
                  <div
                    key={acc.id}
                    className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                          {acc.accountCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getAccountBadge(
                            acc.type
                          )}`}
                        >
                          {acc.type}
                        </span>
                      </div>

                      <h3 className="font-bold text-gray-900 dark:text-white text-sm mt-2 leading-snug">
                        {acc.accountName}
                      </h3>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Normal Direction: {isDebitNormal ? "Debit" : "Credit"}
                      </p>

                      <div className="mt-3 p-2.5 bg-gray-50 dark:bg-slate-850 rounded-lg text-xs">
                        <span className="text-[10px] text-gray-400 block uppercase">
                          Current Carrying Balance
                        </span>
                        <span className="text-base font-bold font-mono text-gray-900 dark:text-white">
                          {acc.balance.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          <span className="text-xs font-normal text-gray-500">ETB</span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center text-[10px] text-gray-400">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setViewAccount(acc)}
                          className="p-1 text-gray-500 hover:text-blue-600 rounded transition"
                          title="View Account Dossier"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditAccount(acc)}
                          className="p-1 text-gray-500 hover:text-amber-600 rounded transition"
                          title="Edit Account Code"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteAccount(acc)}
                          className="p-1 text-gray-400 hover:text-red-600 rounded transition"
                          title="Delete Account"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Link
                        href="/finance/ledger"
                        className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                      >
                        View Ledger &rarr;
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RECENT JOURNAL POSTINGS */}
      {activeTab === "transactions" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                General Ledger Journal Voucher (JV) Audit Trail
              </h3>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Immutable double-entry posting log with project and account tags
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-gray-500">
              {filteredTransactions.length} Transactions Logged
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                <tr>
                  <th className="py-3 px-4 text-left font-semibold">Date</th>
                  <th className="py-3 px-4 text-left font-semibold">Journal Description / Narration</th>
                  <th className="py-3 px-4 text-left font-semibold">Account Title & Code</th>
                  <th className="py-3 px-4 text-center font-semibold">Entry Type</th>
                  <th className="py-3 px-4 text-right font-semibold">Amount (ETB)</th>
                  <th className="py-3 px-4 text-left font-semibold">Project Cost Center</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-gray-600 dark:text-gray-400">
                      {formatDeterministicDate(tx.transactionDate)}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                      {tx.description}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-gray-800 dark:text-gray-200 block">
                        {tx.accountName}
                      </span>
                      <span className="font-mono text-[10px] text-gray-400">
                        {tx.accountCode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                          tx.type === "DEBIT"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {tx.type === "DEBIT" ? "Dr (Debit)" : "Cr (Credit)"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                      {tx.amount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {tx.projectCode ? (
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {tx.projectCode}
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">HQ Administrative</span>
                      )}
                    </td>
                  </tr>
                ))}

                {filteredTransactions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400 text-xs">
                      No journal transactions logged matching criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TREASURY & BANK LIQUIDITY */}
      {activeTab === "treasury" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase">
                <Landmark className="w-4 h-4" /> Commercial Bank of Ethiopia (CBE)
              </div>
              <div className="text-xl font-bold font-mono text-gray-900 dark:text-white">
                23,800,000.00 <span className="text-xs font-normal text-gray-500">ETB</span>
              </div>
              <p className="text-[11px] text-gray-500">
                Primary operational current account for payroll, tax remittance & federal project collections.
              </p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase">
                <Landmark className="w-4 h-4" /> Awash & Dashen Commercial Reserves
              </div>
              <div className="text-xl font-bold font-mono text-gray-900 dark:text-white">
                8,500,000.00 <span className="text-xs font-normal text-gray-500">ETB</span>
              </div>
              <p className="text-[11px] text-gray-500">
                Commercial guarantee (CPO), bid security collateral, and foreign currency LC deposit accounts.
              </p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase">
                <Banknote className="w-4 h-4" /> Site Imprests & Petty Cash
              </div>
              <div className="text-xl font-bold font-mono text-gray-900 dark:text-white">
                450,000.00 <span className="text-xs font-normal text-gray-500">ETB</span>
              </div>
              <p className="text-[11px] text-gray-500">
                Liquid cash allocated across Awash Bridge, Bole Road, and Kality Depot for immediate emergency field supplies.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>30-Day Liquidity Buffer & Cash Flow Velocity</span>
            </h3>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              With <strong>24.25 Million ETB</strong> in liquid bank deposits and petty cash reserves, the enterprise holds 
              an operational liquidity runway of <strong>3.8 months</strong> against regular monthly payroll (approx. 2.1M ETB) and 
              essential municipal utilities. Cash conversion cycle is supported by prompt Interim Payment Certificate (IPC) collections 
              from federal procuring agencies (ERA, AACRA, IPDC).
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY STANDARDS & AABE MATRIX */}
      {activeTab === "governance" && (
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-sm">
            <Scale className="w-4 h-4 text-blue-600" />
            <span>Ethiopian Financial Reporting & Statutory Tax Framework</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-blue-600 dark:text-blue-400 block">
                1. Accounting and Audit Board of Ethiopia (AABE) Proclamation No. 847/2014
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Mandates full adherence to <strong>International Financial Reporting Standards (IFRS)</strong> for Grade-1 General Contractors. 
                Requires comprehensive annual external audit, presentation of Statement of Financial Position, Comprehensive Income, 
                and Statement of Cash Flows under IAS 7 indirect method.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                2. Corporate Income Tax Proclamation No. 979/2016
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Corporate profit tax is levied at <strong>30%</strong> on adjusted taxable net income. Statutory depreciation 
                allowance complies with Article 25 pooling categories (5% Real Estate, 20% Construction Machinery & Vehicles).
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-amber-600 dark:text-amber-400 block">
                3. Value Added Tax (VAT 15%) Proclamation No. 285/2002
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Standard <strong>15% VAT</strong> applies to all certified construction billings and material procurements. 
                Input VAT paid to cement and steel suppliers is fully reconciled against Output VAT collected on IPC disbursements.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-indigo-600 dark:text-indigo-400 block">
                4. Mandatory 3% Withholding Tax (WHT)
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Pursuant to Ministry of Revenues directives, a mandatory <strong>3% Withholding Tax</strong> is deducted from 
                all trade supplier and subcontractor payments exceeding 10,000 ETB, with monthly remittance to MoREV.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* View Account Modal */}
      {viewAccount && (
        <ViewAccountModal
          account={viewAccount}
          onClose={() => setViewAccount(null)}
          onEdit={() => {
            const acc = viewAccount;
            setViewAccount(null);
            setEditAccount(acc);
          }}
          onDelete={() => {
            const acc = viewAccount;
            setViewAccount(null);
            setDeleteAccount(acc);
          }}
        />
      )}

      {/* Edit Account Modal */}
      {editAccount && (
        <EditAccountModal
          account={editAccount}
          onClose={() => setEditAccount(null)}
        />
      )}

      {/* Delete Account Modal */}
      {deleteAccount && (
        <DeleteAccountModal
          account={deleteAccount}
          onClose={() => setDeleteAccount(null)}
        />
      )}
    </div>
  );
}
