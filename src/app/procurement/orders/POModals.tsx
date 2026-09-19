"use client";

import { useState } from "react";
import { createPurchaseOrder, updatePOStatus } from "./actions";
import {
  Plus,
  ShoppingCart,
  FileText,
  Trash2,
  AlertCircle,
  CheckCircle,
  Building,
  DollarSign,
  Package,
  Send,
  XCircle,
} from "lucide-react";

interface LineItem {
  materialId: string;
  quantity: number;
  unitPrice: number;
}

export function NewPOModal({
  suppliers,
  projects,
  materials,
}: {
  suppliers: Array<{ id: string; name: string; supplierCode: string; tinNumber: string | null }>;
  projects: Array<{ id: string; name: string; code: string }>;
  materials: Array<{ id: string; name: string; code: string; uom: string; category: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lines, setLines] = useState<LineItem[]>([
    {
      materialId: materials[0]?.id || "",
      quantity: 10,
      unitPrice: 1000,
    },
  ]);

  const addLine = () => {
    setLines([
      ...lines,
      {
        materialId: materials[0]?.id || "",
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const removeLine = (index: number) => {
    if (lines.length > 1) {
      setLines(lines.filter((_, i) => i !== index));
    }
  };

  const updateLine = (index: number, field: keyof LineItem, val: any) => {
    const updated = [...lines];
    updated[index] = { ...updated[index], [field]: val };
    setLines(updated);
  };

  const grandTotal = lines.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
  const vat15 = grandTotal * 0.15;
  const grandTotalWithVAT = grandTotal + vat15;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("itemsJson", JSON.stringify(lines));
    const res = await createPurchaseOrder(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to create purchase order");
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm font-semibold text-sm transition"
      >
        <Plus className="w-4 h-4" />
        New Purchase Order
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Issue Purchase Order (PO)</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Official supplier procurement contract & commitment voucher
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Select Approved Supplier *
                  </label>
                  <select
                    name="supplierId"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.supplierCode}) {s.tinNumber ? `• TIN: ${s.tinNumber}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Target Project Site / Inventory
                  </label>
                  <select
                    name="projectId"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="">General Company Central Stock</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.code}] {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    PO Order Date *
                  </label>
                  <input
                    type="date"
                    name="orderDate"
                    required
                    defaultValue={today}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    PO Reference Number
                  </label>
                  <input
                    type="text"
                    name="poNumber"
                    placeholder="Auto-generated if blank"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Initial Status
                  </label>
                  <select
                    name="status"
                    defaultValue="APPROVED"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="APPROVED">APPROVED (Authorized Contract)</option>
                    <option value="DRAFT">DRAFT (Internal Review)</option>
                    <option value="RFQ">RFQ (Price Quotation Stage)</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Order Lines Table */}
              <div className="border border-gray-200 dark:border-slate-700 rounded-xl p-4 bg-gray-50/50 dark:bg-slate-800/40 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    Material Line Items
                  </span>
                  <button
                    type="button"
                    onClick={addLine}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Material Item
                  </button>
                </div>

                <div className="space-y-2.5">
                  {lines.map((line, idx) => {
                    const lineTotal = (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0);
                    return (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 items-center bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 text-xs"
                      >
                        <div className="col-span-5">
                          <select
                            value={line.materialId}
                            onChange={(e) => updateLine(idx, "materialId", e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-medium focus:ring-1 focus:ring-blue-500"
                          >
                            {materials.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.uom})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-span-2">
                          <input
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={line.quantity}
                            onChange={(e) => updateLine(idx, "quantity", parseFloat(e.target.value) || 0)}
                            placeholder="Qty"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-mono text-right"
                          />
                        </div>

                        <div className="col-span-3">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={line.unitPrice}
                            onChange={(e) => updateLine(idx, "unitPrice", parseFloat(e.target.value) || 0)}
                            placeholder="Unit Price"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-mono text-right"
                          />
                        </div>

                        <div className="col-span-2 flex items-center justify-between pl-1">
                          <span className="font-mono font-bold text-[11px] truncate">
                            {lineTotal.toLocaleString()}
                          </span>
                          {lines.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLine(idx)}
                              className="text-gray-400 hover:text-rose-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Subtotal & VAT Breakdown */}
                <div className="pt-3 border-t border-gray-200 dark:border-slate-700 space-y-1 text-xs text-right">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>Subtotal Before VAT:</span>
                    <span className="font-mono font-semibold">{grandTotal.toLocaleString()} ETB</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>Value Added Tax (15% VAT):</span>
                    <span className="font-mono font-semibold">{vat15.toLocaleString()} ETB</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-gray-900 dark:text-white pt-1 border-t border-gray-200 dark:border-slate-700">
                    <span>Total Purchase Commitment:</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400">
                      {grandTotal.toLocaleString()} ETB
                    </span>
                  </div>
                </div>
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
                  {loading ? "Generating..." : "Issue Purchase Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function GenerateRFQModal({
  suppliers,
  projects,
  materials,
}: {
  suppliers: Array<{ id: string; name: string; supplierCode: string }>;
  projects: Array<{ id: string; name: string; code: string }>;
  materials: Array<{ id: string; name: string; code: string; uom: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lines, setLines] = useState<LineItem[]>([
    {
      materialId: materials[0]?.id || "",
      quantity: 50,
      unitPrice: 0,
    },
  ]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("status", "RFQ");
    formData.append("itemsJson", JSON.stringify(lines));
    const res = await createPurchaseOrder(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to generate RFQ");
    }
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 rounded-xl shadow-sm font-semibold text-sm hover:bg-gray-50 dark:hover:bg-slate-700 transition"
      >
        <FileText className="w-4 h-4 text-amber-500" />
        Generate RFQ
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Request for Quotation (RFQ)</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Solicit supplier bids & unit price offers for required materials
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
                  Target Supplier Candidate *
                </label>
                <select
                  name="supplierId"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.supplierCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Delivery Project Site
                  </label>
                  <select
                    name="projectId"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="">General Depot Stock</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Inquiry Date *
                  </label>
                  <input
                    type="date"
                    name="orderDate"
                    required
                    defaultValue={today}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Material Needed For Quotation *
                </label>
                <select
                  value={lines[0].materialId}
                  onChange={(e) => setLines([{ ...lines[0], materialId: e.target.value }])}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.uom})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                  Requested Quantity *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={lines[0].quantity}
                  onChange={(e) => setLines([{ ...lines[0], quantity: parseFloat(e.target.value) || 1 }])}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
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
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold shadow flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Dispatching..." : "Dispatch RFQ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function UpdatePOStatusButton({
  poId,
  currentStatus,
}: {
  poId: string;
  currentStatus: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleStatus(newStatus: string) {
    setLoading(true);
    const fd = new FormData();
    fd.append("poId", poId);
    fd.append("status", newStatus);
    await updatePOStatus(fd);
    setLoading(false);
  }

  if (currentStatus === "DRAFT" || currentStatus === "RFQ") {
    return (
      <button
        onClick={() => handleStatus("APPROVED")}
        disabled={loading}
        title="Authorize & Approve Purchase Order"
        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow-xs transition flex items-center gap-1 disabled:opacity-50"
      >
        <CheckCircle className="w-3 h-3" />
        Approve PO
      </button>
    );
  }

  if (currentStatus === "APPROVED") {
    return (
      <button
        onClick={() => handleStatus("RECEIVED")}
        disabled={loading}
        title="Mark All Goods Received at Site Warehouse"
        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold shadow-xs transition flex items-center gap-1 disabled:opacity-50"
      >
        <Package className="w-3 h-3" />
        Receive Delivery
      </button>
    );
  }

  return null;
}
