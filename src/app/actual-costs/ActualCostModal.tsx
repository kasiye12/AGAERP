"use client";

import React, { useState, useTransition, useEffect } from "react";
import { Plus, Edit2, X, DollarSign, Calendar, FileText, Building2, Layers, AlertCircle, CheckCircle2 } from "lucide-react";
import { saveActualCost, ActualCostInput } from "./actions";

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface BoqItemOption {
  id: string;
  itemNumber: string;
  description: string;
  projectId: string;
}

interface ActualCostModalProps {
  projects: ProjectOption[];
  boqItems: BoqItemOption[];
  initialCost?: {
    id: string;
    projectId: string;
    boqItemId?: string | null;
    costType: "labor" | "material" | "equipment" | "other";
    description: string;
    amount: number;
    costDate: string;
    vendor?: string | null;
    invoiceNumber?: string | null;
  } | null;
  defaultProjectId?: string;
  defaultBoqItemId?: string;
  isOpen?: boolean;
  onClose?: () => void;
  triggerButton?: React.ReactNode;
}

export function ActualCostModal({
  projects,
  boqItems,
  initialCost,
  defaultProjectId,
  defaultBoqItemId,
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  triggerButton,
}: ActualCostModalProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = (open: boolean) => {
    if (controlledOnClose && !open) controlledOnClose();
    setInternalIsOpen(open);
  };

  const [projectId, setProjectId] = useState<string>(
    initialCost?.projectId || defaultProjectId || (projects[0]?.id || "")
  );
  const [boqItemId, setBoqItemId] = useState<string>(
    initialCost?.boqItemId || defaultBoqItemId || ""
  );
  const [costType, setCostType] = useState<"labor" | "material" | "equipment" | "other">(
    initialCost?.costType || "labor"
  );
  const [description, setDescription] = useState<string>(
    initialCost?.description || ""
  );
  const [amount, setAmount] = useState<number | string>(
    initialCost?.amount || ""
  );
  const [costDate, setCostDate] = useState<string>(
    initialCost?.costDate ? initialCost.costDate.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [vendor, setVendor] = useState<string>(
    initialCost?.vendor || ""
  );
  const [invoiceNumber, setInvoiceNumber] = useState<string>(
    initialCost?.invoiceNumber || ""
  );

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Reset or initialize values when modal opens or initialCost changes
  useEffect(() => {
    if (isOpen) {
      if (initialCost) {
        setProjectId(initialCost.projectId);
        setBoqItemId(initialCost.boqItemId || "");
        setCostType(initialCost.costType);
        setDescription(initialCost.description);
        setAmount(initialCost.amount);
        setCostDate(initialCost.costDate ? initialCost.costDate.slice(0, 10) : new Date().toISOString().slice(0, 10));
        setVendor(initialCost.vendor || "");
        setInvoiceNumber(initialCost.invoiceNumber || "");
      } else {
        setProjectId(defaultProjectId || (projects[0]?.id || ""));
        setBoqItemId(defaultBoqItemId || "");
        setCostType("labor");
        setDescription("");
        setAmount("");
        setCostDate(new Date().toISOString().slice(0, 10));
        setVendor("");
        setInvoiceNumber("");
      }
      setError(null);
    }
  }, [isOpen, initialCost, defaultProjectId, defaultBoqItemId, projects]);

  // Filter BOQ items to those matching selected project
  const availableBoqItems = boqItems.filter((item) => item.projectId === projectId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError("Please enter a valid amount greater than 0");
      return;
    }
    if (!description.trim()) {
      setError("Please provide a description for the cost");
      return;
    }

    startTransition(async () => {
      const payload: ActualCostInput = {
        id: initialCost?.id,
        projectId,
        boqItemId: boqItemId || null,
        costType,
        description: description.trim(),
        amount: numericAmount,
        costDate,
        vendor: vendor.trim() || null,
        invoiceNumber: invoiceNumber.trim() || null,
      };

      const res = await saveActualCost(payload);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.error || "Failed to save cost record");
      }
    });
  };

  return (
    <>
      {triggerButton ? (
        <div onClick={() => setIsOpen(true)} className="inline-block cursor-pointer">
          {triggerButton}
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-2xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Cost</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-base">
                    {initialCost ? "Edit Actual Cost Record" : "Record Actual Cost"}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Log on-site resource expenditure against project and BOQ line item
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Project & BOQ Item */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Project <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => {
                      setProjectId(e.target.value);
                      setBoqItemId(""); // reset item on project change
                    }}
                    required
                    className="w-full text-xs bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    BOQ Line Item <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <select
                    value={boqItemId}
                    onChange={(e) => setBoqItemId(e.target.value)}
                    className="w-full text-xs bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">General Project Cost (No BOQ link)</option>
                    {availableBoqItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        Item {item.itemNumber} - {item.description.slice(0, 35)}...
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cost Type, Amount, Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Cost Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={costType}
                    onChange={(e) => setCostType(e.target.value as any)}
                    required
                    className="w-full text-xs bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="labor">👷 Labor Cost</option>
                    <option value="material">🧱 Material Cost</option>
                    <option value="equipment">🚜 Equipment / Plant</option>
                    <option value="other">📋 Other Expenses</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Amount (ETB) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    placeholder="0.00"
                    className="w-full text-xs font-mono font-bold bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Expenditure Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={costDate}
                    onChange={(e) => setCostDate(e.target.value)}
                    required
                    className="w-full text-xs bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Description of Expenditure <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={2}
                  placeholder="e.g. Daily labor gang wage distribution for foundation trench excavation..."
                  className="w-full text-xs bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Vendor & Invoice Reference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Vendor / Supplier / Payee
                  </label>
                  <input
                    type="text"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    placeholder="e.g. TotalEnergies Ethiopia, Muger Cement..."
                    className="w-full text-xs bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Invoice / Receipt / Voucher #
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="e.g. INV-2026-0988, PV-883"
                    className="w-full text-xs font-mono bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending ? "Saving..." : initialCost ? "Save Changes" : "Record Cost"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
