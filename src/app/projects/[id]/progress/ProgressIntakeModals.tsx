"use client";

import { useState, useTransition } from "react";
import { Plus, CheckCircle, ShieldCheck, X, Loader2, TrendingUp, AlertTriangle } from "lucide-react";
import { createProgressReport, createQualityInspection } from "./actions";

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
