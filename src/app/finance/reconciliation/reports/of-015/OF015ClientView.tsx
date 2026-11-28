"use client";

import { useState, useMemo } from "react";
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
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  X,
  ShieldCheck,
  AlertTriangle,
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  FileText,
  Percent,
  Award,
  CreditCard,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF015BankReconciliationExcelXml,
  downloadStyledExcelFile,
  OF015BankReconciliationData,
  OF015ReconciliationItemData,
} from "@/lib/styledExcelExport";

export interface SerializedReconItem {
  id: string;
  reconciliationId: string;
  itemType: string;
  itemDate: string;
  itemDateEth?: string | null;
  reference: string;
  payeeOrPayer: string;
  amount: number;
  status: string;
  clearedDate?: string | null;
  notes?: string | null;
}

export interface SerializedBankRecon {
  id: string;
  reconciliationNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  bankAccountId: string;
  bankName: string;
  accountNumber: string;
  branchName?: string | null;
  glAccountCode: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
  periodNameEth: string;
  fiscalYear: string;
  statementEndingBalance: number;
  depositsInTransit: number;
  outstandingChecks: number;
  bankDirectCredits: number;
  bankDirectDebits: number;
  bookEndingBalance: number;
  adjustedBankBalance: number;
  adjustedBookBalance: number;
  discrepancy: number;
  status: string;
  notes?: string | null;
  preparedBy: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  approvedDate?: string | null;
  createdAt: string;
  items: SerializedReconItem[];
}

interface BankAccountOption {
  id: string;
  bankName: string;
  accountNumber: string;
}

interface Props {
  reconciliations: SerializedBankRecon[];
  bankAccounts: BankAccountOption[];
}

const STATUS_MAP: Record<
  string,
  { label: string; badge: string; icon: any }
> = {
  BALANCED: {
    label: "Balanced & Reconciled (0.00)",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
    icon: CheckCircle2,
  },
  APPROVED: {
    label: "Audited & Approved",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    icon: ShieldCheck,
  },
  DISCREPANT: {
    label: "Variance Discrepancy",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
    icon: AlertTriangle,
  },
  IN_REVIEW: {
    label: "Internal Audit Review",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    icon: Clock,
  },
  DRAFT: {
    label: "Draft Reconciliation",
    badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
    icon: FileText,
  },
};

export function OF015ClientView({ reconciliations, bankAccounts }: Props) {
  const companySettings = useCompanySettings();
  const companyNameEn = companySettings?.companyNameEn || "TNT Construction & Trading";
  const companyNameAm = companySettings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"statements" | "two-column" | "uncleared" | "governance">("statements");

  const [inspectRec, setInspectRec] = useState<SerializedBankRecon | null>(null);
  const [printRec, setPrintRec] = useState<SerializedBankRecon | null>(null);

  // Filtered List
  const filteredList = useMemo(() => {
    return reconciliations.filter((r) => {
      if (selectedAccountId !== "ALL" && r.bankAccountId !== selectedAccountId) return false;
      if (selectedStatus !== "ALL" && r.status !== selectedStatus) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        r.reconciliationNo.toLowerCase().includes(q) ||
        r.bankName.toLowerCase().includes(q) ||
        r.accountNumber.toLowerCase().includes(q) ||
        r.periodNameEth.toLowerCase().includes(q) ||
        (r.notes && r.notes.toLowerCase().includes(q))
      );
    });
  }, [reconciliations, selectedAccountId, selectedStatus, searchQuery]);

  // Executive KPI Calculations
  const totalStatementBalance = useMemo(() => {
    return filteredList.reduce((sum, r) => sum + r.statementEndingBalance, 0);
  }, [filteredList]);

  const totalBookBalance = useMemo(() => {
    return filteredList.reduce((sum, r) => sum + r.bookEndingBalance, 0);
  }, [filteredList]);

  const totalDepositsInTransit = useMemo(() => {
    return filteredList.reduce((sum, r) => sum + r.depositsInTransit, 0);
  }, [filteredList]);

  const totalOutstandingChecks = useMemo(() => {
    return filteredList.reduce((sum, r) => sum + r.outstandingChecks, 0);
  }, [filteredList]);

  const allUnclearedItems = useMemo(() => {
    const items: (SerializedReconItem & { recNo: string; bankName: string })[] = [];
    filteredList.forEach((r) => {
      r.items?.forEach((item) => {
        items.push({
          ...item,
          recNo: r.reconciliationNo,
          bankName: r.bankName,
        });
      });
    });
    return items;
  }, [filteredList]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const reportData = {
      companyNameEn,
      companyNameAm,
      generatedDate: new Date().toISOString().slice(0, 10),
      reconciliations: filteredList.map(
        (r): OF015BankReconciliationData => ({
          reconciliationNo: r.reconciliationNo,
          bankName: r.bankName,
          accountNumber: r.accountNumber,
          branchName: r.branchName,
          glAccountCode: r.glAccountCode,
          currency: r.currency,
          periodNameEth: r.periodNameEth,
          fiscalYear: r.fiscalYear,
          statementEndingBalance: r.statementEndingBalance,
          depositsInTransit: r.depositsInTransit,
          outstandingChecks: r.outstandingChecks,
          bankDirectCredits: r.bankDirectCredits,
          bankDirectDebits: r.bankDirectDebits,
          bookEndingBalance: r.bookEndingBalance,
          adjustedBankBalance: r.adjustedBankBalance,
          adjustedBookBalance: r.adjustedBookBalance,
          discrepancy: r.discrepancy,
          status: r.status,
          notes: r.notes,
          preparedBy: r.preparedBy,
          verifiedBy: r.verifiedBy,
          approvedBy: r.approvedBy,
          items: (r.items || []).map(
            (item): OF015ReconciliationItemData => ({
              itemType: item.itemType,
              itemDate: item.itemDate,
              itemDateEth: item.itemDateEth,
              reference: item.reference,
              payeeOrPayer: item.payeeOrPayer,
              amount: item.amount,
              status: item.status,
              notes: item.notes,
            })
          ),
        })
      ),
    };

    const xml = buildOF015BankReconciliationExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF015_Bank_Reconciliation_Audit_${new Date().toISOString().slice(0, 10)}`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* HEADER SECTION */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link
                href="/finance/reconciliation"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-400"
                title="Back to Bank Reconciliation Desk"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded-md border border-blue-200 dark:border-blue-900">
                  Form OF/AGA/FIN/015
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 rounded-md border border-amber-200 dark:border-amber-900">
                  MODEL BR-01
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-md border border-emerald-200 dark:border-emerald-900">
                  NBE Directives &bull; IFRS IAS 7
                </span>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2 pt-1">
              <Landmark className="w-6 h-6 text-blue-600" />
              የባንክ ሂሳብ ማስታረቂያ እና የጥሬ ገንዘብ ፍሰት ኦዲት ማጠቃለያ ሰነድ
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Bank Reconciliation, Treasury Cash Book &amp; Liquidity Audit Dossier &bull; Ministry of Finance Treasury Standards &amp; Internal Audit Clearance
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="Export Form OF-015 Styled Excel Working Papers"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel Export (.xls)
            </button>
            <button
              onClick={() => {
                if (filteredList.length > 0) setPrintRec(filteredList[0]);
              }}
              disabled={filteredList.length === 0}
              className="px-3.5 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
              title="Print Official Form OF-015 Certificate"
            >
              <Printer className="w-4 h-4" />
              Print Certificate
            </button>
          </div>
        </div>
      </div>

      {/* 4 EXECUTIVE KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Bank Statement Ending Balance */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Bank Statement Balance
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white font-mono">
              ETB {(totalStatementBalance / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              {filteredList.length} Accounts Reconciled
            </span>
          </div>
        </div>

        {/* KPI 2: Deposits in Transit */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Deposits in Transit
            </span>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ETB {(totalDepositsInTransit / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k
            </p>
            <span className="text-[11px] text-slate-400">
              Uncredited Wires &amp; Collections
            </span>
          </div>
        </div>

        {/* KPI 3: Outstanding Checks */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Outstanding Checks &amp; CPOs
            </span>
            <p className="text-xl font-black text-rose-600 dark:text-rose-400 font-mono">
              ETB {(totalOutstandingChecks / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k
            </p>
            <span className="text-[11px] text-slate-400">
              Unpresented Commitments
            </span>
          </div>
        </div>

        {/* KPI 4: Cash Book GL Balance */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              GL Cash Book Balance
            </span>
            <p className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono">
              ETB {(totalBookBalance / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              Target Zero Variance Audit
            </span>
          </div>
        </div>
      </div>

      {/* FILTER CONTROLS & DESK TABS */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        {/* Desk Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          <button
            onClick={() => setActiveTab("statements")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "statements"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Bank Reconciliation Statements ({filteredList.length})
          </button>
          <button
            onClick={() => setActiveTab("two-column")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "two-column"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Two-Column Bank vs Book Schedule
          </button>
          <button
            onClick={() => setActiveTab("uncleared")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "uncleared"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Uncleared Transactions Ledger ({allUnclearedItems.length})
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "governance"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            4-Tier Treasury Audit Governance
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search recon#, bank, account#, period..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 pl-8 pr-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Account Filter */}
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Bank Accounts ({bankAccounts.length})</option>
            {bankAccounts.map((b) => (
              <option key={b.id} value={b.id}>
                {b.bankName} - {b.accountNumber}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Audit Statuses</option>
            <option value="BALANCED">Balanced (Zero Variance)</option>
            <option value="APPROVED">Audited &amp; Approved</option>
            <option value="DISCREPANT">Discrepant Variance</option>
            <option value="IN_REVIEW">Under Review</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {/* TAB 1: RECONCILIATIONS MASTER REGISTER */}
      {activeTab === "statements" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 w-12 text-center">#</th>
                  <th className="py-3 px-3">Reconciliation No</th>
                  <th className="py-3 px-3">Bank &amp; Account Number</th>
                  <th className="py-3 px-3">Period</th>
                  <th className="py-3 px-3 text-right">Statement Balance</th>
                  <th className="py-3 px-3 text-right">Deposits in Transit</th>
                  <th className="py-3 px-3 text-right">Outstanding Checks</th>
                  <th className="py-3 px-3 text-right">GL Cash Book</th>
                  <th className="py-3 px-3 text-right">Discrepancy (ETB)</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-500">
                      No bank reconciliation statements found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((r, idx) => {
                    const statusCfg = STATUS_MAP[r.status] || STATUS_MAP.BALANCED;
                    const isBalanced = Math.abs(r.discrepancy) < 0.01;

                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {r.reconciliationNo}
                          </span>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {formatDeterministicDate(r.periodEnd)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {r.bankName}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                            <span>{r.accountNumber}</span>
                            &bull; <span>{r.branchName || "Main Branch"}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {r.periodNameEth}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {r.fiscalYear}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                          ETB {r.statementEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-emerald-600 dark:text-emerald-400">
                          +ETB {r.depositsInTransit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-rose-600 dark:text-rose-400">
                          -ETB {r.outstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono font-bold text-blue-600 dark:text-blue-400">
                          ETB {r.bookEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                          <span
                            className={`font-black ${
                              isBalanced
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            ETB {r.discrepancy.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.badge}`}
                          >
                            <statusCfg.icon className="w-3 h-3" />
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectRec(r)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Inspect Full Bank Reconciliation"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                            <button
                              onClick={() => setPrintRec(r)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Print Official Form OF-015 Certificate"
                            >
                              <Printer className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: TWO-COLUMN RECONCILIATION SCHEDULE */}
      {activeTab === "two-column" && (
        <div className="space-y-6">
          {filteredList.map((r) => (
            <div
              key={r.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
                    {r.reconciliationNo} &bull; {r.periodNameEth}
                  </span>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {r.bankName} - Acc #{r.accountNumber} ({r.currency})
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  GL Code: {r.glAccountCode}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                {/* Column 1: Bank Statement Reconciliation */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span>Part A: Bank Statement Balance</span>
                    <Landmark className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Ending Balance per Bank Statement:</span>
                      <span className="font-mono font-bold">
                        ETB {r.statementEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-emerald-600">
                      <span>Add: Deposits in Transit (Uncredited):</span>
                      <span className="font-mono font-bold">
                        +ETB {r.depositsInTransit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-rose-600">
                      <span>Less: Outstanding Checks &amp; CPOs:</span>
                      <span className="font-mono font-bold">
                        -ETB {r.outstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between font-bold text-blue-600 dark:text-blue-400">
                      <span>ADJUSTED BANK BALANCE:</span>
                      <span className="font-mono font-black text-sm">
                        ETB {r.adjustedBankBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Column 2: General Ledger Cash Book Reconciliation */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span>Part B: General Ledger Cash Book</span>
                    <Scale className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Ending Balance per General Ledger:</span>
                      <span className="font-mono font-bold">
                        ETB {r.bookEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-emerald-600">
                      <span>Add: Bank Direct Credits (Interest/Wires):</span>
                      <span className="font-mono font-bold">
                        +ETB {r.bankDirectCredits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-rose-600">
                      <span>Less: Bank Charges &amp; Commissions:</span>
                      <span className="font-mono font-bold">
                        -ETB {r.bankDirectDebits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between font-bold text-blue-600 dark:text-blue-400">
                      <span>ADJUSTED BOOK BALANCE:</span>
                      <span className="font-mono font-black text-sm">
                        ETB {r.adjustedBookBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: UNCLEARED TRANSACTIONS LEDGER */}
      {activeTab === "uncleared" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 w-12 text-center">#</th>
                  <th className="py-3 px-3">Reconciliation Ref</th>
                  <th className="py-3 px-3">Bank Name</th>
                  <th className="py-3 px-3">Item Classification</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Reference (Check / Wire)</th>
                  <th className="py-3 px-4">Payee / Beneficiary / Payer</th>
                  <th className="py-3 px-3 text-right">Amount (ETB)</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4">Audit Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allUnclearedItems.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      No uncleared reconciling items found.
                    </td>
                  </tr>
                ) : (
                  allUnclearedItems.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {item.recNo}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                        {item.bankName}
                      </td>
                      <td className="py-3 px-3 font-bold">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] ${
                            item.itemType === "DEPOSIT_IN_TRANSIT"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : item.itemType === "OUTSTANDING_CHECK"
                              ? "bg-rose-100 text-rose-800 border border-rose-300"
                              : "bg-blue-100 text-blue-800 border border-blue-300"
                          }`}
                        >
                          {item.itemType}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {formatDeterministicDate(item.itemDate)}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {item.reference}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white max-w-xs truncate">
                        {item.payeeOrPayer}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold whitespace-nowrap text-slate-900 dark:text-white">
                        ETB {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === "CLEARED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {item.notes || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: 4-TIER GOVERNANCE */}
      {activeTab === "governance" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              Statutory 4-Tier Treasury Audit &amp; Reconciliation Governance Matrix
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Rigorous verification process enforcing zero-discrepancy treasury controls and NBE compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 1 &bull; Technical Origin</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Senior Treasury Accountant</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Downloads certified bank statements, flags unpresented checks, and inputs deposit slips.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 2 &bull; Internal Audit Clearance</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Internal Audit Inspector</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Cross-checks check counterfoils, inspects stale items (&gt; 6 months), and verifies NBE clearing wires.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 3 &bull; Commercial Review</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Finance &amp; Commercial Director</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Audits cash flow forecasts, validates liquidity ratios, and certifies adjusted balances.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 4 &bull; Executive Sanction</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Managing Director</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Grants executive sign-off on corporate financial statements and monthly liquidity reports.</p>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT DETAIL MODAL */}
      {inspectRec && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                  {inspectRec.reconciliationNo} &bull; {inspectRec.docRef}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {inspectRec.bankName} ({inspectRec.accountNumber})
                </h3>
              </div>
              <button
                onClick={() => setInspectRec(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Accounting Period</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectRec.periodNameEth}</span>
                <span className="block text-slate-500 text-[10px] font-mono">{inspectRec.fiscalYear}</span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Bank Account Details</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectRec.bankName}</span>
                <span className="block text-slate-500 text-[10px] font-mono">GL Code: {inspectRec.glAccountCode} &bull; {inspectRec.currency}</span>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Two-Column Reconciliation Summary</span>
              <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <span className="font-bold text-blue-600 block">Bank Statement</span>
                  <div>Ending: ETB {inspectRec.statementEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div className="text-emerald-600">+ In-Transit: ETB {inspectRec.depositsInTransit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div className="text-rose-600">- Outst. Checks: ETB {inspectRec.outstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div className="pt-1 border-t font-bold text-slate-900 dark:text-white">
                    Adj: ETB {inspectRec.adjustedBankBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <span className="font-bold text-purple-600 block">General Ledger Book</span>
                  <div>Ending: ETB {inspectRec.bookEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div className="text-emerald-600">+ Direct Cred: ETB {inspectRec.bankDirectCredits.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div className="text-rose-600">- Direct Deb: ETB {inspectRec.bankDirectDebits.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  <div className="pt-1 border-t font-bold text-slate-900 dark:text-white">
                    Adj: ETB {inspectRec.adjustedBookBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                <span className="font-bold">Reconciliation Discrepancy:</span>
                <span
                  className={`font-mono font-black text-sm ${
                    Math.abs(inspectRec.discrepancy) < 0.01 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  ETB {inspectRec.discrepancy.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setPrintRec(inspectRec);
                  setInspectRec(null);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Printer className="w-4 h-4" /> Open Print Certificate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT CERTIFICATE MODAL */}
      {printRec && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 max-h-[95vh] overflow-y-auto">
            {/* Modal Controls */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 print:hidden">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Official Document Preview &bull; Form OF/AGA/FIN/015 (Model BR-01)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-4 h-4" /> Print Form
                </button>
                <button
                  onClick={() => setPrintRec(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Official Printable Form Content */}
            <div className="p-8 bg-white text-slate-950 font-serif border border-slate-300 rounded-xl space-y-6 shadow-xs">
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                      {companyNameEn}
                    </h2>
                    <h3 className="text-sm font-bold text-slate-700 font-sans">
                      {companyNameAm}
                    </h3>
                    <p className="text-[11px] text-slate-600 font-sans">
                      Finance &amp; Accounts Directorate &bull; Treasury &amp; Cash Management Department
                    </p>
                  </div>
                  <div className="text-right text-[10px] font-sans space-y-0.5">
                    <div className="font-bold text-xs font-mono text-slate-900">
                      FORM OF/AGA/FIN/015
                    </div>
                    <div className="text-slate-600">Model BR-01 &bull; Issue 01 &bull; 2026</div>
                    <div className="font-mono text-slate-600">Ref: {printRec.docRef}</div>
                    <div className="text-slate-600">Date: {formatDeterministicDate(printRec.periodEnd)}</div>
                  </div>
                </div>

                <div className="text-center pt-4">
                  <div className="inline-block border-y-2 border-slate-900 py-1 px-8">
                    <h1 className="text-base font-black tracking-wide uppercase">
                      Official Bank Reconciliation Statement
                    </h1>
                    <div className="text-xs font-bold font-sans text-slate-700">
                      የባንክ ሂሳብ ማስታረቂያ ይፋዊ ሰነድ
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Particulars */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Reconciliation No: </span>
                    <span className="font-mono font-bold text-blue-900">{printRec.reconciliationNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Bank Name: </span>
                    <span className="font-bold text-slate-900">{printRec.bankName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Account Number: </span>
                    <span className="font-mono text-slate-800">{printRec.accountNumber}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Accounting Period: </span>
                    <span className="font-bold text-slate-900">{printRec.periodNameEth}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">GL Account Code: </span>
                    <span className="font-mono text-slate-800">{printRec.glAccountCode} ({printRec.currency})</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Audit Status: </span>
                    <span className="font-bold text-emerald-800">{printRec.status}</span>
                  </div>
                </div>
              </div>

              {/* Two-Column Schedule */}
              <div className="space-y-2 text-xs font-sans">
                <div className="font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
                  1. Formal Two-Column Bank &amp; Book Reconciliation Schedule
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {/* Left Column: Bank */}
                  <table className="w-full text-xs text-left border border-slate-300 border-collapse">
                    <tbody>
                      <tr className="bg-slate-100 font-bold border-b border-slate-300">
                        <td colSpan={2} className="p-2">BANK STATEMENT BALANCE</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-2">Ending Balance per Bank:</td>
                        <td className="p-2 text-right font-mono font-bold">
                          ETB {printRec.statementEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-2 text-emerald-700">Add: Deposits in Transit:</td>
                        <td className="p-2 text-right font-mono text-emerald-700">
                          +ETB {printRec.depositsInTransit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-2 text-rose-700">Less: Outstanding Checks:</td>
                        <td className="p-2 text-right font-mono text-rose-700">
                          -ETB {printRec.outstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                      <tr className="bg-blue-50/80 font-bold border-t border-slate-900">
                        <td className="p-2 text-blue-900">ADJUSTED BANK BALANCE</td>
                        <td className="p-2 text-right font-mono text-blue-900">
                          ETB {printRec.adjustedBankBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Right Column: Book */}
                  <table className="w-full text-xs text-left border border-slate-300 border-collapse">
                    <tbody>
                      <tr className="bg-slate-100 font-bold border-b border-slate-300">
                        <td colSpan={2} className="p-2">GENERAL LEDGER CASH BOOK</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-2">Ending Balance per Books:</td>
                        <td className="p-2 text-right font-mono font-bold">
                          ETB {printRec.bookEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-2 text-emerald-700">Add: Direct Credits (Interest):</td>
                        <td className="p-2 text-right font-mono text-emerald-700">
                          +ETB {printRec.bankDirectCredits.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-2 text-rose-700">Less: Direct Debits (Charges):</td>
                        <td className="p-2 text-right font-mono text-rose-700">
                          -ETB {printRec.bankDirectDebits.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                      <tr className="bg-blue-50/80 font-bold border-t border-slate-900">
                        <td className="p-2 text-blue-900">ADJUSTED BOOK BALANCE</td>
                        <td className="p-2 text-right font-mono text-blue-900">
                          ETB {printRec.adjustedBookBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Variance Certification */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs font-sans flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-700">Reconciliation Variance (Target 0.00): </span>
                  <span
                    className={`font-mono font-bold ${
                      Math.abs(printRec.discrepancy) < 0.01 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    ETB {printRec.discrepancy.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  Audit Verdict: {Math.abs(printRec.discrepancy) < 0.01 ? "BALANCED & CLEARED" : "DISCREPANCY FLAGGED"}
                </div>
              </div>

              {/* 4-Tier Signatures */}
              <div className="border border-slate-300 pt-3 pb-4 px-4 rounded-md space-y-3 font-sans">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200 pb-1">
                  4-Tier Statutory Treasury Sign-Off Matrix
                </div>
                <div className="grid grid-cols-4 gap-4 text-[10px]">
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">1. Treasury Accountant</span>
                    <div className="font-bold text-slate-900">{printRec.preparedBy}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">2. Internal Auditor</span>
                    <div className="font-bold text-slate-900">{printRec.verifiedBy || "Yohannes Haile"}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">3. Finance Director</span>
                    <div className="font-bold text-slate-900">{printRec.approvedBy || "W/ro Rahel Getachew"}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">4. Managing Director</span>
                    <div className="font-bold text-slate-900">Ato Tamirat Negash</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-[9px] text-slate-500 font-sans flex items-center justify-between border-t border-slate-200 pt-2">
                <span>FORM OF/AGA/FIN/015 &bull; MODEL BR-01 &bull; TNT CONSTRUCTION &amp; TRADING ERP</span>
                <span>Page 1 of 1 &bull; Verification QR: [SECURE-BR-2026-ETH]</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
