"use client";

import React, { useState } from "react";
import Link from "next/link";
import { postJournalEntry } from "./actions";
import {
  SearchableSelect,
  SelectOption,
} from "@/components/common/SearchableSelect";
import { Printer, Scale, Building, DollarSign } from "lucide-react";

interface AccountItem {
  id: string;
  accountCode: string;
  accountName: string;
  type: string;
  balance: number | any;
}

interface ProjectItem {
  id: string;
  name: string;
  code: string;
}

export function NewJournalEntryForm({
  accounts,
  projects,
  defaultRef,
  todayStr,
}: {
  accounts: AccountItem[];
  projects: ProjectItem[];
  defaultRef: string;
  todayStr: string;
}) {
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [selectedType, setSelectedType] = useState("DEBIT");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [reference, setReference] = useState(defaultRef);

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

  const typeOptions: SelectOption[] = [
    {
      value: "DEBIT",
      label: "DEBIT (Dr)",
      subLabel: "Increase Asset/Expense, Decrease Liability/Equity/Income",
      badge: "Dr",
      badgeColor: "blue",
    },
    {
      value: "CREDIT",
      label: "CREDIT (Cr)",
      subLabel: "Increase Liability/Equity/Income, Decrease Asset/Expense",
      badge: "Cr",
      badgeColor: "amber",
    },
  ];

  const projectOptions: SelectOption[] = [
    {
      value: "",
      label: "None (General Corporate Overhead)",
      subLabel: "Central Head Office (HQ)",
      badge: "HQ",
      badgeColor: "slate",
    },
    ...projects.map((p) => ({
      value: p.id,
      label: `${p.name} (${p.code})`,
      subLabel: p.name,
      badge: p.code,
      badgeColor: "blue" as const,
    })),
  ];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-md border border-gray-200 dark:border-slate-800 p-6 sm:p-8">
      {/* Hidden inputs to pass selected values to FormData */}
      <form action={postJournalEntry} className="space-y-6">
        <input type="hidden" name="accountId" value={selectedAccountId} />
        <input type="hidden" name="type" value={selectedType} />
        <input type="hidden" name="projectId" value={selectedProjectId} />

        {/* Account Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Target General Ledger Account *
          </label>
          <SearchableSelect
            options={accountOptions}
            value={selectedAccountId}
            onChange={(val) => setSelectedAccountId(val)}
            placeholder="Search account by code or title (e.g. 1000 Cash in Bank)..."
            required
            buttonClassName="py-2.5"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Entry Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Entry Type *
            </label>
            <SearchableSelect
              options={typeOptions}
              value={selectedType}
              onChange={(val) => setSelectedType(val)}
              placeholder="Select Debit (Dr) or Credit (Cr)..."
              buttonClassName="py-2.5 font-bold"
            />
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Transaction Amount (ETB) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              name="amount"
              required
              placeholder="e.g. 250000.00"
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 font-mono font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Reference */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Voucher / Reference No. *
              </label>
              <Link
                href={`/finance/ledger/reports/journal-voucher?ref=${encodeURIComponent(reference)}`}
                target="_blank"
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <Printer className="w-3 h-3" /> OF-003 Preview
              </Link>
            </div>
            <input
              type="text"
              name="reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 font-mono font-bold"
            />
          </div>

          {/* Transaction Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Transaction Date *
            </label>
            <input
              type="date"
              name="transactionDate"
              defaultValue={todayStr}
              required
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Project Tag */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Allocate to Project (Optional)
          </label>
          <SearchableSelect
            options={projectOptions}
            value={selectedProjectId}
            onChange={(val) => setSelectedProjectId(val)}
            placeholder="Select Project or Central Corporate Overhead..."
            buttonClassName="py-2.5"
          />
        </div>

        {/* Narration */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Journal Description / Narration *
          </label>
          <textarea
            name="description"
            required
            rows={3}
            placeholder="e.g. Being payment of advance mobilization to subcontractor for earthworks as per IPC #01"
            className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
          />
        </div>

        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
          <Link
            href="/finance/ledger"
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm transition-colors font-semibold"
          >
            Post Journal Entry
          </button>
        </div>
      </form>
    </div>
  );
}
