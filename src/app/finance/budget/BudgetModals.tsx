"use client";

import React, { useState, useEffect } from "react";
import {
  createBudgetAllocation,
  updateBudgetAllocation,
  deleteBudgetAllocation,
  recordBudgetExpenditure,
  reviseBudgetAllocation,
  transferBudgetFunds,
} from "./actions";
import {
  Plus,
  DollarSign,
  ArrowRightLeft,
  TrendingUp,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  PieChart,
  Edit3,
  Building,
  Briefcase,
  Layers,
  Eye,
  Trash2,
  X,
} from "lucide-react";

export function NewBudgetAllocationModal({
  projects,
}: {
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [budgetType, setBudgetType] = useState("PROJECT");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createBudgetAllocation(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to create budget allocation");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm font-semibold text-sm transition"
      >
        <Plus className="w-4 h-4" />
        New Budget Allocation
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <PieChart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">New Budget Allocation</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Define expenditure limits for projects or corporate departments
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Fiscal Year *
                  </label>
                  <input
                    type="text"
                    name="fiscalYear"
                    required
                    defaultValue="2026/27"
                    placeholder="e.g. 2026/27"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Allocation Scope *
                  </label>
                  <select
                    name="budgetType"
                    value={budgetType}
                    onChange={(e) => setBudgetType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="PROJECT">Civil Engineering Project</option>
                    <option value="DEPARTMENT">Corporate Department</option>
                  </select>
                </div>
              </div>

              {budgetType === "PROJECT" ? (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Select Project *
                  </label>
                  <select
                    name="projectId"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.code}] {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Department Name *
                  </label>
                  <input
                    type="text"
                    name="department"
                    required
                    list="departments-list"
                    placeholder="e.g. Civil Engineering & Operations"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <datalist id="departments-list">
                    <option value="Civil Engineering & Project Operations" />
                    <option value="Heavy Equipment & Fleet Maintenance" />
                    <option value="Procurement & Warehouse Stores" />
                    <option value="HR & Corporate Administration" />
                    <option value="Finance & Accounts Payable" />
                    <option value="ICT & Enterprise Systems" />
                  </datalist>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Total Ceiling (ETB) *
                  </label>
                  <input
                    type="number"
                    name="totalAmount"
                    required
                    step="0.01"
                    min="1000"
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Committed Allocation (ETB)
                  </label>
                  <input
                    type="number"
                    name="allocatedAmount"
                    step="0.01"
                    min="0"
                    placeholder="Defaults to Total Ceiling"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Approval Status
                </label>
                <select
                  name="status"
                  defaultValue="APPROVED"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="APPROVED">APPROVED (Active & Enforceable)</option>
                  <option value="DRAFT">DRAFT (Pending Board Review)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Allocating..." : "Create Allocation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function RecordExpenseModal({
  budget,
}: {
  budget: {
    id: string;
    budgetCode: string;
    fiscalYear: string;
    totalAmount: any;
    allocatedAmount: any;
    utilizedAmount: any;
    targetName: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = Number(budget.totalAmount);
  const utilized = Number(budget.utilizedAmount);
  const remaining = total - utilized;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await recordBudgetExpenditure(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to record expenditure");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg text-xs font-semibold transition flex items-center gap-1.5"
      >
        <DollarSign className="w-3.5 h-3.5" />
        Log Expense
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div>
                <h3 className="text-lg font-bold">Record Budget Expenditure</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {budget.budgetCode} • {budget.targetName}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Current Utilization Summary */}
            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 mb-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">Approved Ceiling:</span>
                <span className="font-bold">{total.toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Already Utilized:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {utilized.toLocaleString()} ETB ({total > 0 ? ((utilized / total) * 100).toFixed(1) : 0}%)
                </span>
              </div>
              <div className="flex justify-between border-t border-gray-200 dark:border-slate-700 pt-1.5 font-bold">
                <span>Remaining Headroom:</span>
                <span className={remaining < 0 ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}>
                  {remaining.toLocaleString()} ETB
                </span>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="hidden" name="budgetId" value={budget.id} />

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Disbursed Expense Amount (ETB) *
                </label>
                <input
                  type="number"
                  name="amount"
                  required
                  step="0.01"
                  min="1"
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Expense Narrative / Reference Voucher *
                </label>
                <input
                  type="text"
                  name="description"
                  required
                  placeholder="e.g. Bulk Cement Batch Supply (PO-018) / Subcontractor SIV"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Recording..." : "Record Expenditure"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ReviseBudgetModal({
  budget,
}: {
  budget: {
    id: string;
    budgetCode: string;
    totalAmount: any;
    allocatedAmount: any;
    targetName: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await reviseBudgetAllocation(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to revise budget");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold transition flex items-center gap-1.5"
      >
        <TrendingUp className="w-3.5 h-3.5 text-orange-500" />
        Revise Ceiling
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div>
                <h3 className="text-lg font-bold">Revise Budget Envelope</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {budget.budgetCode} • {budget.targetName}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="hidden" name="budgetId" value={budget.id} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    New Total Ceiling (ETB) *
                  </label>
                  <input
                    type="number"
                    name="totalAmount"
                    required
                    step="0.01"
                    defaultValue={Number(budget.totalAmount)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    New Allocation (ETB)
                  </label>
                  <input
                    type="number"
                    name="allocatedAmount"
                    step="0.01"
                    defaultValue={Number(budget.allocatedAmount)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Justification / Variation Order Reference *
                </label>
                <textarea
                  name="reason"
                  required
                  rows={3}
                  placeholder="e.g. Scope extension for asphalt overpass approved by Client (Variation Order VO-003)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Revising..." : "Apply Revision"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function TransferFundsModal({
  allBudgets,
}: {
  allBudgets: Array<{
    id: string;
    budgetCode: string;
    targetName: string;
    allocatedAmount: any;
    utilizedAmount: any;
  }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await transferBudgetFunds(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to transfer funds");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 rounded-xl shadow-sm font-semibold text-sm hover:bg-gray-50 dark:hover:bg-slate-700 transition"
      >
        <ArrowRightLeft className="w-4 h-4 text-indigo-500" />
        Transfer Funds (Virement)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 border border-indigo-200 dark:border-indigo-800">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Inter-Budget Fund Virement</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Re-allocate funds between budgets in compliance with MoF guidelines
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Source Budget Envelope (From) *
                </label>
                <select
                  name="sourceBudgetId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {allBudgets.map((b) => {
                    const headroom = Number(b.allocatedAmount) - Number(b.utilizedAmount);
                    return (
                      <option key={b.id} value={b.id}>
                        [{b.budgetCode}] {b.targetName} — Headroom: {headroom.toLocaleString()} ETB
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Destination Budget Envelope (To) *
                </label>
                <select
                  name="targetBudgetId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {allBudgets.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.budgetCode}] {b.targetName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Transfer Amount (ETB) *
                </label>
                <input
                  type="number"
                  name="amount"
                  required
                  step="0.01"
                  min="1"
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Executive Justification & Authority Reference *
                </label>
                <textarea
                  name="justification"
                  required
                  rows={3}
                  placeholder="State project operational urgency and internal approval reference (CFO memo / MD sign-off)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || allBudgets.length < 2}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Transferring..." : "Execute Virement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// ==========================================
// 5. VIEW BUDGET ALLOCATION DOSSIER MODAL
// ==========================================
export function ViewBudgetAllocationModal({
  isOpen,
  onClose,
  budget,
  onEdit,
  onRevise,
  onRecordExpense,
}: {
  isOpen: boolean;
  onClose: () => void;
  budget: any | null;
  onEdit?: () => void;
  onRevise?: () => void;
  onRecordExpense?: () => void;
}) {
  if (!isOpen || !budget) return null;

  const total = Number(budget.totalAmount);
  const utilized = Number(budget.utilizedAmount);
  const allocated = Number(budget.allocatedAmount);
  const remaining = total - utilized;
  const percentage = total > 0 ? (utilized / total) * 100 : 0;
  const isHighBurn = percentage >= 75;
  const isCriticalBurn = percentage >= 90;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-xl">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {budget.budgetCode}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    budget.status === "APPROVED"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                      : budget.status === "REVISED"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                  }`}
                >
                  {budget.status}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  FY {budget.fiscalYear}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {budget.targetName || budget.project?.name || budget.department || "Corporate Allocation"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 text-xs">
          {/* Financial Breakdown Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Approved Ceiling</span>
              <strong className="text-sm font-black text-slate-900 dark:text-white font-mono">
                ETB {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </strong>
            </div>
            <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-900/40">
              <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase block">Utilized Spend</span>
              <strong className="text-sm font-black text-indigo-900 dark:text-indigo-300 font-mono">
                ETB {utilized.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </strong>
            </div>
            <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/40">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase block">Unutilized Headroom</span>
              <strong className="text-sm font-black text-emerald-900 dark:text-emerald-300 font-mono">
                ETB {remaining.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </strong>
            </div>
          </div>

          {/* Burn Progress */}
          <div className="p-4 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between font-semibold">
              <span className="text-slate-600 dark:text-slate-400">Cumulative Burn Velocity:</span>
              <span
                className={`font-mono font-bold text-sm ${
                  isCriticalBurn
                    ? "text-rose-600 dark:text-rose-400"
                    : isHighBurn
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-blue-600 dark:text-blue-400"
                }`}
              >
                {percentage.toFixed(1)}% {isCriticalBurn ? "(CRITICAL OVERRUN RISK)" : isHighBurn ? "(ELEVATED BURN)" : "(HEALTHY)"}
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden flex">
              <div
                style={{ width: `${Math.min(100, percentage)}%` }}
                className={`h-full transition-all duration-500 ${
                  isCriticalBurn ? "bg-rose-500" : isHighBurn ? "bg-amber-500" : "bg-blue-600"
                }`}
              />
            </div>
          </div>

          {/* Classification & Statutory Scope */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Governance & Statutory Guidelines
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
              <div>
                <span className="text-slate-400 block text-[10px]">Classification:</span>
                <strong>{budget.projectId ? "Project Capital Expenditure (CAPEX)" : "Corporate Operational (OPEX)"}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Statutory Framework:</span>
                <strong>FDRE MoFED Directive & IFRS 15</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Initial Allocated:</span>
                <span className="font-mono">ETB {allocated.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Virement Status:</span>
                <strong>{percentage >= 90 ? "Freeze Active - Virement Required" : "Normal Disbursement Eligible"}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
          >
            Close
          </button>
          <div className="flex items-center gap-2">
            {onRecordExpense && (
              <button
                onClick={() => {
                  onClose();
                  onRecordExpense();
                }}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow transition"
              >
                Record Expense
              </button>
            )}
            {onRevise && (
              <button
                onClick={() => {
                  onClose();
                  onRevise();
                }}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
              >
                Revise Ceiling
              </button>
            )}
            {onEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEdit();
                }}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Envelope
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. EDIT BUDGET ALLOCATION MODAL
// ==========================================
export function EditBudgetAllocationModal({
  isOpen,
  onClose,
  budget,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  budget: any | null;
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const [fiscalYear, setFiscalYear] = useState(budget?.fiscalYear || "2026/27");
  const [budgetType, setBudgetType] = useState(budget?.projectId ? "PROJECT" : "DEPARTMENT");
  const [projectId, setProjectId] = useState(budget?.projectId || projects[0]?.id || "");
  const [department, setDepartment] = useState(budget?.department || "Operations & Construction");
  const [totalAmount, setTotalAmount] = useState(budget ? String(budget.totalAmount) : "");
  const [allocatedAmount, setAllocatedAmount] = useState(budget ? String(budget.allocatedAmount) : "");
  const [status, setStatus] = useState(budget?.status || "APPROVED");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (budget) {
      setFiscalYear(budget.fiscalYear);
      setBudgetType(budget.projectId ? "PROJECT" : "DEPARTMENT");
      setProjectId(budget.projectId || projects[0]?.id || "");
      setDepartment(budget.department || "Operations & Construction");
      setTotalAmount(String(budget.totalAmount));
      setAllocatedAmount(String(budget.allocatedAmount));
      setStatus(budget.status || "APPROVED");
      setError(null);
    }
  }, [budget, projects]);

  if (!isOpen || !budget) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("budgetId", budget.id);
    formData.set("budgetType", budgetType);

    const res = await updateBudgetAllocation(formData);

    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to update budget allocation.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-100 dark:bg-blue-950 text-blue-600 rounded-lg">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Budget Allocation Envelope
              </h3>
              <p className="text-xs text-slate-500 font-mono">{budget.budgetCode}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <input type="hidden" name="budgetId" value={budget.id} />
          <input type="hidden" name="budgetType" value={budgetType} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Fiscal Year *
              </label>
              <input
                type="text"
                name="fiscalYear"
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Allocation Target Type *
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setBudgetType("PROJECT")}
                  className={`py-1.5 text-center font-bold rounded-lg transition ${
                    budgetType === "PROJECT"
                      ? "bg-white dark:bg-slate-700 text-blue-600 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Project
                </button>
                <button
                  type="button"
                  onClick={() => setBudgetType("DEPARTMENT")}
                  className={`py-1.5 text-center font-bold rounded-lg transition ${
                    budgetType === "DEPARTMENT"
                      ? "bg-white dark:bg-slate-700 text-purple-600 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Department
                </button>
              </div>
            </div>
          </div>

          {budgetType === "PROJECT" ? (
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Project Site *
              </label>
              <select
                name="projectId"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-medium"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Corporate Department *
              </label>
              <select
                name="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-medium"
              >
                <option value="Executive Management">Executive Management</option>
                <option value="Operations & Construction">Operations & Construction</option>
                <option value="Machinery & Fleet Division">Machinery & Fleet Division</option>
                <option value="Procurement & Logistics">Procurement & Logistics</option>
                <option value="Finance & Accounts">Finance & Accounts</option>
                <option value="Human Resources & Admin">Human Resources & Admin</option>
                <option value="Engineering & Design Bureau">Engineering & Design Bureau</option>
                <option value="Quality Assurance & Safety (HSE)">Quality Assurance & Safety (HSE)</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Total Budget Ceiling (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="totalAmount"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Allocated Amount (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="allocatedAmount"
                value={allocatedAmount}
                onChange={(e) => setAllocatedAmount(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Status *
            </label>
            <select
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-bold"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REVISED">REVISED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 7. DELETE BUDGET ALLOCATION MODAL
// ==========================================
export function DeleteBudgetAllocationModal({
  isOpen,
  onClose,
  budget,
}: {
  isOpen: boolean;
  onClose: () => void;
  budget: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !budget) return null;

  const utilized = Number(budget.utilizedAmount || 0);
  const hasExpenditure = utilized > 0;

  async function handleDelete() {
    setLoading(true);
    setError(null);

    const res = await deleteBudgetAllocation(budget.id);
    setLoading(false);

    if (!res.success) {
      setError(res.message || "Failed to delete budget envelope.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Budget Allocation</h3>
            <p className="text-xs text-slate-500 font-mono">{budget.budgetCode}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Target:</span>
            <strong className="text-slate-900 dark:text-white font-sans">{budget.targetName}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Total Ceiling:</span>
            <strong className="text-slate-900 dark:text-white">ETB {Number(budget.totalAmount).toLocaleString()}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Utilized Spend:</span>
            <strong className={hasExpenditure ? "text-rose-600 font-bold" : "text-slate-600"}>
              ETB {utilized.toLocaleString()}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Fiscal Year:</span>
            <strong className="text-slate-900 dark:text-white">{budget.fiscalYear}</strong>
          </div>
        </div>

        {hasExpenditure ? (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            <div className="font-bold flex items-center gap-1.5 mb-1">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Deletion Blocked: Active Spend Recorded
            </div>
            This budget envelope cannot be deleted because <strong>ETB {utilized.toLocaleString()}</strong> of expenditures have already been recorded against it. To decommission this envelope, edit its status to <strong>CLOSED</strong> or execute a fund virement.
          </div>
        ) : (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-300 leading-relaxed">
            <div className="font-bold flex items-center gap-1.5 mb-1">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              Permanent Allocation Removal
            </div>
            This operation will permanently delete this zero-expenditure budget envelope from the general ledger and financial statements.
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
          >
            Cancel
          </button>
          {!hasExpenditure && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {loading ? "Deleting..." : "Confirm Delete"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

