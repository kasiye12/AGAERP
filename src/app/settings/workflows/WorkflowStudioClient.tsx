"use client";

import React, { useState, useMemo, useTransition, useEffect } from "react";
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
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowRight,
  GitBranch,
  RefreshCw,
  Save,
  Play,
  Sparkles,
  Layers,
  ShieldAlert,
  Lock,
} from "lucide-react";
import { AdminGovernanceNav } from "@/components/common/AdminGovernanceNav";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { buildConditionSummary, formatAssigneeLabel } from "@/lib/workflowCatalog";
import {
  WorkflowStateNode,
  WorkflowTransitionRule,
  safeParseStatesJson,
  safeParseTransitionsJson,
  evaluateConditionExpression,
} from "@/lib/erpnextPermissions";
import {
  removeWorkflowStep,
  moveWorkflowStep,
  deleteWorkflowDefinition,
  revokeWorkflowDelegation,
  seedMissingDefaultWorkflows,
} from "./actions";
import {
  saveWorkflowStatesAndTransitions,
  updateWorkflowGovernanceSettings,
} from "./studio-actions";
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

export interface StudioWorkflowDef extends SerializedWorkflowDefinition {
  isPublished?: boolean;
  blockSelfApproval?: boolean;
  escalationRoleCode?: string | null;
  statesJson?: string | null;
  transitionsJson?: string | null;
}

interface Props {
  workflows: StudioWorkflowDef[];
  recentInstances: any[];
  delegations: any[];
  roles: RoleOption[];
  users: UserOption[];
  departments: DepartmentOption[];
  projects: ProjectOption[];
}

const STATE_STYLE_MAP: Record<string, string> = {
  slate: "bg-slate-100 border-slate-300 text-slate-800 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200",
  blue: "bg-blue-50 border-blue-400 text-blue-900 dark:bg-blue-950/60 dark:border-blue-600 dark:text-blue-200",
  amber: "bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-950/60 dark:border-amber-600 dark:text-amber-200",
  purple: "bg-purple-50 border-purple-400 text-purple-900 dark:bg-purple-950/60 dark:border-purple-600 dark:text-purple-200",
  emerald: "bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-600 dark:text-emerald-200",
  rose: "bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-950/60 dark:border-rose-600 dark:text-rose-200",
};

const ACTION_OPTIONS: WorkflowTransitionRule["action"][] = [
  "Submit",
  "Review",
  "Check",
  "Approve",
  "Reject",
  "Return",
  "Cancel",
  "Escalate",
  "Request Info",
];

export function WorkflowStudioClient({
  workflows,
  recentInstances,
  delegations,
  roles,
  users,
  departments,
  projects,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(workflows[0]?.id || "");
  const [studioTab, setStudioTab] = useState<"flow" | "states" | "stages" | "simulator" | "history">("flow");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  // Existing modals state
  const [showNewWf, setShowNewWf] = useState(false);
  const [editingWf, setEditingWf] = useState<SerializedWorkflowDefinition | null>(null);
  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<SerializedWorkflowStep | null>(null);
  const [versionModalWf, setVersionModalWf] = useState<SerializedWorkflowDefinition | null>(null);
  const [showNewDelegation, setShowNewDelegation] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<{ entityType: string; entityId: string; title: string } | null>(null);

  const selectedWf = useMemo(
    () => workflows.find((w) => w.id === selectedWorkflowId) || workflows[0] || null,
    [workflows, selectedWorkflowId]
  );

  // Editable ERPNext States & Transitions state synced to selectedWf
  const [states, setStates] = useState<WorkflowStateNode[]>([]);
  const [transitions, setTransitions] = useState<WorkflowTransitionRule[]>([]);
  const [blockSelfApproval, setBlockSelfApproval] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [escalationRole, setEscalationRole] = useState("");
  const [changeSummary, setChangeSummary] = useState("");

  useEffect(() => {
    if (!selectedWf) return;
    setStates(safeParseStatesJson(selectedWf.statesJson, selectedWf.steps));
    setTransitions(safeParseTransitionsJson(selectedWf.transitionsJson, selectedWf.steps));
    setBlockSelfApproval(selectedWf.blockSelfApproval ?? true);
    setIsPublished(selectedWf.isPublished ?? true);
    setEscalationRole(selectedWf.escalationRoleCode || "");
    setChangeSummary("");
  }, [selectedWf?.id, selectedWf?.currentVersion]);

  // Simulator inputs
  const [simAmount, setSimAmount] = useState("150000");
  const [simDept, setSimDept] = useState(departments[0]?.name || "FINANCE");
  const [simCategory, setSimCategory] = useState("STANDARD");
  const [simRole, setSimRole] = useState(roles[0]?.code || "ROLE_PMO_MGR");
  const [simSameAsCreator, setSimSameAsCreator] = useState(false);

  const filteredWorkflows = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return workflows.filter((w) => {
      if (!q) return true;
      return `${w.title} ${w.code} ${w.module} ${w.entityType}`.toLowerCase().includes(q);
    });
  }, [workflows, sidebarSearch]);

  const roleSelectOptions = useMemo(
    () => [
      { value: "ALL", label: "ALL (Any Role / Creator)" },
      ...roles
        .filter((r) => r.code)
        .map((r) => ({ value: r.code!, label: r.name, subLabel: `${r.code} • L${r.approvalLevel}` })),
    ],
    [roles]
  );

  // Group steps into stages for parallel/sequential visualization
  const stageGroups = useMemo(() => {
    if (!selectedWf) return [];
    const map = new Map<number, SerializedWorkflowStep[]>();
    selectedWf.steps.forEach((s) => {
      const list = map.get(s.stageOrder) || [];
      list.push(s);
      map.set(s.stageOrder, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [selectedWf]);

  // Simulation result
  const simulationResult = useMemo(() => {
    if (!selectedWf) return { stages: [], matchingTransitions: [], totalSla: 0 };
    const amt = Number(simAmount || 0);
    const ctx = {
      amount: amt,
      department: simDept,
      category: simCategory,
      role: simRole,
    };

    let totalSla = 0;
    const stages = stageGroups.map(([stageOrder, steps]) => {
      const evaluated = steps.map((s) => {
        const minOk = !s.minAmount || amt >= s.minAmount;
        const maxOk = !s.maxAmount || amt <= s.maxAmount;
        let deptOk = true;
        if (s.departmentsJson) {
          try {
            const depts = JSON.parse(s.departmentsJson);
            if (Array.isArray(depts) && depts.length > 0) {
              deptOk = depts.some((d: string) => d.toLowerCase() === simDept.toLowerCase());
            }
          } catch {}
        }
        const active = minOk && maxOk && deptOk;
        const reason = !minOk
          ? `Skipped: amount ${amt.toLocaleString()} < min ${Number(s.minAmount).toLocaleString()}`
          : !maxOk
          ? `Skipped: amount ${amt.toLocaleString()} > max ${Number(s.maxAmount).toLocaleString()}`
          : !deptOk
          ? `Skipped: department "${simDept}" excluded`
          : "Matched — Required";
        return { step: s, active, reason };
      });

      const activeInStage = evaluated.filter((e) => e.active);
      if (activeInStage.length > 0) {
        totalSla += Math.max(...activeInStage.map((e) => e.step.slaHours || 24));
      }
      return { stageOrder, evaluated, hasActive: activeInStage.length > 0 };
    });

    const matchingTransitions = transitions.map((t) => {
      const cond = evaluateConditionExpression(t.condition, ctx);
      const roleMatch = t.allowedRole === "ALL" || t.allowedRole === simRole;
      const blockedSelf = Boolean(blockSelfApproval && t.selfApprovalBlock && simSameAsCreator && t.action === "Approve");
      return { transition: t, cond, roleMatch, blockedSelf, canFire: cond.matched && roleMatch && !blockedSelf };
    });

    return { stages, matchingTransitions, totalSla };
  }, [selectedWf, stageGroups, transitions, simAmount, simDept, simCategory, simRole, simSameAsCreator, blockSelfApproval]);

  const handleSaveStatesTransitions = () => {
    if (!selectedWf) return;
    startTransition(async () => {
      const res = await saveWorkflowStatesAndTransitions({
        workflowId: selectedWf.id,
        states,
        transitions,
        blockSelfApproval,
        isPublished,
        escalationRoleCode: escalationRole || null,
        changeSummary: changeSummary || "Updated ERPNext States & Transitions",
      });
      if (res.success) {
        notify("ok", res.message || "Workflow saved.");
        setChangeSummary("");
        router.refresh();
      } else {
        notify("err", res.message || "Failed to save.");
      }
    });
  };

  return (
    <div className="space-y-5">
      <AdminGovernanceNav />

      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 border border-slate-800 p-5 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
              <Sparkles className="w-3.5 h-3.5" /> ERPNext-Style Visual Workflow Builder &amp; State Machine Studio
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              Workflows, States, Transitions &amp; Delegation Engine
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              DocStatus 0/1/2 Lifecycle • Visual Flow Diagram • Safe Condition Evaluator • Four-Eyes Self-Approval Block • Parallel Quorum &amp; Live Simulator
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await seedMissingDefaultWorkflows();
                  notify(res.success ? "ok" : "err", res.message || "Synced.");
                  router.refresh();
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold border border-white/15"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync Default Workflows
            </button>
            <button
              type="button"
              onClick={() => setShowNewDelegation(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold border border-white/15"
            >
              <GitBranch className="w-3.5 h-3.5 text-amber-300" /> Add Delegation
            </button>
            <button
              type="button"
              onClick={() => setShowNewWf(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-500 hover:bg-purple-600 text-white text-xs font-bold shadow"
            >
              <Plus className="w-4 h-4" /> New Workflow
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
              : "bg-red-50 border-red-300 text-red-800 dark:bg-red-950/50 dark:text-red-300"
          }`}
        >
          {feedback.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main Split Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Workflow Catalog */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-3 shadow-sm">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Search workflows..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div className="space-y-1.5 max-h-[680px] overflow-y-auto pr-1">
            {filteredWorkflows.map((wf) => {
              const active = selectedWf?.id === wf.id;
              return (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => setSelectedWorkflowId(wf.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all text-xs ${
                    active
                      ? "bg-purple-50 border-purple-400 dark:bg-purple-950/40 dark:border-purple-600 shadow-xs"
                      : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-purple-600 dark:text-purple-400 truncate">
                      {wf.code}
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      v{wf.currentVersion}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5 line-clamp-1">{wf.title}</div>
                  <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500">
                    <span>{wf.module} • {wf.steps.length} steps</span>
                    <span className={wf.isActive ? "text-emerald-600 font-bold" : "text-slate-400"}>
                      {wf.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Main Studio Canvas */}
        <div className="lg:col-span-9 space-y-4">
          {!selectedWf ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 text-sm">
              Select or create a workflow definition to configure its states, transitions, and approval chains.
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
              {/* Selected Workflow Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 font-mono font-bold text-[10px]">
                      {selectedWf.code} • v{selectedWf.currentVersion}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[10px]">
                      {selectedWf.entityType}
                    </span>
                    {blockSelfApproval && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[10px]">
                        <ShieldCheck className="w-3 h-3" /> Four-Eyes Self-Approval Blocked
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isPublished
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                      }`}
                    >
                      {isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1.5">{selectedWf.title}</h2>
                  <p className="text-xs text-slate-500">{selectedWf.description || "Configurable ERPNext-style state & DoA approval workflow."}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setVersionModalWf(selectedWf)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 font-semibold"
                  >
                    <History className="w-3.5 h-3.5" /> Versions ({selectedWf.versions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingWf(selectedWf)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 font-semibold"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Meta
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm(`Delete workflow "${selectedWf.title}"?`)) return;
                      startTransition(async () => {
                        const res = await deleteWorkflowDefinition(selectedWf.id);
                        if (res.success) {
                          notify("ok", "Workflow deleted.");
                          router.refresh();
                        } else notify("err", res.message || "Delete failed.");
                      });
                    }}
                    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                    title="Delete Workflow"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Studio Inner Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-2 text-xs">
                {[
                  { key: "flow" as const, label: "Visual Flow Diagram", icon: GitMerge },
                  { key: "states" as const, label: "States & Transitions (ERPNext)", icon: Layers },
                  { key: "stages" as const, label: `DoA Approval Stages (${selectedWf.steps.length})`, icon: ShieldCheck },
                  { key: "simulator" as const, label: "Path Simulator", icon: Play },
                  { key: "history" as const, label: "Instances & Delegations", icon: Clock },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = studioTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setStudioTab(t.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors ${
                        active
                          ? "bg-purple-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {t.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB: VISUAL FLOW DIAGRAM */}
              {studioTab === "flow" && (
                <div className="space-y-5 text-xs">
                  {/* ERPNext Document Lifecycle State Graph */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="font-bold text-slate-700 dark:text-slate-200 uppercase text-[10px] tracking-wider">
                      ERPNext Document State Graph (DocStatus 0=Draft, 1=Submitted, 2=Cancelled)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {states.map((st, idx) => (
                        <React.Fragment key={st.state + idx}>
                          <div
                            onClick={() => setStudioTab("states")}
                            className={`cursor-pointer px-3.5 py-2.5 rounded-xl border-2 shadow-xs min-w-32 transition-transform hover:-translate-y-0.5 ${
                              STATE_STYLE_MAP[st.style] || STATE_STYLE_MAP.slate
                            }`}
                          >
                            <div className="font-bold text-xs">{st.state}</div>
                            <div className="flex items-center justify-between gap-2 text-[10px] opacity-80 mt-1 font-mono">
                              <span>DocStatus: {st.docStatus}</span>
                              <span>{st.allowEditRole === "ALL" ? "Any" : st.allowEditRole.replace("ROLE_", "")}</span>
                            </div>
                          </div>
                          {idx < states.length - 1 && !st.isFinal && (
                            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  {/* Sequential & Parallel Approval Stages Chain */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700 dark:text-slate-200 uppercase text-[10px] tracking-wider">
                        Execution Stages (Sequential &amp; Parallel Quorum)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStep(null);
                          setStepModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold text-[11px]"
                      >
                        <Plus className="w-3 h-3" /> Add Stage Step
                      </button>
                    </div>
                    {stageGroups.length === 0 ? (
                      <div className="text-slate-400 italic py-4 text-center">No approval stages configured yet.</div>
                    ) : (
                      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 overflow-x-auto pb-2">
                        {stageGroups.map(([stageOrder, steps], sIdx) => (
                          <React.Fragment key={stageOrder}>
                            <div className="rounded-xl border-2 border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 p-3 min-w-56 space-y-2 shadow-xs">
                              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1">
                                <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400">
                                  Stage {stageOrder}
                                </span>
                                {steps.length > 1 && (
                                  <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                                    PARALLEL ({steps[0].parallelQuorum})
                                  </span>
                                )}
                              </div>
                              {steps.map((st) => (
                                <div
                                  key={st.id}
                                  onClick={() => {
                                    setEditingStep(st);
                                    setStepModalOpen(true);
                                  }}
                                  className="cursor-pointer p-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950/30 border border-slate-200 dark:border-slate-700 space-y-1"
                                >
                                  <div className="font-bold text-slate-900 dark:text-white">{st.stepName}</div>
                                  <div className="text-[10px] text-indigo-600 dark:text-indigo-300 font-semibold">
                                    {formatAssigneeLabel(st)}
                                  </div>
                                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                                    <span>SLA: {st.slaHours}h</span>
                                    <span>L{st.approvalLevel}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                            {sIdx < stageGroups.length - 1 && (
                              <ArrowRight className="w-5 h-5 text-indigo-400 shrink-0 self-center rotate-90 md:rotate-0" />
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB: STATES & TRANSITIONS EDITOR (ERPNext Style) */}
              {studioTab === "states" && (
                <div className="space-y-5 text-xs">
                  {/* Governance Policy Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 items-center">
                    <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                      <input type="checkbox" checked={blockSelfApproval} onChange={(e) => setBlockSelfApproval(e.target.checked)} />
                      <span>Block Self-Approval (Four-Eyes SoD)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                      <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                      <span>Published (Live Enforcement)</span>
                    </label>
                    <div>
                      <SearchableSelect
                        options={[{ value: "", label: "No SLA Escalation Role" }, ...roleSelectOptions]}
                        value={escalationRole}
                        onChange={setEscalationRole}
                        placeholder="Escalation role on SLA breach..."
                        size="sm"
                        allowCustom={false}
                      />
                    </div>
                  </div>

                  {/* States Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900 dark:text-white">Document States</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setStates((prev) => [
                            ...prev,
                            { state: "New State", docStatus: 0, style: "blue", allowEditRole: "ROLE_SYS_ADMIN" },
                          ])
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-purple-50 text-purple-700 font-bold"
                      >
                        <Plus className="w-3 h-3" /> Add State
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                      <table className="w-full border-collapse">
                        <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                          <tr>
                            <th className="p-2 text-left">State Label</th>
                            <th className="p-2 text-center">DocStatus</th>
                            <th className="p-2 text-center">Color Style</th>
                            <th className="p-2 text-left">Allow Edit Role</th>
                            <th className="p-2 text-center">Final?</th>
                            <th className="p-2" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {states.map((st, idx) => (
                            <tr key={idx}>
                              <td className="p-1.5">
                                <input
                                  value={st.state}
                                  onChange={(e) => setStates((p) => p.map((x, i) => (i === idx ? { ...x, state: e.target.value } : x)))}
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <select
                                  value={st.docStatus}
                                  onChange={(e) =>
                                    setStates((p) => p.map((x, i) => (i === idx ? { ...x, docStatus: Number(e.target.value) as 0 | 1 | 2 } : x)))
                                  }
                                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                                >
                                  <option value={0}>0 (Draft)</option>
                                  <option value={1}>1 (Submitted)</option>
                                  <option value={2}>2 (Cancelled)</option>
                                </select>
                              </td>
                              <td className="p-1.5 text-center">
                                <select
                                  value={st.style}
                                  onChange={(e) =>
                                    setStates((p) => p.map((x, i) => (i === idx ? { ...x, style: e.target.value as any } : x)))
                                  }
                                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                                >
                                  {["slate", "blue", "amber", "purple", "emerald", "rose"].map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-1.5 min-w-44">
                                <select
                                  value={st.allowEditRole}
                                  onChange={(e) => setStates((p) => p.map((x, i) => (i === idx ? { ...x, allowEditRole: e.target.value } : x)))}
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                                >
                                  {roleSelectOptions.map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-1.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={Boolean(st.isFinal)}
                                  onChange={(e) => setStates((p) => p.map((x, i) => (i === idx ? { ...x, isFinal: e.target.checked } : x)))}
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <button type="button" onClick={() => setStates((p) => p.filter((_, i) => i !== idx))} className="text-red-500">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Transitions Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900 dark:text-white">Transition Rules (State → Action → Next State)</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setTransitions((prev) => [
                            ...prev,
                            {
                              state: states[0]?.state || "Draft",
                              action: "Approve",
                              nextState: states[states.length - 1]?.state || "Approved",
                              allowedRole: "ROLE_SYS_ADMIN",
                              condition: "",
                              selfApprovalBlock: true,
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-bold"
                      >
                        <Plus className="w-3 h-3" /> Add Transition
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                      <table className="w-full border-collapse">
                        <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                          <tr>
                            <th className="p-2 text-left">Current State</th>
                            <th className="p-2 text-left">Action</th>
                            <th className="p-2 text-left">Next State</th>
                            <th className="p-2 text-left">Allowed Role</th>
                            <th className="p-2 text-left">Condition Expression</th>
                            <th className="p-2 text-center">Comment?</th>
                            <th className="p-2 text-center">No Self</th>
                            <th className="p-2" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {transitions.map((tr, idx) => (
                            <tr key={idx}>
                              <td className="p-1.5">
                                <select
                                  value={tr.state}
                                  onChange={(e) => setTransitions((p) => p.map((x, i) => (i === idx ? { ...x, state: e.target.value } : x)))}
                                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                                >
                                  {states.map((s) => (
                                    <option key={s.state} value={s.state}>{s.state}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-1.5">
                                <select
                                  value={tr.action}
                                  onChange={(e) =>
                                    setTransitions((p) => p.map((x, i) => (i === idx ? { ...x, action: e.target.value as any } : x)))
                                  }
                                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                                >
                                  {ACTION_OPTIONS.map((a) => (
                                    <option key={a} value={a}>{a}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-1.5">
                                <select
                                  value={tr.nextState}
                                  onChange={(e) => setTransitions((p) => p.map((x, i) => (i === idx ? { ...x, nextState: e.target.value } : x)))}
                                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                                >
                                  {states.map((s) => (
                                    <option key={s.state} value={s.state}>{s.state}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-1.5">
                                <select
                                  value={tr.allowedRole}
                                  onChange={(e) => setTransitions((p) => p.map((x, i) => (i === idx ? { ...x, allowedRole: e.target.value } : x)))}
                                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                                >
                                  {roleSelectOptions.map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-1.5">
                                <input
                                  value={tr.condition}
                                  onChange={(e) => setTransitions((p) => p.map((x, i) => (i === idx ? { ...x, condition: e.target.value } : x)))}
                                  placeholder="e.g. amount >= 50000"
                                  className="w-44 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={Boolean(tr.requireComment)}
                                  onChange={(e) =>
                                    setTransitions((p) => p.map((x, i) => (i === idx ? { ...x, requireComment: e.target.checked } : x)))
                                  }
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={Boolean(tr.selfApprovalBlock)}
                                  onChange={(e) =>
                                    setTransitions((p) => p.map((x, i) => (i === idx ? { ...x, selfApprovalBlock: e.target.checked } : x)))
                                  }
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <button type="button" onClick={() => setTransitions((p) => p.filter((_, i) => i !== idx))} className="text-red-500">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <input
                      value={changeSummary}
                      onChange={(e) => setChangeSummary(e.target.value)}
                      placeholder="Change summary for immutable version snapshot..."
                      className="flex-1 min-w-60 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={handleSaveStatesTransitions}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow"
                    >
                      <Save className="w-4 h-4" /> Save &amp; Publish New Version
                    </button>
                  </div>
                </div>
              )}

              {/* TAB: DOA APPROVAL STAGES */}
              {studioTab === "stages" && (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStep(null);
                        setStepModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 text-white font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Approval Step
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedWf.steps.map((step, idx) => (
                      <div
                        key={step.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-mono font-bold text-[10px]">
                              Stage {step.stageOrder} • Step #{step.stepNumber}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">{step.stepName}</span>
                            {step.isOptional && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">Optional</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            Assignee: <strong>{formatAssigneeLabel(step)}</strong> • Condition:{" "}
                            <strong>{buildConditionSummary(step)}</strong> • SLA: <strong>{step.slaHours}h</strong>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0 || isPending}
                            onClick={() =>
                              startTransition(async () => {
                                await moveWorkflowStep(step.id, "UP");
                                router.refresh();
                              })
                            }
                            className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedWf.steps.length - 1 || isPending}
                            onClick={() =>
                              startTransition(async () => {
                                await moveWorkflowStep(step.id, "DOWN");
                                router.refresh();
                              })
                            }
                            className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStep(step);
                              setStepModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 font-bold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!confirm(`Delete step "${step.stepName}"?`)) return;
                              startTransition(async () => {
                                await removeWorkflowStep(step.id);
                                router.refresh();
                              });
                            }}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: LIVE SIMULATOR */}
              {studioTab === "simulator" && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <div>
                      <label className="block font-bold mb-1">Amount (ETB)</label>
                      <input
                        type="number"
                        value={simAmount}
                        onChange={(e) => setSimAmount(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Department</label>
                      <SearchableSelect
                        options={departments.map((d) => ({ value: d.name, label: d.name }))}
                        value={simDept}
                        onChange={setSimDept}
                        size="sm"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Actor Role</label>
                      <SearchableSelect options={roleSelectOptions} value={simRole} onChange={setSimRole} size="sm" allowCustom={false} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Category</label>
                      <input
                        value={simCategory}
                        onChange={(e) => setSimCategory(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                        <input type="checkbox" checked={simSameAsCreator} onChange={(e) => setSimSameAsCreator(e.target.checked)} />
                        <span>Actor = Creator?</span>
                      </label>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 flex justify-between items-center">
                    <span className="font-bold text-indigo-800 dark:text-indigo-200">
                      Simulated End-to-End Approval Path
                    </span>
                    <span className="font-mono font-bold text-indigo-900 dark:text-indigo-100">
                      Estimated Max SLA: {simulationResult.totalSla} Hours
                    </span>
                  </div>

                  <div className="space-y-2">
                    {simulationResult.stages.map((st) => (
                      <div key={st.stageOrder} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                        <div className="font-bold text-slate-700 dark:text-slate-200">
                          Stage {st.stageOrder}{" "}
                          <span className={st.hasActive ? "text-emerald-600" : "text-slate-400"}>
                            ({st.hasActive ? "EXECUTES" : "SKIPPED"})
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {st.evaluated.map((ev) => (
                            <div
                              key={ev.step.id}
                              className={`p-2 rounded-lg border ${
                                ev.active
                                  ? "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
                                  : "bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-800/40"
                              }`}
                            >
                              <div className="font-bold">{ev.step.stepName}</div>
                              <div className="text-[10px]">{ev.reason}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="font-bold mb-2">Simulated Transition Evaluations</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {simulationResult.matchingTransitions.map((mt, i) => (
                        <div
                          key={i}
                          className={`p-2.5 rounded-lg border ${
                            mt.canFire
                              ? "bg-emerald-50 border-emerald-300 dark:bg-emerald-950/30"
                              : "bg-slate-50 border-slate-200 dark:bg-slate-800/40 opacity-80"
                          }`}
                        >
                          <div className="font-bold flex justify-between">
                            <span>{mt.transition.state} → {mt.transition.action} → {mt.transition.nextState}</span>
                            <span className={mt.canFire ? "text-emerald-700" : "text-rose-600"}>
                              {mt.canFire ? "ALLOWED" : mt.blockedSelf ? "4-EYES BLOCK" : "BLOCKED"}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{mt.cond.reason}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: LIVE INSTANCES & DELEGATIONS */}
              {studioTab === "history" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <h4 className="font-bold">Recent Workflow Instances</h4>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {recentInstances.filter((i) => !selectedWf || i.workflowId === selectedWf.id).map((inst) => (
                        <div
                          key={inst.id}
                          onClick={() =>
                            setHistoryTarget({
                              entityType: inst.entityType,
                              entityId: inst.entityId,
                              title: inst.entityTitle || inst.entityRef || inst.entityId,
                            })
                          }
                          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <div className="flex justify-between font-bold">
                            <span>{inst.entityTitle || inst.entityRef || inst.entityType}</span>
                            <span className="text-indigo-600">{inst.status}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            v{inst.workflowVersion} • Stage {inst.currentStage} • {inst.submittedByName || "System"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-bold">Active Approval Delegations (Out-of-Office)</h4>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {delegations.map((d) => (
                        <div key={d.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-start gap-2">
                          <div>
                            <div className="font-bold">
                              {d.delegatorRole} → {d.assigneeRole}
                            </div>
                            <div className="text-[10px] text-slate-500">{d.reason} • Status: {d.status}</div>
                          </div>
                          {d.status === "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() =>
                                startTransition(async () => {
                                  await revokeWorkflowDelegation(d.id);
                                  router.refresh();
                                })
                              }
                              className="px-2 py-0.5 rounded bg-red-50 text-red-600 text-[10px] font-bold"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Existing Modals Reused Cleanly */}
      <NewWorkflowModal
        isOpen={showNewWf}
        onClose={() => setShowNewWf(false)}
        onSuccess={(msg, newId) => {
          notify("ok", msg);
          if (newId) setSelectedWorkflowId(newId);
          router.refresh();
        }}
      />
      {editingWf && (
        <EditWorkflowModal
          workflow={editingWf}
          onClose={() => setEditingWf(null)}
          onSuccess={(msg) => {
            notify("ok", msg);
            setEditingWf(null);
            router.refresh();
          }}
        />
      )}
      {selectedWf && (
        <StepRuleModal
          isOpen={stepModalOpen}
          mode={editingStep ? "EDIT" : "ADD"}
          workflow={selectedWf}
          editingStep={editingStep}
          roles={roles}
          users={users}
          departments={departments}
          projects={projects}
          onClose={() => setStepModalOpen(false)}
          onSuccess={(msg) => {
            notify("ok", msg);
            setStepModalOpen(false);
            router.refresh();
          }}
        />
      )}
      {versionModalWf && (
        <VersionHistoryModal
          workflow={versionModalWf}
          onClose={() => setVersionModalWf(null)}
          onSuccess={(msg) => {
            notify("ok", msg);
            setVersionModalWf(null);
            router.refresh();
          }}
        />
      )}
      <NewDelegationModal
        isOpen={showNewDelegation}
        onClose={() => setShowNewDelegation(false)}
        workflows={workflows}
        roles={roles}
        onSuccess={(msg) => {
          notify("ok", msg);
          setShowNewDelegation(false);
          router.refresh();
        }}
      />
      {historyTarget && (
        <WorkflowHistoryModal
          isOpen={!!historyTarget}
          onClose={() => setHistoryTarget(null)}
          entityType={historyTarget.entityType}
          entityId={historyTarget.entityId}
          entityTitle={historyTarget.title}
        />
      )}
    </div>
  );
}
