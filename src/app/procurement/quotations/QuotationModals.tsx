"use client";

import { useState, useMemo } from "react";
import { createQuotation, evaluateAndAwardQuotation } from "./actions";
import { formatETB } from "@/lib/statutoryTaxes";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";

interface PRSummaryOpt {
  id: string;
  prNumber: string;
  projectName: string | null;
  items: Array<{
    materialId: string;
    materialName: string;
    materialCode: string;
    uom: string;
    quantityRequested: number;
    estimatedUnitPrice: number | null;
  }>;
}

interface SupplierOpt {
  id: string;
  name: string;
  supplierCode: string;
  tinNumber: string | null;
}

interface TaxConfigOpt {
  id: string;
  code: string;
  name: string;
  rate: number;
  taxType: string;
}

interface NewQuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  purchaseRequisitions: PRSummaryOpt[];
  suppliers: SupplierOpt[];
  taxConfigs: TaxConfigOpt[];
  preselectedPrId?: string | null;
}

export function NewQuotationModal({
  isOpen,
  onClose,
  purchaseRequisitions,
  suppliers,
  taxConfigs,
  preselectedPrId,
}: NewQuotationModalProps) {
  const [selectedPrId, setSelectedPrId] = useState<string>(preselectedPrId || purchaseRequisitions[0]?.id || "");
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id || "");
  const [selectedTaxConfigId, setSelectedTaxConfigId] = useState<string>(
    taxConfigs.find((t) => t.code === "VAT-15")?.id || taxConfigs[0]?.id || ""
  );

  const selectedPR = purchaseRequisitions.find((p) => p.id === selectedPrId);
  const selectedTax = taxConfigs.find((t) => t.id === selectedTaxConfigId);
  const taxRate = selectedTax ? selectedTax.rate : 15.0;

  const prOptions: SelectOption[] = useMemo(
    () =>
      purchaseRequisitions.map((pr) => ({
        value: pr.id,
        label: pr.prNumber,
        subLabel: `Project: ${pr.projectName || "Central Headquarters"}`,
        badge: `${pr.items.length} line(s)`,
        badgeColor: "blue" as const,
      })),
    [purchaseRequisitions]
  );

  const supplierOptions: SelectOption[] = useMemo(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: `TIN: ${s.tinNumber || "Verified"}`,
        badge: s.supplierCode,
        badgeColor: "emerald" as const,
      })),
    [suppliers]
  );

  const taxConfigOptions: SelectOption[] = useMemo(
    () =>
      taxConfigs.map((t) => ({
        value: t.id,
        label: t.name,
        subLabel: `Type: ${t.taxType.replace(/_/g, " ")}`,
        badge: `${t.rate}%`,
        badgeColor: "purple" as const,
      })),
    [taxConfigs]
  );

  const [lines, setLines] = useState<Array<{
    materialId: string;
    materialName: string;
    uom: string;
    quantity: number;
    unitPrice: number;
    brandOrigin: string;
  }>>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Initialize or update lines when selected PR changes
  if (selectedPR && lines.length === 0 && selectedPR.items.length > 0) {
    setLines(
      selectedPR.items.map((it) => ({
        materialId: it.materialId,
        materialName: it.materialName,
        uom: it.uom,
        quantity: it.quantityRequested,
        unitPrice: it.estimatedUnitPrice || 100,
        brandOrigin: "",
      }))
    );
  }

  function handlePrChange(prId: string) {
    setSelectedPrId(prId);
    const pr = purchaseRequisitions.find((p) => p.id === prId);
    if (pr) {
      setLines(
        pr.items.map((it) => ({
          materialId: it.materialId,
          materialName: it.materialName,
          uom: it.uom,
          quantity: it.quantityRequested,
          unitPrice: it.estimatedUnitPrice || 100,
          brandOrigin: "",
        }))
      );
    }
  }

  function updateLinePrice(idx: number, price: number) {
    const updated = [...lines];
    updated[idx].unitPrice = price;
    setLines(updated);
  }

  function updateLineOrigin(idx: number, origin: string) {
    const updated = [...lines];
    updated[idx].brandOrigin = origin;
    setLines(updated);
  }

  const subtotal = lines.reduce((sum, l) => sum + (l.quantity * l.unitPrice), 0);
  const taxAmount = (subtotal * taxRate) / 100;
  const grandTotal = subtotal + taxAmount;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("prId", selectedPrId);
    formData.append("supplierId", selectedSupplierId);
    formData.append("taxConfigId", selectedTaxConfigId);
    formData.append(
      "itemsJson",
      JSON.stringify(
        lines.map((l) => ({
          materialId: l.materialId,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          brandOrigin: l.brandOrigin,
        }))
      )
    );

    const res = await createQuotation(formData);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to record quotation.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">📜</span>
              Record Supplier Quotation / Bid (የዋጋ ማቅረቢያ)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Submit received commercial offer from bidder under PR for comparative 3-way evaluation
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Purchase Requisition (PR) <span className="text-rose-400">*</span>
              </label>
              <SearchableSelect
                options={prOptions}
                value={selectedPrId}
                onChange={(val) => handlePrChange(val)}
                placeholder="Select Purchase Requisition..."
                className="w-full"
                buttonClassName="py-2 text-xs bg-slate-950 border-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Bidding Supplier <span className="text-rose-400">*</span>
              </label>
              <SearchableSelect
                options={supplierOptions}
                value={selectedSupplierId}
                onChange={(val) => setSelectedSupplierId(val)}
                placeholder="Select Bidding Supplier..."
                className="w-full"
                buttonClassName="py-2 text-xs bg-slate-950 border-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Supplier Quote Ref #</label>
              <input
                name="quotationNo"
                type="text"
                placeholder="e.g. QT-2026-081"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Guaranteed Delivery (Days)</label>
              <input
                name="deliveryTimeDays"
                type="number"
                min="1"
                defaultValue="7"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white text-right font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Payment Terms</label>
              <select
                name="paymentTerms"
                defaultValue="30_DAYS_CREDIT"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="30_DAYS_CREDIT">30 Days Credit</option>
                <option value="CASH_ON_DELIVERY">Cash on Delivery (COD)</option>
                <option value="50_50_ADVANCE_FINAL">50% Advance / 50% on Delivery</option>
                <option value="100_PERCENT_ADVANCE">100% Advance Payment</option>
              </select>
            </div>
          </div>

          {/* Admin Configured Tax Selector */}
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-400">
                Applicable Tax Configuration (Admin Configured)
              </label>
              <p className="text-[11px] text-slate-400">
                Select statutory VAT, Turnover Tax (TOT), or custom tax schedule created by Admin
              </p>
            </div>

            <div className="w-64">
              <SearchableSelect
                options={taxConfigOptions}
                value={selectedTaxConfigId}
                onChange={(val) => setSelectedTaxConfigId(val)}
                placeholder="Select Tax Schedule..."
                className="w-full"
                buttonClassName="py-1.5 text-xs bg-slate-900 border-slate-700"
              />
            </div>
          </div>

          {/* Line Items Quoted Prices */}
          <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/40 space-y-2.5">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Quoted Item Unit Prices & Brand Origins ({lines.length})
            </div>

            <div className="space-y-2">
              {lines.map((line, idx) => (
                <div key={idx} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-semibold text-white">{line.materialName}</span>
                      <span className="text-slate-400 ml-2">
                        Qty: <span className="text-white font-mono">{line.quantity} {line.uom}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Unit Price:</span>
                      <div className="relative w-28">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={line.unitPrice}
                          onChange={(e) => updateLinePrice(idx, parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-right text-xs font-mono text-white"
                        />
                      </div>
                      <span className="text-xs text-slate-400">ETB</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">Brand / Origin:</span>
                    <input
                      type="text"
                      placeholder="e.g. Dangote 42.5N, Mugher, National Cement"
                      value={line.brandOrigin}
                      onChange={(e) => updateLineOrigin(idx, e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[11px] text-slate-300 placeholder-slate-600"
                    />
                    <div className="text-right font-mono font-bold text-slate-200 w-28">
                      ETB {(line.quantity * line.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Summary */}
            <div className="pt-3 border-t border-slate-800 space-y-1 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span className="font-mono font-medium text-slate-200">{formatETB(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>{selectedTax?.name || "Tax"} ({taxRate}%):</span>
                <span className="font-mono font-semibold text-emerald-400">+{formatETB(taxAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-white pt-1 border-t border-slate-800">
                <span>Grand Total Quoted:</span>
                <span className="font-mono text-emerald-400">{formatETB(grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors disabled:opacity-50 shadow-lg shadow-emerald-600/20"
            >
              {loading ? "Recording..." : "Record Quotation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EvaluateBidModalProps {
  quote: {
    id: string;
    quotationNo: string;
    supplierName: string;
    grandTotal: number;
    deliveryTimeDays: number | null;
  } | null;
  onClose: () => void;
}

export function EvaluateBidModal({ quote, onClose }: EvaluateBidModalProps) {
  const [techScore, setTechScore] = useState(90);
  const [commScore, setCommScore] = useState(88);
  const [delivScore, setDelivScore] = useState(95);
  const [remarks, setRemarks] = useState("Lowest evaluated responsive bid with guaranteed delivery.");
  const [loading, setLoading] = useState(false);

  if (!quote) return null;

  // Composite score: Tech 40%, Comm 40%, Deliv 20%
  const compositeScore = techScore * 0.4 + commScore * 0.4 + delivScore * 0.2;

  async function handleAward() {
    setLoading(true);
    await evaluateAndAwardQuotation(quote!.id, techScore, commScore, delivScore, remarks);
    setLoading(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">🏆</span>
          <div>
            <h3 className="text-base font-bold text-white">
              Evaluate & Award Quotation ({quote.quotationNo})
            </h3>
            <p className="text-xs text-slate-400">{quote.supplierName} • {formatETB(quote.grandTotal)}</p>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Grade the bidder according to Ethiopian Public Procurement Directive No. 433/2021 multi-criteria scoring.
        </p>

        <div className="space-y-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Technical Compliance (40% Weight):</span>
              <span className="font-mono font-bold text-white">{techScore} / 100</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={techScore}
              onChange={(e) => setTechScore(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Commercial & Pricing (40% Weight):</span>
              <span className="font-mono font-bold text-white">{commScore} / 100</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={commScore}
              onChange={(e) => setCommScore(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Delivery Timeframe ({quote.deliveryTimeDays || 7} Days) (20% Weight):</span>
              <span className="font-mono font-bold text-white">{delivScore} / 100</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={delivScore}
              onChange={(e) => setDelivScore(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-500"
            />
          </div>

          <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-300">Composite Evaluated Score:</span>
            <span className="font-mono font-bold text-emerald-400 text-sm">
              {compositeScore.toFixed(1)} / 100
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">
            Procurement Committee Award Minutes / Justification
          </label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={2}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAward}
            disabled={loading}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-600/20"
          >
            {loading ? "Awarding..." : "Confirm & Award Winning Bid 🏆"}
          </button>
        </div>
      </div>
    </div>
  );
}
