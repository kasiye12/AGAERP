"use client";

import { useState } from "react";
import { approveItem, rejectItem, batchApproveCategory } from "./actions";
import { Check, X, CheckCheck, AlertCircle, MessageSquare } from "lucide-react";

export function ApprovalButtons({
  type,
  id,
  entityTitle,
}: {
  type: string;
  id: string;
  entityTitle?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [reason, setReason] = useState("");

  async function handleApprove() {
    setLoading(true);
    await approveItem(type, id);
    setLoading(false);
  }

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await rejectItem(type, id, reason);
    setLoading(false);
    setShowRejectModal(false);
  }

  return (
    <>
      <div className="flex items-center gap-1.5">
        <button
          onClick={handleApprove}
          disabled={loading}
          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold shadow-xs transition flex items-center gap-1 disabled:opacity-50"
          title="Authorize & Approve"
        >
          <Check className="w-3.5 h-3.5" />
          Approve
        </button>
        <button
          onClick={() => setShowRejectModal(true)}
          disabled={loading}
          className="px-2.5 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50"
          title="Reject with Remarks"
        >
          <X className="w-3.5 h-3.5" />
          Reject
        </button>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold">Reject Authorization</h3>
              </div>
              <button
                onClick={() => setShowRejectModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
              Please enter the technical or financial justification for rejecting{" "}
              <strong>{entityTitle || "this item"}</strong>. This note will be recorded in the audit ledger.
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                rows={3}
                placeholder="e.g. BOQ quantities exceeded contract limits / Discrepancy with site measurement sheet..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function BatchApproveButton({
  type,
  count,
}: {
  type: string;
  count: number;
}) {
  const [loading, setLoading] = useState(false);

  async function handleBatch() {
    if (
      !confirm(
        `Are you sure you want to simultaneously authorize and approve all ${count} pending items in this category?`
      )
    ) {
      return;
    }

    setLoading(true);
    await batchApproveCategory(type);
    setLoading(false);
  }

  if (count === 0) return null;

  return (
    <button
      onClick={handleBatch}
      disabled={loading}
      className="flex items-center gap-2 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm font-semibold text-xs transition disabled:opacity-50"
    >
      <CheckCheck className="w-4 h-4" />
      <span>{loading ? "Authorizing..." : `Batch Authorize All (${count})`}</span>
    </button>
  );
}
