"use client";

import { useState, useTransition } from "react";
import { Plus, CheckCircle, ShieldCheck, X, Loader2, TrendingUp, AlertTriangle, Eye, Edit, Trash2, Calendar, Activity } from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createProgressReport,
  updateProgressReport,
  deleteProgressReport,
  createQualityInspection,
  deleteQualityInspection,
} from "./actions";

export default function ProgressIntakeModals({
  projectId,
  latestCompletion,
}: {
  projectId: string;
  latestCompletion: number;
}) {
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isQAOpen, setIsQAOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [completionVal, setCompletionVal] = useState<number>(latestCompletion);
  const [feedback, setFeedback] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];

  const handleReportSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createProgressReport(formData);
      if (res.success) {
        setIsReportOpen(false);
        setFeedback("Progress report recorded successfully.");
        setTimeout(() => setFeedback(null), 4000);
      } else {
        alert(res.message || "Failed to log progress report.");
      }
    });
  };

  const handleQASubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createQualityInspection(formData);
      if (res.success) {
        setIsQAOpen(false);
        setFeedback("Quality inspection recorded successfully.");
        setTimeout(() => setFeedback(null), 4000);
      } else {
        alert(res.message || "Failed to log inspection.");
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        onClick={() => setIsReportOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm font-medium text-xs sm:text-sm transition-colors"
      >
        <Plus className="w-4 h-4" />
        Log Progress Report
      </button>

      <button
        onClick={() => setIsQAOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm font-medium text-xs sm:text-sm transition-colors"
      >
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
        Log QA Inspection
      </button>

      {feedback && (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-lg animate-fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          {feedback}
        </span>
      )}

      {/* Progress Report Modal */}
      {isReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Record Site Progress Report
              </h3>
              <button
                onClick={() => setIsReportOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-4 mt-4">
              <input type="hidden" name="projectId" value={projectId} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Report Type *
                  </label>
                  <select
                    name="reportType"
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="DAILY">Daily Site Log</option>
                    <option value="WEEKLY">Weekly Progress Valuation</option>
                    <option value="MONTHLY">Monthly Executive Summary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Report Date *
                  </label>
                  <input
                    type="date"
                    name="reportDate"
                    defaultValue={todayStr}
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Cumulative Completion Level (%): <span className="font-bold text-blue-600">{completionVal}%</span>
                  </label>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="0.5"
                  value={completionVal}
                  onChange={(e) => setCompletionVal(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700 accent-blue-600"
                />
                <input
                  type="number"
                  name="completionLevel"
                  min="0"
                  max="100"
                  step="0.1"
                  value={completionVal}
                  onChange={(e) => setCompletionVal(parseFloat(e.target.value) || 0)}
                  className="mt-1.5 w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Activities Executed & Site Conditions *
                </label>
                <textarea
                  name="activitiesDone"
                  required
                  rows={4}
                  placeholder="Detail physical works carried out, concrete poured (m3), excavation progress, equipment utilized, and milestones achieved..."
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsReportOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Progress Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QA Inspection Modal */}
      {isQAOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                Record Quality Assurance (QA/QC) Inspection
              </h3>
              <button
                onClick={() => setIsQAOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQASubmit} className="space-y-4 mt-4">
              <input type="hidden" name="projectId" value={projectId} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Inspection Test Type *
                  </label>
                  <select
                    name="inspectionType"
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="CONCRETE_CUBE">Concrete Cube Compressive Test</option>
                    <option value="PRE_CONCRETE">Pre-Pour Rebar & Formwork Check</option>
                    <option value="MATERIAL_INSPECTION">Aggregate & Cement Material Test</option>
                    <option value="SOIL_COMPACTION">Soil Proctor Density / Compaction</option>
                    <option value="ASPHALT_CORE">Asphalt Marshall & Density Core</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Inspection Date *
                  </label>
                  <input
                    type="date"
                    name="date"
                    defaultValue={todayStr}
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Inspector / Resident Engineer *
                  </label>
                  <input
                    type="text"
                    name="inspector"
                    required
                    placeholder="e.g. Eng. Tibebe B., Consultant EEC"
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Inspection Outcome *
                  </label>
                  <select
                    name="result"
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-semibold"
                  >
                    <option value="PASS" className="text-emerald-600">PASS (Approved)</option>
                    <option value="FAIL" className="text-rose-600">FAIL (Non-Compliant)</option>
                    <option value="REWORK" className="text-amber-600">REWORK (Conditional)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Technical Remarks & Laboratory Results
                </label>
                <textarea
                  name="remarks"
                  rows={3}
                  placeholder="e.g. 28-day compressive strength 28.5 MPa (exceeded 25MPa design spec). Slump test 100mm. Approved to strip formwork."
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsQAOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Inspection Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function ViewProgressReportModal({
  report,
  variant = "icon",
}: {
  report: any;
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="View Progress Report Details"
          className="p-1.5 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Eye className="w-4 h-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Progress Report Details
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase text-gray-400 block">Report Date</span>
                  <span className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5 mt-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    {formatDeterministicDate(report.reportDate)}
                  </span>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase text-gray-400 block">Frequency / Type</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 mt-1 block">
                    {report.reportType}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-100 dark:border-blue-900/60">
                <span className="text-[10px] font-bold uppercase text-blue-800 dark:text-blue-300 block mb-1">
                  Physical Completion Level
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-mono font-black text-blue-600 dark:text-blue-400">
                    {Number(report.completionLevel).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-blue-200 dark:bg-blue-900/60 h-2 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, Number(report.completionLevel)))}%` }}
                  />
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                  Activities Executed & Field Observations
                </span>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 text-gray-800 dark:text-gray-200 whitespace-pre-line leading-relaxed">
                  {report.activitiesDone}
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditProgressReportModal({
  report,
  projectId,
  variant = "icon",
}: {
  report: any;
  projectId: string;
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [completionVal, setCompletionVal] = useState<number>(Number(report.completionLevel) || 0);
  const [error, setError] = useState<string | null>(null);

  const reportDateFormatted = report.reportDate
    ? new Date(report.reportDate).toISOString().split("T")[0]
    : "";

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateProgressReport(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to update progress report.");
      }
    });
  };

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Edit Progress Report"
          className="p-1.5 text-gray-500 hover:text-amber-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Edit className="w-4 h-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 transition-colors"
        >
          <Edit className="w-3.5 h-3.5 text-amber-500" />
          Edit
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Edit className="w-5 h-5 text-amber-600" />
                Edit Site Progress Report
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <input type="hidden" name="id" value={report.id} />
              <input type="hidden" name="projectId" value={projectId} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Report Type *
                  </label>
                  <select
                    name="reportType"
                    defaultValue={report.reportType}
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="DAILY">Daily Site Log</option>
                    <option value="WEEKLY">Weekly Progress Valuation</option>
                    <option value="MONTHLY">Monthly Executive Summary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Report Date *
                  </label>
                  <input
                    type="date"
                    name="reportDate"
                    defaultValue={reportDateFormatted}
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Cumulative Completion Level (%): <span className="font-bold text-blue-600">{completionVal}%</span>
                  </label>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="0.5"
                  value={completionVal}
                  onChange={(e) => setCompletionVal(parseFloat(e.target.value) || 0)}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700 accent-blue-600"
                />
                <input
                  type="number"
                  name="completionLevel"
                  min="0"
                  max="100"
                  step="0.1"
                  value={completionVal}
                  onChange={(e) => setCompletionVal(parseFloat(e.target.value) || 0)}
                  className="mt-1.5 w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Activities Executed & Site Conditions *
                </label>
                <textarea
                  name="activitiesDone"
                  defaultValue={report.activitiesDone}
                  required
                  rows={4}
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Update Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteProgressReportButton({
  reportId,
  projectId,
  reportDate,
  variant = "icon",
}: {
  reportId: string;
  projectId: string;
  reportDate?: string;
  variant?: "icon" | "button";
}) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm(`Are you sure you want to permanently delete this progress report${reportDate ? ` for ${reportDate}` : ""}?`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteProgressReport(reportId, projectId);
      if (!res.success) {
        alert(res.message || "Failed to delete progress report.");
      }
    });
  };

  return variant === "button" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
      Delete
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      title="Delete Progress Report"
      className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

export function DeleteQualityInspectionButton({
  inspectionId,
  projectId,
  testType,
  variant = "icon",
}: {
  inspectionId: string;
  projectId: string;
  testType?: string;
  variant?: "icon" | "button";
}) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm(`Are you sure you want to delete this QA/QC test record${testType ? ` (${testType})` : ""}?`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteQualityInspection(inspectionId, projectId);
      if (!res.success) {
        alert(res.message || "Failed to delete inspection.");
      }
    });
  };

  return variant === "button" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
      Delete
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      title="Delete Quality Inspection"
      className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
