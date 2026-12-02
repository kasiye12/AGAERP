"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  approveItem,
  rejectItem,
  requestRevisionItem,
  cancelApprovalItem,
  skipOptionalStepItem,
  delegateApprovalItem,
  escalateApprovalItem,
  batchApproveCategory,
} from "./actions";
import {
  Check,
  X,
  CheckCheck,
  AlertCircle,
  MessageSquare,
  RotateCcw,
  GitMerge,
  ArrowUpRight,
  Shield,
  ShieldCheck,
  Send,
  FastForward,
  Ban,
} from "lucide-react";
import { WorkflowHistoryModal } from "@/components/common/WorkflowHistoryModal";

export function ApprovalButtons({
  type,
  id,
  entityTitle,
  amount,
  requiredTier = 3,
  hasOptionalPending = false,
  pendingStepId,
}: {
  type: string;
  id: string;
  entityTitle?: string;
  amount?: number | null;
  requiredTier?: number;
  hasOptionalPending?: boolean;
  pendingStepId?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showDelegateModal, setShowDelegateModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [rejectReason, setRejectReason] = useState("");
  const [revisionNotes, setRevisionNotes] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [delegateAction, setDelegateAction] = useState<"DELEGATE" | "ESCALATE">("DELEGATE");
  const [targetProxyRole, setTargetProxyRole] = useState("ROLE_CON_MGR");
  const [targetEscalateTier, setTargetEscalateTier] = useState<number>(
    Math.min(5, requiredTier + 1)
  );
  const [delegateReason, setDelegateReason] = useState("");

  async function handleApprove() {
    setLoading(true);
    const res = await approveItem(type, id, undefined, pendingStepId);
    setLoading(false);
    if (res.success) {
      router.refresh();
    } else {
      alert(res.message || "Failed to approve item.");
    }
  }

  async function handleSkipOptional() {
    setLoading(true);
    const res = await skipOptionalStepItem(type, id, undefined, pendingStepId);
    setLoading(false);
    if (res.success) {
      router.refresh();
    } else {
      alert(res.message || "Failed to skip optional step.");
    }
  }

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await rejectItem(type, id, rejectReason, pendingStepId);
    setLoading(false);
    setShowRejectModal(false);
    if (res.success) router.refresh();
    else alert(res.message || "Failed to reject item.");
  }

  async function handleConfirmRevision(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await requestRevisionItem(type, id, revisionNotes, pendingStepId);
    setLoading(false);
    setShowRevisionModal(false);
    if (res.success) router.refresh();
    else alert(res.message || "Failed to return item.");
  }

  async function handleConfirmCancel(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await cancelApprovalItem(type, id, cancelReason, pendingStepId);
    setLoading(false);
    setShowCancelModal(false);
    if (res.success) router.refresh();
    else alert(res.message || "Failed to cancel item.");
  }

  async function handleConfirmDelegate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res =
      delegateAction === "DELEGATE"
        ? await delegateApprovalItem(type, id, targetProxyRole, delegateReason)
        : await escalateApprovalItem(type, id, targetEscalateTier, delegateReason);
    setLoading(false);
    setShowDelegateModal(false);
    if (res.success) router.refresh();
    else alert(res.message || "Failed to delegate/escalate item.");
  }

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* 1. APPROVE */}
        <button
          onClick={handleApprove}
          disabled={loading}
          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
          title="Approve Current Workflow Step"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Approve</span>
        </button>

        {/* OPTIONAL STEP SKIP */}
        {hasOptionalPending && (
          <button
            onClick={handleSkipOptional}
            disabled={loading}
            className="px-2 py-1 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 rounded-lg text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            title="Bypass Optional Approval Step"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Skip Optional</span>
          </button>
        )}

        {/* 2. RETURN FOR REVISION */}
        <button
          onClick={() => setShowRevisionModal(true)}
          disabled={loading}
          className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
          title="Return to Initiator with Amendment Remarks"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Return</span>
        </button>

        {/* 3. REJECT */}
        <button
          onClick={() => setShowRejectModal(true)}
          disabled={loading}
          className="px-2.5 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
          title="Formal Rejection with Mandatory Remarks"
        >
          <X className="w-3.5 h-3.5" />
          <span>Reject</span>
        </button>

        {/* CANCEL WORKFLOW */}
        <button
          onClick={() => setShowCancelModal(true)}
          disabled={loading}
          className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 rounded-lg text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
          title="Cancel Workflow Request"
        >
          <Ban className="w-3.5 h-3.5" />
          <span>Cancel</span>
        </button>

        {/* 4. DELEGATE / ESCALATE */}
        <button
          onClick={() => setShowDelegateModal(true)}
          disabled={loading}
          className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
          title="Delegate to Authorized Proxy or Escalate to Higher Tier"
        >
          <GitMerge className="w-3.5 h-3.5" />
          <span>Delegate</span>
        </button>

        {/* 5. WORKFLOW TRAIL */}
        <button
          onClick={() => setShowHistoryModal(true)}
          className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
          title="Inspect Multi-Tier Governance Stepper and Sign-off History"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Trail</span>
        </button>
      </div>

      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold">Cancel Approval Request</h3>
              <button onClick={() => setShowCancelModal(false)} className="text-gray-400 font-bold">✕</button>
            </div>
            <form onSubmit={handleConfirmCancel} className="space-y-3">
              <textarea
                required
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancelling this workflow request..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCancelModal(false)} className="px-3 py-1.5 text-xs border rounded-lg">Close</button>
                <button type="submit" disabled={loading || !cancelReason} className="px-4 py-1.5 bg-slate-800 text-white text-xs font-bold rounded-lg">
                  Confirm Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <WorkflowHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        entityType={type}
        entityId={id}
        entityTitle={entityTitle}
        amount={amount}
      />

      {/* ------------------------------------------------------------- */}
      {/* REVISION MODAL */}
      {/* ------------------------------------------------------------- */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Request Amendment / Revision</h3>
                  <p className="text-xs text-gray-500 font-mono">{entityTitle || "Item"}</p>
                </div>
              </div>
              <button
                onClick={() => setShowRevisionModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
              Enter specific technical clarifications, rate adjustments, or documentation requests for the initiator. The record status will be reverted to draft/revision.
            </p>

            <form onSubmit={handleConfirmRevision} className="space-y-4">
              <textarea
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                required
                rows={3}
                placeholder="e.g. Please attach signed site measurement sheet #035 and re-verify concrete batch cube compressive test results..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRevisionModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !revisionNotes}
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {loading ? "Submitting..." : "Send Back for Revision"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* REJECT MODAL */}
      {/* ------------------------------------------------------------- */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Reject Transaction</h3>
                  <p className="text-xs text-gray-500 font-mono">{entityTitle || "Item"}</p>
                </div>
              </div>
              <button
                onClick={() => setShowRejectModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
              Please enter the technical or financial justification for formally rejecting{" "}
              <strong>{entityTitle || "this item"}</strong>. This remark will be permanently inscribed in the enterprise audit log.
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
                rows={3}
                placeholder="e.g. BOQ quantities exceeded contract limits / Discrepancy with site measurement sheet..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !rejectReason}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* DELEGATE / ESCALATE MODAL */}
      {/* ------------------------------------------------------------- */}
      {showDelegateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
                  <GitMerge className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Delegate or Escalate Review</h3>
                  <p className="text-xs text-gray-500 font-mono">{entityTitle || "Item"}</p>
                </div>
              </div>
              <button
                onClick={() => setShowDelegateModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmDelegate} className="space-y-4">
              {/* Action Type Toggle */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setDelegateAction("DELEGATE")}
                  className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                    delegateAction === "DELEGATE"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400"
                  }`}
                >
                  Delegate to Proxy Role
                </button>
                <button
                  type="button"
                  onClick={() => setDelegateAction("ESCALATE")}
                  className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                    delegateAction === "ESCALATE"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400"
                  }`}
                >
                  Escalate to Higher Tier
                </button>
              </div>

              {delegateAction === "DELEGATE" ? (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                    Designated Proxy Role
                  </label>
                  <select
                    value={targetProxyRole}
                    onChange={(e) => setTargetProxyRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono font-semibold"
                  >
                    <option value="ROLE_CON_MGR">Contracts Manager (ROLE_CON_MGR)</option>
                    <option value="ROLE_PRC_MGR">Procurement Manager (ROLE_PRC_MGR)</option>
                    <option value="ROLE_SCM_MGR">Supply Chain Manager (ROLE_SCM_MGR)</option>
                    <option value="ROLE_EQP_DIR">Equipment Director (ROLE_EQP_DIR)</option>
                    <option value="ROLE_COM_DIR">Commercial Director (ROLE_COM_DIR)</option>
                    <option value="ROLE_FIN_DIR">Finance Director (ROLE_FIN_DIR)</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                    Target Authority Tier
                  </label>
                  <select
                    value={targetEscalateTier}
                    onChange={(e) => setTargetEscalateTier(parseInt(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-semibold"
                  >
                    <option value={4}>Level 4: Corporate Director (Up to 12M ETB)</option>
                    <option value={5}>Level 5: Managing Director / Board (Unlimited)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                  Justification / Operational Note
                </label>
                <textarea
                  value={delegateReason}
                  onChange={(e) => setDelegateReason(e.target.value)}
                  required
                  rows={2}
                  placeholder={
                    delegateAction === "DELEGATE"
                      ? "e.g. Delegating review to Contracts Manager during site travel..."
                      : "e.g. Valuation exceeds Level 3 ceiling threshold of 5,000,000 ETB..."
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowDelegateModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !delegateReason}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {loading
                    ? "Processing..."
                    : delegateAction === "DELEGATE"
                    ? "Confirm Delegation"
                    : "Confirm Escalation"}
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
  const router = useRouter();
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
    const res = await batchApproveCategory(type);
    setLoading(false);
    if (res.success) {
      router.refresh();
    } else {
      alert(res.message || "Batch approval completed with restrictions or failed.");
    }
  }

  if (count === 0) return null;

  return (
    <button
      onClick={handleBatch}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-sm font-bold text-xs transition disabled:opacity-50 cursor-pointer"
    >
      <CheckCheck className="w-4 h-4" />
      <span>{loading ? "Authorizing..." : `Batch Authorize (${count})`}</span>
    </button>
  );
}
