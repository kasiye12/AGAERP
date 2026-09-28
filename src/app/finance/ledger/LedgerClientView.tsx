"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  FileText,
  Search,
  Scale,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Filter,
  Building2,
  Calendar,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { NewAccountModal, BalancedJournalModal, AccountClassFilter } from "./LedgerModals";

interface Transaction {
  id: string;
  transactionDate: Date | string;
  reference: string | null;
  description: string;
  type: string;
  amount: number | any;
}

interface AccountItem {
  id: string;
  accountCode: string;
  accountName: string;
  type: string;
  balance: number | any;
  transactions: Transaction[];
}

interface ProjectSummary {
  id: string;
  name: string;
  code: string;
}

export function LedgerClientView({
  accounts,
  projects,
  totalAssets,
  totalLiabilities,
  totalEquity,
  netIncome,
}: {
  accounts: AccountItem[];
  projects: ProjectSummary[];
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  netIncome: number;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("ALL");
  const [expandedAccounts, setExpandedAccounts] = useState<Record<string, boolean>>({});

  const toggleExpand = (accountId: string) => {
    setExpandedAccounts((prev) => ({
      ...prev,
      [accountId]: !prev[accountId],
    }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    accounts.forEach((a) => {
      if (a.transactions.length > 0) next[a.id] = true;
    });
    setExpandedAccounts(next);
  };

  const collapseAll = () => {
    setExpandedAccounts({});
  };

  const filteredAccounts = accounts.filter((acc) => {
    const matchesType = selectedType === "ALL" || acc.type === selectedType;
    const matchesSearch =
      acc.accountCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.accountName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "ASSET":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900";
      case "LIABILITY":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900";
      case "EQUITY":
        return "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900";
      case "REVENUE":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900";
      case "EXPENSE":
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Link
            href="/finance"
            className="text-blue-600 dark:text-blue-400 hover:underline text-xs mb-2 inline-block font-semibold"
          >
            &larr; Back to Finance Central
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              General Ledger & Chart of Accounts (BF-GL)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              Double-Entry Certified
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Multi-currency segmental general ledger, journal vouchers, and double-entry transaction book under AABE & IFRS standards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/finance/statements?tab=tb"
            className="inline-flex items-center px-3.5 py-2 border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-200 rounded-lg shadow-2xs hover:bg-gray-50 dark:hover:bg-slate-800 font-semibold text-xs transition-colors"
          >
            <Scale className="w-4 h-4 mr-1.5 text-blue-600" />
            Adjusted Trial Balance
          </Link>
          <Link
            href="/finance/statements?tab=pnl"
            className="inline-flex items-center px-3.5 py-2 border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-200 rounded-lg shadow-2xs hover:bg-gray-50 dark:hover:bg-slate-800 font-semibold text-xs transition-colors"
          >
            <BookOpen className="w-4 h-4 mr-1.5 text-indigo-600" />
            Financial Statements
          </Link>
          <NewAccountModal />
          <BalancedJournalModal accounts={accounts} projects={projects} />
        </div>
      </div>

      {/* 4 Financial Position KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Asset Base
            </span>
            <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" /> Liquid, Bank & WIP Assets
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Liabilities
            </span>
            <span className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-rose-600 dark:text-rose-400">
            {totalLiabilities.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 font-medium">
            <ArrowDownRight className="w-3.5 h-3.5" /> Payables & Subcontract Retentions
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Shareholders' Equity
            </span>
            <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
            {totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Paid-up Capital & Retained Earnings
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Current Operating Surplus
            </span>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {netIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Net Profit After 30% MoREV Tax
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search account code or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 w-64"
            />
          </div>
          <AccountClassFilter activeType={selectedType} onSelectType={setSelectedType} />
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto text-xs">
          <button
            onClick={expandAll}
            className="px-2.5 py-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 rounded-md font-medium transition-colors"
          >
            Expand All Journals
          </button>
          <span className="text-gray-300 dark:text-slate-700">|</span>
          <button
            onClick={collapseAll}
            className="px-2.5 py-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 rounded-md font-medium transition-colors"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Accounts List & Double-Entry Ledger View */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950 flex justify-between items-center">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            General Ledger Accounts ({filteredAccounts.length} accounts found)
          </h3>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Click an account row to view detailed transaction audit trails
          </span>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-slate-800">
          {filteredAccounts.map((acc) => {
            const isExpanded = !!expandedAccounts[acc.id];
            const hasTx = acc.transactions && acc.transactions.length > 0;

            return (
              <div key={acc.id} className="transition-colors hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                <div
                  onClick={() => hasTx && toggleExpand(acc.id)}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    hasTx ? "cursor-pointer" : ""
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="mt-0.5 sm:mt-0 text-gray-400">
                      {hasTx ? (
                        isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-blue-600" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )
                      ) : (
                        <div className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                          {acc.accountCode}
                        </span>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                          {acc.accountName}
                        </h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getTypeBadge(
                            acc.type
                          )}`}
                        >
                          {acc.type}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {acc.transactions.length} transaction entries posted in current period
                      </p>
                    </div>
                  </div>

                  <div className="text-right sm:pr-2">
                    <div className="text-base font-mono font-bold text-gray-900 dark:text-white">
                      {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-gray-400">ETB</span>
                    </div>
                    <span className="text-[11px] text-gray-400">Closing Balance</span>
                  </div>
                </div>

                {/* Sub-table for Transactions */}
                {isExpanded && hasTx && (
                  <div className="px-6 pb-4 pt-1 bg-gray-50/60 dark:bg-slate-950/50 border-t border-gray-100 dark:border-slate-800">
                    <div className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 mt-1">
                      Recent Transaction Journals for {acc.accountCode}
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-800">
                      <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                        <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400">
                          <tr>
                            <th className="py-2 px-3 text-left font-semibold">Date</th>
                            <th className="py-2 px-3 text-left font-semibold">Voucher Ref</th>
                            <th className="py-2 px-3 text-left font-semibold">Description / Narration</th>
                            <th className="py-2 px-3 text-right font-semibold">Debit (Dr)</th>
                            <th className="py-2 px-3 text-right font-semibold">Credit (Cr)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900/60">
                          {acc.transactions.map((tx) => (
                            <tr key={tx.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40">
                              <td className="py-2 px-3 text-gray-600 dark:text-gray-300 font-mono">
                                {formatDeterministicDate(tx.transactionDate)}
                              </td>
                              <td className="py-2 px-3 font-mono font-bold text-gray-900 dark:text-white">
                                {tx.reference || "JV-AUTO"}
                              </td>
                              <td className="py-2 px-3 text-gray-700 dark:text-gray-300">
                                {tx.description}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                                {tx.type === "DEBIT"
                                  ? Number(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })
                                  : "-"}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                                {tx.type === "CREDIT"
                                  ? Number(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })
                                  : "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filteredAccounts.length === 0 && (
            <div className="p-12 text-center text-gray-500 dark:text-gray-400">
              <BookOpen className="w-10 h-10 mx-auto text-gray-400 mb-2" />
              <p className="font-semibold text-sm">No accounts found matching your query.</p>
              <p className="text-xs text-gray-400 mt-1">Try clearing your search query or selecting "All Accounts".</p>
            </div>
          )}
        </div>
      </div>

      {/* Statutory Regulatory Framework Footer Card */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
          <Scale className="w-4 h-4 text-blue-600" />
          <span>Statutory Accounting Governance & Regulatory Alignment</span>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
          TNT Construction & Trading chart of accounts and general ledger adhere to the <strong>Accounting and Audit Board of Ethiopia (AABE) Proclamation No. 847/2014</strong>, 
          adopting <strong>IFRS 15</strong> (Revenue from Contracts with Customers for Construction Services) and <strong>IAS 1</strong> (Presentation of Financial Statements). 
          All journal vouchers maintain perpetual double-entry debit-credit equilibrium ($\sum Dr = \sum Cr$) and retain immutable audit timestamps.
        </p>
      </div>
    </div>
  );
}
