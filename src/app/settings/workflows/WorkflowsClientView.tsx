"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GitMerge,
  Plus,
  Trash2,
  Edit3,
  ArrowUp,
  ArrowDown,
  History,
  ShieldCheck,
  Layers,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Users,
  ArrowRight,
  GitBranch,
  RefreshCw,
  ExternalLink,
  Lock,
} from "lucide-react";
import {
  buildConditionSummary,
  formatAssigneeLabel,
  WORKFLOW_DOCUMENT_TYPES,
} from "@/lib/workflowCatalog";
import {
  removeWorkflowStep,
  moveWorkflowStep,
  deleteWorkflowDefinition,
  revokeWorkflowDelegation,
  seedMissingDefaultWorkflows,
} from "./actions";
import {
  NewWorkflowModal,
  EditWorkflowModal,
  StepRuleModal,
  VersionHistoryModal,
  NewDelegationModal,
  SerializedWorkflowDefinition,
  SerializedWorkflowStep,
  RoleOption,
  UserOption,
  DepartmentOption,
  ProjectOption,
} from "./WorkflowModals";
import { WorkflowHistoryModal } from "@/components/common/WorkflowHistoryModal";
import { AdminGovernanceNav } from "@/components/common/AdminGovernanceNav";

interface SerializedInstancePreview {
  id: string;
  workflowId: string | null;
  workflowCode: string;
  workflowVersion: number;
  entityType: string;
  entityId: string;
  entityRef: string | null;
  entityTitle: string | null;
  amount: number | null;
  currentStage: number;
  status: string;
  submittedAt: string;
  submittedByName: string | null;
  stepCount: number;
}

interface SerializedDelegation {
  id: string;
  workflowId: string | null;
  workflowTitle: string | null;
  delegatorRole: string;
  assigneeRole: string;
  reason: string;
  startDate: string;
  endDate: string;
  maxAmount: number | null;
  status: string;
}

interface WorkflowsClientViewProps {
  workflows: SerializedWorkflowDefinition[];
  recentInstances: SerializedInstancePreview[];
  delegations: SerializedDelegation[];
  roles: RoleOption[];
  users: UserOption[];
  departments: DepartmentOption[];
  projects: ProjectOption[];
}

export function WorkflowsClientView({
  workflows,
  recentInstances,
  delegations,
  roles,
  users,
  departments,
  projects,
}: WorkflowsClientViewProps) {
  const router = useRouter();
  const [selectedWfId, setSelectedWfId] = useState<string>(workflows[0]?.id || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modals
  const [showNewWfModal, setShowNewWfModal] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<SerializedWorkflowDefinition | null>(null);
  const [stepModalState, setStepModalState] = useState<{
    open: boolean;
    mode: "ADD" | "EDIT";
    step?: SerializedWorkflowStep | null;
    stageOrder?: number;
    insertMode?: "NEW_STAGE" | "PARALLEL_IN_STAGE";
  }>({ open: false, mode: "ADD" });
  const [historyWorkflow, setHistoryWorkflow] = useState<SerializedWorkflowDefinition | null>(null);
  const [showDelegationModal, setShowDelegationModal] = useState(false);
  const [inspectInstance, setInspectInstance] = useState<{
    entityType: string;
    entityId: string;
    title: string;
    status: string;
    amount: number | null;
  } | null>(null);

  const notifySuccess = (text: string, newId?: string) => {
    setFeedback({ type: "success", text });
    if (newId) setSelectedWfId(newId);
    router.refresh();
    setTimeout(() => setFeedback(null), 5000);
  };

  const notifyError = (text: string) => {
    setFeedback({ type: "error", text });
    setTimeout(() => setFeedback(null), 6000);
  };

  const filteredWorkflows = useMemo(() => {
    return workflows.filter((w) => {
      if (moduleFilter !== "ALL" && w.module !== moduleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          w.title.toLowerCase().includes(q) ||
          w.code.toLowerCase().includes(q) ||
          w.entityType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [workflows, moduleFilter, searchQuery]);

  const activeWorkflow = useMemo(
    () => workflows.find((w) => w.id === selectedWfId) || filteredWorkflows[0] || workflows[0] || null,
    [workflows, filteredWorkflows, selectedWfId]
  );

  // Group steps cleanly into ordered Stages (sequential stages containing 1 or multiple parallel approvers)
  const stageGroups = useMemo(() => {
    if (!activeWorkflow) return [];
    const grouped = new Map<number, SerializedWorkflowStep[]>();
    const sorted = [...activeWorkflow.steps].sort(
      (a, b) => a.stageOrder - b.stageOrder || a.stepNumber - b.stepNumber
    );
    for (const s of sorted) {
      if (!grouped.has(s.stageOrder)) grouped.set(s.stageOrder, []);
      grouped.get(s.stageOrder)!.push(s);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0] - b[0]);
  }, [activeWorkflow]);

  const activeWorkflowInstances = useMemo(() => {
    if (!activeWorkflow) return [];
    return recentInstances.filter(
      (i) => i.workflowId === activeWorkflow.id || i.entityType === activeWorkflow.entityType
    );
  }, [recentInstances, activeWorkflow]);

  const totalStepsCount = workflows.reduce((s, w) => s + w.steps.length, 0);
  const parallelStagesCount = workflows.reduce((s, w) => {
    const byStage = new Map<number, number>();
    for (const st of w.steps) {
      byStage.set(st.stageOrder, (byStage.get(st.stageOrder) || 0) + 1);
    }
    return s + Array.from(byStage.values()).filter((c) => c > 1).length;
  }, 0);

  const handleRemoveStep = async (step: SerializedWorkflowStep) => {
    setBusyId(step.id);
    const res = await removeWorkflowStep(step.id);
    setBusyId(null);
    if (res.success) notifySuccess(res.message || "Step removed.");
    else notifyError(res.message || "Failed to remove step.");
  };

  const handleMoveStep = async (step: SerializedWorkflowStep, dir: "UP" | "DOWN") => {
    setBusyId(step.id);
    const res = await moveWorkflowStep(step.id, dir);
    setBusyId(null);
    if (res.success) notifySuccess(res.message || "Sequence updated.");
    else notifyError(res.message || "Unable to reorder step.");
  };

  const handleDeleteWorkflow = async (wf: SerializedWorkflowDefinition) => {
    if (!confirm(`Delete workflow "${wf.title}" (${wf.code})? Submitted documents keep their existing history.`)) {
      return;
    }
    setBusyId(wf.id);
    const res = await deleteWorkflowDefinition(wf.id);
    setBusyId(null);
    if (res.success) {
      const next = workflows.find((x) => x.id !== wf.id);
      notifySuccess(res.message || "Workflow deleted.", next?.id);
    } else {
      notifyError(res.message || "Delete failed.");
    }
  };

  const handleSyncDefaults = async () => {
    setBusyId("sync");
    const res = await seedMissingDefaultWorkflows();
    setBusyId(null);
    if (res.success) notifySuccess(res.message || "Synchronized.");
    else notifyError(res.message || "Sync failed.");
  };

  return (
    <div className="space-y-6">
      <AdminGovernanceNav />
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white rounded-2xl border border-slate-800 p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-indigo-400" /> Admin Governance Engine
            </span>
            <span className="text-xs font-mono text-slate-400">
              Dynamic Multi-Stage Approval Builder
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-2 tracking-tight">
            Dynamic Workflow &amp; Approval Management Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
            Configure sequential and parallel approval lanes, conditional DoA thresholds, optional steps, role/user/department/PM routing, and immutable version-pinned execution across all ERP documents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/approvals"
            className="px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-1.5 transition"
          >
            <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
            Approvals Inbox
          </Link>
          <button
            onClick={handleSyncDefaults}
            disabled={busyId === "sync"}
            className="px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${busyId === "sync" ? "animate-spin" : ""}`} />
            Sync Document Defaults
          </button>
          <button
            onClick={() => setShowNewWfModal(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer transition"
          >
            <Plus className="w-4 h-4" />
            New Document Workflow
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            {feedback.text}
          </span>
        </div>
      )}

      {/* 4 Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-indigo-600 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Configured Workflows</span>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {workflows.length}{" "}
            <span className="text-xs font-semibold text-emerald-600">
              ({workflows.filter((w) => w.isActive).length} Active)
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Across {WORKFLOW_DOCUMENT_TYPES.length} core doc types</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-600 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Total Approval Steps</span>
          <div className="mt-1 text-2xl font-black text-blue-600 dark:text-blue-400">{totalStepsCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Role, User, Position, Dept &amp; PM rules</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-purple-600 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Parallel Approval Stages</span>
          <div className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400">{parallelStagesCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Concurrent multi-approver lanes</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">Version-Pinned Runs</span>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">{recentInstances.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Preserved across workflow edits</div>
        </div>
      </div>

      {/* Main Split Workspace: Workflow Registry (Left) + Dynamic Stage Pipeline Builder (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Directory */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search document workflow..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
            >
              <option value="ALL">All ERP Modules ({workflows.length})</option>
              {Array.from(new Set(workflows.map((w) => w.module))).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[620px] overflow-y-auto">
            {filteredWorkflows.map((wf) => {
              const selected = activeWorkflow?.id === wf.id;
              return (
                <button
                  key={wf.id}
                  onClick={() => setSelectedWfId(wf.id)}
                  className={`w-full text-left p-3.5 transition-colors flex flex-col gap-1 cursor-pointer ${
                    selected
                      ? "bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-l-blue-600"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {wf.entityType}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        v{wf.currentVersion}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                          wf.isActive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {wf.isActive ? "ACTIVE" : "PAUSED"}
                      </span>
                    </div>
                  </div>
                  <div className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">
                    {wf.title}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center justify-between">
                    <span>{wf.module}</span>
                    <span>
                      {wf.steps.length} step{wf.steps.length === 1 ? "" : "s"} • {wf.instanceCount} runs
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Canvas: Stage Builder & In-Flight Runs */}
        <div className="lg:col-span-8 space-y-6">
          {activeWorkflow ? (
            <>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-5">
                {/* Workflow Canvas Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-bold border border-indigo-200 dark:border-indigo-800">
                        {activeWorkflow.code}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-mono text-[10px] font-bold">
                        Version v{activeWorkflow.currentVersion}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[10px]">
                        Doc: {activeWorkflow.entityType}
                        {activeWorkflow.documentCategory && activeWorkflow.documentCategory !== "ALL"
                          ? ` (${activeWorkflow.documentCategory})`
                          : ""}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500" /> {activeWorkflow.slaHours}h SLA
                      </span>
                    </div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">
                      {activeWorkflow.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeWorkflow.description || "Configurable document approval pipeline."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => setHistoryWorkflow(activeWorkflow)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5 text-indigo-600" />
                      Versions ({activeWorkflow.versions.length})
                    </button>
                    <button
                      onClick={() => setEditingWorkflow(activeWorkflow)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                      Settings
                    </button>
                    <button
                      onClick={() => handleDeleteWorkflow(activeWorkflow)}
                      disabled={busyId === activeWorkflow.id}
                      className="p-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      title="Delete Workflow"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Add Stage Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/40 px-4 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span>
                      {stageGroups.length} Sequential Stage{stageGroups.length === 1 ? "" : "s"} •{" "}
                      {activeWorkflow.steps.length} Total Approver Node{activeWorkflow.steps.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      setStepModalState({
                        open: true,
                        mode: "ADD",
                        insertMode: "NEW_STAGE",
                        stageOrder: (stageGroups[stageGroups.length - 1]?.[0] || 0) + 1,
                      })
                    }
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Sequential Approval Step
                  </button>
                </div>

                {/* Stage-by-Stage Visual Builder */}
                {stageGroups.length === 0 ? (
                  <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
                    <GitBranch className="w-8 h-8 mx-auto text-slate-400" />
                    <div className="font-bold text-sm text-slate-700 dark:text-slate-300">
                      No approval steps configured (Direct Auto-Clearance Mode)
                    </div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Submitted documents matching this workflow will be auto-cleared immediately until you add at least one approval step.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {stageGroups.map(([stageNum, stepsInStage], stageIdx) => {
                      const isParallelStage =
                        stepsInStage.length > 1 ||
                        stepsInStage.some((s) => s.executionMode === "PARALLEL");
                      const stageQuorum = stepsInStage[0]?.parallelQuorum || "ALL";

                      return (
                        <React.Fragment key={stageNum}>
                          <div
                            className={`rounded-2xl border p-4 space-y-3 ${
                              isParallelStage
                                ? "border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/25 dark:bg-indigo-950/15"
                                : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30"
                            }`}
                          >
                            {/* Stage Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-mono font-black text-[11px]">
                                  STAGE {stageNum}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    isParallelStage
                                      ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                                      : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                                  }`}
                                >
                                  {isParallelStage
                                    ? `PARALLEL (${stageQuorum === "ANY" ? "ANY 1 APPROVES" : "ALL MUST APPROVE"})`
                                    : "SEQUENTIAL"}
                                </span>
                              </div>

                              <button
                                onClick={() =>
                                  setStepModalState({
                                    open: true,
                                    mode: "ADD",
                                    insertMode: "PARALLEL_IN_STAGE",
                                    stageOrder: stageNum,
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold hover:bg-indigo-50 flex items-center gap-1 cursor-pointer"
                                title="Add another approver concurrently in this stage (Parallel Approval)"
                              >
                                <GitBranch className="w-3 h-3" />
                                + Add Parallel Approver
                              </button>
                            </div>

                            {/* Approver Cards Inside Stage */}
                            <div
                              className={`grid gap-3 ${
                                stepsInStage.length > 1 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
                              }`}
                            >
                              {stepsInStage.map((step) => (
                                <div
                                  key={step.id}
                                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5 shadow-2xs flex flex-col justify-between gap-3"
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <span className="text-[10px] font-mono text-slate-400 block">
                                          Step #{step.stepNumber} • Level L{step.approvalLevel} • {step.slaHours}h SLA
                                        </span>
                                        <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-0.5">
                                          {step.stepName}
                                        </h4>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        {step.isOptional ? (
                                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[9px] font-bold uppercase">
                                            Optional
                                          </span>
                                        ) : (
                                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[9px] font-bold uppercase">
                                            Required
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                                      <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 font-semibold flex items-center gap-1 border border-blue-200/70 dark:border-blue-800">
                                        <Users className="w-3 h-3" />
                                        {formatAssigneeLabel(step)}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-medium border border-amber-200/70 dark:border-amber-900">
                                        Rule: {buildConditionSummary(step)}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Step Actions */}
                                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => handleMoveStep(step, "UP")}
                                        disabled={busyId === step.id}
                                        className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                        title="Move Earlier"
                                      >
                                        <ArrowUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => handleMoveStep(step, "DOWN")}
                                        disabled={busyId === step.id}
                                        className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                        title="Move Later"
                                      >
                                        <ArrowDown className="w-3 h-3" />
                                      </button>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      <button
                                        onClick={() =>
                                          setStepModalState({
                                            open: true,
                                            mode: "EDIT",
                                            step,
                                          })
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold flex items-center gap-1 cursor-pointer"
                                      >
                                        <Edit3 className="w-3 h-3" /> Edit Step
                                      </button>
                                      <button
                                        onClick={() => handleRemoveStep(step)}
                                        disabled={busyId === step.id}
                                        className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-600 font-bold flex items-center gap-1 cursor-pointer"
                                        title="Remove Approval Step"
                                      >
                                        <Trash2 className="w-3 h-3" /> Remove
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {stageIdx < stageGroups.length - 1 && (
                            <div className="flex justify-center -my-1.5">
                              <div className="px-3 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 flex items-center gap-1">
                                <ArrowRight className="w-3 h-3 rotate-90 text-blue-600" />
                                Then Next Stage
                              </div>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Active Submitted Instances Pinned to Versions */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Recent Submitted Instances (Version-Locked Execution)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Documents keep their submitted workflow version (e.g. v1) even after administrators publish v2+.
                    </p>
                  </div>
                </div>

                {activeWorkflowInstances.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No submitted transactions recorded under {activeWorkflow.entityType} yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2.5 px-4">Document</th>
                          <th className="py-2.5 px-4">Pinned Version</th>
                          <th className="py-2.5 px-4">Stage Progress</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 text-right">Audit Trail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeWorkflowInstances.map((inst) => (
                          <tr key={inst.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                            <td className="py-2.5 px-4">
                              <div className="font-bold text-slate-900 dark:text-white">{inst.entityRef || inst.entityId.slice(0, 8)}</div>
                              <div className="text-[10px] text-slate-500 line-clamp-1">{inst.entityTitle}</div>
                            </td>
                            <td className="py-2.5 px-4 font-mono">
                              <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                                v{inst.workflowVersion}
                              </span>
                              {inst.workflowVersion < activeWorkflow.currentVersion && (
                                <span className="ml-1 text-[10px] text-amber-600 font-semibold">
                                  (legacy pinned)
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-[11px]">
                              Stage {inst.currentStage} ({inst.stepCount} steps)
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">
                                {inst.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                onClick={() =>
                                  setInspectInstance({
                                    entityType: inst.entityType,
                                    entityId: inst.entityId,
                                    title: inst.entityTitle || inst.entityRef || inst.entityId,
                                    status: inst.status,
                                    amount: inst.amount,
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-bold"
                              >
                                View Trail
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500">
              Select a workflow from the left or create a new document workflow.
            </div>
          )}

          {/* Active DoA Delegations Register */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <GitMerge className="w-4 h-4 text-indigo-600" />
                  Delegation of Authority (DoA) Proxy Rules ({delegations.filter((d) => d.status === "ACTIVE").length} Active)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Authorized proxies may execute assigned workflow steps within defined date windows and ceilings.
                </p>
              </div>
              <button
                onClick={() => setShowDelegationModal(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Delegation
              </button>
            </div>

            {delegations.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-400">No delegations recorded.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Workflow Scope</th>
                      <th className="py-2.5 px-4">Delegator → Proxy</th>
                      <th className="py-2.5 px-4">Ceiling &amp; Window</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {delegations.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2.5 px-4 font-semibold">
                          {d.workflowTitle || "Enterprise-Wide"}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px]">
                          {d.delegatorRole} → <strong className="text-indigo-600">{d.assigneeRole}</strong>
                        </td>
                        <td className="py-2.5 px-4 text-[11px]">
                          {d.maxAmount ? `${d.maxAmount.toLocaleString()} ETB` : "Unlimited"} •{" "}
                          {new Date(d.endDate).toLocaleDateString("en-GB")}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              d.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-500"
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {d.status === "ACTIVE" && (
                            <button
                              onClick={async () => {
                                await revokeWorkflowDelegation(d.id);
                                notifySuccess("Delegation revoked.");
                              }}
                              className="text-rose-600 hover:underline font-bold text-[11px]"
                            >
                              Revoke
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <NewWorkflowModal
        isOpen={showNewWfModal}
        onClose={() => setShowNewWfModal(false)}
        onSuccess={notifySuccess}
      />

      <EditWorkflowModal
        workflow={editingWorkflow}
        onClose={() => setEditingWorkflow(null)}
        onSuccess={notifySuccess}
      />

      {activeWorkflow && (
        <StepRuleModal
          isOpen={stepModalState.open}
          mode={stepModalState.mode}
          workflow={activeWorkflow}
          editingStep={stepModalState.step}
          presetStageOrder={stepModalState.stageOrder}
          presetInsertMode={stepModalState.insertMode}
          roles={roles}
          users={users}
          departments={departments}
          projects={projects}
          onClose={() => setStepModalState({ open: false, mode: "ADD" })}
          onSuccess={notifySuccess}
        />
      )}

      <VersionHistoryModal
        workflow={historyWorkflow}
        onClose={() => setHistoryWorkflow(null)}
        onSuccess={notifySuccess}
      />

      <NewDelegationModal
        isOpen={showDelegationModal}
        workflows={workflows}
        roles={roles}
        onClose={() => setShowDelegationModal(false)}
        onSuccess={notifySuccess}
      />

      {inspectInstance && (
        <WorkflowHistoryModal
          isOpen={true}
          onClose={() => setInspectInstance(null)}
          entityType={inspectInstance.entityType}
          entityId={inspectInstance.entityId}
          entityTitle={inspectInstance.title}
          currentStatus={inspectInstance.status}
          amount={inspectInstance.amount}
        />
      )}
    </div>
  );
}
