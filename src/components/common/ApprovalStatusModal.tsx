"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  RotateCcw,
  GitMerge,
  GitBranch,
  Loader2,
  Lock,
  Ban,
  FastForward,
  MessageSquare,
  FileText,
  Minus,
  Maximize2,
  Minimize2,
  PlusCircle,
  ArrowUpCircle,
  Check,
} from "lucide-react";
import {
  getEntityApprovalHistory,
  EntityWorkflowHistoryResponse,
  EntityWorkflowHistoryStep,
} from "@/app/approvals/actions";
import { formatETB } from "@/lib/statutoryTaxes";

export interface ApprovalStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: string;
  entityId: string;
  entityTitle?: string;
  currentStatus?: string;
  amount?: number | null;
}

export interface ApprovalStepRow {
  id: string;
  assignedTo: string;
  performedBy: string;
  date: string;
  remarks: string;
  status: "Waiting" | "Pending" | "Approved" | "Submitted" | "Created" | "Rejected" | "Returned" | "Skipped";
  rawStatus: string;
  stageOrder?: number;
  stepNumber?: number;
  actedAt?: string | null;
}

function formatIsoDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  if (isNaN(date.getTime())) return "";
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ApprovalStatusModal({
  isOpen,
  onClose,
  entityType,
  entityId,
  entityTitle,
  currentStatus,
  amount,
}: ApprovalStatusModalProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<EntityWorkflowHistoryResponse | null>(null);
  const [activeTab, setActiveTab] = useState<"details" | "comments" | "pipeline">("details");
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (isOpen && entityId) {
      loadHistory();
    }
  }, [isOpen, entityId, entityType]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  async function loadHistory() {
    setLoading(true);
    try {
      const res = await getEntityApprovalHistory(entityType, entityId);
      setData(res);
    } catch (err) {
      console.error("Failed to load approval status:", err);
    } finally {
      setLoading(false);
    }
  }

  // Build rows for the Details tab matching the classic ERP layout
  const tableRows = useMemo<ApprovalStepRow[]>(() => {
    if (!data) return [];

    const rows: ApprovalStepRow[] = [];
    const workflowSteps = data.workflow?.steps || [];
    const logs = data.logs || [];

    // 1. Future / Waiting steps (unexecuted)
    // In the user's reference screenshot, unexecuted steps appear at the top
    const waitingSteps = workflowSteps.filter(
      (s) => s.status === "WAITING" || s.status === "NOT_STARTED"
    );
    for (const st of waitingSteps) {
      rows.push({
        id: `step-waiting-${st.id}`,
        assignedTo: st.assigneeLabel || st.stepName || st.requiredRoleCode,
        performedBy: "",
        date: formatIsoDate(data.submittedAt || new Date()),
        remarks: st.conditionSummary && st.conditionSummary !== "Always Applies" ? `Rule: ${st.conditionSummary}` : "",
        status: "Waiting",
        rawStatus: "WAITING",
        stageOrder: st.stageOrder,
        stepNumber: st.stepNumber,
      });
    }

    // 2. Active Pending steps
    const pendingSteps = workflowSteps.filter((s) => s.status === "PENDING");
    for (const st of pendingSteps) {
      rows.push({
        id: `step-pending-${st.id}`,
        assignedTo: st.assigneeLabel || st.stepName || st.requiredRoleCode,
        performedBy: "",
        date: formatIsoDate(data.submittedAt || new Date()),
        remarks: st.comments || (st.conditionSummary && st.conditionSummary !== "Always Applies" ? `Rule: ${st.conditionSummary}` : ""),
        status: "Waiting",
        rawStatus: "PENDING",
        stageOrder: st.stageOrder,
        stepNumber: st.stepNumber,
      });
    }

    // 3. Approved actions from logs or executed steps
    const approvedLogs = logs.filter((l) => l.action === "APPROVED");
    if (approvedLogs.length > 0) {
      for (const log of approvedLogs) {
        rows.push({
          id: `log-${log.id}`,
          assignedTo: log.stepName || log.actorRole || "Approver",
          performedBy: log.actorName || "Authorized Reviewer",
          date: formatIsoDate(log.createdAt),
          remarks: log.remarks || "",
          status: "Approved",
          rawStatus: "APPROVED",
          actedAt: log.createdAt,
        });
      }
    } else {
      // Check executed steps with APPROVED status
      const approvedSteps = workflowSteps.filter((s) => s.status === "APPROVED");
      for (const st of approvedSteps) {
        rows.push({
          id: `step-approved-${st.id}`,
          assignedTo: st.assigneeLabel || st.stepName,
          performedBy: st.actedByName || st.assigneeLabel,
          date: formatIsoDate(st.actedAt || data.submittedAt || new Date()),
          remarks: st.comments || "",
          status: "Approved",
          rawStatus: "APPROVED",
          stageOrder: st.stageOrder,
          stepNumber: st.stepNumber,
          actedAt: st.actedAt,
        });
      }
    }

    // 4. Other actions: Rejections, Returns, Revisions
    const otherLogs = logs.filter(
      (l) =>
        l.action === "REJECTED" ||
        l.action === "RETURNED" ||
        l.action === "REVISION_REQUESTED"
    );
    for (const log of otherLogs) {
      rows.push({
        id: `log-${log.id}`,
        assignedTo: log.stepName || log.actorRole || "Reviewer",
        performedBy: log.actorName || "Authorized Reviewer",
        date: formatIsoDate(log.createdAt),
        remarks: log.remarks || "",
        status: log.action === "REJECTED" ? "Rejected" : "Returned",
        rawStatus: log.action,
        actedAt: log.createdAt,
      });
    }

    // 5. Submitted actions from logs
    const submittedLogs = logs.filter(
      (l) => l.action === "SUBMITTED" || l.action === "RESUBMITTED"
    );
    if (submittedLogs.length > 0) {
      for (const log of submittedLogs) {
        rows.push({
          id: `log-sub-${log.id}`,
          assignedTo: log.actorName || "Originator",
          performedBy: log.actorName || "Originator",
          date: formatIsoDate(log.createdAt),
          remarks: log.remarks || "",
          status: "Submitted",
          rawStatus: "SUBMITTED",
          actedAt: log.createdAt,
        });
      }
    } else if (data.submittedByName) {
      rows.push({
        id: "submitted-entry",
        assignedTo: data.submittedByName,
        performedBy: data.submittedByName,
        date: formatIsoDate(data.submittedAt || new Date()),
        remarks: "",
        status: "Submitted",
        rawStatus: "SUBMITTED",
        actedAt: data.submittedAt,
      });
    }

    // 6. Created entry at the bottom
    const createdLogs = logs.filter((l) => l.action === "CREATED");
    if (createdLogs.length > 0) {
      for (const log of createdLogs) {
        rows.push({
          id: `log-create-${log.id}`,
          assignedTo: log.actorName || "Originator",
          performedBy: log.actorName || "Originator",
          date: formatIsoDate(log.createdAt),
          remarks: log.remarks || "",
          status: "Created",
          rawStatus: "CREATED",
          actedAt: log.createdAt,
        });
      }
    } else {
      const creatorName = data.submittedByName || "Originator";
      rows.push({
        id: "created-entry",
        assignedTo: creatorName,
        performedBy: creatorName,
        date: formatIsoDate(data.submittedAt || new Date()),
        remarks: "",
        status: "Created",
        rawStatus: "CREATED",
      });
    }

    return rows;
  }, [data]);

  const commentsList = useMemo(() => {
    if (!data) return [];
    const list: Array<{
      id: string;
      actorName: string;
      actorRole: string;
      action: string;
      remarks: string;
      createdAt: string;
      stepName?: string | null;
    }> = [];

    // From logs
    for (const l of data.logs) {
      if (l.remarks && l.remarks.trim()) {
        list.push({
          id: l.id,
          actorName: l.actorName || "Authorized Reviewer",
          actorRole: l.actorRole || "Reviewer",
          action: l.action,
          remarks: l.remarks,
          createdAt: l.createdAt,
          stepName: l.stepName,
        });
      }
    }

    // From steps
    if (data.workflow?.steps) {
      for (const st of data.workflow.steps) {
        if (st.comments && st.comments.trim()) {
          const alreadyLogged = list.some((l) => l.remarks === st.comments);
          if (!alreadyLogged) {
            list.push({
              id: `step-comment-${st.id}`,
              actorName: st.actedByName || st.assigneeLabel,
              actorRole: st.actedByRole || st.requiredRoleCode,
              action: st.status,
              remarks: st.comments,
              createdAt: st.actedAt || data.submittedAt || new Date().toISOString(),
              stepName: st.stepName,
            });
          }
        }
      }
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [data]);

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

  const effectiveStatus = data?.instanceStatus || currentStatus || "PENDING";
  const pinnedVer = data?.pinnedVersion || 1;
  const workflowTitle = data?.workflow?.title || "Dynamic Centralized Approval Workflow";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 text-left font-sans">
      <div
        className={`bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
          isMaximized
            ? "w-[96vw] h-[94vh] rounded-lg"
            : "max-w-4xl w-full max-h-[88vh] rounded-lg"
        }`}
      >
        {/* Classic Desktop Title Bar */}
        <div className="bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-850 dark:to-slate-800 px-3 py-1.5 border-b border-gray-300 dark:border-slate-700 flex items-center justify-between select-none">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span className="text-xs font-bold text-gray-800 dark:text-gray-100 tracking-wide">
              Approval Status
            </span>
            {entityTitle && (
              <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                — {entityTitle}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMaximized(false)}
              className="p-1 hover:bg-gray-300 dark:hover:bg-slate-700 rounded text-gray-600 dark:text-gray-300 transition cursor-pointer"
              title="Minimize"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              className="p-1 hover:bg-gray-300 dark:hover:bg-slate-700 rounded text-gray-600 dark:text-gray-300 transition cursor-pointer"
              title={isMaximized ? "Restore Window" : "Maximize Window"}
            >
              {isMaximized ? (
                <Minimize2 className="w-3 h-3" />
              ) : (
                <Maximize2 className="w-3 h-3" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:bg-rose-500 hover:text-white rounded text-gray-600 dark:text-gray-300 transition cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Document Context Header */}
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400 font-medium">Ref / ID:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">
                {entityTitle || entityId}
              </span>
            </div>
            <span className="text-gray-300 dark:text-gray-700">|</span>
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400 font-medium">Type:</span>
              <span className="font-semibold text-gray-700 dark:text-gray-300">{entityType}</span>
            </div>
            {amount !== undefined && amount !== null && (
              <>
                <span className="text-gray-300 dark:text-gray-700">|</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">Value:</span>
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                    {formatETB(amount)} ETB
                  </span>
                </div>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-500 dark:text-gray-400 text-[11px] font-medium">Status:</span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                effectiveStatus === "APPROVED" || effectiveStatus === "PAID"
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                  : effectiveStatus === "RETURNED" || effectiveStatus === "REVISION_REQUESTED"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                  : effectiveStatus === "REJECTED" || effectiveStatus === "CANCELLED"
                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
              }`}
            >
              {effectiveStatus}
            </span>
          </div>
        </div>

        {/* Tab Selection Bar (Classic Desktop Dialog Tabs) */}
        <div className="flex border-b border-gray-300 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 px-3 pt-2 gap-1 text-xs">
          <button
            onClick={() => setActiveTab("details")}
            className={`px-4 py-1.5 rounded-t font-semibold transition border-t border-x cursor-pointer ${
              activeTab === "details"
                ? "bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 border-b-white dark:border-b-slate-900 text-blue-700 dark:text-blue-400 -mb-px z-10"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 hover:bg-gray-200 dark:hover:bg-slate-700/60"
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab("comments")}
            className={`px-4 py-1.5 rounded-t font-semibold transition border-t border-x cursor-pointer flex items-center gap-1.5 ${
              activeTab === "comments"
                ? "bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 border-b-white dark:border-b-slate-900 text-blue-700 dark:text-blue-400 -mb-px z-10"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 hover:bg-gray-200 dark:hover:bg-slate-700/60"
            }`}
          >
            <span>Comments</span>
            {commentsList.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                {commentsList.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("pipeline")}
            className={`px-4 py-1.5 rounded-t font-semibold transition border-t border-x cursor-pointer flex items-center gap-1.5 ${
              activeTab === "pipeline"
                ? "bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 border-b-white dark:border-b-slate-900 text-blue-700 dark:text-blue-400 -mb-px z-10"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 hover:bg-gray-200 dark:hover:bg-slate-700/60"
            }`}
          >
            <span>Visual Pipeline</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
              {stageGroups.length}
            </span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 text-xs bg-white dark:bg-slate-900">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-400">
              <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
              <span className="font-medium text-xs">Loading approval status and workflow steps...</span>
            </div>
          ) : activeTab === "details" ? (
            /* TAB 1: DETAILS (Exact match to User's ERP screenshot) */
            <div className="border border-gray-300 dark:border-slate-700 rounded overflow-hidden">
              <table className="min-w-full text-left text-xs divide-y divide-gray-200 dark:divide-slate-700">
                <thead className="bg-blue-50/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border-b border-gray-300 dark:border-slate-700 select-none">
                  <tr>
                    <th className="py-2 px-3 border-r border-gray-300 dark:border-slate-700 w-1/4">
                      AssignedTo
                    </th>
                    <th className="py-2 px-3 border-r border-gray-300 dark:border-slate-700 w-1/4">
                      Performed By
                    </th>
                    <th className="py-2 px-3 border-r border-gray-300 dark:border-slate-700 w-28">
                      Date
                    </th>
                    <th className="py-2 px-3 border-r border-gray-300 dark:border-slate-700">
                      Remarks
                    </th>
                    <th className="py-2 px-3 w-32 text-center">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {tableRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400 italic">
                        No workflow steps recorded.
                      </td>
                    </tr>
                  ) : (
                    tableRows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* AssignedTo */}
                        <td className="py-2 px-3 font-semibold text-gray-900 dark:text-gray-100 border-r border-gray-200 dark:border-slate-800">
                          {row.assignedTo || "-"}
                        </td>

                        {/* Performed By */}
                        <td className="py-2 px-3 text-gray-800 dark:text-gray-200 border-r border-gray-200 dark:border-slate-800">
                          {row.performedBy || ""}
                        </td>

                        {/* Date */}
                        <td className="py-2 px-3 font-mono text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-slate-800 whitespace-nowrap">
                          {row.date || ""}
                        </td>

                        {/* Remarks */}
                        <td className="py-2 px-3 text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-slate-800 italic">
                          {row.remarks || ""}
                        </td>

                        {/* Status (with classic ERP icon) */}
                        <td className="py-2 px-3 whitespace-nowrap">
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`font-semibold text-xs ${
                                row.status === "Approved"
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : row.status === "Submitted"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : row.status === "Created"
                                  ? "text-amber-600 dark:text-amber-400"
                                  : row.status === "Rejected"
                                  ? "text-rose-600 dark:text-rose-400"
                                  : row.status === "Returned"
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}
                            >
                              {row.status}
                            </span>

                            {/* Status Icon matching the user's reference screenshot */}
                            {row.status === "Waiting" && (
                              <div
                                className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs"
                                title="Waiting"
                              >
                                <Clock className="w-3 h-3" />
                              </div>
                            )}

                            {row.status === "Pending" && (
                              <div
                                className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs animate-pulse"
                                title="Pending Action"
                              >
                                <Clock className="w-3 h-3" />
                              </div>
                            )}

                            {row.status === "Approved" && (
                              <div
                                className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs"
                                title="Approved"
                              >
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </div>
                            )}

                            {row.status === "Submitted" && (
                              <div
                                className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs"
                                title="Submitted"
                              >
                                <ArrowUpCircle className="w-3.5 h-3.5" />
                              </div>
                            )}

                            {row.status === "Created" && (
                              <div
                                className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs"
                                title="Created"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                              </div>
                            )}

                            {row.status === "Rejected" && (
                              <div
                                className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs"
                                title="Rejected"
                              >
                                <X className="w-3.5 h-3.5 stroke-[3]" />
                              </div>
                            )}

                            {row.status === "Returned" && (
                              <div
                                className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs"
                                title="Returned for Revision"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </div>
                            )}

                            {row.status === "Skipped" && (
                              <div
                                className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs"
                                title="Skipped Optional Step"
                              >
                                <FastForward className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === "comments" ? (
            /* TAB 2: COMMENTS (Chronological Audit & Remarks) */
            <div className="space-y-3">
              {commentsList.length === 0 ? (
                <div className="py-12 text-center text-gray-400">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="font-medium text-xs">No comments recorded for this approval workflow.</p>
                </div>
              ) : (
                commentsList.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded border border-gray-200 dark:border-slate-850 space-y-1.5"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 dark:text-white">
                          {c.actorName}
                        </span>
                        <span className="text-gray-500 font-mono text-[11px]">
                          ({c.actorRole})
                        </span>
                        {c.stepName && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-[10px] font-semibold">
                            {c.stepName}
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold uppercase">
                          {c.action}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-gray-400">
                        {new Date(c.createdAt).toLocaleString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 italic bg-white dark:bg-slate-900 p-2 rounded border border-gray-100 dark:border-slate-800 text-xs">
                      &ldquo;{c.remarks}&rdquo;
                    </p>
                  </div>
                ))
              )}
            </div>
          ) : (
            /* TAB 3: VISUAL PIPELINE (Stage Diagram) */
            <div className="space-y-4">
              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded border border-blue-100 dark:border-blue-900/40 text-xs space-y-1">
                <div className="font-bold text-blue-900 dark:text-blue-200">
                  {workflowTitle}
                </div>
                <div className="text-gray-600 dark:text-gray-300 text-[11px]">
                  Configured approval route with {stageGroups.length} stages and{" "}
                  {data?.workflow?.steps.length || 0} decision nodes.
                </div>
              </div>

              <div className="space-y-3">
                {stageGroups.map(([stageNum, stepsInStage]) => {
                  const isParallel =
                    stepsInStage.length > 1 ||
                    stepsInStage.some((s) => s.executionMode === "PARALLEL");
                  const quorum = stepsInStage[0]?.parallelQuorum || "ALL";

                  return (
                    <div
                      key={stageNum}
                      className="rounded border border-gray-200 dark:border-slate-800 p-3 bg-gray-50/40 dark:bg-slate-800/20 space-y-2"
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
                        className={`grid gap-2 ${
                          stepsInStage.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                        }`}
                      >
                        {stepsInStage.map((st) => (
                          <div
                            key={st.id}
                            className={`p-2.5 rounded border ${
                              st.status === "APPROVED"
                                ? "bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800"
                                : st.status === "PENDING"
                                ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 ring-1 ring-amber-300"
                                : st.status === "REJECTED"
                                ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800"
                                : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-mono text-gray-500">
                                Step #{st.stepNumber} • L{st.approvalLevel}
                              </span>
                              <span className="font-bold text-[10px] uppercase">
                                {st.status}
                              </span>
                            </div>
                            <div className="font-bold text-gray-900 dark:text-white text-xs">
                              {st.stepName}
                            </div>
                            <div className="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5 font-mono">
                              {st.assigneeLabel}
                            </div>
                            {st.actedByName && (
                              <div className="text-[10px] text-slate-700 dark:text-slate-300 mt-1">
                                By: <strong>{st.actedByName}</strong> ({st.actedAt ? formatIsoDate(st.actedAt) : "-"})
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Dialog Footer (Matching User's Reference Screenshot) */}
        <div className="p-3 bg-gray-100 dark:bg-slate-850 border-t border-gray-300 dark:border-slate-700 flex items-center justify-between select-none">
          <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
            <span>Workflow Policy Snapshot v{pinnedVer}</span>
            {data?.isSnapshotLocked && (
              <span className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold text-[9px]">
                LOCKED
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-1 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-100 border border-gray-400 dark:border-slate-600 rounded text-xs font-semibold shadow-xs transition cursor-pointer active:translate-y-px"
          >
            Close_
          </button>
        </div>
      </div>
    </div>
  );
}
