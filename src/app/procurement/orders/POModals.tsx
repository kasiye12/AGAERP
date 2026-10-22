"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createPurchaseOrder, updatePurchaseOrder, updatePOStatus, deletePurchaseOrder } from "./actions";
import {
  Plus,
  ShoppingCart,
  FileText,
  Trash2,
  AlertCircle,
  CheckCircle,
  Package,
  Edit3,
  X,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import { WorkflowApprovalAction } from "@/components/common/WorkflowApprovalAction";
import { WorkflowHistoryModal } from "@/components/common/WorkflowHistoryModal";

interface LineItem {
  materialId: string;
  quantity: number;
  unitPrice: number;
}

interface WinningQuotationOpt {
  id: string;
  quotationNo: string;
  supplierId: string;
  supplierName: string;
  prId: string;
  prNumber: string;
  projectId: string | null;
  taxConfigId: string | null;
  taxRate: number;
  deliveryTerms: string | null;
  items: Array<{
    materialId: string;
    quantity: number;
    unitPrice: number;
  }>;
}

interface TaxConfigOpt {
  id: string;
  code: string;
  name: string;
  rate: number;
  taxType: string;
}

export function NewPOModal({
  suppliers,
  projects,
  materials,
  winningQuotations = [],
  taxConfigs = [],
  preselectedQuotationId,
}: {
  suppliers: Array<{ id: string; name: string; supplierCode: string; tinNumber: string | null }>;
  projects: Array<{ id: string; name: string; code: string }>;
  materials: Array<{ id: string; name: string; code: string; uom: string; category: string; unitCost?: number | null }>;
  winningQuotations?: WinningQuotationOpt[];
  taxConfigs?: TaxConfigOpt[];
  preselectedQuotationId?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(Boolean(preselectedQuotationId));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedQuotationId, setSelectedQuotationId] = useState<string>(preselectedQuotationId || "");
  const [supplierId, setSupplierId] = useState<string>(suppliers[0]?.id || "");
  const [projectId, setProjectId] = useState<string>("");
  const [taxConfigId, setTaxConfigId] = useState<string>(
    taxConfigs.find((t) => t.code === "VAT-15")?.id || taxConfigs[0]?.id || ""
  );

  const [lines, setLines] = useState<LineItem[]>([
    {
      materialId: materials[0]?.id || "",
      quantity: 10,
      unitPrice: materials[0]?.unitCost ? Number(materials[0].unitCost) : 1000,
    },
  ]);

  const quotationOptions: SelectOption[] = useMemo(
    () => [
      { value: "", label: "-- Direct PO (Standalone / No Upstream Quote) --" },
      ...winningQuotations.map((q) => ({
        value: q.id,
        label: `${q.quotationNo} • ${q.supplierName}`,
        subLabel: `Requisition: ${q.prNumber} | ${q.items?.length || 0} items`,
        badge: "AWARDED",
        badgeColor: "purple" as const,
      })),
    ],
    [winningQuotations]
  );

  const supplierOptions: SelectOption[] = useMemo(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: `Code: ${s.supplierCode}${s.tinNumber ? ` • TIN: ${s.tinNumber}` : ""}`,
        badge: s.tinNumber ? "TIN VERIFIED" : "NO TIN",
        badgeColor: s.tinNumber ? ("emerald" as const) : ("amber" as const),
      })),
    [suppliers]
  );

  const projectOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "",
        label: "General Stock / Central Depot",
        badge: "CENTRAL DEPOT",
        badgeColor: "blue" as const,
      },
      ...projects.map((p) => ({
        value: p.id,
        label: p.name,
        subLabel: `Code: ${p.code}`,
        badge: "PROJECT SITE",
        badgeColor: "slate" as const,
      })),
    ],
    [projects]
  );

  const taxOptions: SelectOption[] = useMemo(
    () =>
      taxConfigs.map((t) => ({
        value: t.id,
        label: `${t.name} (${t.rate}%)`,
        subLabel: `Type: ${t.taxType || "Standard Tax"}`,
        badge: `${t.rate}%`,
        badgeColor: "purple" as const,
      })),
    [taxConfigs]
  );

  const materialOptions: SelectOption[] = useMemo(
    () =>
      materials.map((m) => ({
        value: m.id,
        label: m.name,
        subLabel: `Code: ${m.code || "SKU"} • Category: ${m.category || "General"}`,
        badge: m.uom,
        badgeColor: "blue" as const,
        data: m,
      })),
    [materials]
  );

  function handleQuotationSelect(quoteId: string) {
    setSelectedQuotationId(quoteId);
    if (!quoteId) return;

    const quote = winningQuotations.find((q) => q.id === quoteId);
    if (quote) {
      setSupplierId(quote.supplierId);
      if (quote.projectId) setProjectId(quote.projectId);
      if (quote.taxConfigId) setTaxConfigId(quote.taxConfigId);
      if (quote.items && quote.items.length > 0) {
        setLines(
          quote.items.map((it) => ({
            materialId: it.materialId,
            quantity: Number(it.quantity),
            unitPrice: Number(it.unitPrice),
          }))
        );
      }
    }
  }

  // Pre-fill if preselectedQuotationId passed
  if (preselectedQuotationId && selectedQuotationId !== preselectedQuotationId) {
    handleQuotationSelect(preselectedQuotationId);
  }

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

  const selectedTax = taxConfigs.find((t) => t.id === taxConfigId);
  const taxRate = selectedTax ? Number(selectedTax.rate) : 15.0;

  const subtotal = lines.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
  const taxAmount = (subtotal * taxRate) / 100;
  const totalAmount = subtotal + taxAmount;

  // Selected supplier TIN check
  const activeSupplier = suppliers.find((s) => s.id === supplierId);
  const hasTin = Boolean(activeSupplier?.tinNumber);
  const whtRate = !hasTin ? 30.0 : subtotal >= 10000 ? 3.0 : 0.0;
  const whtAmount = (subtotal * whtRate) / 100;
  const netPayable = Math.max(0, totalAmount - whtAmount);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("supplierId", supplierId);
    formData.append("projectId", projectId);
    formData.append("taxConfigId", taxConfigId);
    formData.append("quotationId", selectedQuotationId);

    const linkedQuote = winningQuotations.find((q) => q.id === selectedQuotationId);
    if (linkedQuote?.prId) {
      formData.append("prId", linkedQuote.prId);
    }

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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 border border-blue-200 dark:border-blue-800">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Issue Purchase Order (PO - የዕቃ ግዥ ማዘዣ)</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Step 4 in P2P Flow. Legally authorized supply contract with admin-configured tax & withholding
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
              {/* Upstream Quotation Selector */}
              {winningQuotations.length > 0 && (
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/40 rounded-xl">
                  <label className="block text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 mb-1">
                    Source from Winning Supplier Quotation (አሸናፊ ዋጋ ማቅረቢያ)
                  </label>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-2">
                    Auto-populates winning bidder, project, negotiated line items, and prices from 3-way evaluation.
                  </p>
                  <SearchableSelect
                    options={quotationOptions}
                    value={selectedQuotationId}
                    onChange={(val) => handleQuotationSelect(val)}
                    placeholder="Search winning quotation..."
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Target Supplier Candidate *
                  </label>
                  <SearchableSelect
                    options={supplierOptions}
                    value={supplierId}
                    onChange={(val) => setSupplierId(val)}
                    placeholder="Search supplier..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Project Destination
                  </label>
                  <SearchableSelect
                    options={projectOptions}
                    value={projectId}
                    onChange={(val) => setProjectId(val)}
                    placeholder="Search project site..."
                  />
                </div>
              </div>

              {/* Admin Configured Tax Selector */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-0.5">
                    Applicable Tax Type (Admin Configured)
                  </label>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Select statutory VAT (15%), Turnover Tax (2%/10%), or custom duty
                  </p>
                </div>
                <SearchableSelect
                  options={taxOptions}
                  value={taxConfigId}
                  onChange={(val) => setTaxConfigId(val)}
                  placeholder="Select tax configuration..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Order Contract Date *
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
                    Initial Status
                  </label>
                  <select
                    name="status"
                    defaultValue="APPROVED"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="APPROVED">APPROVED (Authorized Contract)</option>
                    <option value="DRAFT">DRAFT (Internal Review)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                    Delivery Terms & Offloading
                  </label>
                  <input
                    name="deliveryTerms"
                    type="text"
                    placeholder="e.g. Free On Board (FOB) Site Offloaded"
                    defaultValue="Site Offloaded Included"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                    Delivery Due Date
                  </label>
                  <input
                    name="deliveryDueDate"
                    type="date"
                    defaultValue={new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              {/* Dynamic Order Lines Table */}
              <div className="border border-gray-200 dark:border-slate-700 rounded-xl p-4 bg-gray-50/50 dark:bg-slate-800/40 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    Material Line Items ({lines.length})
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
                          <SearchableSelect
                            options={materialOptions}
                            value={line.materialId}
                            onChange={(val, opt) => {
                              const mat = opt?.data || materials.find((m) => m.id === val);
                              updateLine(idx, "materialId", val);
                              if (mat?.unitCost) updateLine(idx, "unitPrice", Number(mat.unitCost));
                            }}
                            placeholder="Select material..."
                          />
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

                {/* Subtotal, Tax & Withholding Breakdown */}
                <div className="pt-3 border-t border-gray-200 dark:border-slate-700 space-y-1.5 text-xs text-right">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>Subtotal Before Tax:</span>
                    <span className="font-mono font-semibold">{formatETB(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>{selectedTax?.name || "Tax"} ({taxRate}%):</span>
                    <span className="font-mono font-semibold">+{formatETB(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-900 dark:text-white pt-1 border-t border-gray-200 dark:border-slate-700">
                    <span>Gross PO Amount (Inv. Total):</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400">
                      {formatETB(totalAmount)}
                    </span>
                  </div>
                  {whtAmount > 0 && (
                    <div className="flex justify-between text-rose-600 dark:text-rose-400 text-[11px]">
                      <span>Less: Withholding Tax ({whtRate}% - Art. 92):</span>
                      <span className="font-mono font-semibold">-{formatETB(whtAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-slate-900 dark:text-white pt-1 border-t border-gray-300 dark:border-slate-600">
                    <span>Estimated Net Payable to Supplier:</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      {formatETB(netPayable)}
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

  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || "");
  const [projectId, setProjectId] = useState("");

  const [lines, setLines] = useState<LineItem[]>([
    {
      materialId: materials[0]?.id || "",
      quantity: 50,
      unitPrice: 0,
    },
  ]);

  const rfqSupplierOptions: SelectOption[] = useMemo(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: `Code: ${s.supplierCode}`,
        badge: "CANDIDATE",
        badgeColor: "amber" as const,
      })),
    [suppliers]
  );

  const rfqProjectOptions: SelectOption[] = useMemo(
    () => [
      { value: "", label: "General Depot Stock", badge: "DEPOT", badgeColor: "blue" as const },
      ...projects.map((p) => ({
        value: p.id,
        label: p.name,
        subLabel: `Code: ${p.code}`,
        badge: "PROJECT",
        badgeColor: "slate" as const,
      })),
    ],
    [projects]
  );

  const rfqMaterialOptions: SelectOption[] = useMemo(
    () =>
      materials.map((m) => ({
        value: m.id,
        label: m.name,
        subLabel: `Code: ${m.code || "SKU"}`,
        badge: m.uom,
        badgeColor: "blue" as const,
      })),
    [materials]
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("status", "RFQ");
    formData.append("supplierId", supplierId);
    formData.append("projectId", projectId);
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
        Generate Standalone RFQ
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
                <SearchableSelect
                  options={rfqSupplierOptions}
                  value={supplierId}
                  onChange={(val) => setSupplierId(val)}
                  placeholder="Search candidate supplier..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Delivery Project Site
                  </label>
                  <SearchableSelect
                    options={rfqProjectOptions}
                    value={projectId}
                    onChange={(val) => setProjectId(val)}
                    placeholder="Search delivery project..."
                  />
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
                <SearchableSelect
                  options={rfqMaterialOptions}
                  value={lines[0].materialId}
                  onChange={(val) => setLines([{ ...lines[0], materialId: val }])}
                  placeholder="Search material..."
                />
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
  poNumber,
  totalAmount,
}: {
  poId: string;
  currentStatus: string;
  poNumber?: string;
  totalAmount?: number | null;
}) {
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  async function handleStatus(newStatus: string) {
    setLoading(true);
    const fd = new FormData();
    fd.append("poId", poId);
    fd.append("status", newStatus);
    await updatePOStatus(fd);
    setLoading(false);
  }

  if (
    currentStatus === "DRAFT" ||
    currentStatus === "RFQ" ||
    currentStatus === "PENDING" ||
    currentStatus === "REVISION_REQUESTED"
  ) {
    return (
      <WorkflowApprovalAction
        entityType="PurchaseOrder"
        entityId={poId}
        entityTitle={poNumber || "Purchase Order"}
        currentStatus={currentStatus}
        amount={totalAmount}
        requiredTier={3}
        compact={true}
      />
    );
  }

  if (currentStatus === "APPROVED") {
    return (
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => handleStatus("RECEIVED")}
          disabled={loading}
          title="Mark All Goods Received at Site Warehouse"
          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold shadow-xs transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
        >
          <Package className="w-3 h-3" />
          Receive Delivery
        </button>
        <button
          onClick={() => setShowHistory(true)}
          className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
          title="View DoA Approval Trail"
        >
          Workflow Trail
        </button>
        <WorkflowHistoryModal
          isOpen={showHistory}
          onClose={() => setShowHistory(false)}
          entityType="PurchaseOrder"
          entityId={poId}
          entityTitle={poNumber || "Purchase Order"}
          currentStatus={currentStatus}
          amount={totalAmount}
        />
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowHistory(true)}
        className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
        title="View DoA Approval Trail"
      >
        Workflow Trail
      </button>
      <WorkflowHistoryModal
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        entityType="PurchaseOrder"
        entityId={poId}
        entityTitle={poNumber || "Purchase Order"}
        currentStatus={currentStatus}
        amount={totalAmount}
      />
    </>
  );
}

export function DeletePOButton({
  poId,
  poNumber,
  disabled = false,
  variant = "icon",
}: {
  poId: string;
  poNumber: string;
  disabled?: boolean;
  variant?: "icon" | "button";
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    if (
      !confirm(
        `Are you sure you want to delete purchase order ${poNumber}? This action cannot be undone.`
      )
    ) {
      return;
    }

    setLoading(true);
    const res = await deletePurchaseOrder(poId);
    setLoading(false);

    if (res.success) {
      router.refresh();
    } else {
      alert(res.message || "Failed to delete purchase order.");
    }
  }

  return variant === "button" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || loading}
      title={
        disabled
          ? "Cannot delete purchase order with warehouse receipts or payment vouchers"
          : `Delete Purchase Order ${poNumber}`
      }
      className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
    >
      <Trash2 className="w-3.5 h-3.5 mr-1" />
      Delete
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || loading}
      title={
        disabled
          ? "Cannot delete purchase order with warehouse receipts or payment vouchers"
          : `Delete Purchase Order ${poNumber}`
      }
      className="p-1.5 text-gray-400 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

export interface EditPOModalData {
  id: string;
  poNumber: string;
  supplierId: string;
  projectId: string | null;
  orderDate: string;
  deliveryTerms?: string | null;
  deliveryDueDate?: string | null;
  taxConfigId?: string | null;
  status: string;
  fulfillmentPercent?: number;
  lines: Array<{
    id?: string;
    materialId: string;
    quantity: number;
    unitPrice: number;
    receivedQuantity?: number;
  }>;
}

export function EditPOModal({
  isOpen,
  onClose,
  po,
  suppliers,
  projects,
  materials,
  taxConfigs = [],
}: {
  isOpen: boolean;
  onClose: () => void;
  po: EditPOModalData | null;
  suppliers: Array<{ id: string; name: string; supplierCode: string; tinNumber: string | null }>;
  projects: Array<{ id: string; name: string; code: string }>;
  materials: Array<{ id: string; name: string; code: string; uom: string; category: string; unitCost?: number | null }>;
  taxConfigs?: TaxConfigOpt[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [supplierId, setSupplierId] = useState<string>("");
  const [projectId, setProjectId] = useState<string>("");
  const [orderDate, setOrderDate] = useState<string>("");
  const [deliveryTerms, setDeliveryTerms] = useState<string>("");
  const [deliveryDueDate, setDeliveryDueDate] = useState<string>("");
  const [taxConfigId, setTaxConfigId] = useState<string>("");
  const [status, setStatus] = useState<string>("APPROVED");
  const [lines, setLines] = useState<LineItem[]>([]);

  useEffect(() => {
    if (po) {
      setSupplierId(po.supplierId || "");
      setProjectId(po.projectId || "");
      setOrderDate(
        po.orderDate ? new Date(po.orderDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]
      );
      setDeliveryTerms(po.deliveryTerms || "Site Offloaded Included");
      setDeliveryDueDate(
        po.deliveryDueDate
          ? new Date(po.deliveryDueDate).toISOString().split("T")[0]
          : ""
      );
      setTaxConfigId(
        po.taxConfigId ||
          taxConfigs.find((t) => t.code === "VAT-15")?.id ||
          taxConfigs[0]?.id ||
          ""
      );
      setStatus(po.status || "APPROVED");
      setLines(
        po.lines && po.lines.length > 0
          ? po.lines.map((l) => ({
              materialId: l.materialId,
              quantity: Number(l.quantity) || 1,
              unitPrice: Number(l.unitPrice) || 0,
            }))
          : [
              {
                materialId: materials[0]?.id || "",
                quantity: 1,
                unitPrice: materials[0]?.unitCost ? Number(materials[0].unitCost) : 0,
              },
            ]
      );
      setError(null);
    }
  }, [po, materials, taxConfigs]);

  const supplierOptions: SelectOption[] = useMemo(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: `Code: ${s.supplierCode}${s.tinNumber ? ` • TIN: ${s.tinNumber}` : ""}`,
        badge: s.tinNumber ? "TIN VERIFIED" : "NO TIN",
        badgeColor: s.tinNumber ? ("emerald" as const) : ("amber" as const),
      })),
    [suppliers]
  );

  const projectOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "",
        label: "General Stock / Central Depot",
        badge: "CENTRAL DEPOT",
        badgeColor: "blue" as const,
      },
      ...projects.map((p) => ({
        value: p.id,
        label: p.name,
        subLabel: `Code: ${p.code}`,
        badge: "PROJECT SITE",
        badgeColor: "slate" as const,
      })),
    ],
    [projects]
  );

  const taxOptions: SelectOption[] = useMemo(
    () =>
      taxConfigs.map((t) => ({
        value: t.id,
        label: `${t.name} (${t.rate}%)`,
        subLabel: `Type: ${t.taxType || "Standard Tax"}`,
        badge: `${t.rate}%`,
        badgeColor: "purple" as const,
      })),
    [taxConfigs]
  );

  const materialOptions: SelectOption[] = useMemo(
    () =>
      materials.map((m) => ({
        value: m.id,
        label: m.name,
        subLabel: `Code: ${m.code || "SKU"} • Category: ${m.category || "General"}`,
        badge: m.uom,
        badgeColor: "blue" as const,
        data: m,
      })),
    [materials]
  );

  const addLine = () => {
    setLines([
      ...lines,
      {
        materialId: materials[0]?.id || "",
        quantity: 1,
        unitPrice: materials[0]?.unitCost ? Number(materials[0].unitCost) : 0,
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

  const selectedTax = taxConfigs.find((t) => t.id === taxConfigId);
  const taxRate = selectedTax ? Number(selectedTax.rate) : 15.0;

  const subtotal = lines.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0
  );
  const taxAmount = (subtotal * taxRate) / 100;
  const totalAmount = subtotal + taxAmount;

  const activeSupplier = suppliers.find((s) => s.id === supplierId);
  const hasTin = Boolean(activeSupplier?.tinNumber);
  const whtRate = !hasTin ? 30.0 : subtotal >= 10000 ? 3.0 : 0.0;
  const whtAmount = (subtotal * whtRate) / 100;
  const netPayable = Math.max(0, totalAmount - whtAmount);

  const isLocked = po?.status === "RECEIVED" || ((po?.fulfillmentPercent ?? 0) > 0);

  if (!isOpen || !po) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!po) return;
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("poId", po.id);
    formData.append("supplierId", supplierId);
    formData.append("projectId", projectId);
    formData.append("orderDate", orderDate);
    formData.append("deliveryTerms", deliveryTerms);
    if (deliveryDueDate) formData.append("deliveryDueDate", deliveryDueDate);
    if (taxConfigId) formData.append("taxConfigId", taxConfigId);
    formData.append("status", status);
    formData.append("itemsJson", JSON.stringify(lines));

    const res = await updatePurchaseOrder(formData);
    setLoading(false);

    if (res.success) {
      router.refresh();
      onClose();
    } else {
      setError(res.message || "Failed to update purchase order.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold">Edit Purchase Order</h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-semibold">
                  {po.poNumber}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Modify delivery terms, destination project, tax configs, and line items
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLocked && (
          <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold">Notice: Order in Progress / Goods Received</span>
              <p className="text-[11px] mt-0.5">
                This PO has partial or full receipts logged ({po.fulfillmentPercent ?? 0}% fulfilled). Only system administrators may alter contracted quantities and pricing.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                Target Supplier *
              </label>
              <SearchableSelect
                options={supplierOptions}
                value={supplierId}
                onChange={(val) => setSupplierId(val)}
                placeholder="Search supplier..."
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                Project Destination
              </label>
              <SearchableSelect
                options={projectOptions}
                value={projectId}
                onChange={(val) => setProjectId(val)}
                placeholder="Search project site..."
              />
            </div>
          </div>

          {/* Admin Configured Tax Selector */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-0.5">
                Applicable Tax Type
              </label>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Statutory VAT (15%), Turnover Tax, or Custom Rate
              </p>
            </div>
            <SearchableSelect
              options={taxOptions}
              value={taxConfigId}
              onChange={(val) => setTaxConfigId(val)}
              placeholder="Select tax configuration..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                Order Contract Date *
              </label>
              <input
                type="date"
                required
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                Order Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="DRAFT">DRAFT (Internal Review)</option>
                <option value="APPROVED">APPROVED (Authorized Contract)</option>
                <option value="RECEIVED">RECEIVED (Warehouse Delivery Complete)</option>
                <option value="CANCELLED">CANCELLED (Terminated)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                Delivery Terms & Offloading
              </label>
              <input
                type="text"
                placeholder="e.g. Free On Board (FOB) Site Offloaded"
                value={deliveryTerms}
                onChange={(e) => setDeliveryTerms(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                Delivery Due Date
              </label>
              <input
                type="date"
                value={deliveryDueDate}
                onChange={(e) => setDeliveryDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          {/* Dynamic Order Lines Table */}
          <div className="border border-gray-200 dark:border-slate-700 rounded-xl p-4 bg-gray-50/50 dark:bg-slate-800/40 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                Material Line Items ({lines.length})
              </span>
              <button
                type="button"
                onClick={addLine}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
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
                      <SearchableSelect
                        options={materialOptions}
                        value={line.materialId}
                        onChange={(val, opt) => {
                          const mat = opt?.data || materials.find((m) => m.id === val);
                          updateLine(idx, "materialId", val);
                          if (mat?.unitCost && !line.unitPrice) updateLine(idx, "unitPrice", Number(mat.unitCost));
                        }}
                        placeholder="Select material..."
                      />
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
                          className="text-gray-400 hover:text-rose-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Subtotal, Tax & Withholding Breakdown */}
            <div className="pt-3 border-t border-gray-200 dark:border-slate-700 space-y-1.5 text-xs text-right">
              <div className="flex justify-between text-gray-600 dark:text-gray-400">
                <span>Subtotal Before Tax:</span>
                <span className="font-mono font-semibold">{formatETB(subtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>{selectedTax?.name || "Tax"} ({taxRate}%):</span>
                <span className="font-mono font-semibold">+{formatETB(taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 dark:text-white pt-1 border-t border-gray-200 dark:border-slate-700">
                <span>Gross PO Amount (Inv. Total):</span>
                <span className="font-mono text-blue-600 dark:text-blue-400">
                  {formatETB(totalAmount)}
                </span>
              </div>
              {whtAmount > 0 && (
                <div className="flex justify-between text-rose-600 dark:text-rose-400 text-[11px]">
                  <span>Less: Withholding Tax ({whtRate}% - Art. 92):</span>
                  <span className="font-mono font-semibold">-{formatETB(whtAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-slate-900 dark:text-white pt-1 border-t border-gray-300 dark:border-slate-600">
                <span>Estimated Net Payable to Supplier:</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  {formatETB(netPayable)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <CheckCircle className="w-3.5 h-3.5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


