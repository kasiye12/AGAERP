"use client";

import React, { useState, useMemo } from "react";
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
  Printer,
  FileCheck,
  FileSpreadsheet,
  Building,
  Layers,
  ShieldCheck,
  AlertTriangle,
  Eye,
  Edit3,
  Trash2,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatETB } from "@/lib/statutoryTaxes";
import {
  NewAccountModal,
  BalancedJournalModal,
  AccountClassFilter,
  ViewAccountModal,
  EditAccountModal,
  DeleteAccountModal,
  ViewJournalVoucherModal,
  DeleteJournalVoucherModal,
  JournalVoucherItem,
} from "./LedgerModals";
import {
  SearchableSelect,
  SelectOption,
} from "@/components/common/SearchableSelect";

interface Transaction {
  id: string;
  transactionDate: Date | string;
  reference: string | null;
  description: string;
  type: string;
  amount: number | any;
  account?: {
    id: string;
    accountCode: string;
    accountName: string;
    type: string;
  };
  project?: {
    id: string;
    name: string;
    code: string;
  } | null;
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
  transactions = [],
  totalAssets,
  totalLiabilities,
  totalEquity,
  netIncome,
}: {
  accounts: AccountItem[];
  projects: ProjectSummary[];
  transactions?: Transaction[];
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  netIncome: number;
}) {
  const [activeTab, setActiveTab] = useState<"accounts" | "vouchers">("accounts");

  // Tab 1: Accounts State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("ALL");
  const [expandedAccounts, setExpandedAccounts] = useState<Record<string, boolean>>({});

  // Tab 2: Journal Vouchers State
  const [jvSearchQuery, setJvSearchQuery] = useState("");
  const [jvProjectFilter, setJvProjectFilter] = useState("ALL");
  const [jvStatusFilter, setJvStatusFilter] = useState("ALL");

  // Modal Dialog States
  const [viewAccount, setViewAccount] = useState<AccountItem | null>(null);
  const [editAccount, setEditAccount] = useState<AccountItem | null>(null);
  const [deleteAccountTarget, setDeleteAccountTarget] = useState<AccountItem | null>(null);
  const [viewVoucher, setViewVoucher] = useState<JournalVoucherItem | null>(null);
  const [deleteVoucherTarget, setDeleteVoucherTarget] = useState<JournalVoucherItem | null>(null);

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

  // Group transactions into Journal Vouchers
  const journalVouchers = useMemo(() => {
    const map: Record<
      string,
      {
        reference: string;
        transactionDate: Date | string;
        description: string;
        project: { id: string; name: string; code: string } | null;
        linesCount: number;
        totalDebit: number;
        totalCredit: number;
        isBalanced: boolean;
      }
    > = {};

    for (const tx of transactions) {
      const refKey = tx.reference || "JV-UNREFERENCED";
      if (!map[refKey]) {
        map[refKey] = {
          reference: refKey,
          transactionDate: tx.transactionDate,
          description: tx.description,
          project: tx.project || null,
          linesCount: 0,
          totalDebit: 0,
          totalCredit: 0,
          isBalanced: false,
        };
      }
      map[refKey].linesCount += 1;
      const amt = Number(tx.amount || 0);
      if (tx.type === "DEBIT") {
        map[refKey].totalDebit += amt;
      } else {
        map[refKey].totalCredit += amt;
      }
      if (!map[refKey].project && tx.project) {
        map[refKey].project = tx.project;
      }
    }

    return Object.values(map).map((v) => ({
      ...v,
      isBalanced: Math.abs(v.totalDebit - v.totalCredit) < 0.01,
    }));
  }, [transactions]);

  // Filtered Journal Vouchers
  const filteredJournalVouchers = useMemo(() => {
    return journalVouchers.filter((jv) => {
      // Status filter
      if (jvStatusFilter === "BALANCED" && !jv.isBalanced) return false;
      if (jvStatusFilter === "VARIANCE" && jv.isBalanced) return false;

      // Project filter
      if (jvProjectFilter !== "ALL") {
        if (jvProjectFilter === "HQ" && jv.project !== null) return false;
        if (jvProjectFilter !== "HQ" && jv.project?.id !== jvProjectFilter) return false;
      }

      // Search query
      if (jvSearchQuery.trim()) {
        const q = jvSearchQuery.toLowerCase();
        const matchesRef = jv.reference.toLowerCase().includes(q);
        const matchesDesc = jv.description.toLowerCase().includes(q);
        const matchesProject =
          jv.project &&
          (jv.project.name.toLowerCase().includes(q) ||
            jv.project.code.toLowerCase().includes(q));
        if (!matchesRef && !matchesDesc && !matchesProject) return false;
      }

      return true;
    });
  }, [journalVouchers, jvSearchQuery, jvProjectFilter, jvStatusFilter]);

  // Project options for SearchableSelect
  const projectFilterOptions: SelectOption[] = [
    { value: "ALL", label: "All Cost Centers & Projects", badge: "ALL", badgeColor: "slate" },
    { value: "HQ", label: "Central Corporate HQ Overhead", badge: "HQ", badgeColor: "slate" },
    ...projects.map((p) => ({
      value: p.id,
      label: `${p.code} - ${p.name}`,
      subLabel: p.name,
      badge: p.code,
      badgeColor: "blue" as const,
    })),
  ];

  const statusFilterOptions: SelectOption[] = [
    { value: "ALL", label: "All Equilibrium States", badge: "ALL", badgeColor: "slate" },
    { value: "BALANCED", label: "Balanced (Δ = 0.00 ETB)", badge: "100%", badgeColor: "emerald" },
    { value: "VARIANCE", label: "Equilibrium Variance (Out of Balance)", badge: "ALERT", badgeColor: "red" },
  ];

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
              General Ledger &amp; Chart of Accounts (BF-GL)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              Double-Entry Certified
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Multi-currency segmental general ledger, journal vouchers, and double-entry transaction book under AABE &amp; IFRS standards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/finance/ledger/reports/of-003"
            className="inline-flex items-center px-3.5 py-2 border border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 rounded-lg shadow-2xs hover:bg-blue-100 dark:hover:bg-blue-900/50 font-bold text-xs transition-colors"
            title="Form OF/AGA/FIN/003 • Journal Voucher (JV) & GL Reconciliation Dossier"
          >
            <FileSpreadsheet className="w-4 h-4 mr-1.5 text-blue-600 dark:text-blue-400" />
            OF-003 Dossier
          </Link>
          <Link
            href="/finance/ledger/reports/journal-voucher"
            className="inline-flex items-center px-3.5 py-2 border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-200 rounded-lg shadow-2xs hover:bg-gray-50 dark:hover:bg-slate-800 font-semibold text-xs transition-colors"
          >
            <Printer className="w-4 h-4 mr-1.5 text-blue-600" />
            Journal Voucher Suite (OF-003)
          </Link>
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

      {/* Official ISO Document Suite Banner (OF/AGA/FIN/003) */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-xl p-4 sm:p-5 text-white shadow-md border border-blue-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="p-3 bg-white/10 rounded-xl backdrop-blur-xs border border-white/20 text-blue-300 shrink-0">
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-500/30 text-blue-200 border border-blue-400/30">
                OF/AGA/FIN/003
              </span>
              <span className="text-xs text-blue-200 font-serif">
                የሂሳብ ማስተካከያና ማስታወሻ ሰነድ • Model JV-01
              </span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-bold">
                AABE / IFRS COMPLIANT
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white mt-1">
              Official General Journal Voucher &amp; Inter-Account Adjustment Certificate
            </h3>
            <p className="text-xs text-blue-200/80 mt-0.5 max-w-2xl leading-relaxed">
              Standardized statutory journal vouchers compliant with the Commercial Code of Ethiopia, Accounting and Auditing Board of Ethiopia (AABE) Proclamation No. 847/2014, and ISO 9001:2015 Clause 8.4 &amp; 9.1 with automated 4-tier internal control sign-off matrix.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
          <Link
            href="/finance/ledger/reports/journal-voucher"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs shadow-sm transition-colors shrink-0"
          >
            <Printer className="w-4 h-4" />
            Print Official JV Suite 🖨️
          </Link>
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
            {formatETB(totalAssets)}
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" /> Liquid, Bank &amp; WIP Assets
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
            {formatETB(totalLiabilities)}
          </div>
          <div className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 font-medium">
            <ArrowDownRight className="w-3.5 h-3.5" /> Payables &amp; Subcontract Retentions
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
            {formatETB(totalEquity)}
          </div>
          <div className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Paid-up Capital &amp; Retained Earnings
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
            {formatETB(netIncome)}
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Net Profit After 30% MoREV Tax
          </div>
        </div>
      </div>

      {/* Primary Module Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("accounts")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "accounts"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Chart of Accounts &amp; Balances ({accounts.length})
        </button>

        <button
          onClick={() => setActiveTab("vouchers")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "vouchers"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          Journal Vouchers Register (OF-003) ({journalVouchers.length})
        </button>
      </div>

      {/* TAB 1: Chart of Accounts & Balances */}
      {activeTab === "accounts" && (
        <div className="space-y-4">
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
                Expand All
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

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <div className="text-right sm:pr-2">
                          <div className="text-base font-mono font-bold text-gray-900 dark:text-white">
                            {formatETB(Number(acc.balance))}
                          </div>
                          <span className="text-[11px] text-gray-400">Closing Balance</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewAccount(acc);
                            }}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors"
                            title="View Account Dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditAccount(acc);
                            }}
                            className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/60 rounded-lg transition-colors"
                            title="Edit Account Code"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteAccountTarget(acc);
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-lg transition-colors"
                            title="Delete Account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Sub-table for Transactions */}
                    {isExpanded && hasTx && (
                      <div className="px-6 pb-4 pt-1 bg-gray-50/60 dark:bg-slate-950/50 border-t border-gray-100 dark:border-slate-800">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 mt-1">
                          Recent Transaction Journals for {acc.accountCode}
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-800">
                          <table className="min-w-full text-xs divide-y divide-gray-200 dark:border-slate-800">
                            <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400">
                              <tr>
                                <th className="py-2 px-3 text-left font-semibold">Date</th>
                                <th className="py-2 px-3 text-left font-semibold">Voucher Ref</th>
                                <th className="py-2 px-3 text-left font-semibold">Description / Narration</th>
                                <th className="py-2 px-3 text-right font-semibold">Debit (Dr)</th>
                                <th className="py-2 px-3 text-right font-semibold">Credit (Cr)</th>
                                <th className="py-2 px-3 text-center font-semibold">Print</th>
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
                                      ? formatETB(Number(tx.amount))
                                      : "-"}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                                    {tx.type === "CREDIT"
                                      ? formatETB(Number(tx.amount))
                                      : "-"}
                                  </td>
                                  <td className="py-2 px-3 text-center">
                                    <Link
                                      href={`/finance/ledger/reports/journal-voucher?ref=${encodeURIComponent(
                                        tx.reference || ""
                                      )}`}
                                      target="_blank"
                                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900"
                                      title="Print Official OF-003 Voucher"
                                    >
                                      <Printer className="w-3 h-3" /> OF-003 🖨️
                                    </Link>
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
        </div>
      )}

      {/* TAB 2: Journal Vouchers Register (OF-003) */}
      {activeTab === "vouchers" && (
        <div className="space-y-4">
          {/* Vouchers Filter & Search Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search voucher ref or narration..."
                  value={jvSearchQuery}
                  onChange={(e) => setJvSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 w-full"
                />
              </div>

              <div className="w-64">
                <SearchableSelect
                  options={projectFilterOptions}
                  value={jvProjectFilter}
                  onChange={(val) => setJvProjectFilter(val)}
                  placeholder="Filter Cost Center..."
                  buttonClassName="text-xs py-1.5"
                />
              </div>

              <div className="w-56">
                <SearchableSelect
                  options={statusFilterOptions}
                  value={jvStatusFilter}
                  onChange={(val) => setJvStatusFilter(val)}
                  placeholder="Filter Equilibrium..."
                  buttonClassName="text-xs py-1.5"
                />
              </div>
            </div>

            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
              Showing {filteredJournalVouchers.length} of {journalVouchers.length} Vouchers
            </div>
          </div>

          {/* Vouchers Register Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Journal Vouchers Register (OF/AGA/FIN/003 - Model JV-01)
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  General Journal adjusting transactions, payroll entries, and 3-way match settlements
                </p>
              </div>
              <Link
                href="/finance/ledger/reports/journal-voucher"
                target="_blank"
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold inline-flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" /> Batch Print All 🖨️
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-100 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3 text-left font-bold">Voucher Ref</th>
                    <th className="py-2.5 px-3 text-left font-bold">Date</th>
                    <th className="py-2.5 px-3 text-left font-bold">Cost Center / Project</th>
                    <th className="py-2.5 px-3 text-left font-bold">Narration / Purpose</th>
                    <th className="py-2.5 px-3 text-center font-bold">Lines</th>
                    <th className="py-2.5 px-3 text-right font-bold">Debit (Dr) ETB</th>
                    <th className="py-2.5 px-3 text-right font-bold">Credit (Cr) ETB</th>
                    <th className="py-2.5 px-3 text-center font-bold">Equilibrium</th>
                    <th className="py-2.5 px-3 text-center font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900/60">
                  {filteredJournalVouchers.map((jv) => (
                    <tr key={jv.reference} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {jv.reference}
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-300">
                        {formatDeterministicDate(jv.transactionDate)}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {jv.project ? jv.project.name : "Head Office (HQ)"}
                        </span>
                        {jv.project && (
                          <span className="block text-[10px] font-mono text-gray-400">
                            {jv.project.code}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 max-w-xs truncate text-gray-700 dark:text-gray-300">
                        {jv.description}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-semibold text-gray-600 dark:text-gray-400">
                        {jv.linesCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                        {formatETB(jv.totalDebit)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                        {formatETB(jv.totalCredit)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            jv.isBalanced
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              : "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                          }`}
                        >
                          {jv.isBalanced ? "✓ BALANCED" : "⚠ VARIANCE"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewVoucher(jv)}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors"
                            title="View Voucher Dossier"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/finance/ledger/reports/journal-voucher?ref=${encodeURIComponent(
                              jv.reference
                            )}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 text-[11px] font-bold transition-colors shadow-2xs"
                            title="Print Official OF-003 Voucher"
                          >
                            <Printer className="w-3 h-3" /> OF-003 🖨️
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteVoucherTarget(jv)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-lg transition-colors"
                            title="Reverse & Delete Journal Voucher"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredJournalVouchers.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-gray-500 dark:text-gray-400">
                        <FileText className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                        <p className="font-semibold text-sm">No journal vouchers found.</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Try adjusting your search query, project filter, or equilibrium status.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Statutory Regulatory Framework Footer Card */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
          <Scale className="w-4 h-4 text-blue-600" />
          <span>Statutory Accounting Governance &amp; Regulatory Alignment</span>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
          AGA Construction ERP chart of accounts and general ledger adhere to the <strong>Accounting and Audit Board of Ethiopia (AABE) Proclamation No. 847/2014</strong>, 
          adopting <strong>IFRS 15</strong> (Revenue from Contracts with Customers for Construction Services) and <strong>IAS 1</strong> (Presentation of Financial Statements). 
          All journal vouchers maintain perpetual double-entry debit-credit equilibrium (&sum; Dr = &sum; Cr) and retain immutable audit timestamps.
        </p>
      </div>

      {/* Modal Dialogs */}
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
            setDeleteAccountTarget(acc);
          }}
        />
      )}

      {editAccount && (
        <EditAccountModal
          account={editAccount}
          onClose={() => setEditAccount(null)}
        />
      )}

      {deleteAccountTarget && (
        <DeleteAccountModal
          account={deleteAccountTarget}
          onClose={() => setDeleteAccountTarget(null)}
        />
      )}

      {viewVoucher && (
        <ViewJournalVoucherModal
          voucher={viewVoucher}
          matchingTransactions={transactions.filter(
            (t) => (t.reference || "JV-UNREFERENCED") === viewVoucher.reference
          )}
          onClose={() => setViewVoucher(null)}
          onDelete={() => {
            const v = viewVoucher;
            setViewVoucher(null);
            setDeleteVoucherTarget(v);
          }}
        />
      )}

      {deleteVoucherTarget && (
        <DeleteJournalVoucherModal
          voucher={deleteVoucherTarget}
          onClose={() => setDeleteVoucherTarget(null)}
        />
      )}
    </div>
  );
}
