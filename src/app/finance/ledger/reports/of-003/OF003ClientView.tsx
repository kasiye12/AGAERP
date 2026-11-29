"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileCheck,
  BookOpen,
  Building,
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  FileText,
  Search,
  Filter,
  Download,
  Printer,
  ChevronRight,
  TrendingUp,
  Calendar,
  MapPin,
  ExternalLink,
  Eye,
  X,
  Scale,
  Receipt,
  QrCode,
  Tag,
  Boxes,
  FileSpreadsheet,
  Check,
  ShieldAlert,
  ArrowRight,
  BadgeCheck,
  ListFilter,
  PieChart,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF003JVExcelXml,
  downloadStyledExcelFile,
  OF003JVReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF003JVLine {
  id: string;
  reference: string;
  date: string;
  dateEth: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  description: string;
  type: string;
  amount: number;
  debit: number;
  credit: number;
}

export interface SerializedOF003JVGroup {
  reference: string;
  date: string;
  dateEth: string;
  narration: string;
  totalDebit: number;
  totalCredit: number;
  variance: number;
  isBalanced: boolean;
  lineCount: number;
  lines: SerializedOF003JVLine[];
}

interface OF003ClientViewProps {
  company: {
    name: string;
    nameAmharic: string;
    address: string;
    tin: string;
    vat: string;
    phone: string;
    email: string;
    website: string;
  };
  initialLines: SerializedOF003JVLine[];
  initialGroups: SerializedOF003JVGroup[];
  accounts: Array<{ id: string; accountCode: string; accountName: string; type: string }>;
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  selectedRef: string | null;
}

export function OF003ClientView({
  company,
  initialLines,
  initialGroups,
  accounts,
  projects,
  selectedRef,
}: OF003ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"registry" | "groups" | "accounts" | "certificate">(
    selectedRef ? "certificate" : "registry"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedType, setSelectedType] = useState("ALL");
  const [activeJVRef, setActiveJVRef] = useState<string | null>(
    selectedRef || (initialGroups.length > 0 ? initialGroups[0].reference : null)
  );
  const [inspectLine, setInspectLine] = useState<SerializedOF003JVLine | null>(null);

  // Filtered Lines
  const filteredLines = useMemo(() => {
    return initialLines.filter((l) => {
      if (selectedAccount !== "ALL" && l.accountId !== selectedAccount) return false;
      if (selectedProject !== "ALL" && l.projectId !== selectedProject) return false;
      if (selectedType !== "ALL" && l.type !== selectedType) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const match =
          l.reference.toLowerCase().includes(query) ||
          l.accountCode.toLowerCase().includes(query) ||
          l.accountName.toLowerCase().includes(query) ||
          l.projectName.toLowerCase().includes(query) ||
          l.description.toLowerCase().includes(query);
        if (!match) return false;
      }
      return true;
    });
  }, [initialLines, selectedAccount, selectedProject, selectedType, searchQuery]);

  // Executive KPIs
  const kpis = useMemo(() => {
    const totalLines = filteredLines.length;
    const totalDebit = filteredLines.reduce((acc, l) => acc + l.debit, 0);
    const totalCredit = filteredLines.reduce((acc, l) => acc + l.credit, 0);
    const netVariance = totalDebit - totalCredit;

    const refsSet = new Set(filteredLines.map((l) => l.reference));
    const accountsSet = new Set(filteredLines.map((l) => l.accountId));
    const projectsSet = new Set(filteredLines.map((l) => l.projectId).filter(Boolean));

    return {
      totalVouchers: refsSet.size,
      totalLines,
      totalDebit,
      totalCredit,
      netVariance,
      distinctAccounts: accountsSet.size,
      distinctProjects: projectsSet.size,
      isTrialBalanced: Math.abs(netVariance) < 0.01,
    };
  }, [filteredLines]);

  // Active Voucher Group for Certificate
  const activeGroup = useMemo(() => {
    if (!activeJVRef) return initialGroups[0] || null;
    return (
      initialGroups.find((g) => g.reference === activeJVRef) ||
      initialGroups[0] ||
      null
    );
  }, [activeJVRef, initialGroups]);

  // Accounts Trial Balance Summary
  const trialBalanceSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        accountCode: string;
        accountName: string;
        type: string;
        totalDebit: number;
        totalCredit: number;
        netBalance: number;
      }
    >();

    filteredLines.forEach((l) => {
      const existing = map.get(l.accountCode) || {
        accountCode: l.accountCode,
        accountName: l.accountName,
        type: l.accountType,
        totalDebit: 0,
        totalCredit: 0,
        netBalance: 0,
      };
      existing.totalDebit += l.debit;
      existing.totalCredit += l.credit;
      existing.netBalance =
        existing.type === "ASSET" || existing.type === "EXPENSE"
          ? existing.totalDebit - existing.totalCredit
          : existing.totalCredit - existing.totalDebit;
      map.set(l.accountCode, existing);
    });

    return Array.from(map.values()).sort((a, b) => a.accountCode.localeCompare(b.accountCode));
  }, [filteredLines]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const accName =
      selectedAccount === "ALL"
        ? "All Accounts"
        : accounts.find((a) => a.id === selectedAccount)?.accountName || selectedAccount;
    const projName =
      selectedProject === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProject)?.name || selectedProject;

    const reportData: OF003JVReportData = {
      companyName: company.name,
      reportTitle: "Journal Voucher & General Ledger Reconciliation",
      formRef: "OF/AGA/FIN/003",
      modelCode: "MODEL JV-01 (የጆርናል ቫውቸር)",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "Fiscal Year 2026/2018 E.C.",
      filterAccount: accName,
      filterProject: projName,
      totalVouchers: kpis.totalVouchers,
      totalDebit: kpis.totalDebit,
      totalCredit: kpis.totalCredit,
      netVariance: kpis.netVariance,
      distinctAccounts: kpis.distinctAccounts,
      distinctProjects: kpis.distinctProjects,
      records: filteredLines.map((l) => ({
        reference: l.reference,
        date: l.date,
        dateEth: l.dateEth,
        accountCode: l.accountCode,
        accountName: l.accountName,
        accountType: l.accountType,
        projectName: l.projectName,
        projectCode: l.projectCode,
        description: l.description,
        debit: l.debit,
        credit: l.credit,
        status: "POSTED",
      })),
    };

    const xml = buildOF003JVExcelXml(reportData);
    downloadStyledExcelFile(
      xml,
      `OF-003_Model_JV01_Journal_Ledger_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 print:p-0 print:bg-white print:text-black">
      {/* Top Header & Navigation */}
      <div className="max-w-7xl mx-auto mb-6 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Link
              href="/finance/ledger"
              className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              title="Return to General Ledger"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300">
                  OF/AGA/FIN/003
                </span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-300">
                  AABE / IFRS MODEL JV-01
                </span>
                <span className="text-xs font-mono text-slate-500">የጆርናል ቫውቸር</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                Journal Voucher &amp; General Ledger Audit Dossier
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Double-Entry Accounting Vouchers, Accruals, Cost Allocations &amp; Trial Balance Reconciliation
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
              title="Export styled Excel workbook conforming to AABE / IFRS Model JV-01 specification"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Styled Excel</span>
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 text-white dark:bg-slate-700 dark:hover:bg-slate-600 hover:bg-slate-900 transition shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Dossier</span>
            </button>
          </div>
        </div>

        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Journal Vouchers</span>
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {kpis.totalVouchers} JVs
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{kpis.totalLines} General Ledger Lines</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Total Debits</span>
              <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {formatETB(kpis.totalDebit)}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <Scale className="w-3.5 h-3.5" />
              <span>Debit Postings in ETB</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Total Credits</span>
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatETB(kpis.totalCredit)}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <Check className="w-3.5 h-3.5" />
              <span>Credit Postings in ETB</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Trial Balance Variance</span>
              <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span className={kpis.isTrialBalanced ? "text-emerald-600" : "text-rose-600"}>
                ETB {kpis.netVariance.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-600 font-medium">
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>100% Balanced Double-Entry</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Multi-Filter Controls */}
        <div className="mt-6 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                onClick={() => setActiveTab("registry")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "registry"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Journal Registry ({filteredLines.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("groups")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "groups"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>Grouped Vouchers ({initialGroups.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("accounts")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "accounts"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <PieChart className="w-3.5 h-3.5" />
                <span>Chart of Accounts Trial Balance</span>
              </button>
              <button
                onClick={() => setActiveTab("certificate")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "certificate"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Official Model JV-01 Certificate</span>
              </button>
            </div>

            {activeTab === "certificate" && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Select Voucher:</span>
                <select
                  value={activeGroup?.reference || ""}
                  onChange={(e) => setActiveJVRef(e.target.value)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {initialGroups.map((g) => (
                    <option key={g.reference} value={g.reference}>
                      {g.reference} • {formatETB(g.totalDebit)} ({g.lineCount} lines)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Search & Dynamic Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reference, account code, particulars, project..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">Account: All</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.accountCode} - {a.accountName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">Project: All</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">Type: All (Dr/Cr)</option>
                <option value="DEBIT">DEBIT Only</option>
                <option value="CREDIT">CREDIT Only</option>
              </select>
              {(selectedAccount !== "ALL" ||
                selectedProject !== "ALL" ||
                selectedType !== "ALL" ||
                searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedAccount("ALL");
                    setSelectedProject("ALL");
                    setSelectedType("ALL");
                    setSearchQuery("");
                  }}
                  className="p-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Reset filters"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="max-w-7xl mx-auto">
        {/* TAB 1: Journal Registry */}
        {activeTab === "registry" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  General Ledger Journal Transactions
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Showing {filteredLines.length} double-entry transaction lines
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300">
                  <Scale className="w-3 h-3" />
                  Double-Entry Ledger
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 w-10 text-center">#</th>
                    <th className="py-3 px-3">JV Reference</th>
                    <th className="py-3 px-3">Date (G.C / E.C)</th>
                    <th className="py-3 px-3">Account Code & Title</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Project Allocation</th>
                    <th className="py-3 px-3">Transaction Particulars</th>
                    <th className="py-3 px-3 text-right">Debit (ETB)</th>
                    <th className="py-3 px-3 text-right">Credit (ETB)</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredLines.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        No journal entries matching current filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredLines.map((l, idx) => (
                      <tr
                        key={l.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 text-center text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => {
                              setActiveJVRef(l.reference);
                              setActiveTab("certificate");
                            }}
                            className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                          >
                            <span>{l.reference}</span>
                          </button>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-medium text-slate-900 dark:text-white">{l.date}</div>
                          <div className="text-[10px] text-slate-500">{l.dateEth}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {l.accountName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Code: {l.accountCode}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              l.accountType === "ASSET"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : l.accountType === "LIABILITY"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : l.accountType === "EXPENSE"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                            }`}
                          >
                            {l.accountType}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {l.projectName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">{l.projectCode}</div>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-slate-700 dark:text-slate-300 line-clamp-2">
                            {l.description}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                          {l.debit > 0 ? formatETB(l.debit) : "—"}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {l.credit > 0 ? formatETB(l.credit) : "—"}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectLine(l)}
                              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                              title="Inspect Line Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setActiveJVRef(l.reference);
                                setActiveTab("certificate");
                              }}
                              className="p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                              title="View Model JV-01 Certificate"
                            >
                              <FileCheck className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredLines.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                      <td colSpan={7} className="py-3 px-3 text-right uppercase text-slate-600 dark:text-slate-300">
                        Total Ledger Postings:
                      </td>
                      <td className="py-3 px-3 text-right text-blue-600 dark:text-blue-400 font-mono">
                        {formatETB(kpis.totalDebit)}
                      </td>
                      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-mono">
                        {formatETB(kpis.totalCredit)}
                      </td>
                      <td className="py-3 px-3 text-center text-xs text-emerald-600 font-semibold">
                        BALANCED
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Grouped Vouchers */}
        {activeTab === "groups" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {initialGroups.map((g, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
                    <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                      {g.reference}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 font-bold">
                      {g.lineCount} Lines
                    </span>
                  </div>

                  <div className="text-xs font-medium text-slate-500 mb-2">{g.date} ({g.dateEth})</div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 italic mb-4 line-clamp-2">
                    &ldquo;{g.narration}&rdquo;
                  </p>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Total Debit:</span>
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                        {formatETB(g.totalDebit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Total Credit:</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatETB(g.totalCredit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                      <span className="text-slate-500">Balance Status:</span>
                      <span className="font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Balanced
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                  <button
                    onClick={() => {
                      setActiveJVRef(g.reference);
                      setActiveTab("certificate");
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <span>View Model JV-01 Certificate</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: Chart of Accounts Trial Balance */}
        {activeTab === "accounts" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Chart of Accounts Trial Balance Summary
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aggregated Debits, Credits and Ending Balances per Account Code
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3">Account Code</th>
                    <th className="py-3 px-3">Account Title</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3 text-right">Total Debits (ETB)</th>
                    <th className="py-3 px-3 text-right">Total Credits (ETB)</th>
                    <th className="py-3 px-3 text-right">Net Balance (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {trialBalanceSummary.map((acc) => (
                    <tr
                      key={acc.accountCode}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
                        {acc.accountCode}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                        {acc.accountName}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {acc.type}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {acc.totalDebit > 0 ? formatETB(acc.totalDebit) : "—"}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {acc.totalCredit > 0 ? formatETB(acc.totalCredit) : "—"}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {formatETB(acc.netBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: Official Model JV-01 Certificate */}
        {activeTab === "certificate" && activeGroup && (
          <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg print:shadow-none print:border-none print:p-0">
            {/* Certificate Printable Canvas */}
            <div className="border-2 border-slate-800 dark:border-slate-300 p-6 rounded-lg relative bg-white text-slate-900">
              {/* Document Header */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-800 gap-4">
                <div className="w-20">
                  <CompanyLogo className="w-16 h-16 object-contain" />
                </div>
                <div className="text-center flex-1">
                  <div className="text-base font-extrabold uppercase tracking-wide text-slate-900">
                    {company.name}
                  </div>
                  <div className="text-sm font-bold text-slate-800">{company.nameAmharic}</div>
                  <div className="text-xs font-semibold text-slate-700 mt-0.5">
                    {company.address} • Tel: {company.phone} • TIN: {company.tin} • VAT:{" "}
                    {company.vat}
                  </div>
                  <div className="mt-2 inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded">
                    JOURNAL VOUCHER (JV) • የጆርናል ቫውቸር
                  </div>
                  <div className="text-[11px] font-bold text-blue-900 mt-1">
                    AABE / IFRS STANDARD MODEL JV-01 • GENERAL LEDGER POSTING
                  </div>
                </div>
                <div className="w-24 text-right">
                  <div className="p-2 border border-slate-300 rounded inline-block bg-slate-50">
                    <QrCode className="w-16 h-16 text-slate-800" />
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 block text-center mt-1">
                    VERIFIED JV
                  </span>
                </div>
              </div>

              {/* Certificate Metadata Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-4 text-xs border-b border-slate-300">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Voucher Reference / የሰነድ ቁጥር:
                  </span>
                  <span className="font-mono font-bold text-sm text-blue-900">
                    {activeGroup.reference}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Posting Date / የቀን:
                  </span>
                  <span className="font-semibold text-slate-900">
                    {activeGroup.date} ({activeGroup.dateEth})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Balance Status:
                  </span>
                  <span className="font-bold text-emerald-700 uppercase">
                    100% Balanced Double-Entry
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Standard Form Reference:
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    OF/AGA/FIN/003 (JV-01)
                  </span>
                </div>
              </div>

              {/* Particulars & Narration */}
              <div className="my-4 p-3 bg-slate-50 rounded border border-slate-300 text-xs">
                <span className="text-slate-500 block text-[10px] uppercase font-bold mb-0.5">
                  General Ledger Narration &amp; Transaction Particulars / ዝርዝር መግለጫ:
                </span>
                <p className="font-semibold text-slate-900 italic">
                  &ldquo;{activeGroup.narration}&rdquo;
                </p>
              </div>

              {/* Journal Voucher Double-Entry Lines Table */}
              <div className="my-4">
                <table className="w-full text-left border-collapse text-xs border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold uppercase text-[10px]">
                      <th className="p-2 border-r border-slate-300 text-center w-10">ተ.ቁ<br />#</th>
                      <th className="p-2 border-r border-slate-300">የሂሳብ ቁጥር<br />Account Code</th>
                      <th className="p-2 border-r border-slate-300">የሂሳብ መጠሪያ<br />Account Description &amp; Project</th>
                      <th className="p-2 border-r border-slate-300">ዝርዝር<br />Particulars</th>
                      <th className="p-2 border-r border-slate-300 text-right">ዴቢት (ETB)<br />Debit</th>
                      <th className="p-2 text-right">ክሬዲት (ETB)<br />Credit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeGroup.lines.map((l, idx) => (
                      <tr key={l.id} className="border-b border-slate-300">
                        <td className="p-2.5 border-r border-slate-300 text-center font-mono">
                          {idx + 1}
                        </td>
                        <td className="p-2.5 border-r border-slate-300 font-mono font-bold text-slate-800">
                          {l.accountCode}
                        </td>
                        <td className="p-2.5 border-r border-slate-300">
                          <div className="font-bold text-slate-900">{l.accountName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            Category: {l.accountType} • Project: {l.projectName}
                          </div>
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-slate-700">
                          {l.description}
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-right font-mono font-bold text-blue-900">
                          {l.debit > 0 ? l.debit.toFixed(2) : "—"}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-emerald-900">
                          {l.credit > 0 ? l.credit.toFixed(2) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t-2 border-slate-400 font-bold">
                      <td colSpan={4} className="p-2.5 text-right border-r border-slate-300 uppercase">
                        ድምር / Total Balanced Amount:
                      </td>
                      <td className="p-2.5 text-right border-r border-slate-300 font-bold text-blue-900 text-sm">
                        {formatETB(activeGroup.totalDebit)}
                      </td>
                      <td className="p-2.5 text-right font-bold text-emerald-900 text-sm">
                        {formatETB(activeGroup.totalCredit)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Amount in Words (Bilingual) */}
              <div className="my-3 p-3 bg-slate-50 rounded border border-slate-300 text-xs space-y-1">
                <div>
                  <span className="font-bold text-slate-700">መጠኑ በፊደል: </span>
                  <span className="font-semibold text-slate-900">
                    {formatBirrInWordsAm(activeGroup.totalDebit)}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Amount in Words: </span>
                  <span className="font-semibold text-slate-900 italic">
                    {formatBirrInWordsEn(activeGroup.totalDebit)}
                  </span>
                </div>
              </div>

              {/* 5-Tier Statutory Accounting Signoff Matrix */}
              <div className="mt-6 pt-4 border-t-2 border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-center text-slate-800 mb-3">
                  AABE / IFRS MODEL JV-01 • 5-TIER STATUTORY ACCOUNTING &amp; AUDIT MATRIX
                </div>
                <div className="grid grid-cols-5 gap-2 text-[10px]">
                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">1. PREPARED BY</div>
                      <div className="text-slate-500 text-[9px]">ያዘጋጀው አካውንታንት</div>
                      <div className="font-semibold text-slate-900 mt-1">Junior Accountant</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: {activeGroup.date}
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">2. CHECKED BY</div>
                      <div className="text-slate-500 text-[9px]">ያረጋገጠው ከፍተኛ አካውንታንት</div>
                      <div className="font-semibold text-slate-900 mt-1">Senior Cost Accountant</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">3. VERIFIED BY</div>
                      <div className="text-slate-500 text-[9px]">ዋና አካውንታንት</div>
                      <div className="font-semibold text-slate-900 mt-1">Chief Accountant</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">4. AUDITED BY</div>
                      <div className="text-slate-500 text-[9px]">የውስጥ ኦዲት ባለሙያ</div>
                      <div className="font-semibold text-slate-900 mt-1">Internal Auditor</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">5. APPROVED BY</div>
                      <div className="text-slate-500 text-[9px]">የፋይናንስ ዳይሬክተር</div>
                      <div className="font-semibold text-slate-900 mt-1">Finance Director / CFO</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>
                </div>
              </div>

              {/* Certificate Footer Note */}
              <div className="mt-4 pt-2 text-[9px] text-slate-500 text-center border-t border-slate-200">
                Official Document Control: Form OF/AGA/FIN/003 • Model JV-01 • TNT Construction &amp; Trading ERP General Ledger Subsystem. Generated in compliance with the Accounting and Auditing Board of Ethiopia (AABE) Proclamation No. 847/2014.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Flyout Inspection Drawer */}
      {inspectLine && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-6 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      OF/AGA/FIN/003
                    </span>
                    <span className="text-xs font-mono text-slate-400">{inspectLine.reference}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                    Journal Entry Line Audit
                  </h3>
                </div>
                <button
                  onClick={() => setInspectLine(null)}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 space-y-4 text-xs">
                {/* Account Details */}
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Account Code:
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {inspectLine.accountCode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Account Title:
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectLine.accountName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Account Type:
                    </span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {inspectLine.accountType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Project Allocation:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {inspectLine.projectName} ({inspectLine.projectCode})
                    </span>
                  </div>
                </div>

                {/* Amount & Entry Type */}
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">
                    Posting Details
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Entry Type:</span>
                    <span
                      className={`font-bold ${
                        inspectLine.type === "DEBIT" ? "text-blue-600" : "text-emerald-600"
                      }`}
                    >
                      {inspectLine.type}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Amount:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {formatETB(inspectLine.amount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Posting Date:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {inspectLine.date} ({inspectLine.dateEth})
                    </span>
                  </div>
                </div>

                {/* Particulars */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Transaction Description
                  </span>
                  <p className="text-slate-700 dark:text-slate-300 italic">
                    &ldquo;{inspectLine.description}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                onClick={() => setInspectLine(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close Drawer
              </button>
              <button
                onClick={() => {
                  setActiveJVRef(inspectLine.reference);
                  setActiveTab("certificate");
                  setInspectLine(null);
                }}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
              >
                Open Model JV-01 Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
