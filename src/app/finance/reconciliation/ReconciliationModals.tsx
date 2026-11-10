"use client";

import React, { useState, useTransition } from "react";
import {
  X,
  Plus,
  AlertTriangle,
  Building2,
  Landmark,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  FileText,
  DollarSign,
  Receipt,
  Layers,
  Scale,
  Award,
  Printer,
  CreditCard,
  Percent,
  TrendingUp,
  Wallet,
  ArrowRight,
  Clock,
  Trash2,
  ExternalLink,
  Eye,
  Edit3,
  Check,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
  createBankReconciliation,
  updateBankReconciliation,
  deleteBankReconciliation,
  addReconciliationItem,
  updateReconciliationItem,
  deleteReconciliationItem,
  approveBankReconciliation,
  toggleItemCleared,
} from "./actions";

export interface BankAccountOption {
  id: string;
  accountNumber: string;
  bankName: string;
  branchName: string;
  accountType: string;
  currency: string;
  glAccountCode: string;
  currentBookBalance: number;
  currentBankBalance: number;
  status: string;
  signatories: string | null;
  projectId: string | null;
  project?: {
    id: string;
    code: string;
    name: string;
  } | null;
}

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

// -------------------------------------------------------------
// 1. REGISTER NEW BANK ACCOUNT MODAL
// -------------------------------------------------------------
export function NewBankAccountModal({
  isOpen,
  onClose,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createBankAccount(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to create bank account.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-800">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Register Corporate Bank Account
              </h3>
              <p className="text-xs text-slate-500">
                Treasury cash book & liquidity positioning registry
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Bank Institution *
              </label>
              <select
                name="bankName"
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                <option value="Awash Bank">Awash Bank</option>
                <option value="Dashen Bank">Dashen Bank</option>
                <option value="Bank of Abyssinia (BOA)">Bank of Abyssinia (BOA)</option>
                <option value="Hibret Bank">Hibret Bank</option>
                <option value="Wegagen Bank">Wegagen Bank</option>
                <option value="Cooperative Bank of Oromia">Cooperative Bank of Oromia (Coop)</option>
                <option value="Zemen Bank">Zemen Bank</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Branch Name *
              </label>
              <input
                type="text"
                name="branchName"
                required
                placeholder="e.g. Finfine Main Branch"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Account Number *
              </label>
              <input
                type="text"
                name="accountNumber"
                required
                placeholder="e.g. 1000012345678"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Account Purpose / Type *
              </label>
              <select
                name="accountType"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="OPERATING">OPERATING (Main Site Cash Flow)</option>
                <option value="ESCROW">ESCROW (Project Dedicated Account)</option>
                <option value="RETENTION">RETENTION (Client/Subcontractor Escrow)</option>
                <option value="PAYROLL">PAYROLL (Staff & Labor Disbursal)</option>
                <option value="LC_MARGIN">LC_MARGIN (Letter of Credit Collateral)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                GL Account Code *
              </label>
              <input
                type="text"
                name="glAccountCode"
                required
                defaultValue="1000"
                placeholder="e.g. 1000, 1001"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Initial Book Bal (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="currentBookBalance"
                defaultValue="0.00"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Initial Bank Bal (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="currentBankBalance"
                defaultValue="0.00"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Authorized Signatories
            </label>
            <input
              type="text"
              name="signatories"
              placeholder="e.g. Ato Solomon Tadesse (CEO) & W/ro Rahel Getachew (CFO)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Dedicated Project (Optional)
            </label>
            <select
              name="projectId"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="NONE">— Head Office Treasury / Central General Account —</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Registering..." : "Register Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. CREATE NEW BANK RECONCILIATION STATEMENT (MODEL BR-01)
// -------------------------------------------------------------
export function NewReconciliationModal({
  isOpen,
  onClose,
  accounts,
}: {
  isOpen: boolean;
  onClose: () => void;
  accounts: BankAccountOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts[0]?.id || ""
  );
  const [statementEndBal, setStatementEndBal] = useState<number>(0);
  const [bookEndBal, setBookEndBal] = useState<number>(0);
  const [depositsTransit, setDepositsTransit] = useState<number>(0);
  const [outstandingChecks, setOutstandingChecks] = useState<number>(0);
  const [directCredits, setDirectCredits] = useState<number>(0);
  const [directDebits, setDirectDebits] = useState<number>(0);

  // Sync selected account default balances
  const handleAccountChange = (accId: string) => {
    setSelectedAccountId(accId);
    const acc = accounts.find((a) => a.id === accId);
    if (acc) {
      setStatementEndBal(acc.currentBankBalance || 0);
      setBookEndBal(acc.currentBookBalance || 0);
    }
  };

  const adjustedBank = statementEndBal + depositsTransit - outstandingChecks;
  const adjustedBook = bookEndBal + directCredits - directDebits;
  const discrepancy = Math.round((adjustedBank - adjustedBook) * 100) / 100;
  const isBalanced = Math.abs(discrepancy) < 0.01;

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createBankReconciliation(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to create reconciliation statement.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 border border-emerald-200 dark:border-emerald-800">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                New Bank Reconciliation Statement (Model BR-01)
              </h3>
              <p className="text-xs text-slate-500">
                Official Treasury Form OF/AGA/FIN/015 • የባንክ ማስታረቂያ ሰነድ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Bank Account Selection */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Bank Account to Reconcile *
            </label>
            <select
              name="bankAccountId"
              required
              value={selectedAccountId}
              onChange={(e) => handleAccountChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.bankName} — A/C: {a.accountNumber} ({a.branchName}) [GL: {a.glAccountCode}]
                </option>
              ))}
            </select>
          </div>

          {/* Period Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Period Start Date *
              </label>
              <input
                type="date"
                name="periodStart"
                required
                defaultValue="2026-09-01"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Period End Date *
              </label>
              <input
                type="date"
                name="periodEnd"
                required
                defaultValue="2026-09-30"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Period Name (Ethiopian) *
              </label>
              <input
                type="text"
                name="periodNameEth"
                required
                defaultValue="መስከረም 2017 / Meskerem 2017"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Financial Breakdown Inputs */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Financial Balances & Reconciling Adjustments</span>
              <span className="text-[11px] font-normal text-slate-500">All amounts in ETB</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Bank Statement Side */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="font-bold text-blue-700 dark:text-blue-400 block pb-1 border-b border-slate-100 dark:border-slate-800">
                  Bank Statement Side
                </span>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-0.5">
                    Ending Balance per Bank Statement *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="statementEndingBalance"
                    required
                    value={statementEndBal}
                    onChange={(e) => setStatementEndBal(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-0.5 text-emerald-600">
                    (+) Deposits in Transit (Uncredited CRVs)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="depositsInTransit"
                    value={depositsTransit}
                    onChange={(e) => setDepositsTransit(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-0.5 text-red-600">
                    (-) Outstanding Checks & CPOs Uncashed
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="outstandingChecks"
                    value={outstandingChecks}
                    onChange={(e) => setOutstandingChecks(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-slate-900 dark:text-white">
                  <span>Adjusted Bank Balance:</span>
                  <span className="font-mono text-blue-600">
                    ETB {adjustedBank.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* General Ledger Book Side */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="font-bold text-purple-700 dark:text-purple-400 block pb-1 border-b border-slate-100 dark:border-slate-800">
                  Company Cash Book (GL) Side
                </span>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-0.5">
                    Ending Balance per General Ledger *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="bookEndingBalance"
                    required
                    value={bookEndBal}
                    onChange={(e) => setBookEndBal(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-0.5 text-emerald-600">
                    (+) Direct Bank Credits (Interest/Wire)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="bankDirectCredits"
                    value={directCredits}
                    onChange={(e) => setDirectCredits(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-0.5 text-red-600">
                    (-) Direct Bank Debits (Fees/Swift)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="bankDirectDebits"
                    value={directDebits}
                    onChange={(e) => setDirectDebits(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-slate-900 dark:text-white">
                  <span>Adjusted Book Balance:</span>
                  <span className="font-mono text-purple-600">
                    ETB {adjustedBook.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Reconciliation Variance Banner */}
            <div
              className={`p-3 rounded-lg border flex items-center justify-between ${
                isBalanced
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                  : "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200"
              }`}
            >
              <div className="flex items-center gap-2">
                {isBalanced ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                )}
                <span className="font-bold">
                  {isBalanced
                    ? "RECONCILIATION BALANCED (Zero Discrepancy)"
                    : `VARIANCE DETECTED: ETB ${Math.abs(discrepancy).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}`}
                </span>
              </div>
              <span className="font-mono text-xs font-extrabold">
                Variance: ETB {discrepancy.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Audit Notes & Discrepancy Findings
            </label>
            <textarea
              name="notes"
              rows={2}
              placeholder="e.g. Unpresented supplier checks verified against physical check stubs and vendor accounts."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Prepared By (Treasury Accountant)
              </label>
              <input
                type="text"
                name="preparedBy"
                defaultValue="Senait Kassa (Senior Treasury Accountant)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Fiscal Year Framework
              </label>
              <input
                type="text"
                name="fiscalYear"
                defaultValue="2017 E.C. / 2026 G.C."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Generating..." : "Generate Statement (BR-01)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. ADD RECONCILIATION LINE ITEM MODAL
// -------------------------------------------------------------
export function AddReconciliationItemModal({
  isOpen,
  onClose,
  reconciliationId,
  reconciliationNo,
}: {
  isOpen: boolean;
  onClose: () => void;
  reconciliationId: string;
  reconciliationNo: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("reconciliationId", reconciliationId);

    startTransition(async () => {
      const res = await addReconciliationItem(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to add reconciliation item.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-800">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Add Reconciliation Line Item
              </h3>
              <p className="text-xs text-slate-500">
                To Statement: <span className="font-mono font-bold">{reconciliationNo}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Adjustment / Item Category *
            </label>
            <select
              name="itemType"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="OUTSTANDING_CHECK">OUTSTANDING CHECK / CPO (Issued by Company, unpresented)</option>
              <option value="DEPOSIT_IN_TRANSIT">DEPOSIT IN TRANSIT (CRV received, not yet in bank statement)</option>
              <option value="BANK_CHARGE">BANK CHARGE / SERVICE FEE (Bank debited, not in GL)</option>
              <option value="DIRECT_CREDIT">DIRECT BANK CREDIT / WIRE (Client wire/interest not in GL)</option>
              <option value="BOOK_ERROR">BOOK OR LEDGER RECORDING ADJUSTMENT</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Item Date *
              </label>
              <input
                type="date"
                name="itemDate"
                required
                defaultValue={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Item Date (Ethiopian)
              </label>
              <input
                type="text"
                name="itemDateEth"
                placeholder="e.g. 21/01/2017 ዓ.ም"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Document Reference *
              </label>
              <input
                type="text"
                name="reference"
                required
                placeholder="e.g. CHQ-889012, CPO-44120, CRV-0012"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Payee or Payer *
              </label>
              <input
                type="text"
                name="payeeOrPayer"
                required
                placeholder="e.g. Dangote Cement, ERA Wire, CBE Fee"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Amount (ETB) *
            </label>
            <input
              type="number"
              step="0.01"
              name="amount"
              required
              min="0.01"
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Transaction Notes
            </label>
            <input
              type="text"
              name="notes"
              placeholder="e.g. Payment Voucher PV-01 issued on 22/09/2026 for reinforcement steel."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Adding..." : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. OFFICIAL BANK RECONCILIATION STATEMENT (FORM MODEL BR-01) PRINT MODAL
// -------------------------------------------------------------
export function OfficialReconciliationPrintModal({
  isOpen,
  onClose,
  rec,
}: {
  isOpen: boolean;
  onClose: () => void;
  rec: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !rec) return null;

  const handlePrint = () => {
    window.print();
  };

  const isBalanced = Math.abs(Number(rec.discrepancy || 0)) < 0.01;

  const outstandingChecks = rec.items?.filter(
    (i: any) => i.itemType === "OUTSTANDING_CHECK"
  ) || [];

  const depositsInTransit = rec.items?.filter(
    (i: any) => i.itemType === "DEPOSIT_IN_TRANSIT"
  ) || [];

  const bankCharges = rec.items?.filter(
    (i: any) => i.itemType === "BANK_CHARGE"
  ) || [];

  const directCredits = rec.items?.filter(
    (i: any) => i.itemType === "DIRECT_CREDIT"
  ) || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 max-h-[92vh] overflow-y-auto">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded font-mono text-xs font-bold">
              {rec.formCode} • {rec.reconciliationNo}
            </span>
            <span className="text-xs text-slate-500">Official Bank Reconciliation Sheet</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Model BR-01</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Container */}
        <div className="print-area bg-white text-slate-950 p-6 sm:p-8 mt-2 space-y-6">
          {/* Header with Dynamic Company Logo */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-4">
              <CompanyLogo size={64} className="rounded object-contain" />
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase">
                  {settings.companyNameEn}
                </h1>
                <p className="text-xs font-bold text-slate-700 font-serif">
                  {settings.companyNameAm} • {settings.grade}
                </p>
                <p className="text-[11px] text-slate-500">
                  {settings.address} • Tel: {settings.phone} • TIN: {settings.tinNumber}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block border border-slate-900 px-3 py-1 font-mono text-xs font-black uppercase tracking-wider bg-slate-50">
                {rec.formCode}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">Doc Ref: {rec.docRef}</div>
              <div className="text-[11px] text-slate-600">Issue: {rec.issueNo}</div>
            </div>
          </div>

          {/* Bilingual Title Header */}
          <div className="text-center py-2 border-b border-slate-300">
            <h2 className="text-lg font-black tracking-wide uppercase text-slate-900">
              BANK RECONCILIATION STATEMENT
            </h2>
            <h3 className="text-sm font-bold text-slate-700">
              የባንክ ሂሳብ ማስታረቂያ ሰነድ
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              Period / የጊዜ ሰሌዳ: <span className="font-bold text-slate-900">{rec.periodNameEth}</span> ({formatDeterministicDate(rec.periodStart)} – {formatDeterministicDate(rec.periodEnd)}) • Fiscal Year: {rec.fiscalYear}
            </p>
          </div>

          {/* Bank Account Credentials Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 border border-slate-300 p-3 rounded">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Bank Name</span>
              <span className="font-bold text-slate-900">{rec.bankAccount?.bankName}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Branch & City</span>
              <span className="font-semibold text-slate-800">{rec.bankAccount?.branchName}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Account Number</span>
              <span className="font-mono font-bold text-slate-900">{rec.bankAccount?.accountNumber}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">GL Cash Code / Currency</span>
              <span className="font-mono font-semibold text-slate-800">
                {rec.bankAccount?.glAccountCode} ({rec.bankAccount?.currency || "ETB"})
              </span>
            </div>
          </div>

          {/* Side-by-Side Reconciliation Statement Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Bank Statement Section */}
            <div className="border border-slate-300 rounded overflow-hidden">
              <div className="bg-slate-100 p-2 font-bold text-slate-900 border-b border-slate-300 uppercase flex justify-between">
                <span>Part A: Balance as per Bank Statement</span>
                <span>(ETB)</span>
              </div>
              <div className="p-3 space-y-2">
                <div className="flex justify-between items-center py-1 border-b border-dashed border-slate-200">
                  <span className="font-semibold text-slate-800">Ending Balance per Bank Statement:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {Number(rec.statementEndingBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="py-1">
                  <div className="flex justify-between font-semibold text-emerald-800">
                    <span>Add: Deposits in Transit (Uncredited):</span>
                    <span className="font-mono">
                      +{Number(rec.depositsInTransit).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 italic block pl-2">
                    {depositsInTransit.length} remittance items received & in clearing switch
                  </span>
                </div>

                <div className="py-1">
                  <div className="flex justify-between font-semibold text-red-800">
                    <span>Deduct: Outstanding Checks & CPOs:</span>
                    <span className="font-mono">
                      -{Number(rec.outstandingChecks).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 italic block pl-2">
                    {outstandingChecks.length} supplier checks issued not yet cashed
                  </span>
                </div>

                <div className="pt-3 mt-2 border-t-2 border-slate-900 flex justify-between items-center font-extrabold text-sm bg-slate-50 p-2 rounded">
                  <span className="uppercase text-slate-950">Adjusted Bank Balance:</span>
                  <span className="font-mono text-blue-900">
                    ETB {Number(rec.adjustedBankBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* General Ledger Cash Book Section */}
            <div className="border border-slate-300 rounded overflow-hidden">
              <div className="bg-slate-100 p-2 font-bold text-slate-900 border-b border-slate-300 uppercase flex justify-between">
                <span>Part B: Balance as per Cash Book (GL)</span>
                <span>(ETB)</span>
              </div>
              <div className="p-3 space-y-2">
                <div className="flex justify-between items-center py-1 border-b border-dashed border-slate-200">
                  <span className="font-semibold text-slate-800">Ending Balance per Cash Ledger:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {Number(rec.bookEndingBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="py-1">
                  <div className="flex justify-between font-semibold text-emerald-800">
                    <span>Add: Direct Bank Credits (Unbooked):</span>
                    <span className="font-mono">
                      +{Number(rec.bankDirectCredits).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 italic block pl-2">
                    Interest credited and wire deposits on statement
                  </span>
                </div>

                <div className="py-1">
                  <div className="flex justify-between font-semibold text-red-800">
                    <span>Deduct: Direct Bank Charges & Debits:</span>
                    <span className="font-mono">
                      -{Number(rec.bankDirectDebits).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 italic block pl-2">
                    Ledger fees, excise tax, and loan amortization
                  </span>
                </div>

                <div className="pt-3 mt-2 border-t-2 border-slate-900 flex justify-between items-center font-extrabold text-sm bg-slate-50 p-2 rounded">
                  <span className="uppercase text-slate-950">Adjusted Book Balance:</span>
                  <span className="font-mono text-purple-900">
                    ETB {Number(rec.adjustedBookBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Variance / Discrepancy Status Stamp */}
          <div
            className={`p-3 rounded border text-xs flex items-center justify-between font-bold ${
              isBalanced
                ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                : "bg-red-50 border-red-400 text-red-950"
            }`}
          >
            <div>
              <span className="uppercase tracking-wide font-black block">
                {isBalanced
                  ? "✓ RECONCILIATION RESULT: FULLY BALANCED & AUDITED (ZERO DISCREPANCY)"
                  : "⚠ RECONCILIATION RESULT: UNRESOLVED VARIANCE DETECTED"}
              </span>
              <span className="font-normal text-[11px] text-slate-600">
                Statutory requirement under Ethiopian Financial Reporting Proclamation 847/2014 & Commercial Code Art. 68.
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Variance (ልዩነት)</span>
              <span className="font-mono text-sm font-black">
                ETB {Number(rec.discrepancy).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Detailed Schedule of Outstanding Checks */}
          {outstandingChecks.length > 0 && (
            <div className="border border-slate-300 rounded overflow-hidden text-xs">
              <div className="bg-slate-100 p-2 font-bold text-slate-900 border-b border-slate-300 uppercase">
                Schedule 1: Outstanding Checks & CPOs (ያልተከፈሉ ቼኮች)
              </div>
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-1.5 font-bold">Check / Ref No</th>
                    <th className="px-3 py-1.5 font-bold">Date Issued</th>
                    <th className="px-3 py-1.5 font-bold">Payee / Beneficiary</th>
                    <th className="px-3 py-1.5 font-bold text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {outstandingChecks.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-3 py-1 font-mono font-bold text-slate-900">{item.reference}</td>
                      <td className="px-3 py-1 text-slate-600">{formatDeterministicDate(item.itemDate)}</td>
                      <td className="px-3 py-1 text-slate-800">{item.payeeOrPayer}</td>
                      <td className="px-3 py-1 text-right font-mono font-semibold text-slate-900">
                        {Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold border-t border-slate-300">
                    <td colSpan={3} className="px-3 py-1.5 text-right uppercase">
                      Total Outstanding Checks:
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-red-800">
                      ETB {Number(rec.outstandingChecks).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Detailed Schedule of Deposits in Transit */}
          {depositsInTransit.length > 0 && (
            <div className="border border-slate-300 rounded overflow-hidden text-xs">
              <div className="bg-slate-100 p-2 font-bold text-slate-900 border-b border-slate-300 uppercase">
                Schedule 2: Deposits in Transit (በመተላለፍ ላይ ያሉ ተቀማጮች)
              </div>
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-1.5 font-bold">CRV / Receipt No</th>
                    <th className="px-3 py-1.5 font-bold">Date Received</th>
                    <th className="px-3 py-1.5 font-bold">Payer / Remitter</th>
                    <th className="px-3 py-1.5 font-bold text-right">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {depositsInTransit.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-3 py-1 font-mono font-bold text-slate-900">{item.reference}</td>
                      <td className="px-3 py-1 text-slate-600">{formatDeterministicDate(item.itemDate)}</td>
                      <td className="px-3 py-1 text-slate-800">{item.payeeOrPayer}</td>
                      <td className="px-3 py-1 text-right font-mono font-semibold text-slate-900">
                        {Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold border-t border-slate-300">
                    <td colSpan={3} className="px-3 py-1.5 text-right uppercase">
                      Total Deposits in Transit:
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-emerald-800">
                      ETB {Number(rec.depositsInTransit).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Internal Audit Sign-off Matrix */}
          <div className="pt-4 border-t-2 border-slate-900">
            <h4 className="text-[11px] font-bold text-slate-900 uppercase mb-3 text-center tracking-wider">
              OFFICIAL STATUTORY THREE-TIER SIGN-OFF & AUDIT VERIFICATION
            </h4>

            <div className="grid grid-cols-3 gap-4 text-xs">
              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[10px] font-bold uppercase text-slate-500">Prepared By (አዘጋጅ)</div>
                <div className="font-bold text-slate-900 mt-1">{rec.preparedBy}</div>
                <div className="text-[10px] text-slate-600">Senior Treasury Accountant</div>
                <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] text-slate-400">
                  Signature & Date
                </div>
              </div>

              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[10px] font-bold uppercase text-slate-500">Verified By (ተቆጣጣሪ)</div>
                <div className="font-bold text-slate-900 mt-1">
                  {rec.verifiedBy || "Internal Audit Inspector"}
                </div>
                <div className="text-[10px] text-slate-600">Internal Audit & Inspection</div>
                <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] text-slate-400">
                  Signature & Date
                </div>
              </div>

              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[10px] font-bold uppercase text-slate-500">Approved By (አጽዳቂ)</div>
                <div className="font-bold text-slate-900 mt-1">
                  {rec.approvedBy || "Finance & Commercial Director"}
                </div>
                <div className="text-[10px] text-slate-600">Finance & Commercial Division</div>
                <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] text-slate-400">
                  Signature & Date
                </div>
              </div>
            </div>
          </div>

          {/* Statutory Verification & Platform Notice */}
          <div className="pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. DELETE RECONCILIATION CONFIRMATION MODAL
// -------------------------------------------------------------
export function DeleteReconciliationModal({
  isOpen,
  onClose,
  reconciliationId,
  reconciliationNo,
}: {
  isOpen: boolean;
  onClose: () => void;
  reconciliationId: string;
  reconciliationNo: string;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteBankReconciliation(reconciliationId);
      if (res.success) {
        onClose();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs">
        <div className="flex items-center gap-3 mb-3 text-red-600">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl border border-red-200 dark:border-red-900">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Delete Reconciliation Statement
            </h3>
            <p className="text-xs text-slate-500">Permanent record removal</p>
          </div>
        </div>

        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Are you sure you want to permanently delete statement{" "}
          <span className="font-mono font-bold text-slate-900 dark:text-white">
            {reconciliationNo}
          </span>
          ? This will delete all associated line items.
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 6. VIEW BANK ACCOUNT DOSSIER MODAL
// -------------------------------------------------------------
export function ViewBankAccountModal({
  isOpen,
  onClose,
  bankAccount,
  onEdit,
  onDelete,
}: {
  isOpen: boolean;
  onClose: () => void;
  bankAccount: any | null;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  if (!isOpen || !bankAccount) return null;

  const bookBal = Number(bankAccount.currentBookBalance || 0);
  const bankBal = Number(bankAccount.currentBankBalance || 0);
  const diff = bankBal - bookBal;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 text-xs">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-900">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {bankAccount.bankName}
                </h3>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded font-mono text-[10px] font-bold">
                  {bankAccount.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono">
                {bankAccount.accountNumber} • Branch: {bankAccount.branchName}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Financial Metrics */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Bank Statement</span>
            <strong className="text-sm font-black text-blue-600 dark:text-blue-400 font-mono">
              ETB {bankBal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </strong>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">GL Book Balance</span>
            <strong className="text-sm font-black text-purple-600 dark:text-purple-400 font-mono">
              ETB {bookBal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </strong>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Variance / Float</span>
            <strong className={`text-sm font-black font-mono ${Math.abs(diff) < 0.01 ? "text-emerald-600" : "text-amber-600"}`}>
              ETB {diff.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </strong>
          </div>
        </div>

        {/* Details Dossier */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-slate-400 text-[10px] uppercase block">Account Classification:</span>
              <strong className="text-slate-900 dark:text-white font-medium">{bankAccount.accountType}</strong>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase block">Currency:</span>
              <strong className="text-slate-900 dark:text-white font-mono">{bankAccount.currency || "ETB"}</strong>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase block">GL Chart Code:</span>
              <strong className="text-slate-900 dark:text-white font-mono">{bankAccount.glAccountCode}</strong>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase block">Dedicated Project:</span>
              <strong className="text-slate-900 dark:text-white">
                {bankAccount.project ? `[${bankAccount.project.code}] ${bankAccount.project.name}` : "Corporate Operating Treasury"}
              </strong>
            </div>
          </div>

          {bankAccount.signatories && (
            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
              <span className="text-slate-400 text-[10px] uppercase block">Authorized Bank Signatories:</span>
              <p className="text-slate-800 dark:text-slate-200 font-medium mt-0.5">{bankAccount.signatories}</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
          <div>
            {onDelete && (
              <button
                onClick={() => {
                  onClose();
                  onDelete();
                }}
                className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Account
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Close
            </button>
            {onEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEdit();
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Account
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 7. EDIT BANK ACCOUNT MODAL
// -------------------------------------------------------------
export function EditBankAccountModal({
  isOpen,
  onClose,
  bankAccount,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  bankAccount: any | null;
  projects: ProjectOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !bankAccount) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateBankAccount(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || res.message || "Failed to update bank account.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-100 dark:bg-blue-950 text-blue-600 rounded-lg">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Bank Account Record
              </h3>
              <p className="text-xs text-slate-500 font-mono">{bankAccount.accountNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input type="hidden" name="id" value={bankAccount.id} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Account Number *
              </label>
              <input
                type="text"
                name="accountNumber"
                defaultValue={bankAccount.accountNumber}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Bank Name *
              </label>
              <input
                type="text"
                name="bankName"
                defaultValue={bankAccount.bankName}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Branch Name *
              </label>
              <input
                type="text"
                name="branchName"
                defaultValue={bankAccount.branchName}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Account Type *
              </label>
              <select
                name="accountType"
                defaultValue={bankAccount.accountType || "OPERATING"}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="OPERATING">OPERATING (Main Cash Flow)</option>
                <option value="ESCROW">ESCROW (Project Collateral)</option>
                <option value="RETENTION">RETENTION (Statutory 5% Hold)</option>
                <option value="PAYROLL">PAYROLL (Staff Salaries)</option>
                <option value="LC_MARGIN">LC MARGIN (Documentary Credit)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                GL Account Code *
              </label>
              <input
                type="text"
                name="glAccountCode"
                defaultValue={bankAccount.glAccountCode || "1000"}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Account Status *
              </label>
              <select
                name="status"
                defaultValue={bankAccount.status || "ACTIVE"}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-bold"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="DORMANT">DORMANT</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Current Book Balance (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="currentBookBalance"
                defaultValue={Number(bankAccount.currentBookBalance || 0)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Current Bank Balance (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="currentBankBalance"
                defaultValue={Number(bankAccount.currentBankBalance || 0)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Assigned Project (Optional)
            </label>
            <select
              name="projectId"
              defaultValue={bankAccount.projectId || "NONE"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            >
              <option value="NONE">None (Corporate General Treasury)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Authorized Signatories
            </label>
            <textarea
              name="signatories"
              rows={2}
              defaultValue={bankAccount.signatories || ""}
              placeholder="e.g. Managing Director & Senior Treasury Head"
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 8. DELETE BANK ACCOUNT CONFIRMATION MODAL
// -------------------------------------------------------------
export function DeleteBankAccountModal({
  isOpen,
  onClose,
  bankAccount,
}: {
  isOpen: boolean;
  onClose: () => void;
  bankAccount: any | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !bankAccount) return null;

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteBankAccount(bankAccount.id);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || res.message || "Failed to delete bank account.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl border border-red-200 dark:border-red-900">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Delete Bank Account
            </h3>
            <p className="text-xs text-slate-500 font-mono">{bankAccount.accountNumber}</p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Institution:</span>
            <strong className="text-slate-900 dark:text-white">{bankAccount.bankName}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Branch:</span>
            <span className="text-slate-700 dark:text-slate-300">{bankAccount.branchName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Book Balance:</span>
            <strong className="text-slate-900 dark:text-white font-mono">
              ETB {Number(bankAccount.currentBookBalance || 0).toLocaleString()}
            </strong>
          </div>
        </div>

        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete this bank account? If this account has any associated monthly reconciliation statements, the deletion will be blocked by enterprise financial audit rules.
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={onClose}
            disabled={isPending}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 9. EDIT RECONCILIATION STATEMENT MODAL
// -------------------------------------------------------------
export function EditReconciliationModal({
  isOpen,
  onClose,
  reconciliation,
}: {
  isOpen: boolean;
  onClose: () => void;
  reconciliation: any | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !reconciliation) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateBankReconciliation(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || res.message || "Failed to update reconciliation.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-100 dark:bg-blue-950 text-blue-600 rounded-lg">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Bank Reconciliation Statement
              </h3>
              <p className="text-xs text-slate-500 font-mono">{reconciliation.reconciliationNo}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input type="hidden" name="id" value={reconciliation.id} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Period Name (Eth / Greg) *
              </label>
              <input
                type="text"
                name="periodNameEth"
                defaultValue={reconciliation.periodNameEth}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Fiscal Year *
              </label>
              <input
                type="text"
                name="fiscalYear"
                defaultValue={reconciliation.fiscalYear || "2017 E.C. / 2026 G.C."}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Statement Ending Balance (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="statementEndingBalance"
                defaultValue={Number(reconciliation.statementEndingBalance)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                GL Cash Book Balance (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="bookEndingBalance"
                defaultValue={Number(reconciliation.bookEndingBalance)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Prepared By
              </label>
              <input
                type="text"
                name="preparedBy"
                defaultValue={reconciliation.preparedBy}
                className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Verified By
              </label>
              <input
                type="text"
                name="verifiedBy"
                defaultValue={reconciliation.verifiedBy || "Internal Audit Inspector"}
                className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Approved By
              </label>
              <input
                type="text"
                name="approvedBy"
                defaultValue={reconciliation.approvedBy || "Finance & Commercial Director"}
                className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Audit Notes & Remarks
            </label>
            <textarea
              name="notes"
              rows={2}
              defaultValue={reconciliation.notes || ""}
              placeholder="Explanatory notes regarding timing differences..."
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 10. EDIT RECONCILIATION ITEM MODAL
// -------------------------------------------------------------
export function EditReconciliationItemModal({
  isOpen,
  onClose,
  item,
}: {
  isOpen: boolean;
  onClose: () => void;
  item: any | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !item) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateReconciliationItem(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || res.message || "Failed to update item.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-100 dark:bg-blue-950 text-blue-600 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Reconciliation Item
              </h3>
              <p className="text-xs text-slate-500 font-mono">{item.reference}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input type="hidden" name="id" value={item.id} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Item Classification *
              </label>
              <select
                name="itemType"
                defaultValue={item.itemType}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-medium"
              >
                <option value="OUTSTANDING_CHECK">(-) Outstanding Check / CPO</option>
                <option value="DEPOSIT_IN_TRANSIT">(+) Deposit in Transit (CRV)</option>
                <option value="DIRECT_CREDIT">(+) Bank Direct Credit / Interest</option>
                <option value="BANK_CHARGE">(-) Bank Charge / Fee / Excise</option>
                <option value="BOOK_ERROR">Book Correction Entry</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Status *
              </label>
              <select
                name="status"
                defaultValue={item.status || "OUTSTANDING"}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-bold"
              >
                <option value="OUTSTANDING">OUTSTANDING</option>
                <option value="CLEARED">CLEARED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Instrument Reference *
              </label>
              <input
                type="text"
                name="reference"
                defaultValue={item.reference}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Amount (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="amount"
                defaultValue={Number(item.amount)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Payee / Depositor Commercial Name *
            </label>
            <input
              type="text"
              name="payeeOrPayer"
              defaultValue={item.payeeOrPayer}
              required
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Remarks
            </label>
            <input
              type="text"
              name="notes"
              defaultValue={item.notes || ""}
              placeholder="e.g. PV-00234 check dated 15/01/2026"
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 11. DELETE RECONCILIATION ITEM MODAL
// -------------------------------------------------------------
export function DeleteReconciliationItemModal({
  isOpen,
  onClose,
  item,
}: {
  isOpen: boolean;
  onClose: () => void;
  item: any | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !item) return null;

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteReconciliationItem(item.id);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || res.message || "Failed to delete item.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl border border-red-200 dark:border-red-900">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Delete Reconciliation Item
            </h3>
            <p className="text-xs text-slate-500 font-mono">{item.reference}</p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Payee/Depositor:</span>
            <strong className="text-slate-900 dark:text-white font-sans">{item.payeeOrPayer}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Item Type:</span>
            <span className="text-slate-700 dark:text-slate-300">{item.itemType}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Amount:</span>
            <strong className="text-red-600 dark:text-red-400">
              ETB {Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </strong>
          </div>
        </div>

        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete this reconciliation line item? The parent reconciliation adjusted balance and discrepancy will be recalculated automatically.
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={onClose}
            disabled={isPending}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

