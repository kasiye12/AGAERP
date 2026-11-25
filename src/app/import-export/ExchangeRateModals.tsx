"use client";

import React, { useState, useTransition } from "react";
import {
  Globe,
  DollarSign,
  TrendingUp,
  TrendingDown,
  X,
  Plus,
  Scale,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Printer,
  FileSpreadsheet,
} from "lucide-react";
import { recordExchangeRate, settleLetterOfCredit } from "./actions";
import {
  SUPPORTED_CURRENCIES,
  computeForexVariance,
  computeLCLandedCost,
} from "@/lib/multiCurrencyCalculations";

export function RecordExchangeRateModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await recordExchangeRate(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to record exchange rate.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-xs font-semibold text-xs tracking-wide transition-all cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        Record Daily NBE FX Rate
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    Record Daily NBE Exchange Rate
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Commercial Bank of Ethiopia (CBE) / NBE Indicative Fixing
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Foreign Currency *
                </label>
                <select
                  name="currency"
                  required
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-semibold cursor-pointer"
                >
                  {SUPPORTED_CURRENCIES.filter((c) => !c.isBaseCurrency).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code} - {c.name} ({c.nameAm})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Bank / Source *
                </label>
                <select
                  name="bankSource"
                  required
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white cursor-pointer"
                >
                  <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                  <option value="National Bank of Ethiopia (NBE)">National Bank of Ethiopia (NBE Indicative)</option>
                  <option value="Awash Bank">Awash Bank</option>
                  <option value="Dashen Bank">Dashen Bank</option>
                  <option value="Bank of Abyssinia">Bank of Abyssinia</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Buying Rate (ETB) *
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    name="buyingRate"
                    required
                    placeholder="e.g. 135.2000"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Selling Rate (ETB) *
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    name="sellingRate"
                    required
                    placeholder="e.g. 137.9000"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Market Mid Rate (ETB, Optional)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  name="midRate"
                  placeholder="Auto-calculated if left blank"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Reference / Bulletin Notes
                </label>
                <input
                  type="text"
                  name="notes"
                  placeholder="e.g. FX Circular No. 04/2026 daily closing"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold shadow cursor-pointer disabled:opacity-50"
                >
                  {isPending ? "Recording..." : "Save FX Rate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

interface SettleLCModalProps {
  isOpen: boolean;
  onClose: () => void;
  lc: any | null;
}

export function SettleLCModal({ isOpen, onClose, lc }: SettleLCModalProps) {
  const [settlementRate, setSettlementRate] = useState<number>(
    lc?.exchangeRate ? Number(lc.exchangeRate) : 135.5
  );
  const [customsDeclNo, setCustomsDeclNo] = useState<string>(
    lc?.customsDeclarationNo || ""
  );
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !lc) return null;

  const amountFcy = Number(lc.amount || 0);
  const openRate = Number(lc.exchangeRate || 135.5);
  const forex = computeForexVariance(amountFcy, openRate, settlementRate);
  const landed = computeLCLandedCost({
    fobAmountFcy: amountFcy,
    currency: lc.currency,
    exchangeRate: settlementRate,
  });

  const handleSettle = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("lcId", lc.id);
    formData.append("settlementRate", settlementRate.toString());
    formData.append("customsDeclarationNo", customsDeclNo);

    startTransition(async () => {
      const res = await settleLetterOfCredit(formData);
      if (res.success) {
        onClose();
      } else {
        alert(res.message || "Failed to settle LC.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs text-left">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-2xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Letter of Credit Financial Settlement &amp; Forex Variance
              </h3>
              <p className="text-xs text-gray-500">
                {lc.lcNumber} • {lc.bankName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSettle} className="space-y-4 mt-4 text-xs">
          {/* Summary Row */}
          <div className="grid grid-cols-3 gap-2 bg-gray-50 dark:bg-slate-800/60 p-3 rounded-xl border border-gray-200 dark:border-slate-800 font-mono text-[11px]">
            <div>
              <span className="text-gray-500 block text-[9px] uppercase font-sans font-bold">
                LC Amount (FCY):
              </span>
              <span className="font-bold text-black dark:text-white">
                {lc.currency} {amountFcy.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block text-[9px] uppercase font-sans font-bold">
                Opening Spot FX Rate:
              </span>
              <span className="font-bold text-blue-700 dark:text-blue-400">
                {openRate.toFixed(4)} ETB
              </span>
            </div>
            <div>
              <span className="text-gray-500 block text-[9px] uppercase font-sans font-bold">
                Initial ETB Value:
              </span>
              <span className="font-bold text-black dark:text-white">
                ETB {forex.originalValueEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Settlement Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Settlement Spot Rate (ETB / {lc.currency}) *
              </label>
              <input
                type="number"
                step="0.0001"
                required
                value={settlementRate}
                onChange={(e) => setSettlementRate(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Customs Single Window Declaration No
              </label>
              <input
                type="text"
                placeholder="e.g. ECC-AA-2026-DEC-098"
                value={customsDeclNo}
                onChange={(e) => setCustomsDeclNo(e.target.value)}
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono uppercase"
              />
            </div>
          </div>

          {/* IAS 21 Forex Variance Result Card */}
          <div className={`p-4 rounded-xl border ${
            forex.isGain
              ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800"
              : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-gray-500 block">
                  IFRS IAS 21 Foreign Exchange Realization:
                </span>
                <span className={`text-base font-extrabold ${forex.isGain ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                  {forex.isGain ? "Exchange Loss (ተጨማሪ የብር ወጪ)" : "Exchange Gain (የትርፍ ቅናሽ)"}: ETB {forex.deltaEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono ${
                forex.isGain ? "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
              }`}>
                {forex.percentChange >= 0 ? "+" : ""}{forex.percentChange.toFixed(2)}% FX Variance
              </span>
            </div>
            <div className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">
              Final Bank Debit: ETB {forex.settlementValueEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>

          {/* Ethiopian Customs Commission Landed Cost Table */}
          <div className="border border-gray-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2 bg-gray-50/50 dark:bg-slate-800/30">
            <span className="font-bold text-xs uppercase tracking-wide text-gray-700 dark:text-gray-300 block">
              Estimated Ethiopian Customs Commission (ECC) Landed Cost Breakdown
            </span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-gray-500">FOB Value (ETB):</span>
                <span className="font-mono font-semibold">{landed.fobValueEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Freight &amp; Insurance:</span>
                <span className="font-mono font-semibold">{(landed.freightValueEtb + landed.insuranceValueEtb).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">CIF Port Base:</span>
                <span className="font-mono font-bold text-blue-700 dark:text-blue-400">{landed.cifValueEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Customs Duty (10%):</span>
                <span className="font-mono font-semibold">{landed.customsDutyEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">VAT 15% + Sur Tax 10%:</span>
                <span className="font-mono font-semibold">{(landed.vatAmountEtb + landed.surTaxEtb).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Djibouti Port &amp; Transit:</span>
                <span className="font-mono font-semibold">{landed.portClearanceEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs font-bold">
              <span>Total Landed Warehouse Cost in Ethiopia:</span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400 font-extrabold text-sm">
                ETB {landed.totalLandedCostEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })} ({landed.costMultiplier.toFixed(2)}x FOB)
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold shadow cursor-pointer disabled:opacity-50"
            >
              {isPending ? "Settling LC..." : "Confirm Bank Settlement & Lock Forex"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
