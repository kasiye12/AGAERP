"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  ShieldCheck,
  Building2,
  Calendar,
  DollarSign,
  FileText,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import { recordTaxRemittance, RecordRemittanceInput } from "./actions";
import { ETHIOPIAN_MONTHS } from "@/lib/ethiopianCalendar";

interface RemittanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: "VAT_01" | "WHT_01" | "PIT_01" | "PEN_01" | "CIT_SCHEDULE_C";
  defaultMonth?: number;
  defaultYear?: number;
  suggestedAmount?: number;
  onSuccess?: () => void;
}

export function RemittanceModal({
  isOpen,
  onClose,
  defaultType = "PIT_01",
  defaultMonth = 1,
  defaultYear = 2017,
  suggestedAmount = 0,
  onSuccess,
}: RemittanceModalProps) {
  const [declarationType, setDeclarationType] = useState<
    "VAT_01" | "WHT_01" | "PIT_01" | "PEN_01" | "CIT_SCHEDULE_C"
  >(defaultType);
  const [month, setMonth] = useState<number>(defaultMonth);
  const [year, setYear] = useState<number>(defaultYear);
  const [amount, setAmount] = useState<number>(suggestedAmount);
  const [remittanceDate, setRemittanceDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [remittanceDateEth, setRemittanceDateEth] = useState<string>("");
  const [eTaxBatchRef, setETaxBatchRef] = useState<string>("");
  const [bankSlipNo, setBankSlipNo] = useState<string>("");
  const [bankName, setBankName] = useState<string>("Commercial Bank of Ethiopia (CBE)");
  const [notes, setNotes] = useState<string>("");
  const [postToGeneralLedger, setPostToGeneralLedger] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setDeclarationType(defaultType);
    setMonth(defaultMonth);
    setYear(defaultYear);
    setAmount(suggestedAmount);
  }, [defaultType, defaultMonth, defaultYear, suggestedAmount]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const currentMonth = ETHIOPIAN_MONTHS[month - 1] || ETHIOPIAN_MONTHS[0];
  const taxPeriodLabel = `${currentMonth.nameAm} ${year} ዓ.ም (${currentMonth.nameEn} ${year} EFY)`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amount <= 0) {
      setError("Please provide a valid remittance amount in ETB.");
      return;
    }
    if (!eTaxBatchRef.trim()) {
      setError("MoREV e-Tax or POEPA e-Pension batch acknowledgment number is mandatory.");
      return;
    }
    if (!bankSlipNo.trim()) {
      setError("Bank payment slip / CBE transaction reference number is mandatory.");
      return;
    }

    try {
      setLoading(true);
      const input: RecordRemittanceInput = {
        declarationType,
        taxPeriod: taxPeriodLabel,
        month,
        year,
        amount,
        remittanceDate,
        remittanceDateEth: remittanceDateEth.trim() || `${currentMonth.nameAm} ${year} ዓ.ም`,
        eTaxBatchRef: eTaxBatchRef.trim(),
        bankSlipNo: bankSlipNo.trim(),
        bankName,
        notes: notes.trim(),
        postToGeneralLedger,
      };

      const res = await recordTaxRemittance(input);
      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          onSuccess?.();
          onClose();
        }, 1200);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to record statutory tax remittance.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 text-left animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Record Statutory Tax / Pension Remittance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                የገቢዎች ሚኒስቴር (MoREV) ወይም የጡረታ ፈንድ (POEPA) የክፍያ ማረጋገጫ መዝገብ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>Statutory remittance recorded successfully! Updating registry...</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Statutory Return Type (የግብር/የጡረታ ዓይነት)
              </label>
              <select
                value={declarationType}
                onChange={(e) => setDeclarationType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              >
                <option value="PIT_01">MoREV Employment Income Tax (Form PIT-01)</option>
                <option value="PEN_01">POEPA Social Security Pension 18% (Form PEN-01)</option>
                <option value="VAT_01">MoREV Monthly VAT Return 15% (Form VAT-01)</option>
                <option value="WHT_01">MoREV Withholding Tax 2%/30% (Form WHT-01)</option>
                <option value="CIT_SCHEDULE_C">MoREV Business Profit Tax 30% (Schedule 'C')</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Remittance Fiscal Period (የታክስ ዘመን)
              </label>
              <div className="flex gap-2">
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                >
                  {ETHIOPIAN_MONTHS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nameAm} ({m.nameEn})
                    </option>
                  ))}
                </select>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-24 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                >
                  <option value={2016}>2016 ዓ.ም</option>
                  <option value={2017}>2017 ዓ.ም</option>
                  <option value={2018}>2018 ዓ.ም</option>
                  <option value={2019}>2019 ዓ.ም</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Remitted Amount in ETB (የተከፈለው ብር)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-mono">ETB</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  required
                  className="w-full pl-12 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Remittance Date (የክፍያ ቀን)
              </label>
              <input
                type="date"
                value={remittanceDate}
                onChange={(e) => setRemittanceDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                e-Tax / e-Pension Batch Ref (የኢ-ታክስ መለያ ቁጥር)
              </label>
              <input
                type="text"
                value={eTaxBatchRef}
                onChange={(e) => setETaxBatchRef(e.target.value)}
                required
                placeholder="e.g. MOREV-ETAX-2017-09412"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Bank Slip / CBE Transaction Ref (የባንክ ደረሰኝ ቁጥር)
              </label>
              <input
                type="text"
                value={bankSlipNo}
                onChange={(e) => setBankSlipNo(e.target.value)}
                required
                placeholder="e.g. CBE-TX-98412841"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Disbursement Bank Account (የከፋይ ባንክ)
              </label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              >
                <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                <option value="Bank of Abyssinia (BOA)">Bank of Abyssinia (BOA)</option>
                <option value="Awash Bank">Awash Bank</option>
                <option value="Dashen Bank">Dashen Bank</option>
                <option value="Ministry of Finance Treasury Single Account (TSA)">
                  Treasury Single Account (TSA)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Ethiopian Date Note (የኢትዮጵያ ቀን ማስታወሻ)
              </label>
              <input
                type="text"
                value={remittanceDateEth}
                onChange={(e) => setRemittanceDateEth(e.target.value)}
                placeholder="e.g. 15/02/2017 ዓ.ም"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
              Internal Audit Notes &amp; Payment Voucher Reference
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Settled via PV-2026-0814, verified against payroll register and MoREV portal acknowledgment."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white resize-none"
            />
          </div>

          {/* General Ledger Auto-Posting Option */}
          <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={postToGeneralLedger}
                onChange={(e) => setPostToGeneralLedger(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div className="text-[11px] text-slate-700 dark:text-slate-300">
                <span className="font-bold text-slate-900 dark:text-white block">
                  Automatically post Settlement Journal Voucher to General Ledger (AABE &amp; IFRS)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Debits Liability Account (2200/2120) and Credits Cash at Bank (1000) for real-time ledger reconciliation.
                </span>
              </div>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              {loading ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm &amp; Record Remittance</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
