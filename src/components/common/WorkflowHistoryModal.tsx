"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  History,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  RotateCcw,
  GitMerge,
  GitBranch,
  Shield,
  Loader2,
  FileCheck2,
  Lock,
  Ban,
  FastForward,
} from "lucide-react";
import {
  getEntityApprovalHistory,
  EntityWorkflowHistoryResponse,
  EntityWorkflowHistoryStep,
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

const LOG_STYLE_MAP: Record<string, { badge: string; dot: string }> = {
  APPROVED: {
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    dot: "bg-emerald-600 text-white",
  },
  SUBMITTED: {
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
    dot: "bg-blue-600 text-white",
  },
  REJECTED: {
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
    dot: "bg-rose-600 text-white",
  },
  RETURNED: {
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    dot: "bg-amber-500 text-white",
  },
  REVISION_REQUESTED: {
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    dot: "bg-amber-500 text-white",
  },
  CANCELLED: {
    badge: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300",
    dot: "bg-slate-600 text-white",
  },
  SKIPPED: {
    badge: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300",
    dot: "bg-purple-600 text-white",
  },
};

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

  const stageGroups = useMemo(() => {
    const steps = data?.workflow?.steps || [];
    const grouped = new Map<number, EntityWorkflowHistoryStep[]>();
    for (const s of steps) {
      if (!grouped.has(s.stageOrder)) grouped.set(s.stageOrder, []);
      grouped.get(s.stageOrder)!.push(s);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0] - b[0]);
  }, [data]);

  if (!isOpen) return null;

  const logs = data?.logs || [];
  const workflow = data?.workflow;
  const effectiveStatus = data?.instanceStatus || currentStatus || "PENDING";
  const pinnedVer = data?.pinnedVersion || 1;
  const latestVer = data?.latestDefinitionVersion || pinnedVer;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 text-left text-gray-900 dark:text-white">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Workflow Execution &amp; Audit History
                </h3>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    effectiveStatus === "APPROVED"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : effectiveStatus === "RETURNED" || effectiveStatus === "REVISION_REQUESTED"
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      : effectiveStatus === "REJECTED" || effectiveStatus === "CANCELLED"
                      ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                  }`}
                >
                  {effectiveStatus}
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 font-mono text-[10px] font-bold flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  v{pinnedVer}
                </span>
              </div>
              <p className="text-xs text-gray-500 font-mono mt-0.5">
                {entityTitle || entityId} • {entityType}
                {amount ? ` • ${formatETB(amount)} ETB` : ""}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs flex-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span>Loading workflow stages and audit trail...</span>
            </div>
          ) : (
            <>
              {/* Workflow Definition & Version-Lock Banner */}
              {workflow && (
                <div className="p-4 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/40 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <div className="font-bold text-blue-900 dark:text-blue-200 text-sm">
                        {workflow.title}
                      </div>
                      <div className="text-[11px] text-blue-700 dark:text-blue-300 mt-0.5">
                        {workflow.description || "Dynamic Centralized Approval Workflow"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded font-mono font-semibold text-[10px]">
                        {workflow.code}
                      </span>
                      <span className="px-2 py-0.5 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-indigo-700 dark:text-indigo-300 rounded font-mono font-bold text-[10px]">
                        {data?.isSnapshotLocked ? `Pinned Snapshot v${pinnedVer}` : `Draft Preview v${pinnedVer}`}
                      </span>
                      {latestVer > pinnedVer && (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-mono font-bold text-[10px]">
                          Newer Config Live: v{latestVer}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Sequential & Parallel Stage Pipeline */}
              {stageGroups.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-gray-400" />
                    Approval Stages ({stageGroups.length} Stage{stageGroups.length === 1 ? "" : "s"} • {workflow?.steps.length || 0} Nodes)
                  </h4>

                  <div className="space-y-2.5">
                    {stageGroups.map(([stageNum, stepsInStage]) => {
                      const isParallel =
                        stepsInStage.length > 1 ||
                        stepsInStage.some((s) => s.executionMode === "PARALLEL");
                      const quorum = stepsInStage[0]?.parallelQuorum || "ALL";

                      return (
                        <div
                          key={stageNum}
                          className={`rounded-xl border p-3 space-y-2 ${
                            isParallel
                              ? "border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/20 dark:bg-indigo-950/15"
                              : "border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-800/20"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-mono font-bold text-[10px]">
                                Stage {stageNum}
                              </span>
                              <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 flex items-center gap-1">
                                {isParallel && <GitBranch className="w-3 h-3 text-indigo-600" />}
                                {isParallel ? `Parallel (${quorum} Required)` : "Sequential"}
                              </span>
                            </div>
                          </div>

                          <div
                            className={`grid gap-2.5 ${
                              stepsInStage.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                            }`}
                          >
                            {stepsInStage.map((st) => {
                              const stStatus = st.status;
                              return (
                                <div
                                  key={st.id}
                                  className={`p-3 rounded-xl border transition-all ${
                                    stStatus === "APPROVED"
                                      ? "bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800"
                                      : stStatus === "PENDING"
                                      ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 ring-1 ring-amber-300"
                                      : stStatus === "REJECTED" || stStatus === "CANCELLED"
                                      ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800"
                                      : stStatus === "SKIPPED"
                                      ? "bg-purple-50/50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800 opacity-85"
                                      : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 opacity-75"
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-mono text-gray-500">
                                      Step #{st.stepNumber} • L{st.approvalLevel}
                                      {st.isOptional ? " • Optional" : ""}
                                    </span>
                                    <span
                                      className={`flex items-center gap-1 text-[10px] font-bold uppercase ${
                                        stStatus === "APPROVED"
                                          ? "text-emerald-700 dark:text-emerald-400"
                                          : stStatus === "PENDING"
                                          ? "text-amber-700 dark:text-amber-400"
                                          : stStatus === "REJECTED" || stStatus === "CANCELLED"
                                          ? "text-rose-700 dark:text-rose-400"
                                          : stStatus === "SKIPPED"
                                          ? "text-purple-700 dark:text-purple-400"
                                          : "text-slate-400"
                                      }`}
                                    >
                                      {stStatus === "APPROVED" && <CheckCircle2 className="w-3 h-3" />}
                                      {stStatus === "PENDING" && <Clock className="w-3 h-3 animate-pulse" />}
                                      {(stStatus === "REJECTED" || stStatus === "CANCELLED") && <Ban className="w-3 h-3" />}
                                      {stStatus === "SKIPPED" && <FastForward className="w-3 h-3" />}
                                      {stStatus}
                                    </span>
                                  </div>

                                  <div className="font-bold text-gray-900 dark:text-white text-xs">
                                    {st.stepName}
                                  </div>

                                  <div className="text-[10px] text-gray-600 dark:text-gray-300 mt-1 space-y-0.5">
                                    <div className="font-mono font-semibold">{st.assigneeLabel}</div>
                                    <div className="text-slate-400">{st.conditionSummary}</div>
                                    {st.actedByName && (
                                      <div className="pt-1 text-slate-700 dark:text-slate-200 font-medium">
                                        By: <strong>{st.actedByName}</strong>{" "}
                                        {st.actedAt && (
                                          <span className="font-mono text-[9px] text-slate-400">
                                            ({new Date(st.actedAt).toLocaleString("en-GB")})
                                          </span>
                                        )}
                                      </div>
                                    )}
                                    {st.comments && (
                                      <div className="italic text-slate-600 dark:text-slate-400">
                                        &ldquo;{st.comments}&rdquo;
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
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
                  Complete Approval &amp; Tracking Timeline ({logs.length})
                </h4>

                {logs.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-gray-300 dark:border-slate-800 text-center text-gray-500">
                    <Clock className="w-6 h-6 mx-auto mb-2 text-gray-400" />
                    <p className="font-medium">Document is currently PENDING Stage 1 clearance.</p>
                  </div>
                ) : (
                  <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-gray-200 dark:before:bg-slate-800">
                    {logs.map((log) => {
                      const style = LOG_STYLE_MAP[log.action] || {
                        badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
                        dot: "bg-indigo-600 text-white",
                      };

                      return (
                        <div key={log.id} className="relative flex items-start gap-3.5 pl-1 text-xs">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10 border-2 border-white dark:border-slate-900 ${style.dot}`}
                          >
                            {log.action === "APPROVED" ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : log.action === "REJECTED" || log.action === "CANCELLED" ? (
                              <AlertCircle className="w-3.5 h-3.5" />
                            ) : log.action === "RETURNED" || log.action === "REVISION_REQUESTED" ? (
                              <RotateCcw className="w-3.5 h-3.5" />
                            ) : (
                              <GitMerge className="w-3.5 h-3.5" />
                            )}
                          </div>

                          <div className="flex-1 p-3.5 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                            <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${style.badge}`}>
                                  {log.action.replace("_", " ")}
                                </span>
                                {log.stepName && (
                                  <span className="font-semibold text-blue-700 dark:text-blue-300 text-[11px]">
                                    [{log.stepName}]
                                  </span>
                                )}
                                <span className="font-bold text-gray-900 dark:text-white">
                                  {log.actorName}
                                </span>
                                <span className="text-[10px] font-mono text-gray-500">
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

                            {log.remarks && (
                              <p className="mt-1.5 text-gray-700 dark:text-gray-300 italic bg-white dark:bg-slate-900/60 p-2 rounded-lg border border-gray-100 dark:border-slate-800 text-[11px]">
                                &ldquo;{log.remarks}&rdquo;
                              </p>
                            )}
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
            <span>Dynamic Workflow Engine • Immutable Version-Controlled Audit Ledger</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-200 dark:bg-slate-800 hover:bg-gray-300 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
