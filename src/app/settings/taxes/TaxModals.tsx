"use client";

import { useState } from "react";
import { createTaxConfig, updateTaxConfig } from "./actions";

interface TaxConfigData {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  rate: number;
  taxType: string;
  applicableTo: string;
  thresholdAmount: number | null;
  isStatutory: boolean;
  legalArticle: string | null;
  description: string | null;
  isActive: boolean;
}

interface NewTaxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NewTaxModal({ isOpen, onClose }: NewTaxModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createTaxConfig(formData);

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to create tax configuration.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">⚖️</span>
              Configure New Tax or Deduction Type
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">አዲስ የታክስ ወይም የቅድመ ግብር ዓይነት መመዝገቢያ</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tax Code (መለያ ኮድ) <span className="text-rose-400">*</span>
              </label>
              <input
                name="code"
                type="text"
                required
                placeholder="e.g. VAT-15, WHT-GOODS-2"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tax Category (የታክስ ምድብ) <span className="text-rose-400">*</span>
              </label>
              <select
                name="taxType"
                defaultValue="VAT"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="VAT">VAT (Value Added Tax / ተጨማሪ እሴት ታክስ)</option>
                <option value="WITHHOLDING">WITHHOLDING (Withholding Tax / ቅድመ ግብር)</option>
                <option value="TOT">TOT (Turnover Tax / ተርን ኦቨር ታክስ)</option>
                <option value="RETENTION">RETENTION (Performance Retention / ማቆያ)</option>
                <option value="CUSTOMS">CUSTOMS (Customs Duty / ጉምሩክ ቀረጥ)</option>
                <option value="SURTAX">SURTAX (Sur-Tax / ተጨማሪ ቀረጥ)</option>
                <option value="STAMP_DUTY">STAMP DUTY (የቴምብር ቀረጥ)</option>
                <option value="OTHER">OTHER (ሌላ)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Display Name (English) <span className="text-rose-400">*</span>
              </label>
              <input
                name="name"
                type="text"
                required
                placeholder="e.g. Value Added Tax (15%)"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Display Name (Amharic)
              </label>
              <input
                name="nameAmharic"
                type="text"
                placeholder="e.g. የተጨማሪ እሴት ታክስ (15%)"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Rate Percentage (%) <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  name="rate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  required
                  placeholder="15.00"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 pr-8"
                />
                <span className="absolute right-3 top-2 text-xs text-slate-400">%</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Exemption Threshold (ETB)
              </label>
              <input
                name="thresholdAmount"
                type="number"
                step="0.01"
                min="0"
                placeholder="10000.00"
                defaultValue="0.00"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Applicable Transaction
              </label>
              <select
                name="applicableTo"
                defaultValue="ALL"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Transactions (ሁሉንም)</option>
                <option value="PURCHASE_ORDER">Purchase Orders (PO Only)</option>
                <option value="QUOTATION">Quotations / RFQs</option>
                <option value="PAYMENT_VOUCHER">Payment Vouchers (PV Only)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Legal Article / Proclamation Reference (የአዋጅ ማጣቀሻ)
            </label>
            <input
              name="legalArticle"
              type="text"
              placeholder="e.g. Proclamation No. 285/2002 Art. 7 or No. 979/2016 Art. 92"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Description & Rules
            </label>
            <textarea
              name="description"
              rows={2}
              placeholder="Operational description or guidance for finance & procurement officers..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              id="isStatutory"
              name="isStatutory"
              type="checkbox"
              value="true"
              defaultChecked
              className="rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
            />
            <label htmlFor="isStatutory" className="text-xs text-slate-300">
              Statutory Federal Tax (የፌዴራል ሕጋዊ ግዴታ የሆነ ታክስ)
            </label>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors disabled:opacity-50 shadow-lg shadow-emerald-600/20"
            >
              {loading ? "Saving..." : "Save Tax Config"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditTaxModalProps {
  tax: TaxConfigData | null;
  onClose: () => void;
}

export function EditTaxModal({ tax, onClose }: EditTaxModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!tax) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await updateTaxConfig(formData);

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to update tax configuration.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">⚙️</span>
              Edit Tax Configuration ({tax.code})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">የታክስ መረጃና ምጣኔ ማስተካከያ</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <input type="hidden" name="id" value={tax.id} />

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Tax Code (Locked)</label>
              <input
                type="text"
                disabled
                value={tax.code}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-400 font-mono uppercase cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tax Category <span className="text-rose-400">*</span>
              </label>
              <select
                name="taxType"
                defaultValue={tax.taxType}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="VAT">VAT (Value Added Tax)</option>
                <option value="WITHHOLDING">WITHHOLDING (Withholding Tax)</option>
                <option value="TOT">TOT (Turnover Tax)</option>
                <option value="RETENTION">RETENTION (Performance Retention)</option>
                <option value="CUSTOMS">CUSTOMS (Customs Duty)</option>
                <option value="SURTAX">SURTAX (Sur-Tax)</option>
                <option value="STAMP_DUTY">STAMP DUTY</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Display Name (English) <span className="text-rose-400">*</span>
              </label>
              <input
                name="name"
                type="text"
                required
                defaultValue={tax.name}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Display Name (Amharic)
              </label>
              <input
                name="nameAmharic"
                type="text"
                defaultValue={tax.nameAmharic || ""}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Rate Percentage (%) <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  name="rate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  required
                  defaultValue={tax.rate}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500 pr-8"
                />
                <span className="absolute right-3 top-2 text-xs text-slate-400">%</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Threshold (ETB)
              </label>
              <input
                name="thresholdAmount"
                type="number"
                step="0.01"
                min="0"
                defaultValue={tax.thresholdAmount || 0}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Applicable Transaction
              </label>
              <select
                name="applicableTo"
                defaultValue={tax.applicableTo}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Transactions</option>
                <option value="PURCHASE_ORDER">Purchase Orders</option>
                <option value="QUOTATION">Quotations</option>
                <option value="PAYMENT_VOUCHER">Payment Vouchers</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Legal Article / Proclamation Reference
            </label>
            <input
              name="legalArticle"
              type="text"
              defaultValue={tax.legalArticle || ""}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Description & Rules
            </label>
            <textarea
              name="description"
              rows={2}
              defaultValue={tax.description || ""}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              <input
                id="editIsStatutory"
                name="isStatutory"
                type="checkbox"
                value="true"
                defaultChecked={tax.isStatutory}
                className="rounded border-slate-800 text-blue-500 focus:ring-blue-500 bg-slate-950"
              />
              <label htmlFor="editIsStatutory" className="text-xs text-slate-300">
                Statutory Federal Mandate
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="editIsActive"
                name="isActive"
                type="checkbox"
                value="true"
                defaultChecked={tax.isActive}
                className="rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
              />
              <label htmlFor="editIsActive" className="text-xs font-medium text-emerald-400">
                Active in System Dropdowns
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors disabled:opacity-50 shadow-lg shadow-blue-600/20"
            >
              {loading ? "Updating..." : "Update Configuration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
