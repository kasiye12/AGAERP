"use client";

import { useState } from "react";
import {
  createSystemAlert,
  dismissSystemAlert,
  clearAllSystemAlerts,
} from "./actions";
import {
  Bell,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Check,
  Building2,
  ShieldAlert,
  Plus,
  Trash2,
  X,
} from "lucide-react";

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export function BroadcastAlertModal({
  projects,
  onCreated,
}: {
  projects: ProjectOption[];
  onCreated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createSystemAlert(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onCreated) onCreated();
    } else {
      setError(res.message || "Failed to broadcast operational alert");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        <Plus className="w-4 h-4 mr-2" />
        Broadcast Operational Notice
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Broadcast Operations / Safety Notice
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Dispatch alert to executive feeds, site supervisors, and risk radars.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Alert Headline / Notice Title *
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  placeholder="e.g. Concrete Pouring Weather Warning: Heavy Rain Forecast"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Severity Level *
                  </label>
                  <select
                    name="severity"
                    defaultValue="WARNING"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="CRITICAL">CRITICAL (Immediate Action)</option>
                    <option value="WARNING">WARNING (Early Hazard Alert)</option>
                    <option value="INFO">INFO (General Advisory)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Operational Domain *
                  </label>
                  <select
                    name="category"
                    defaultValue="PROJECT_RISK"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="PROJECT_RISK">Project Risk / Engineering</option>
                    <option value="SAFETY_HAZARD">HSE & Site Safety Hazard</option>
                    <option value="COST_OVERRUN">Cost Overrun / Variance</option>
                    <option value="SCHEDULE_DELAY">Schedule & Delay Warning</option>
                    <option value="EQUIPMENT_ALERT">Equipment / Machinery Issue</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Project Site (Optional)
                </label>
                <select
                  name="projectId"
                  defaultValue=""
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Company-Wide / All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Detailed Operational Directive / Message *
                </label>
                <textarea
                  name="description"
                  rows={4}
                  required
                  placeholder="Detail precautionary guidelines, affected project lots, engineering controls, and immediate mitigation actions..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Broadcasting..." : "Broadcast Notice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DismissAlertButton({
  id,
  title,
  onDismissed,
}: {
  id: string;
  title: string;
  onDismissed?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDismiss() {
    setLoading(true);
    const res = await dismissSystemAlert(id);
    setLoading(false);
    if (res.success && onDismissed) {
      onDismissed();
    }
  }

  return (
    <button
      onClick={handleDismiss}
      disabled={loading}
      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded transition-colors disabled:opacity-50"
      title="Acknowledge & Dismiss"
    >
      <Check className="w-4 h-4" />
    </button>
  );
}

export function ClearAllAlertsButton({
  onCleared,
}: {
  onCleared?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleClearAll() {
    if (!confirm("Are you sure you want to acknowledge all active system alerts?")) {
      return;
    }
    setLoading(true);
    const res = await clearAllSystemAlerts();
    setLoading(false);
    if (res.success && onCleared) {
      onCleared();
    }
  }

  return (
    <button
      onClick={handleClearAll}
      disabled={loading}
      className="inline-flex items-center px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
    >
      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
      {loading ? "Acknowledging..." : "Acknowledge All Stored Alerts"}
    </button>
  );
}
