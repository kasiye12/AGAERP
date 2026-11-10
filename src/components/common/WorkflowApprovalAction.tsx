"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  X,
  RotateCcw,
  GitMerge,
  History,
  ShieldCheck,
  AlertCircle,
  Send,
  Loader2,
  FastForward,
  Ban,
} from "lucide-react";
import {
  approveItem,
  skipOptionalStepItem,
  rejectItem,
  requestRevisionItem,
  cancelApprovalItem,
  resubmitApprovalItem,
  delegateApprovalItem,
  escalateApprovalItem,
} from "@/app/approvals/actions";
import { WorkflowHistoryModal } from "./WorkflowHistoryModal";

export interface WorkflowApprovalActionProps {
  entityType: string;
  entityId: string;
  entityTitle?: string;
  currentStatus: string;
  amount?: number | null;
  requiredTier?: number;
  compact?: boolean;
  showHistoryButton?: boolean;
  stepId?: string;
  isOptionalStep?: boolean;
  onSuccess?: () => void;
}

export function WorkflowApprovalAction({
  entityType,
  entityId,
  entityTitle,
  currentStatus,
  amount,
  requiredTier = 3,
  compact = false,
  showHistoryButton = true,
  stepId,
  isOptionalStep = false,
  onSuccess,
}: WorkflowApprovalActionProps) {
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

  const isReturned = currentStatus === "REVISION_REQUESTED" || currentStatus === "RETURNED";
  const isPending =
    currentStatus === "PENDING" ||
    currentStatus === "PENDING_PM" ||
    currentStatus === "PENDING_FINANCE" ||
    currentStatus === "PENDING_APPROVAL" ||
    currentStatus === "IN_PROGRESS" ||
    currentStatus === "REVIEWED" ||
    currentStatus === "AUDITED" ||
    currentStatus === "SUBMITTED" ||
    currentStatus === "RFQ" ||
    currentStatus === "DRAFT" ||
    isReturned;

  const isApproved = currentStatus === "APPROVED" || currentStatus === "PAID" || currentStatus === "RESOLVED";

  function notifySuccess() {
    router.refresh();
    if (onSuccess) onSuccess();
  }

  async function handleApprove() {
    setLoading(true);
    const res = await approveItem(entityType, entityId, undefined, stepId);
    setLoading(false);
    if (res.success) {
      notifySuccess();
    } else {
      alert(res.message || "Failed to authorize item.");
    }
  }

  async function handleSkipOptional() {
    setLoading(true);
    const res = await skipOptionalStepItem(entityType, entityId, undefined, stepId);
    setLoading(false);
    if (res.success) {
      notifySuccess();
    } else {
      alert(res.message || "Failed to skip optional approval step.");
    }
  }

  async function handleResubmit() {
    setLoading(true);
    const res = await resubmitApprovalItem(entityType, entityId);
    setLoading(false);
    if (res.success) {
      notifySuccess();
    } else {
      alert(res.message || "Failed to resubmit item.");
    }
  }

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await rejectItem(entityType, entityId, rejectReason, stepId);
    setLoading(false);
    setShowRejectModal(false);
    if (res.success) {
      notifySuccess();
    } else {
      alert(res.message || "Failed to reject item.");
    }
  }

  async function handleConfirmRevision(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await requestRevisionItem(entityType, entityId, revisionNotes, stepId);
    setLoading(false);
    setShowRevisionModal(false);
    if (res.success) {
      notifySuccess();
    } else {
      alert(res.message || "Failed to submit revision request.");
    }
  }

  async function handleConfirmCancel(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await cancelApprovalItem(entityType, entityId, cancelReason, stepId);
    setLoading(false);
    setShowCancelModal(false);
    if (res.success) {
      notifySuccess();
    } else {
      alert(res.message || "Failed to cancel workflow.");
    }
  }

  async function handleConfirmDelegate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    let res;
    if (delegateAction === "DELEGATE") {
      res = await delegateApprovalItem(entityType, entityId, targetProxyRole, delegateReason);
    } else {
      res = await escalateApprovalItem(entityType, entityId, targetEscalateTier, delegateReason);
    }
    setLoading(false);
    setShowDelegateModal(false);
    if (res.success) {
      notifySuccess();
    } else {
      alert(res.message || "Failed to delegate/escalate item.");
    }
  }

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* If pending / reviewable, show full enterprise approval action bar */}
        {isPending && (
          <>
            {/* 1. APPROVE */}
            <button
              onClick={handleApprove}
              disabled={loading}
              className={`${
                compact ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
              } bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs transition flex items-center gap-1 disabled:opacity-50 cursor-pointer`}
              title="Authorize & Approve Transaction per DoA Matrix"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>Approve</span>
            </button>

            {/* 2. REQUEST REVISION */}
            <button
              onClick={() => setShowRevisionModal(true)}
              disabled={loading}
              className={`${
                compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"
              } bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer`}
              title="Return to Initiator with Amendment Remarks"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revision</span>
            </button>

            {/* 3. REJECT */}
            <button
              onClick={() => setShowRejectModal(true)}
              disabled={loading}
              className={`${
                compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"
              } bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer`}
              title="Formal Rejection with Mandatory Remarks"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>

            {/* 4. DELEGATE / ESCALATE */}
            <button
              onClick={() => setShowDelegateModal(true)}
              disabled={loading}
              className={`${
                compact ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"
              } bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer`}
              title="Delegate to Authorized Proxy or Escalate to Higher Tier"
            >
              <GitMerge className="w-3.5 h-3.5" />
              <span>Delegate</span>
            </button>

            {/* 5. SKIP OPTIONAL (only shown if step is marked optional) */}
            {isOptionalStep && (
              <button
                onClick={handleSkipOptional}
                disabled={loading}
                className={`${
                  compact ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"
                } bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/50 rounded-lg font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer`}
                title="Skip Optional Approval Step"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Skip Optional</span>
              </button>
            )}

            {/* 6. RESUBMIT (when returned) */}
            {isReturned && (
              <button
                onClick={handleResubmit}
                disabled={loading}
                className={`${
                  compact ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"
                } bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer`}
                title="Resubmit Returned Document to Workflow"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Resubmit</span>
              </button>
            )}

            {/* 7. CANCEL WORKFLOW */}
            <button
              onClick={() => setShowCancelModal(true)}
              disabled={loading}
              className={`${
                compact ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"
              } bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer`}
              title="Cancel Document Approval Workflow"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          </>
        )}

        {/* WORKFLOW AUDIT TRAIL MODAL BUTTON */}
        {showHistoryButton && (
          <button
            onClick={() => setShowHistoryModal(true)}
            className={`${
              compact ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
            } bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold transition flex items-center gap-1.5 cursor-pointer`}
            title="Inspect Multi-Tier Governance Stepper and Sign-off History"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Workflow Trail</span>
          </button>
        )}
      </div>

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
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
              Enter specific technical clarifications, rate adjustments, or documentation requests for the initiator. The record status will be reverted to revision required.
            </p>

            <form onSubmit={handleConfirmRevision} className="space-y-4">
              <textarea
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                required
                rows={3}
                placeholder="e.g. Please attach signed site measurement sheet and re-verify concrete batch cube compressive test results..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRevisionModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !revisionNotes}
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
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
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1 cursor-pointer"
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
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !rejectReason}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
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
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1 cursor-pointer"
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
                  className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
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
                  className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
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
                      ? "e.g. Delegating review to Contracts Manager during site inspection..."
                      : "e.g. Valuation exceeds Level 3 ceiling threshold of 5,000,000 ETB..."
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowDelegateModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !delegateReason}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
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

      {/* ------------------------------------------------------------- */}
      {/* CANCEL WORKFLOW MODAL */}
      {/* ------------------------------------------------------------- */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Ban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Cancel Approval Workflow</h3>
                  <p className="text-xs text-gray-500 font-mono">{entityTitle || "Item"}</p>
                </div>
              </div>
              <button
                onClick={() => setShowCancelModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmCancel} className="space-y-4">
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                required
                rows={3}
                placeholder="Reason for withdrawing / cancelling this approval request..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-slate-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading || !cancelReason}
                  className="px-4 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {loading ? "Cancelling..." : "Confirm Cancellation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* WORKFLOW HISTORY & DOA AUDIT TRAIL MODAL */}
      {/* ------------------------------------------------------------- */}
      <WorkflowHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        entityType={entityType}
        entityId={entityId}
        entityTitle={entityTitle}
        currentStatus={currentStatus}
        amount={amount}
      />
    </>
  );
}
