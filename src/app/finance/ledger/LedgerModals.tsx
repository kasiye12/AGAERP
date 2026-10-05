"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { createAccount, postBalancedJournal } from "./actions";
import {
  Plus,
  BookOpen,
  X,
  AlertTriangle,
  FileText,
  DollarSign,
  Layers,
  CheckCircle2,
  Trash2,
  Scale,
  Calendar,
  Printer,
} from "lucide-react";
import {
  SearchableSelect,
  SelectOption,
} from "@/components/common/SearchableSelect";

interface AccountSummary {
  id: string;
  accountCode: string;
  accountName: string;
  type: string;
  balance: number | any;
}

interface ProjectSummary {
  id: string;
  name: string;
  code: string;
}

const accountTypeOptions: SelectOption[] = [
  {
    value: "ASSET",
    label: "ASSET (1000 - 1999)",
    subLabel: "Cash, Bank, Receivables, WIP & Fixed Assets",
    badge: "1xxx",
    badgeColor: "blue",
  },
  {
    value: "LIABILITY",
    label: "LIABILITY (2000 - 2999)",
    subLabel: "Trade Payables, Retentions, Taxes & Provisions",
    badge: "2xxx",
    badgeColor: "red",
  },
  {
    value: "EQUITY",
    label: "EQUITY (3000 - 3999)",
    subLabel: "Share Capital, Retained Earnings, Reserves",
    badge: "3xxx",
    badgeColor: "purple",
  },
  {
    value: "REVENUE",
    label: "REVENUE (4000 - 4999)",
    subLabel: "Contract Billings, Variation Orders, Plant Rentals",
    badge: "4xxx",
    badgeColor: "emerald",
  },
  {
    value: "EXPENSE",
    label: "EXPENSE (5000 - 6999)",
    subLabel: "Direct Materials, Labor, Subcontracts & Overheads",
    badge: "5xxx/6xxx",
    badgeColor: "amber",
  },
];

export function NewAccountModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [accountType, setAccountType] = useState("ASSET");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("type", accountType);

    startTransition(async () => {
      const res = await createAccount(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to create account.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 shadow-2xs hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
      >
        <Plus className="-ml-0.5 mr-1.5 h-3.5 w-3.5" />
        New Account
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Add Chart of Accounts Code
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    IFRS & Ethiopian AABE Compliant Classification
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Account Code *
                  </label>
                  <input
                    type="text"
                    name="accountCode"
                    required
                    placeholder="e.g. 1020"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Account Classification *
                  </label>
                  <SearchableSelect
                    options={accountTypeOptions}
                    value={accountType}
                    onChange={(val) => setAccountType(val)}
                    placeholder="Select Classification..."
                    name="type"
                    buttonClassName="text-xs py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Account Name / Title *
                </label>
                <input
                  type="text"
                  name="accountName"
                  required
                  placeholder="e.g. Commercial Bank Foreign Currency Escrow"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Initial Opening Balance (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="initialBalance"
                  defaultValue="0.00"
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {isPending ? "Creating..." : "Save Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function BalancedJournalModal({
  accounts,
  projects,
}: {
  accounts: AccountSummary[];
  projects: ProjectSummary[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const defaultRef = `JV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
  const [reference, setReference] = useState(defaultRef);
  const [description, setDescription] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [projectId, setProjectId] = useState("");

  const [lines, setLines] = useState<
    { accountId: string; type: "DEBIT" | "CREDIT"; amount: number }[]
  >([
    { accountId: accounts[0]?.id || "", type: "DEBIT", amount: 0 },
    { accountId: accounts[1]?.id || "", type: "CREDIT", amount: 0 },
  ]);

  const addLine = () => {
    setLines([
      ...lines,
      { accountId: accounts[0]?.id || "", type: "DEBIT", amount: 0 },
    ]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 2) return;
    setLines(lines.filter((_, i) => i !== index));
  };

  const updateLine = (
    index: number,
    field: "accountId" | "type" | "amount",
    val: any
  ) => {
    const updated = [...lines];
    updated[index] = { ...updated[index], [field]: val };
    setLines(updated);
  };

  const totalDebit = lines
    .filter((l) => l.type === "DEBIT")
    .reduce((sum, l) => sum + Number(l.amount || 0), 0);

  const totalCredit = lines
    .filter((l) => l.type === "CREDIT")
    .reduce((sum, l) => sum + Number(l.amount || 0), 0);

  const difference = Math.abs(totalDebit - totalCredit);
  const isBalanced = difference < 0.01 && totalDebit > 0;

  const projectOptions: SelectOption[] = [
    {
      value: "",
      label: "None (HQ Overhead)",
      subLabel: "Central Corporate Accounts",
      badge: "HQ",
      badgeColor: "slate",
    },
    ...projects.map((p) => ({
      value: p.id,
      label: `${p.code} - ${p.name}`,
      subLabel: p.name,
      badge: p.code,
      badgeColor: "blue" as const,
    })),
  ];

  const accountOptions: SelectOption[] = accounts.map((acc) => ({
    value: acc.id,
    label: `${acc.accountCode} - ${acc.accountName}`,
    subLabel: `${acc.type} • Bal: ${Number(acc.balance || 0).toLocaleString()} ETB`,
    badge: acc.type,
    badgeColor: (acc.type === "ASSET"
      ? "blue"
      : acc.type === "LIABILITY"
      ? "red"
      : acc.type === "EQUITY"
      ? "purple"
      : acc.type === "REVENUE"
      ? "emerald"
      : "amber") as any,
  }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isBalanced) {
      setError(
        `Voucher must be balanced! Total Debits (${totalDebit.toFixed(
          2
        )}) does not equal Total Credits (${totalCredit.toFixed(2)}).`
      );
      return;
    }

    startTransition(async () => {
      const res = await postBalancedJournal({
        reference,
        description,
        transactionDate,
        projectId: projectId || null,
        entries: lines,
      });

      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to post journal entry.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
      >
        <Plus className="-ml-0.5 mr-1.5 h-3.5 w-3.5" />
        Post Balanced JV
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Post Double-Entry Journal Voucher (JV)
                    </h3>
                    <Link
                      href={`/finance/ledger/reports/journal-voucher?ref=${encodeURIComponent(reference)}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900"
                    >
                      <Printer className="w-3 h-3" /> OF-003 🖨️
                    </Link>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Balanced multi-line debit and credit posting under Ethiopian AABE &amp; IFRS standards
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Voucher Reference *
                  </label>
                  <input
                    type="text"
                    required
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Transaction Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={transactionDate}
                    onChange={(e) => setTransactionDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Project Tag (Optional)
                  </label>
                  <SearchableSelect
                    options={projectOptions}
                    value={projectId}
                    onChange={(val) => setProjectId(val)}
                    placeholder="Select Project or HQ..."
                    buttonClassName="text-xs py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Journal Description / Narration *
                </label>
                <textarea
                  required
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Being payment of cement procurement voucher via CBE check #48921"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Multi-line Debit/Credit Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Double-Entry Voucher Lines
                  </span>
                  <button
                    type="button"
                    onClick={addLine}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Line
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {lines.map((line, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200 dark:border-slate-700 text-xs"
                    >
                      <div className="flex-1 min-w-[200px]">
                        <SearchableSelect
                          options={accountOptions}
                          value={line.accountId}
                          onChange={(val) => updateLine(idx, "accountId", val)}
                          placeholder="Select Account..."
                          buttonClassName="text-xs py-1.5"
                        />
                      </div>

                      <div className="w-28">
                        <select
                          value={line.type}
                          onChange={(e) =>
                            updateLine(
                              idx,
                              "type",
                              e.target.value as "DEBIT" | "CREDIT"
                            )
                          }
                          className={`w-full px-2 py-1.5 rounded-lg border text-xs font-bold ${
                            line.type === "DEBIT"
                              ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300"
                              : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          <option value="DEBIT">Dr (Debit)</option>
                          <option value="CREDIT">Cr (Credit)</option>
                        </select>
                      </div>

                      <div className="w-36">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={line.amount || ""}
                          onChange={(e) =>
                            updateLine(
                              idx,
                              "amount",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          placeholder="Amount"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold text-right text-xs"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        disabled={lines.length <= 2}
                        className="p-1 text-gray-400 hover:text-red-500 disabled:opacity-30 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Balance Summary Box */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 flex items-center justify-between text-xs font-mono">
                <div>
                  <span className="text-gray-500">Total Dr: </span>
                  <strong className="text-blue-600 dark:text-blue-400">
                    {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500">Total Cr: </span>
                  <strong className="text-amber-600 dark:text-amber-400">
                    {totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </strong>
                </div>
                <div className="flex items-center gap-1 font-bold">
                  {isBalanced ? (
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Balanced
                    </span>
                  ) : (
                    <span className="text-red-600 dark:text-red-400 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Diff: {difference.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || !isBalanced}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Posting..." : "Post Balanced Voucher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AccountClassFilter({
  activeType,
  onSelectType,
}: {
  activeType: string;
  onSelectType: (t: string) => void;
}) {
  const classes = [
    { id: "ALL", label: "All Accounts" },
    { id: "ASSET", label: "Assets (1xxx)" },
    { id: "LIABILITY", label: "Liabilities (2xxx)" },
    { id: "EQUITY", label: "Equity (3xxx)" },
    { id: "REVENUE", label: "Revenue (4xxx)" },
    { id: "EXPENSE", label: "Expenses (5xxx/6xxx)" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {classes.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onSelectType(c.id)}
          className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
            activeType === c.id
              ? "bg-blue-600 text-white shadow-2xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
