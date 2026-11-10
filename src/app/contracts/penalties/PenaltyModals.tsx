"use client";

import { useState } from "react";
import {
  X,
  AlertTriangle,
  Clock,
  Calendar,
  DollarSign,
  Printer,
  CheckCircle2,
  FileText,
  Building2,
  Scale,
  Percent,
  TrendingDown,
  Info,
  ShieldAlert,
  Eye,
  Trash2,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  issueDelayPenalty,
  grantExtensionOfTime,
  deductPenaltyFromIPC,
  waiveDelayPenalty,
  disputeDelayPenalty,
  deleteDelayPenalty,
} from "./actions";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";

// Status configuration metadata
export const PENALTY_STATUS_META: Record<
  string,
  { label: string; badge: string; icon: any }
> = {
  NOTIFIED: {
    label: "Formal Delay Notice Issued",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300",
    icon: Info,
  },
  ASSESSED: {
    label: "Liquidated Damages Assessed",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300",
    icon: AlertTriangle,
  },
  DEDUCTED_FROM_IPC: {
    label: "Deducted from IPC Valuation",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300",
    icon: CheckCircle2,
  },
  WAIVED_WITH_EOT: {
    label: "Waived / EoT Granted",
    badge: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-300",
    icon: Clock,
  },
  DISPUTED: {
    label: "Subcontractor Disputed",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300",
    icon: ShieldAlert,
  },
  CANCELLED: {
    label: "Notice Cancelled",
    badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300",
    icon: X,
  },
};

// ========================================================
// 1. NEW DELAY PENALTY MODAL
// ========================================================
export function NewDelayPenaltyModal({
  isOpen,
  onClose,
  projects,
  subcontractors,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
  subcontractors: any[];
}) {
  const [selectedSubId, setSelectedSubId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState(
    projects[0]?.id || ""
  );
  const [scheduledDate, setScheduledDate] = useState("");
  const [actualDate, setActualDate] = useState("");
  const [eotDays, setEotDays] = useState(0);
  const [dailyRate, setDailyRate] = useState(0.1); // 0.1% per day
  const [subcontractSum, setSubcontractSum] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  function handleSubcontractorChange(id: string) {
    setSelectedSubId(id);
    const sub = subcontractors.find((s) => s.id === id);
    if (sub && sub.contractSum) {
      setSubcontractSum(Number(sub.contractSum));
      if (sub.projectId) setSelectedProjectId(sub.projectId);
    }
  }

  // Live computations
  const sDate = scheduledDate ? new Date(scheduledDate).getTime() : 0;
  const aDate = actualDate ? new Date(actualDate).getTime() : 0;
  const elapsedDays =
    sDate && aDate
      ? Math.max(0, Math.ceil((aDate - sDate) / (1000 * 60 * 60 * 24)))
      : 0;
  const netDelayDays = Math.max(0, elapsedDays - eotDays);
  const dailyRateFraction = dailyRate / 100;
  const rawLdAmount = netDelayDays * dailyRateFraction * (subcontractSum || 0);
  const maxCapAmount = (subcontractSum || 0) * 0.1;
  const assessedLdAmount = Math.min(rawLdAmount, maxCapAmount);
  const isCapped = rawLdAmount > maxCapAmount;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const res = await issueDelayPenalty(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to issue delay notice.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Issue Subcontract Delay Notice (Form OF-058)
              </h2>
              <p className="text-xs text-rose-100">
                FIDIC Subcontract (2011) Clause 8.7 Liquidated Damages Assessment
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Subcontractor Partner *
              </label>
              <select
                name="subContractorId"
                required
                value={selectedSubId}
                onChange={(e) => handleSubcontractorChange(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              >
                <option value="">Select Subcontractor...</option>
                {subcontractors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.agreementNo || "No Agreement #"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Project *
              </label>
              <select
                name="projectId"
                required
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Milestone Title *
              </label>
              <input
                type="text"
                name="milestoneTitle"
                required
                placeholder="e.g. Substructure Raft Slab Concrete Casting Handover"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Milestone Code / WBS
              </label>
              <input
                type="text"
                name="milestoneCode"
                placeholder="e.g. MS-COR-003"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Contractual Scheduled Date *
              </label>
              <input
                type="date"
                name="scheduledDate"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Actual Handover Date *
              </label>
              <input
                type="date"
                name="actualDate"
                required
                value={actualDate}
                onChange={(e) => setActualDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Approved Extension of Time (EoT Days)
              </label>
              <input
                type="number"
                min="0"
                name="extensionOfTimeDays"
                value={eotDays}
                onChange={(e) => setEotDays(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Daily Delay Rate (% / Day)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                name="dailyRatePercent"
                value={dailyRate}
                onChange={(e) => setDailyRate(parseFloat(e.target.value) || 0.1)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Standard FIDIC default is 0.10% (0.001) per calendar day
              </span>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Base Subcontract Sum (ETB) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  name="subcontractSum"
                  required
                  value={subcontractSum || ""}
                  onChange={(e) => setSubcontractSum(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden font-mono"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">
                  ETB
                </span>
              </div>
            </div>
          </div>

          {/* Real-time Calculation Radar */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span>Liquidated Damages Live Computation</span>
              <span className="text-rose-600 dark:text-rose-400 font-mono">
                {netDelayDays} Net Delay Days
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">Gross Days</span>
                <span className="text-sm font-bold text-slate-800 dark:text-white">
                  {elapsedDays} days
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">EoT Relief</span>
                <span className="text-sm font-bold text-purple-600 dark:text-purple-400">
                  {eotDays} days
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">10% Cap Ceiling</span>
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300 font-mono">
                  ETB {maxCapAmount.toLocaleString()}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900">
                <span className="text-[10px] text-rose-600 dark:text-rose-300 font-bold block">
                  Assessed Penalty
                </span>
                <span className="text-sm font-black text-rose-700 dark:text-rose-400 font-mono">
                  ETB {assessedLdAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {isCapped && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>
                  Notice: Raw calculated LD (ETB {rawLdAmount.toLocaleString()}) exceeded the 10% statutory cap and was clamped to ETB {maxCapAmount.toLocaleString()}.
                </span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Delay Justification &amp; Site Diary Reference *
            </label>
            <textarea
              name="delayJustification"
              required
              rows={2}
              placeholder="Cite Site Daily Diary (OF-028) entries, failed inspection notices, and lack of rebar/plant mobilization..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Prepared By (Claims QS)
              </label>
              <input
                type="text"
                name="preparedBy"
                defaultValue="Kidus Mengesha (Lead Claims QS)"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Subcontractor Site Agent
              </label>
              <input
                type="text"
                name="subcontractorRepresentative"
                placeholder="Name of Subcontractor Authorized Agent"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-hidden"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white shadow-md shadow-rose-500/25 transition-all disabled:opacity-50"
            >
              {loading ? "Issuing..." : "Issue Delay Notice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 2. GRANT EXTENSION OF TIME (EoT) MODAL
// ========================================================
export function GrantEotModal({
  penalty,
  isOpen,
  onClose,
}: {
  penalty: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [eotDays, setEotDays] = useState(7);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !penalty) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("penaltyId", penalty.id);
    const res = await grantExtensionOfTime(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to grant Extension of Time.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">Grant Extension of Time</h2>
              <p className="text-xs text-purple-100">Ref: {penalty.penaltyRef}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Subcontractor:</span>
              <span className="font-bold text-slate-800 dark:text-white">{penalty.subContractor?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current Net Delay:</span>
              <span className="font-bold text-rose-600">{penalty.netDelayDays} days</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Assessed Penalty:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                ETB {Number(penalty.assessedLdAmount).toLocaleString()}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Additional EoT Calendar Days *
            </label>
            <input
              type="number"
              min="1"
              name="additionalEotDays"
              required
              value={eotDays}
              onChange={(e) => setEotDays(parseInt(e.target.value, 10) || 1)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-hidden font-bold"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              Remaining culpable delay after relief: {Math.max(0, penalty.netDelayDays - eotDays)} days
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              EoT Formal Justification *
            </label>
            <textarea
              name="eotJustification"
              required
              rows={2}
              placeholder="Cite Engineer instruction variations, employer utility relocation delays, or adverse weather..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-hidden"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-500/25 disabled:opacity-50"
            >
              {loading ? "Approving..." : "Endorse EoT Relief"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 3. DEDUCT PENALTY FROM IPC MODAL
// ========================================================
export function DeductPenaltyFromIpcModal({
  penalty,
  isOpen,
  onClose,
}: {
  penalty: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !penalty) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("penaltyId", penalty.id);
    const res = await deductPenaltyFromIPC(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to deduct penalty from IPC.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">Deduct LD from Subcontractor IPC</h2>
              <p className="text-xs text-emerald-100">Ref: {penalty.penaltyRef}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1.5">
            <div className="text-emerald-900 dark:text-emerald-200 font-bold uppercase tracking-wider text-[11px]">
              Deduction Amount To Be Applied
            </div>
            <div className="text-2xl font-black text-emerald-950 dark:text-emerald-300 font-mono">
              ETB {Number(penalty.assessedLdAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <p className="text-emerald-700 dark:text-emerald-400 text-[11px]">
              Offset directly from gross certified work on the specified payment certificate.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Interim Payment Certificate (IPC #) *
            </label>
            <input
              type="text"
              name="deductedIpcRef"
              required
              placeholder="e.g. IPC-004 or IPC-005"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-hidden font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Deduction Valuation Date *
            </label>
            <input
              type="date"
              name="deductionDate"
              required
              defaultValue={new Date().toISOString().slice(0, 10)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-hidden"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/25 disabled:opacity-50"
            >
              {loading ? "Deducting..." : "Confirm IPC Deduction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 4. WAIVE PENALTY MODAL
// ========================================================
export function WaivePenaltyModal({
  penalty,
  isOpen,
  onClose,
}: {
  penalty: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !penalty) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("penaltyId", penalty.id);
    const res = await waiveDelayPenalty(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to waive penalty.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-800 to-indigo-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Scale className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">Waive Delay Penalty</h2>
              <p className="text-xs text-slate-300">Ref: {penalty.penaltyRef}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Waiving liquidated damages zeros out the assessed penalty of{" "}
            <strong>ETB {Number(penalty.assessedLdAmount).toLocaleString()}</strong> based on commercial agreements or accelerated catch-up schedules.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Formal Waiver Agreement / Rationale *
            </label>
            <textarea
              name="waivedReason"
              required
              rows={3}
              placeholder="Cite Project Steering Committee dispensation, acceleration agreement, or full mitigation of critical path..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md disabled:opacity-50"
            >
              {loading ? "Waiving..." : "Confirm Waiver"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 5. OFFICIAL PRINTABLE FORM OF-058
// ========================================================
export function OfficialDelayNoticePrintModal({
  penalty,
  isOpen,
  onClose,
}: {
  penalty: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !penalty) return null;

  function handlePrint() {
    window.print();
  }

  const sDate = formatDeterministicDate(penalty.scheduledDate);
  const aDate = formatDeterministicDate(penalty.actualDate);
  const dailyLdRate =
    (Number(penalty.dailyRatePercent) / 100) * Number(penalty.subcontractSum);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full my-8 border border-slate-300 overflow-hidden flex flex-col">
        {/* Modal Toolbar (hidden in print) */}
        <div className="no-print px-6 py-3 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-rose-400" />
            <span className="text-sm font-bold">
              Official Form OF-058 — Subcontract Delay Notice &amp; Liquidated Damages
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form OF-058</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Form OF-058 Sheet */}
        <div className="printable-sheet p-8 sm:p-12 space-y-6 bg-white text-slate-900 font-sans">
          {/* Header Block */}
          <div className="border-b-2 border-slate-900 pb-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <CompanyLogo size={64} className="shadow-md shrink-0" />
                <div>
                  <h1 className="text-xl font-black tracking-tight text-slate-950 uppercase">
                    {settings.companyNameAm}
                  </h1>
                  <h2 className="text-base font-extrabold text-slate-800 tracking-wide">
                    {settings.companyNameEn}
                  </h2>
                  <p className="text-xs text-slate-600 font-serif">
                    Contract Administration &amp; Quantity Surveying Directorate • {settings.address}
                  </p>
                </div>
              </div>
              <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5 text-xs font-mono">
                <div className="font-bold text-slate-900">FORM OF-058</div>
                <div className="text-slate-600">DOC: OF/AGA/CON/058</div>
                <div className="text-slate-600">ISSUE: 02 • 2026</div>
                <div className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded font-bold uppercase inline-block mt-1">
                  FIDIC SUBCONTRACT 2011 CL. 8.7
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-center">
              <h3 className="text-base font-black uppercase tracking-wider text-slate-900">
                የስራ መዘግየት እና የኪሳራ ካሳ (ፈሳሽ ኪሳራ) ማረጋገጫ ሰነድ
              </h3>
              <h4 className="text-sm font-bold text-rose-900 uppercase tracking-wide">
                NOTICE OF SUBCONTRACT MILESTONE DELAY &amp; ASSESSMENT OF LIQUIDATED DAMAGES
              </h4>
            </div>
          </div>

          {/* Reference & Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 font-bold uppercase text-[10px] block">Notice Ref:</span>
              <span className="font-mono font-black text-slate-900 text-sm">{penalty.penaltyRef}</span>
            </div>
            <div>
              <span className="text-slate-500 font-bold uppercase text-[10px] block">Notice Date:</span>
              <span className="font-semibold text-slate-900">{formatDeterministicDate(penalty.createdAt)}</span>
            </div>
            <div>
              <span className="text-slate-500 font-bold uppercase text-[10px] block">Subcontractor:</span>
              <span className="font-bold text-slate-900">{penalty.subContractor?.name}</span>
            </div>
            <div>
              <span className="text-slate-500 font-bold uppercase text-[10px] block">Subcontract Agreement:</span>
              <span className="font-mono font-bold text-slate-900">{penalty.subContractor?.agreementNo || "N/A"}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500 font-bold uppercase text-[10px] block">Project:</span>
              <span className="font-semibold text-slate-900">{penalty.project?.name} ({penalty.project?.code})</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500 font-bold uppercase text-[10px] block">Milestone Description:</span>
              <span className="font-bold text-slate-900">{penalty.milestoneTitle} ({penalty.milestoneCode || "WBS-01"})</span>
            </div>
          </div>

          {/* Milestone Schedule Arithmetic Table */}
          <div>
            <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-2">
              1. Milestone Timeline &amp; Culpable Delay Arithmetic
            </h5>
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-700">
                  <th className="p-2 border-r border-slate-300">Scheduled Date</th>
                  <th className="p-2 border-r border-slate-300">Actual Date</th>
                  <th className="p-2 border-r border-slate-300 text-right">Elapsed Days</th>
                  <th className="p-2 border-r border-slate-300 text-right">Approved EoT Days</th>
                  <th className="p-2 text-right text-rose-700 font-black">Net Culpable Delay</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border-r border-slate-300 font-mono">{sDate}</td>
                  <td className="p-2 border-r border-slate-300 font-mono">{aDate}</td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono font-bold">
                    {Math.ceil(
                      (new Date(penalty.actualDate).getTime() - new Date(penalty.scheduledDate).getTime()) /
                        (1000 * 60 * 60 * 24)
                    )}{" "}
                    days
                  </td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono text-purple-700 font-bold">
                    {penalty.extensionOfTimeDays} days
                  </td>
                  <td className="p-2 text-right font-mono font-black text-rose-700 text-sm bg-rose-50/60">
                    {penalty.netDelayDays} Calendar Days
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Liquidated Damages Valuation Table */}
          <div>
            <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-2">
              2. Contractual Liquidated Damages Assessment (FIDIC Cl. 8.7)
            </h5>
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-700">
                  <th className="p-2 border-r border-slate-300">Subcontract Sum (ETB)</th>
                  <th className="p-2 border-r border-slate-300 text-right">Daily Rate (%)</th>
                  <th className="p-2 border-r border-slate-300 text-right">Daily LD (ETB)</th>
                  <th className="p-2 border-r border-slate-300 text-right">Raw Calculated LD</th>
                  <th className="p-2 border-r border-slate-300 text-right">Statutory 10% Cap</th>
                  <th className="p-2 text-right text-rose-800 font-black">Assessed Net LD</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border-r border-slate-300 font-mono font-bold">
                    ETB {Number(penalty.subcontractSum).toLocaleString()}
                  </td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono">
                    {Number(penalty.dailyRatePercent).toFixed(2)}% / day
                  </td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono">
                    ETB {dailyLdRate.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono">
                    ETB {Number(penalty.calculatedLdAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono text-slate-600">
                    ETB {Number(penalty.maxLdCapAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2 text-right font-mono font-black text-rose-800 text-sm bg-rose-50">
                    ETB {Number(penalty.assessedLdAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Delay Justification & IPC Reference Block */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <div>
              <span className="font-bold text-slate-800 uppercase block text-[10px]">
                Engineering Justification &amp; Site Log Citations:
              </span>
              <p className="text-slate-700 mt-0.5 italic">
                &ldquo;{penalty.delayJustification}&rdquo;
              </p>
            </div>
            {penalty.deductedIpcRef && (
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="text-emerald-800 font-bold">
                  Deduction Applied to Interim Payment Certificate: {penalty.deductedIpcRef}
                </span>
                <span className="text-slate-500 font-mono">
                  Valuation Date: {formatDeterministicDate(penalty.deductionDate)}
                </span>
              </div>
            )}
            {penalty.waivedReason && (
              <div className="pt-2 border-t border-slate-200 text-purple-900 font-semibold">
                Dispensation Note: {penalty.waivedReason}
              </div>
            )}
          </div>

          {/* Institutional Circular Seal SVG & 4-Party Sign-off Matrix */}
          <div className="pt-4 border-t-2 border-slate-900 grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
            {/* Circular Verification Seal */}
            <div className="flex justify-center md:justify-start">
              <svg width="115" height="115" viewBox="0 0 140 140" className="text-rose-900">
                <circle cx="70" cy="70" r="66" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="70" cy="70" r="58" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                <circle cx="70" cy="70" r="38" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path
                  id="ldStampPath"
                  d="M 22,70 A 48,48 0 1,1 118,70 A 48,48 0 1,1 22,70"
                  fill="none"
                />
                <text className="text-[7.5px] font-black tracking-widest uppercase" fill="currentColor">
                  <textPath href="#ldStampPath" startOffset="3%">
                    ★ {settings.companyNameEn} ★ LIQUIDATED DAMAGES
                  </textPath>
                </text>
                <text x="70" y="65" textAnchor="middle" className="text-[7px] font-bold" fill="currentColor">
                  የስራ መዘግየት
                </text>
                <text x="70" y="75" textAnchor="middle" className="text-[6.5px] font-bold" fill="currentColor">
                  ቅጣት ማረጋገጫ
                </text>
                <text x="70" y="85" textAnchor="middle" className="text-[6px] font-mono font-bold" fill="currentColor">
                  FIDIC CL. 8.7
                </text>
              </svg>
            </div>

            {/* 4 Sign-offs */}
            <div className="space-y-6 text-center text-xs">
              <div className="font-bold text-slate-800 uppercase">Project QS (Claims)</div>
              <div className="border-b border-dashed border-slate-400 pb-1 font-serif italic text-slate-600">
                {penalty.preparedBy || "Kidus Mengesha"}
              </div>
              <div className="text-[10px] text-slate-500">Sign &amp; Date</div>
            </div>

            <div className="space-y-6 text-center text-xs">
              <div className="font-bold text-slate-800 uppercase">Site Project Manager</div>
              <div className="border-b border-dashed border-slate-400 pb-1 font-serif italic text-slate-600">
                {penalty.siteManagerApprovedBy || "Abebe Kebede"}
              </div>
              <div className="text-[10px] text-slate-500">Endorse &amp; Date</div>
            </div>

            <div className="space-y-6 text-center text-xs">
              <div className="font-bold text-slate-800 uppercase">Commercial Director</div>
              <div className="border-b border-dashed border-slate-400 pb-1 font-serif italic text-slate-600">
                {penalty.commercialDirectorBy || "Ermias Assefa"}
              </div>
              <div className="text-[10px] text-slate-500">Corporate Seal &amp; Date</div>
            </div>

            <div className="space-y-6 text-center text-xs">
              <div className="font-bold text-slate-800 uppercase">Subcontractor Rep.</div>
              <div className="border-b border-dashed border-slate-400 pb-1 font-serif italic text-slate-600">
                {penalty.subcontractorRepresentative || "Eng. Hailemariam Dessie"}
              </div>
              <div className="text-[10px] text-slate-500">Received &amp; Acknowledged</div>
            </div>
          </div>

          {/* Footer Audit Notice */}
          <div className="border-t border-black/30 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
            <div className="flex items-center gap-2">
              <CompanyLogo size={14} className="rounded-full shadow-xs" />
              <span>Powered by AGA ERP • Specialized Construction ERP</span>
            </div>
            <div>Form Ref: OF/AGA/CON/058 • Issue № 02 • Delay Penalty &amp; Liquidated Damages Certificate</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 6. VIEW PENALTY DOSSIER MODAL
// -------------------------------------------------------------
export function ViewPenaltyModal({
  isOpen,
  onClose,
  penalty,
  onPrint,
}: {
  isOpen: boolean;
  onClose: () => void;
  penalty: any;
  onPrint?: () => void;
}) {
  if (!isOpen || !penalty) return null;

  const statusMeta = PENALTY_STATUS_META[penalty.status] || PENALTY_STATUS_META.NOTIFIED;
  const StatusIcon = statusMeta.icon;

  const scheduled = new Date(penalty.scheduledDate);
  const actual = new Date(penalty.actualDate);
  const totalElapsedDays = Math.ceil((actual.getTime() - scheduled.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-rose-950 via-slate-900 to-rose-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-500/20 rounded-2xl border border-rose-400/30">
              <Clock className="w-6 h-6 text-rose-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold font-mono tracking-tight text-rose-200">
                  {penalty.penaltyRef}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/10 text-rose-100 border border-white/20">
                  {penalty.formCode || "OF/AGA/CON/058"}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Milestone Delay Notice & Liquidated Damages Assessment • FIDIC Cl. 8.7
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${statusMeta.badge}`}
            >
              <StatusIcon className="w-3.5 h-3.5" />
              <span>{statusMeta.label}</span>
            </span>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {/* 4 Financial & Schedule KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-rose-800 dark:text-rose-300">
                Assessed Damages (LD)
              </div>
              <div className="text-base font-black font-mono text-rose-950 dark:text-rose-100 mt-1">
                ETB {Number(penalty.assessedLdAmount).toLocaleString()}
              </div>
              <div className="text-[10px] text-rose-600 dark:text-rose-400 mt-0.5">
                Capped at 10% Subcontract Sum
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Net Delay Days
              </div>
              <div className="text-base font-black font-mono text-slate-900 dark:text-slate-100 mt-1">
                {penalty.netDelayDays} Days
              </div>
              <div className="text-[10px] text-purple-600 dark:text-purple-400 mt-0.5">
                {penalty.extensionOfTimeDays > 0 ? `+${penalty.extensionOfTimeDays}d EoT relief` : "No EoT relief"}
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Daily Rate ({Number(penalty.dailyRatePercent)}%/day)
              </div>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                ETB {((Number(penalty.dailyRatePercent) / 100) * Number(penalty.subcontractSum)).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Per calendar day
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                10% Ceiling Cap
              </div>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                ETB {Number(penalty.maxLdCapAmount).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Sub: ETB {Number(penalty.subcontractSum).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Dossier Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-[10px] uppercase font-bold text-slate-500">
                Subcontractor & Milestone
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Subcontractor:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {penalty.subContractor?.name || "N/A"}
                </div>
                {penalty.subContractor?.trade && (
                  <div className="text-[10px] text-slate-500">
                    Trade: {penalty.subContractor.trade}
                  </div>
                )}
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Project:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {penalty.project?.name || "N/A"}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Milestone Title:</span>
                <div className="font-semibold text-rose-900 dark:text-rose-200">
                  {penalty.milestoneTitle}
                </div>
                {penalty.milestoneCode && (
                  <div className="text-[10px] font-mono text-slate-500">
                    WBS Code: {penalty.milestoneCode}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-[10px] uppercase font-bold text-slate-500">
                Schedule & Delay Quantification
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 text-[10px]">Scheduled Target:</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    {formatDeterministicDate(penalty.scheduledDate)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Actual Completion:</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    {formatDeterministicDate(penalty.actualDate)}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-500 text-[10px]">Elapsed:</span>
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    {totalElapsedDays} Days
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">EoT Relief:</span>
                  <div className="font-bold text-purple-600 dark:text-purple-400">
                    {penalty.extensionOfTimeDays} Days
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Net Delay:</span>
                  <div className="font-bold text-rose-600 dark:text-rose-400">
                    {penalty.netDelayDays} Days
                  </div>
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Raw Calculated LD:</span>
                <div className="font-mono text-slate-700 dark:text-slate-300">
                  ETB {Number(penalty.calculatedLdAmount).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Delay Justification */}
          <div className="p-4 bg-rose-50/30 dark:bg-slate-800/60 rounded-2xl border border-rose-200/60 dark:border-slate-700 space-y-1.5">
            <div className="text-[10px] uppercase font-bold text-rose-900 dark:text-rose-300">
              Contractual Delay Assessment & Justification (FIDIC Cl. 8.7)
            </div>
            <p className="text-slate-800 dark:text-slate-200 text-xs leading-relaxed whitespace-pre-line">
              {penalty.delayJustification}
            </p>
          </div>

          {/* Conditional Banners */}
          {penalty.status === "DEDUCTED_FROM_IPC" && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-1">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                Deducted from IPC Valuation
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-xs">
                Offset against <strong>{penalty.deductedIpcRef}</strong> on{" "}
                {formatDeterministicDate(penalty.deductionDate)}.
              </p>
            </div>
          )}

          {penalty.status === "WAIVED_WITH_EOT" && (
            <div className="p-4 bg-purple-50 dark:bg-purple-950/40 rounded-2xl border border-purple-200 dark:border-purple-800 space-y-1">
              <div className="flex items-center gap-2 text-purple-800 dark:text-purple-300 font-bold">
                <Scale className="w-4 h-4" />
                Liquidated Damages Waived
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-xs">
                {penalty.waivedReason || "Waived with full extension of time relief."}
              </p>
            </div>
          )}

          {penalty.status === "DISPUTED" && (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800 space-y-1">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold">
                <AlertTriangle className="w-4 h-4" />
                Dispute Statement Lodged by Subcontractor
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-xs">
                {penalty.disputeNotes || "No dispute statement recorded."}
              </p>
            </div>
          )}

          {/* Signatures & Authorizations */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="text-[10px] uppercase font-bold text-slate-500 mb-3">
              Institutional Authorizations
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase">Prepared By</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                  {penalty.preparedBy || "Lead Claims QS"}
                </div>
              </div>
              <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase">Site Manager</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                  {penalty.siteManagerApprovedBy || "Awaiting Sign"}
                </div>
              </div>
              <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase">Commercial Dir</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                  {penalty.commercialDirectorBy || "Awaiting Sign"}
                </div>
              </div>
              <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase">Subcontractor Rep</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                  {penalty.subcontractorRepresentative || "Acknowledged"}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            Official AGA ERP Delay Notice • FIDIC Cl. 8.7
          </div>
          <div className="flex items-center gap-2">
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-900 border border-rose-300 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-700 flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Print OF-058
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition"
            >
              Close Dossier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 7. DELETE PENALTY MODAL
// -------------------------------------------------------------
export function DeletePenaltyModal({
  isOpen,
  onClose,
  penalty,
}: {
  isOpen: boolean;
  onClose: () => void;
  penalty: any;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !penalty) return null;

  const isDeducted = penalty.status === "DEDUCTED_FROM_IPC";

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteDelayPenalty(penalty.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete penalty notice.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-600">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Liquidated Damages Notice</h3>
            <p className="text-xs text-slate-500 font-mono">{penalty.penaltyRef}</p>
          </div>
        </div>

        {isDeducted ? (
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Deletion Blocked: Already Deducted from IPC
            </div>
            <p>
              This penalty notice has already been deducted from Interim Payment Certificate{" "}
              <strong>{penalty.deductedIpcRef}</strong>. You must reverse or cancel the IPC deduction
              before deleting this record.
            </p>
          </div>
        ) : (
          <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed">
            <p>
              Are you sure you want to permanently delete delay penalty notice{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono">{penalty.penaltyRef}</strong>?
            </p>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1 font-sans">
              <div>
                <span className="text-slate-500">Subcontractor: </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {penalty.subContractor?.name || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Milestone: </span>
                <span className="text-slate-700 dark:text-slate-300">{penalty.milestoneTitle}</span>
              </div>
              <div>
                <span className="text-slate-500">Assessed LD: </span>
                <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                  ETB {Number(penalty.assessedLdAmount).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isDeducted ? "Close" : "Cancel"}
          </button>
          {!isDeducted && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? "Deleting..." : "Confirm Delete"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
