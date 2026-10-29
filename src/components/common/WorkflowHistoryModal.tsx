"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  History,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  RotateCcw,
  GitMerge,
  ArrowUpRight,
  Shield,
  Loader2,
  UserCheck,
  FileCheck2,
} from "lucide-react";
import {
  getEntityApprovalHistory,
  EntityWorkflowHistoryResponse,
} from "@/app/approvals/actions";
import { formatETB } from "@/lib/statutoryTaxes";

export interface WorkflowHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: string;
  entityId: string;
  entityTitle?: string;
  currentStatus?: string;
  amount?: number | null;
}

export function WorkflowHistoryModal({
  isOpen,
  onClose,
  entityType,
  entityId,
  entityTitle,
  currentStatus,
  amount,
}: WorkflowHistoryModalProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<EntityWorkflowHistoryResponse | null>(null);

  useEffect(() => {
    if (isOpen && entityId) {
      loadHistory();
    }
  }, [isOpen, entityId, entityType]);

  async function loadHistory() {
    setLoading(true);
    try {
      const res = await getEntityApprovalHistory(entityType, entityId);
      setData(res);
    } catch (err) {
      console.error("Failed to load workflow history:", err);
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  const logs = data?.logs || [];
  const workflow = data?.workflow;
  const steps = workflow?.steps || [];

  // Determine current progression level based on approved logs
  const maxApprovedLevel = logs
    .filter((l) => l.action === "APPROVED")
    .reduce((max, l) => Math.max(max, l.approvalLevel), 0);

  const isFullyApproved = currentStatus === "APPROVED" || currentStatus === "PAID";
  const isRevisionRequested = currentStatus === "REVISION_REQUESTED";
  const isRejected = currentStatus === "REJECTED" || currentStatus === "CANCELLED";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 text-left text-gray-900 dark:text-white">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Workflow & DoA Audit Trail
                </h3>
                {currentStatus && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      isFullyApproved
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : isRevisionRequested
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : isRejected
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                    }`}
                  >
                    {currentStatus}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 font-mono mt-0.5">
                {entityTitle || entityId} • {entityType}
                {amount ? ` • ${formatETB(amount)} ETB` : ""}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs flex-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span>Loading DoA governance trail...</span>
            </div>
          ) : (
            <>
              {/* Workflow Definition Banner */}
              {workflow && (
                <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/40">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <div className="font-bold text-blue-900 dark:text-blue-200">
                        {workflow.title}
                      </div>
                      <div className="text-[11px] text-blue-700 dark:text-blue-300 mt-0.5">
                        {workflow.description || "Enterprise Multi-Tier Authority Governance"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded font-mono font-semibold text-[10px]">
                        Code: {workflow.code}
                      </span>
                      <span className="px-2 py-0.5 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded font-semibold text-[10px] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-blue-500" /> SLA: {workflow.slaHours}h
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Multi-Step Stepper Strip */}
              {steps.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-gray-400" />
                    Configured Multi-Tier Approval Chain ({steps.length} Steps)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {steps.map((st) => {
                      const isStepApproved =
                        isFullyApproved || maxApprovedLevel >= st.approvalLevel;
                      const isCurrentStep =
                        !isFullyApproved &&
                        !isRejected &&
                        (maxApprovedLevel + 1 === st.approvalLevel ||
                          (maxApprovedLevel === 0 && st.stepNumber === 1));

                      return (
                        <div
                          key={st.id}
                          className={`p-3 rounded-xl border transition-all ${
                            isStepApproved
                              ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60"
                              : isCurrentStep
                              ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 shadow-xs ring-1 ring-amber-300"
                              : "bg-gray-50/70 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400 opacity-80"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-gray-500">
                              Step {st.stepNumber}
                            </span>
                            {isStepApproved ? (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Signed
                              </span>
                            ) : isCurrentStep ? (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 animate-pulse">
                                <Clock className="w-3 h-3" />
                                Pending
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium text-gray-400">
                                Upcoming
                              </span>
                            )}
                          </div>

                          <div className="font-bold text-gray-900 dark:text-white line-clamp-2 text-xs mb-1">
                            {st.stepName}
                          </div>

                          <div className="space-y-0.5 text-[10px]">
                            <div className="text-gray-600 dark:text-gray-300 font-mono">
                              Role: <span className="font-semibold">{st.requiredRoleCode}</span>
                            </div>
                            <div className="text-gray-500 dark:text-gray-400">
                              Level:{" "}
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                Tier L{st.approvalLevel}
                              </span>
                              {st.maxAmount
                                ? ` • Max: ${formatETB(st.maxAmount)}`
                                : " • Unlimited"}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chronological Action History Trail */}
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-gray-400" />
                  Audit Sign-Off Records & Review Logs ({logs.length})
                </h4>

                {logs.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-gray-300 dark:border-slate-800 text-center text-gray-500">
                    <Clock className="w-6 h-6 mx-auto mb-2 text-gray-400" />
                    <p className="font-medium">No formal review action has been logged yet.</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Item is currently queued in the Unified Approvals Inbox for Step 1 clearance.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-gray-200 dark:before:bg-slate-800">
                    {logs.map((log) => {
                      const isApprove = log.action === "APPROVED";
                      const isReject = log.action === "REJECTED";
                      const isRev = log.action === "REVISION_REQUESTED";
                      const isDel = log.action === "DELEGATED" || log.action === "ESCALATED";

                      return (
                        <div
                          key={log.id}
                          className="relative flex items-start gap-3.5 pl-1 text-xs"
                        >
                          {/* Dot / Icon */}
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10 border-2 ${
                              isApprove
                                ? "bg-emerald-600 text-white border-white dark:border-slate-900"
                                : isReject
                                ? "bg-rose-600 text-white border-white dark:border-slate-900"
                                : isRev
                                ? "bg-amber-500 text-white border-white dark:border-slate-900"
                                : "bg-indigo-600 text-white border-white dark:border-slate-900"
                            }`}
                          >
                            {isApprove && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {isReject && <AlertCircle className="w-3.5 h-3.5" />}
                            {isRev && <RotateCcw className="w-3.5 h-3.5" />}
                            {isDel && <GitMerge className="w-3.5 h-3.5" />}
                          </div>

                          {/* Card Content */}
                          <div className="flex-1 p-3.5 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-750">
                            <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    isApprove
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                      : isReject
                                      ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                      : isRev
                                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                      : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                                  }`}
                                >
                                  {log.action.replace("_", " ")}
                                </span>
                                <span className="font-bold text-gray-900 dark:text-white">
                                  {log.actorName}
                                </span>
                                <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400">
                                  ({log.actorRole})
                                </span>
                              </div>
                              <span className="text-[11px] text-gray-400 font-mono">
                                {new Date(log.createdAt).toLocaleString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>

                            {/* Remarks */}
                            {log.remarks && (
                              <p className="mt-1.5 text-gray-700 dark:text-gray-300 italic bg-white dark:bg-slate-900/60 p-2.5 rounded-lg border border-gray-100 dark:border-slate-800 text-[11px]">
                                "{log.remarks}"
                              </p>
                            )}

                            {/* Metadata Footer */}
                            <div className="mt-2 pt-2 border-t border-gray-200/60 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-gray-500">
                              <span className="font-medium">
                                Authority Tier:{" "}
                                <strong className="text-indigo-600 dark:text-indigo-400">
                                  Level {log.approvalLevel}
                                </strong>
                              </span>
                              {log.thresholdValidated && (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3" /> DoA Compliant
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
          <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-blue-600" />
            <span>Audit Trail Inscribed in AGA ERP Enterprise Governance Ledger</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-200 dark:bg-slate-800 hover:bg-gray-300 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-lg text-xs font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
