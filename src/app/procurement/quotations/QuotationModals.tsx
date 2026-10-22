"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  createQuotation,
  updateQuotation,
  deleteQuotation,
  evaluateAndAwardQuotation,
} from "./actions";
import { formatETB } from "@/lib/statutoryTaxes";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import { Eye, Edit3, Trash2, Printer, X, AlertTriangle, CheckCircle, Award } from "lucide-react";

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

export interface QuotationDetailModalData {
  id: string;
  quotationNo: string;
  prId: string;
  prNumber: string;
  projectName?: string | null;
  department?: string;
  supplierId: string;
  supplierName: string;
  supplierCode?: string;
  supplierTin?: string | null;
  quotationDate: string;
  deliveryTimeDays?: number | null;
  paymentTerms?: string | null;
  warrantyPeriod?: string | null;
  subtotal: number;
  taxConfigId?: string | null;
  taxName?: string;
  taxRate?: number;
  taxAmount?: number;
  grandTotal: number;
  technicalScore?: number | null;
  commercialScore?: number | null;
  deliveryScore?: number | null;
  totalScore?: number | null;
  evaluationRemarks?: string | null;
  isWinningBid: boolean;
  status: string;
  items: Array<{
    id?: string;
    materialId?: string;
    materialName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    brandOrigin?: string | null;
  }>;
}

export function ViewQuotationModal({
  quote,
  onClose,
}: {
  quote: QuotationDetailModalData | null;
  onClose: () => void;
}) {
  if (!quote) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 text-lg">
              ⚖️
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-mono">{quote.quotationNo}</h3>
                {quote.isWinningBid ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                    AWARD WINNER 🏆
                  </span>
                ) : quote.status === "REJECTED" ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] text-slate-400 bg-slate-800">
                    Unsuccessful Bid
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20">
                    Pending Evaluation
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {quote.supplierName} • Requisition {quote.prNumber}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto text-xs">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Supplier</span>
              <span className="font-semibold text-white">{quote.supplierName}</span>
              <span className="text-[10px] text-slate-400 block font-mono">
                {quote.supplierCode || "SUP"} • TIN: {quote.supplierTin || "Verified"}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Quote Date</span>
              <span className="font-mono text-slate-200">
                {new Date(quote.quotationDate).toLocaleDateString("en-GB")}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Delivery Time</span>
              <span className="font-semibold text-white">{quote.deliveryTimeDays || 7} Days</span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Payment Terms</span>
              <span className="font-mono text-slate-200">{quote.paymentTerms?.replace(/_/g, " ") || "30 Days Credit"}</span>
            </div>
          </div>

          {/* Evaluation Score Card if available */}
          {quote.totalScore !== null && quote.totalScore !== undefined && (
            <div className="p-3.5 bg-purple-950/20 border border-purple-500/30 rounded-xl space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-purple-300 uppercase tracking-wider text-[11px]">
                  Evaluation Committee Scorecard (PPPA Directive 433/2021)
                </span>
                <span className="font-mono font-bold text-emerald-400 text-sm">
                  {Number(quote.totalScore).toFixed(1)} / 100
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-purple-500/20">
                <div className="p-2 bg-slate-950/60 rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Technical (40%)</span>
                  <span className="font-mono font-bold text-white">{quote.technicalScore || 0}</span>
                </div>
                <div className="p-2 bg-slate-950/60 rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Commercial (40%)</span>
                  <span className="font-mono font-bold text-white">{quote.commercialScore || 0}</span>
                </div>
                <div className="p-2 bg-slate-950/60 rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Delivery (20%)</span>
                  <span className="font-mono font-bold text-white">{quote.deliveryScore || 0}</span>
                </div>
              </div>
              {quote.evaluationRemarks && (
                <p className="text-[11px] text-purple-200/90 pt-1 italic">
                  &ldquo;{quote.evaluationRemarks}&rdquo;
                </p>
              )}
            </div>
          )}

          {/* Quoted Line Items Table */}
          <div className="border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 font-semibold text-slate-300 flex justify-between items-center text-[11px]">
              <span>QUOTED LINE ITEMS ({quote.items?.length || 0})</span>
              <span className="text-slate-400 font-mono">QAS Form OF-002 Itemization</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-3.5 py-2">Item Description</th>
                    <th className="px-3.5 py-2 text-right">Quantity</th>
                    <th className="px-3.5 py-2 text-right">Unit Price (ETB)</th>
                    <th className="px-3.5 py-2 text-right">Total Price (ETB)</th>
                    <th className="px-3.5 py-2">Brand / Origin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {quote.items?.map((it, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/30">
                      <td className="px-3.5 py-2.5 font-semibold text-white">
                        {it.materialName}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold text-slate-200">
                        {Number(it.quantity).toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-300">
                        {formatETB(Number(it.unitPrice))}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold text-emerald-400">
                        {formatETB(Number(it.totalPrice))}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-400 text-[11px]">
                        {it.brandOrigin || "Standard Specification"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Summary */}
            <div className="p-3.5 bg-slate-950/90 border-t border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Quoted Subtotal (Before Tax):</span>
                <span className="font-mono text-slate-200 font-semibold">{formatETB(quote.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>{quote.taxName || `Statutory VAT (${quote.taxRate || 15}%)`}:</span>
                <span className="font-mono text-emerald-400 font-semibold">+{formatETB(quote.taxAmount || 0)}</span>
              </div>
              <div className="flex justify-between text-white font-bold pt-1.5 border-t border-slate-800 text-sm">
                <span>Grand Total (ETB):</span>
                <span className="font-mono text-emerald-400">{formatETB(quote.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex justify-between items-center">
          <Link
            href={`/procurement/quotations/reports/quotation-analysis?prId=${quote.prId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded-xl text-xs font-semibold transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Open QAS Sheet (OF-002)</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditQuotationModal({
  quote,
  suppliers,
  taxConfigs,
  onClose,
}: {
  quote: QuotationDetailModalData | null;
  suppliers: SupplierOpt[];
  taxConfigs: TaxConfigOpt[];
  onClose: () => void;
}) {
  const [quotationNo, setQuotationNo] = useState<string>(quote?.quotationNo || "");
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(quote?.supplierId || suppliers[0]?.id || "");
  const [deliveryTimeDays, setDeliveryTimeDays] = useState<number>(quote?.deliveryTimeDays || 7);
  const [paymentTerms, setPaymentTerms] = useState<string>(quote?.paymentTerms || "30_DAYS_CREDIT");
  const [warrantyPeriod, setWarrantyPeriod] = useState<string>(quote?.warrantyPeriod || "");
  const [selectedTaxConfigId, setSelectedTaxConfigId] = useState<string>(
    quote?.taxConfigId || taxConfigs.find((t) => t.code === "VAT-15")?.id || taxConfigs[0]?.id || ""
  );

  const selectedTax = taxConfigs.find((t) => t.id === selectedTaxConfigId);
  const taxRate = selectedTax ? selectedTax.rate : quote?.taxRate || 15.0;

  const [lines, setLines] = useState<Array<{
    materialId: string;
    materialName: string;
    quantity: number;
    unitPrice: number;
    brandOrigin: string;
  }>>(() => {
    if (quote?.items && quote.items.length > 0) {
      return quote.items.map((it) => ({
        materialId: it.materialId || "",
        materialName: it.materialName,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        brandOrigin: it.brandOrigin || "",
      }));
    }
    return [];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  if (!quote) return null;

  function updateLinePrice(idx: number, price: number) {
    const updated = [...lines];
    updated[idx].unitPrice = price;
    setLines(updated);
  }

  function updateLineBrand(idx: number, brand: string) {
    const updated = [...lines];
    updated[idx].brandOrigin = brand;
    setLines(updated);
  }

  const subtotal = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);
  const taxAmount = (subtotal * taxRate) / 100;
  const grandTotal = subtotal + taxAmount;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("id", quote!.id);
    formData.append("quotationNo", quotationNo);
    formData.append("supplierId", selectedSupplierId);
    formData.append("deliveryTimeDays", String(deliveryTimeDays));
    formData.append("paymentTerms", paymentTerms);
    formData.append("warrantyPeriod", warrantyPeriod);
    formData.append("taxConfigId", selectedTaxConfigId);
    formData.append("itemsJson", JSON.stringify(lines));

    const res = await updateQuotation(formData);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to update quotation.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Edit3 className="w-4 h-4" />
              </span>
              Edit Supplier Quotation ({quote.quotationNo})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Update commercial offer, tax classification, delivery time, or unit pricing
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Quotation Reference No. (የማቅረቢያ ቁጥር)
              </label>
              <input
                type="text"
                value={quotationNo}
                onChange={(e) => setQuotationNo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Supplier / Bidder (ተጫራች አቅራቢ)
              </label>
              <SearchableSelect
                options={supplierOptions}
                value={selectedSupplierId}
                onChange={(val) => setSelectedSupplierId(val)}
                placeholder="Select or search supplier..."
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Delivery Time (Days)
              </label>
              <input
                type="number"
                min="1"
                value={deliveryTimeDays}
                onChange={(e) => setDeliveryTimeDays(parseInt(e.target.value, 10) || 7)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Payment Terms (የአከፋፈል ሁኔታ)
              </label>
              <select
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              >
                <option value="30_DAYS_CREDIT">30 Days Credit (መደበኛ የ30 ቀን ብድር)</option>
                <option value="CASH_ON_DELIVERY">Cash on Delivery (ሲረከቡ ክፍያ)</option>
                <option value="ADVANCE_PAYMENT">100% Advance Payment (ቅድመ ክፍያ)</option>
                <option value="50_50">50% Advance / 50% Delivery</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Warranty Period
              </label>
              <input
                type="text"
                value={warrantyPeriod}
                onChange={(e) => setWarrantyPeriod(e.target.value)}
                placeholder="e.g. 12 Months / N/A"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Tax Classification */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Applied Tax Category (የግብር ምደባ)
            </label>
            <SearchableSelect
              options={taxConfigOptions}
              value={selectedTaxConfigId}
              onChange={(val) => setSelectedTaxConfigId(val)}
              placeholder="Select tax configuration..."
              className="w-full"
            />
          </div>

          {/* Line Items Pricing Table */}
          <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/40 space-y-3">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
              Quoted Item Unit Prices ({lines.length})
            </span>

            <div className="space-y-2">
              {lines.map((line, idx) => {
                const lineTotal = (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0);
                return (
                  <div key={idx} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-2">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-6 font-semibold text-white">
                        {line.materialName} ({line.quantity} units)
                      </div>

                      <div className="col-span-3">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400 text-[10px]">ETB</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={line.unitPrice}
                            onChange={(e) => updateLinePrice(idx, parseFloat(e.target.value) || 0)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white text-right font-mono focus:border-purple-500"
                          />
                        </div>
                      </div>

                      <div className="col-span-3 text-right font-mono font-bold text-emerald-400">
                        {formatETB(lineTotal)}
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Brand / Origin / Model Details (e.g. Dangote 42.5N, Turkish Rebar)"
                      value={line.brandOrigin}
                      onChange={(e) => updateLineBrand(idx, e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>

            {/* Price Buildup */}
            <div className="pt-2 border-t border-slate-800 space-y-1 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span className="font-mono text-slate-200">{formatETB(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Tax ({taxRate}%):</span>
                <span className="font-mono text-emerald-400">+{formatETB(taxAmount)}</span>
              </div>
              <div className="flex justify-between text-white font-bold pt-1 border-t border-slate-800">
                <span>Grand Total:</span>
                <span className="font-mono text-emerald-400 text-sm">{formatETB(grandTotal)}</span>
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
              className="px-5 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-xl transition-colors disabled:opacity-50 shadow-lg shadow-purple-600/20"
            >
              {loading ? "Saving..." : "Save Quotation Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteQuotationModal({
  quote,
  onClose,
}: {
  quote: { id: string; quotationNo: string; supplierName: string; isWinningBid: boolean; grandTotal: number } | null;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!quote) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteQuotation(quote!.id);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to delete quotation.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Delete Supplier Quotation</h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{quote.quotationNo}</p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
          <div className="flex justify-between text-slate-400">
            <span>Supplier:</span>
            <span className="font-semibold text-white">{quote.supplierName}</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Offer Value:</span>
            <span className="font-mono font-bold text-emerald-400">{formatETB(quote.grandTotal)}</span>
          </div>
          {quote.isWinningBid && (
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded text-amber-300 text-[11px]">
              ⚠️ This is an awarded winning bid. Deleting it will revoke the award for this tender.
            </div>
          )}
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Are you sure you want to delete this quotation offer? Quotations with active purchase orders cannot be deleted.
        </p>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition shadow-lg shadow-rose-600/20 disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
