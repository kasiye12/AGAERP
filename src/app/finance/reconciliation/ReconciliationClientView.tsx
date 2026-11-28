"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Landmark,
  Scale,
  DollarSign,
  Building2,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  Plus,
  Trash2,
  ExternalLink,
  Layers,
  CreditCard,
  Percent,
  TrendingUp,
  Wallet,
  ArrowRight,
  AlertTriangle,
  Calendar,
  FileText,
  ShieldCheck,
  RefreshCw,
  Eye,
  Edit3,
  FileSpreadsheet,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewBankAccountModal,
  NewReconciliationModal,
  AddReconciliationItemModal,
  OfficialReconciliationPrintModal,
  DeleteReconciliationModal,
  ViewBankAccountModal,
  EditBankAccountModal,
  DeleteBankAccountModal,
  EditReconciliationModal,
  EditReconciliationItemModal,
  DeleteReconciliationItemModal,
  BankAccountOption,
  ProjectOption,
} from "./ReconciliationModals";
import { approveBankReconciliation, toggleItemCleared } from "./actions";

export function ReconciliationClientView({
  reconciliations,
  bankAccounts,
  projects,
}: {
  reconciliations: any[];
  bankAccounts: BankAccountOption[];
  projects: ProjectOption[];
}) {
  const [activeTab, setActiveTab] = useState<
    "statements" | "accounts" | "checks" | "deposits"
  >("statements");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBankId, setSelectedBankId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Modals state
  const [isNewAccountOpen, setIsNewAccountOpen] = useState(false);
  const [isNewRecOpen, setIsNewRecOpen] = useState(false);
  const [addItemTarget, setAddItemTarget] = useState<any | null>(null);
  const [printRecTarget, setPrintRecTarget] = useState<any | null>(null);
  const [deleteRecTarget, setDeleteRecTarget] = useState<any | null>(null);
  const [viewAccountTarget, setViewAccountTarget] = useState<any | null>(null);
  const [editAccountTarget, setEditAccountTarget] = useState<any | null>(null);
  const [deleteAccountTarget, setDeleteAccountTarget] = useState<any | null>(null);
  const [editRecTarget, setEditRecTarget] = useState<any | null>(null);
  const [editItemTarget, setEditItemTarget] = useState<any | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState<any | null>(null);

  // -----------------------------------------------------------
  // KPIs
  // -----------------------------------------------------------
  const totalBookLiquidity = useMemo(() => {
    return bankAccounts.reduce((sum, a) => sum + Number(a.currentBookBalance || 0), 0);
  }, [bankAccounts]);

  const totalBankLiquidity = useMemo(() => {
    return bankAccounts.reduce((sum, a) => sum + Number(a.currentBankBalance || 0), 0);
  }, [bankAccounts]);

  const totalOutstandingChecks = useMemo(() => {
    return reconciliations.reduce((sum, r) => sum + Number(r.outstandingChecks || 0), 0);
  }, [reconciliations]);

  const totalDepositsTransit = useMemo(() => {
    return reconciliations.reduce((sum, r) => sum + Number(r.depositsInTransit || 0), 0);
  }, [reconciliations]);

  const balancedCount = useMemo(() => {
    return reconciliations.filter(
      (r) => Math.abs(Number(r.discrepancy || 0)) < 0.01
    ).length;
  }, [reconciliations]);

  const complianceRate = useMemo(() => {
    return reconciliations.length > 0
      ? (balancedCount / reconciliations.length) * 100
      : 100;
  }, [balancedCount, reconciliations]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredReconciliations = useMemo(() => {
    return reconciliations.filter((r) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        r.reconciliationNo?.toLowerCase().includes(q) ||
        r.periodNameEth?.toLowerCase().includes(q) ||
        r.bankAccount?.bankName?.toLowerCase().includes(q) ||
        r.bankAccount?.accountNumber?.toLowerCase().includes(q);

      const matchesBank =
        selectedBankId === "ALL" || r.bankAccountId === selectedBankId;

      const matchesStatus =
        selectedStatus === "ALL" || r.status === selectedStatus;

      return matchesSearch && matchesBank && matchesStatus;
    });
  }, [reconciliations, searchTerm, selectedBankId, selectedStatus]);

  // All uncleared checks flattened
  const allOutstandingChecks = useMemo(() => {
    const list: any[] = [];
    reconciliations.forEach((r) => {
      r.items?.forEach((item: any) => {
        if (item.itemType === "OUTSTANDING_CHECK") {
          list.push({
            ...item,
            recNo: r.reconciliationNo,
            bankName: r.bankAccount?.bankName,
            accountNumber: r.bankAccount?.accountNumber,
          });
        }
      });
    });
    return list;
  }, [reconciliations]);

  // All deposits in transit flattened
  const allDepositsTransit = useMemo(() => {
    const list: any[] = [];
    reconciliations.forEach((r) => {
      r.items?.forEach((item: any) => {
        if (item.itemType === "DEPOSIT_IN_TRANSIT") {
          list.push({
            ...item,
            recNo: r.reconciliationNo,
            bankName: r.bankAccount?.bankName,
            accountNumber: r.bankAccount?.accountNumber,
          });
        }
      });
    });
    return list;
  }, [reconciliations]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Reconciliation No",
      "Bank Name",
      "Account Number",
      "Period",
      "Statement Ending Balance",
      "Deposits in Transit",
      "Outstanding Checks",
      "Book Ending Balance",
      "Adjusted Bank Balance",
      "Adjusted Book Balance",
      "Discrepancy (ETB)",
      "Status",
    ];

    const rows = filteredReconciliations.map((r) => [
      r.reconciliationNo,
      `"${r.bankAccount?.bankName}"`,
      `"${r.bankAccount?.accountNumber}"`,
      `"${r.periodNameEth}"`,
      Number(r.statementEndingBalance).toFixed(2),
      Number(r.depositsInTransit).toFixed(2),
      Number(r.outstandingChecks).toFixed(2),
      Number(r.bookEndingBalance).toFixed(2),
      Number(r.adjustedBankBalance).toFixed(2),
      Number(r.adjustedBookBalance).toFixed(2),
      Number(r.discrepancy).toFixed(2),
      r.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Bank_Reconciliations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link href="/finance" className="hover:text-blue-600 transition-colors">
              Finance & Accounting
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-medium">
              Bank Reconciliation (Model BR-01)
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Landmark className="w-7 h-7 text-blue-600" />
            <span>Bank Reconciliation & Multi-Account Treasury</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Form Model BR-01 (OF/AGA/FIN/015) • የባንክ ማስታረቂያ ሰነድ • Commercial bank liquidity audits & unpresented checks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors shadow-xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Working Papers</span>
          </button>

          <button
            onClick={() => setIsNewAccountOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
          >
            <Building2 className="w-4 h-4 text-blue-400" />
            <span>+ Register Bank Account</span>
          </button>

          <button
            onClick={() => setIsNewRecOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-md"
          >
            <Scale className="w-4 h-4" />
            <span>+ New Statement (BR-01)</span>
          </button>

          <Link
            href="/finance/reconciliation/reports/of-015"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs"
            title="Official Form OF/AGA/FIN/015 - Bank Reconciliation Dossier"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>OF-015 Audit Dossier</span>
          </Link>
        </div>
      </div>

      {/* 2. Top Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Liquid Reserves */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Bank Liquidity
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
              ETB {totalBankLiquidity.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>Book: ETB {totalBookLiquidity.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              <span className="text-blue-600 font-bold">{bankAccounts.length} Accounts</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Outstanding Checks & CPOs */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Unpresented Checks & CPOs
            </span>
            <div className="p-2 bg-red-50 dark:bg-red-950/60 rounded-xl text-red-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-red-600 dark:text-red-400 font-mono">
              ETB {totalOutstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Issued to vendors not yet debited by banks
            </div>
          </div>
        </div>

        {/* KPI 3: Deposits in Transit */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Deposits in Transit
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ETB {totalDepositsTransit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              CRVs in clearing switch / RTGS transit
            </div>
          </div>
        </div>

        {/* KPI 4: Audit Compliance Rate */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Reconciliation Health
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono">
              {complianceRate.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>{balancedCount} of {reconciliations.length} balanced</span>
              <span className="text-emerald-600 font-semibold">Zero Variance</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("statements")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "statements"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Model BR-01 Statements ({reconciliations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("accounts")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "accounts"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Bank Accounts & Signatories ({bankAccounts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("checks")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "checks"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Unpresented Checks & CPOs ({allOutstandingChecks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("deposits")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors ${
            activeTab === "deposits"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Deposits in Transit ({allDepositsTransit.length})</span>
        </button>
      </div>

      {/* 4. Filter & Search Controls */}
      <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search reference, bank name, account no..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500 font-medium">Bank:</span>
            <select
              value={selectedBankId}
              onChange={(e) => setSelectedBankId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white font-medium"
            >
              <option value="ALL">All Banking Institutions</option>
              {bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName} ({b.accountNumber.slice(-4)})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="BALANCED">Balanced (Zero Variance)</option>
              <option value="APPROVED">Audited & Approved</option>
              <option value="DISCREPANT">Discrepant (Variance)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 5. TAB 1: MODEL BR-01 STATEMENTS DESK */}
      {activeTab === "statements" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Official Form Model BR-01 Statements Registry
              </h3>
              <p className="text-xs text-slate-500">
                Monthly audit verification under Proclamation 847/2014 & Commercial Code Art. 68
              </p>
            </div>
            <span className="text-xs text-slate-500">
              Showing {filteredReconciliations.length} statement records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5 font-bold">Statement Ref</th>
                  <th className="px-4 py-3.5 font-bold">Bank & Account</th>
                  <th className="px-4 py-3.5 font-bold">Period (Eth/Greg)</th>
                  <th className="px-4 py-3.5 font-bold text-right">Statement Bal</th>
                  <th className="px-4 py-3.5 font-bold text-right text-red-600">(-) Uncleared Chqs</th>
                  <th className="px-4 py-3.5 font-bold text-right text-emerald-600">(+) In-Transit</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-blue-700">Adjusted Bank</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-purple-700">Adjusted Book</th>
                  <th className="px-4 py-3.5 font-bold text-center">Variance</th>
                  <th className="px-4 py-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredReconciliations.map((r) => {
                  const isBalanced = Math.abs(Number(r.discrepancy || 0)) < 0.01;

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      {/* Statement Ref */}
                      <td className="px-4 py-3.5 font-semibold">
                        <span className="font-mono text-blue-700 dark:text-blue-400 font-bold block">
                          {r.reconciliationNo}
                        </span>
                        <span className="text-[11px] text-slate-500 font-normal">
                          {r.formCode} • {r.docRef}
                        </span>
                      </td>

                      {/* Bank & Account */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {r.bankAccount?.bankName}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          {r.bankAccount?.accountNumber} ({r.bankAccount?.branchName})
                        </div>
                      </td>

                      {/* Period */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {r.periodNameEth}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDeterministicDate(r.periodStart)} – {formatDeterministicDate(r.periodEnd)}
                        </div>
                      </td>

                      {/* Statement Bal */}
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800 dark:text-slate-200 font-mono">
                        ETB {Number(r.statementEndingBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      {/* Outstanding Checks */}
                      <td className="px-4 py-3.5 text-right font-medium text-red-600 dark:text-red-400 font-mono">
                        ETB {Number(r.outstandingChecks).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      {/* Deposits in Transit */}
                      <td className="px-4 py-3.5 text-right font-medium text-emerald-600 dark:text-emerald-400 font-mono">
                        ETB {Number(r.depositsInTransit).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      {/* Adjusted Bank */}
                      <td className="px-4 py-3.5 text-right font-extrabold text-blue-700 dark:text-blue-400 font-mono">
                        ETB {Number(r.adjustedBankBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      {/* Adjusted Book */}
                      <td className="px-4 py-3.5 text-right font-extrabold text-purple-700 dark:text-purple-400 font-mono">
                        ETB {Number(r.adjustedBookBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      {/* Variance & Status */}
                      <td className="px-4 py-3.5 text-center">
                        {isBalanced ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>BALANCED</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>ETB {Math.abs(Number(r.discrepancy)).toFixed(2)}</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setPrintRecTarget(r)}
                            title="View / Print Model BR-01 Dossier"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setEditRecTarget(r)}
                            title="Edit Reconciliation Statement"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-600 transition"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setAddItemTarget(r)}
                            title="Add Uncleared Item"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 transition"
                          >
                            <Plus className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setDeleteRecTarget(r)}
                            title="Delete Statement"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. TAB 2: BANK ACCOUNTS & SIGNATORIES REGISTRY */}
      {activeTab === "accounts" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bankAccounts.map((acc) => (
            <div
              key={acc.id}
              className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-900">
                    <Landmark className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {acc.bankName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {acc.branchName} • Type: <span className="font-semibold">{acc.accountType}</span>
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded font-mono text-xs font-bold">
                  {acc.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <div>
                  <span className="text-slate-500 block">Account Number</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                    {acc.accountNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">GL Chart Code</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                    {acc.glAccountCode} ({acc.currency})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Current Bank Bal</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                    ETB {Number(acc.currentBankBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Current Book Bal</span>
                  <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                    ETB {Number(acc.currentBookBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {acc.signatories && (
                <div className="text-xs">
                  <span className="text-slate-500 font-semibold block mb-0.5">
                    Authorized Signatories:
                  </span>
                  <span className="text-slate-800 dark:text-slate-200 font-medium">
                    {acc.signatories}
                  </span>
                </div>
              )}

              {acc.project && (
                <div className="text-xs flex items-center gap-1.5 text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <Building2 className="w-3.5 h-3.5 text-blue-500" />
                  <span>Dedicated Project: [{acc.project.code}] {acc.project.name}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-mono text-slate-400">
                  {acc.glAccountCode} • {acc.currency}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setViewAccountTarget(acc)}
                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                    title="View Account Dossier"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditAccountTarget(acc)}
                    className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                    title="Edit Bank Account"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteAccountTarget(acc)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition"
                    title="Delete Bank Account"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 7. TAB 3: UNPRESENTED CHECKS & CPO REGISTER */}
      {activeTab === "checks" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Schedule of Uncleared & Outstanding Checks (ያልተከፈሉ ቼኮች)
              </h3>
              <p className="text-xs text-slate-500">
                Payment Vouchers (Model PV-01) issued to suppliers/subcontractors waiting for bank debit
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-red-600">
              Total: ETB {allOutstandingChecks.reduce((s, c) => s + Number(c.amount), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5 font-bold">Check Ref</th>
                  <th className="px-4 py-3.5 font-bold">Date Issued</th>
                  <th className="px-4 py-3.5 font-bold">Payee / Vendor</th>
                  <th className="px-4 py-3.5 font-bold">Bank & Account</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-red-600">Amount (ETB)</th>
                  <th className="px-4 py-3.5 font-bold text-center">Status</th>
                  <th className="px-4 py-3.5 font-bold text-right">Clearance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {allOutstandingChecks.map((chk) => (
                  <tr key={chk.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3.5 font-semibold font-mono text-slate-900 dark:text-white">
                      {chk.reference}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      <div>{formatDeterministicDate(chk.itemDate)}</div>
                      <div className="text-[11px] text-slate-500">{chk.itemDateEth}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-900 dark:text-white font-medium">
                      {chk.payeeOrPayer}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      <div>{chk.bankName}</div>
                      <div className="font-mono text-slate-500">{chk.accountNumber}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-red-600 dark:text-red-400">
                      ETB {Number(chk.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        chk.status === "CLEARED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}>
                        {chk.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={async () => {
                            await toggleItemCleared(chk.id, chk.status !== "CLEARED");
                          }}
                          className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          {chk.status === "CLEARED" ? "Mark Unpresented" : "Mark Cleared"}
                        </button>
                        <button
                          onClick={() => setEditItemTarget(chk)}
                          title="Edit Item"
                          className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteItemTarget(chk)}
                          title="Delete Item"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. TAB 4: DEPOSITS IN TRANSIT REGISTER */}
      {activeTab === "deposits" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Schedule of Deposits in Transit (በመተላለፍ ላይ ያሉ ተቀማጮች)
              </h3>
              <p className="text-xs text-slate-500">
                Cash Receipt Vouchers (Model RV-01) in NBE clearing switch or transit to corporate bank accounts
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-600">
              Total: ETB {allDepositsTransit.reduce((s, d) => s + Number(d.amount), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5 font-bold">Receipt / CRV Ref</th>
                  <th className="px-4 py-3.5 font-bold">Date Received</th>
                  <th className="px-4 py-3.5 font-bold">Payer / Employer</th>
                  <th className="px-4 py-3.5 font-bold">Target Bank Account</th>
                  <th className="px-4 py-3.5 font-bold text-right font-extrabold text-emerald-600">Amount (ETB)</th>
                  <th className="px-4 py-3.5 font-bold text-center">Status</th>
                  <th className="px-4 py-3.5 font-bold text-right">Clearance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {allDepositsTransit.map((dep) => (
                  <tr key={dep.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3.5 font-semibold font-mono text-emerald-700 dark:text-emerald-400">
                      {dep.reference}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      <div>{formatDeterministicDate(dep.itemDate)}</div>
                      <div className="text-[11px] text-slate-500">{dep.itemDateEth}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-900 dark:text-white font-medium">
                      {dep.payeeOrPayer}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      <div>{dep.bankName}</div>
                      <div className="font-mono text-slate-500">{dep.accountNumber}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      ETB {Number(dep.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        dep.status === "CLEARED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                      }`}>
                        {dep.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={async () => {
                            await toggleItemCleared(dep.id, dep.status !== "CLEARED");
                          }}
                          className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          {dep.status === "CLEARED" ? "Mark In-Transit" : "Mark Credited"}
                        </button>
                        <button
                          onClick={() => setEditItemTarget(dep)}
                          title="Edit Item"
                          className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteItemTarget(dep)}
                          title="Delete Item"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODALS */}
      <NewBankAccountModal
        isOpen={isNewAccountOpen}
        onClose={() => setIsNewAccountOpen(false)}
        projects={projects}
      />

      <NewReconciliationModal
        isOpen={isNewRecOpen}
        onClose={() => setIsNewRecOpen(false)}
        accounts={bankAccounts}
      />

      {addItemTarget && (
        <AddReconciliationItemModal
          isOpen={!!addItemTarget}
          onClose={() => setAddItemTarget(null)}
          reconciliationId={addItemTarget.id}
          reconciliationNo={addItemTarget.reconciliationNo}
        />
      )}

      {printRecTarget && (
        <OfficialReconciliationPrintModal
          isOpen={!!printRecTarget}
          onClose={() => setPrintRecTarget(null)}
          rec={printRecTarget}
        />
      )}

      {deleteRecTarget && (
        <DeleteReconciliationModal
          isOpen={!!deleteRecTarget}
          onClose={() => setDeleteRecTarget(null)}
          reconciliationId={deleteRecTarget.id}
          reconciliationNo={deleteRecTarget.reconciliationNo}
        />
      )}

      {/* View Bank Account Modal */}
      <ViewBankAccountModal
        isOpen={!!viewAccountTarget}
        onClose={() => setViewAccountTarget(null)}
        bankAccount={viewAccountTarget}
        onEdit={() => setEditAccountTarget(viewAccountTarget)}
        onDelete={() => setDeleteAccountTarget(viewAccountTarget)}
      />

      {/* Edit Bank Account Modal */}
      <EditBankAccountModal
        isOpen={!!editAccountTarget}
        onClose={() => setEditAccountTarget(null)}
        bankAccount={editAccountTarget}
        projects={projects}
      />

      {/* Delete Bank Account Modal */}
      <DeleteBankAccountModal
        isOpen={!!deleteAccountTarget}
        onClose={() => setDeleteAccountTarget(null)}
        bankAccount={deleteAccountTarget}
      />

      {/* Edit Reconciliation Modal */}
      <EditReconciliationModal
        isOpen={!!editRecTarget}
        onClose={() => setEditRecTarget(null)}
        reconciliation={editRecTarget}
      />

      {/* Edit Reconciliation Item Modal */}
      <EditReconciliationItemModal
        isOpen={!!editItemTarget}
        onClose={() => setEditItemTarget(null)}
        item={editItemTarget}
      />

      {/* Delete Reconciliation Item Modal */}
      <DeleteReconciliationItemModal
        isOpen={!!deleteItemTarget}
        onClose={() => setDeleteItemTarget(null)}
        item={deleteItemTarget}
      />
    </div>
  );
}
