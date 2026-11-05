"use client";

import { useState } from "react";
import {
  Lock,
  Unlock,
  AlertTriangle,
  Package,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  X,
  ShieldAlert,
  Loader2,
  HelpCircle,
} from "lucide-react";
import {
  togglePeriodStatus,
  toggleStoreFreeze,
  recordPhysicalInventoryCount,
  executeYearEndFinancialClose,
} from "./actions";

interface PeriodData {
  id: string;
  fiscalYear: string;
  periodNumber: number;
  periodNameEn: string;
  periodNameAm: string;
  status: "OPEN" | "SOFT_CLOSED" | "HARD_LOCKED";
  isPagume: boolean;
}

interface StoreData {
  id: string;
  name: string;
  location: string | null;
  isFrozenForCount: boolean;
}

export function TogglePeriodModal({
  period,
  isOpen,
  onClose,
  isAdmin,
}: {
  period: PeriodData | null;
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
}) {
  const [targetStatus, setTargetStatus] = useState<"OPEN" | "SOFT_CLOSED" | "HARD_LOCKED">("SOFT_CLOSED");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !period) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("periodId", period!.id);
    formData.append("targetStatus", targetStatus);
    formData.append("reason", reason);

    const res = await togglePeriodStatus(formData);
    setLoading(false);

    if (!res.success) {
      setError(res.message || "Failed to update period status.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-lg">
              Manage Fiscal Period / የሒሳብ ክፍለ-ጊዜ ሁኔታ
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">
              Target Ethiopian Period
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Month {period.periodNumber}:</span>
              <span className="text-blue-600 dark:text-blue-400">{period.periodNameAm} ({period.periodNameEn})</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                {period.fiscalYear}
              </span>
            </div>
            {period.isPagume && (
              <div className="mt-2 text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Month 13 (Pagume) is designated for Year-End closing adjustments and audit accruals.
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Target Status / የሚቀየርበት ሁኔታ
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTargetStatus("OPEN")}
                className={`py-2 px-3 text-xs font-bold rounded-lg border transition text-center ${
                  targetStatus === "OPEN"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                OPEN (ክፍት)
              </button>
              <button
                type="button"
                onClick={() => setTargetStatus("SOFT_CLOSED")}
                className={`py-2 px-3 text-xs font-bold rounded-lg border transition text-center ${
                  targetStatus === "SOFT_CLOSED"
                    ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                SOFT-CLOSED (ጊዜያዊ ዝግት)
              </button>
              <button
                type="button"
                onClick={() => setTargetStatus("HARD_LOCKED")}
                className={`py-2 px-3 text-xs font-bold rounded-lg border transition text-center ${
                  targetStatus === "HARD_LOCKED"
                    ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                LOCKED (የተቆለፈ)
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {targetStatus === "OPEN" && "Regular journal entries, payments, and site transactions can be posted."}
              {targetStatus === "SOFT_CLOSED" && "Blocks new invoices & vouchers; permits adjusting journal entries by Finance Admin."}
              {targetStatus === "HARD_LOCKED" && "Strictly freezes the entire period. Absolutely no postings or modifications allowed."}
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Administrative Justification Reason / የውሳኔው ምክንያት
            </label>
            <textarea
              required={targetStatus === "OPEN" || targetStatus === "HARD_LOCKED"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Month-end statutory audit complete, approved by Finance Director..."
              rows={3}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {!isAdmin && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-300">
              <ShieldAlert className="w-4 h-4 inline mr-1" />
              Only Administrators have permission to change period statuses. Action will be rejected.
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !isAdmin}
              className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50 flex items-center gap-2 shadow-sm"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Apply Status Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ToggleStoreFreezeModal({
  store,
  isOpen,
  onClose,
  isAdmin,
}: {
  store: StoreData | null;
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
}) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !store) return null;

  const willFreeze = !store.isFrozenForCount;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("storeId", store!.id);
    formData.append("freeze", willFreeze ? "true" : "false");
    formData.append("reason", reason);

    const res = await toggleStoreFreeze(formData);
    setLoading(false);

    if (!res.success) {
      setError(res.message || "Failed to update store status.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className={`px-6 py-4 text-white flex items-center justify-between ${willFreeze ? "bg-rose-900" : "bg-emerald-900"}`}>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            <h3 className="font-bold text-lg">
              {willFreeze ? "Freeze Store for Count / የዕቃ ቆጠራ ማገድ" : "Unfreeze Store / ዕቃ ቤት መልቀቅ"}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">
              Target Warehouse / Store
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white">
              {store.name} {store.location && `(${store.location})`}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {willFreeze
                ? "Freezing blocks all Store Issue Vouchers (SIV / Model 19), Returns (SRV / Model 20), Transfers (STV / Model 21), and Goods Receiving Notes (GRN / Model 22) during stock count."
                : "Unfreezing restores normal voucher operations once the physical count has been registered and verified."}
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Operation Reason / የትዕዛዝ ምክንያት
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={willFreeze ? "e.g. Sene 30 Annual Physical Count Committee Audit" : "e.g. Physical count reconciled, resuming store operations"}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !isAdmin}
              className={`px-4 py-2 text-sm font-bold text-white rounded-lg transition disabled:opacity-50 flex items-center gap-2 shadow-sm ${
                willFreeze ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {willFreeze ? "Confirm Freeze" : "Confirm Unfreeze"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PhysicalCountModal({
  store,
  isOpen,
  onClose,
  isAdmin,
}: {
  store: StoreData | null;
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
}) {
  const [fiscalYear, setFiscalYear] = useState("2017 E.C.");
  const [periodName, setPeriodName] = useState("Sene 30 / Pagume Year-End");
  const [bookValueEtb, setBookValueEtb] = useState("");
  const [countedValueEtb, setCountedValueEtb] = useState("");
  const [overageItemsCount, setOverageItemsCount] = useState("0");
  const [shortageItemsCount, setShortageItemsCount] = useState("0");
  const [committeeChair, setCommitteeChair] = useState("");
  const [internalAuditor, setInternalAuditor] = useState("");
  const [siteEngineer, setSiteEngineer] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !store) return null;

  const bookNum = parseFloat(bookValueEtb) || 0;
  const countNum = parseFloat(countedValueEtb) || 0;
  const discrepancy = countNum - bookNum;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("storeId", store!.id);
    formData.append("fiscalYear", fiscalYear);
    formData.append("periodName", periodName);
    formData.append("bookValueEtb", bookValueEtb);
    formData.append("countedValueEtb", countedValueEtb);
    formData.append("overageItemsCount", overageItemsCount);
    formData.append("shortageItemsCount", shortageItemsCount);
    formData.append("committeeChair", committeeChair);
    formData.append("internalAuditor", internalAuditor);
    formData.append("siteEngineer", siteEngineer);
    formData.append("notes", notes);

    const res = await recordPhysicalInventoryCount(formData);
    setLoading(false);

    if (!res.success) {
      setError(res.message || "Failed to record physical count.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-lg">
              Record Physical Inventory Count / የዕቃ ቆጠራ ውጤት መመዝገቢያ
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Warehouse / Store
              </label>
              <input
                type="text"
                disabled
                value={`${store.name} ${store.location ? `(${store.location})` : ""}`}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Ethiopian Fiscal Year
              </label>
              <input
                type="text"
                required
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                System Book Value (ETB) / በሰነድ የተመዘገበ ዋጋ
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={bookValueEtb}
                onChange={(e) => setBookValueEtb(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Physical Counted Value (ETB) / በቆጠራ የተገኘ ዋጋ
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={countedValueEtb}
                onChange={(e) => setCountedValueEtb(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-blue-600"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Net Discrepancy (ብልጫ / ጉድለት):
            </span>
            <span
              className={`font-mono font-bold text-sm ${
                discrepancy > 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : discrepancy < 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              ETB {discrepancy.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
              {discrepancy > 0 ? "(Overage / ብልጫ)" : discrepancy < 0 ? "(Shortage / ጉድለት)" : "(Exact Match)"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Overage Items Count / የብልጫ ዕቃዎች ብዛት
              </label>
              <input
                type="number"
                value={overageItemsCount}
                onChange={(e) => setOverageItemsCount(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Shortage Items Count / የጉድለት ዕቃዎች ብዛት
              </label>
              <input
                type="number"
                value={shortageItemsCount}
                onChange={(e) => setShortageItemsCount(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
              Statutory Stocktaking Committee / የቆጠራ ኮሚቴ አባላት
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Storekeeper (ሰብሳቢ)</label>
                <input
                  type="text"
                  required
                  value={committeeChair}
                  onChange={(e) => setCommitteeChair(e.target.value)}
                  placeholder="Storekeeper Name"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Internal Auditor (ኦዲተር)</label>
                <input
                  type="text"
                  required
                  value={internalAuditor}
                  onChange={(e) => setInternalAuditor(e.target.value)}
                  placeholder="Auditor Name"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Materials Engineer (መሃንዲስ)</label>
                <input
                  type="text"
                  required
                  value={siteEngineer}
                  onChange={(e) => setSiteEngineer(e.target.value)}
                  placeholder="Engineer Name"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reconciliation Remarks / የኮሚቴው አስተያየት
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Fuel dipstick calibration confirmed, bulk cement loss within 0.5% tolerance..."
              rows={2}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !isAdmin}
              className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition disabled:opacity-50 flex items-center gap-2 shadow-sm"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Save & Reconcile Count
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function YearEndCloseModal({
  isOpen,
  onClose,
  fiscalYear,
  revenue,
  expenses,
  isAdmin,
}: {
  isOpen: boolean;
  onClose: () => void;
  fiscalYear: string;
  revenue: number;
  expenses: number;
  isAdmin: boolean;
}) {
  const [closingNotes, setClosingNotes] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const operatingProfit = revenue - expenses;
  const corporateTax = operatingProfit > 0 ? operatingProfit * 0.30 : 0;
  const netRetained = operatingProfit - corporateTax;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmed) {
      setError("Please check the confirmation box to authorize year-end close.");
      return;
    }

    setError(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("fiscalYear", fiscalYear);
    formData.append("closingNotes", closingNotes);

    const res = await executeYearEndFinancialClose(formData);
    setLoading(false);

    if (!res.success) {
      setError(res.message || "Failed to execute year-end close.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        <div className="px-6 py-4 bg-purple-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-lg">
              Execute Year-End Close / ዓመታዊ የሒሳብ ዝግት ማጠቃለያ
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-bold">
              Year-End P&L Net Position ({fiscalYear})
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Total Operating Revenues:</span>
              <span className="font-mono font-bold text-emerald-600">ETB {revenue.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Total Construction & Direct Expenses:</span>
              <span className="font-mono font-bold text-rose-600">ETB {expenses.toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-semibold">
              <span>Operating Profit (EBIT):</span>
              <span className="font-mono text-blue-600">ETB {operatingProfit.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Statutory 30% Schedule 'C' Corporate Tax Provision:</span>
              <span className="font-mono text-amber-600">ETB {corporateTax.toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-base font-bold text-slate-900 dark:text-white">
              <span>Net Transferred to Retained Earnings (Account 3000):</span>
              <span className="font-mono text-purple-600 dark:text-purple-400">ETB {netRetained.toLocaleString()}</span>
            </div>
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Administrative Impact of Year-End Close
            </div>
            <p>
              Executing Year-End Close will zero out all nominal accounts, post the net balance to Retained Earnings (የተከማቸ ትርፍ/ኪሳራ), and <strong>HARD-LOCK all 13 periods</strong> of {fiscalYear}.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Closing Memorandum & Audit Notes
            </label>
            <textarea
              required
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="e.g. Approved by Board of Directors & Audited by External Auditors..."
              rows={3}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1 w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
            />
            <span className="text-xs text-slate-600 dark:text-slate-400">
              I certify as an authorized Administrator that all adjustments, physical stock counts, and bank reconciliations for {fiscalYear} are complete and verified.
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !confirmed || !isAdmin}
              className="px-5 py-2 text-sm font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg transition disabled:opacity-50 flex items-center gap-2 shadow-sm"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Execute Year-End Close & Lock Year
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
