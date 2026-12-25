"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  Trash2,
  GitMerge,
  ShieldCheck,
  History,
  RotateCcw,
  Users,
  Layers,
  Filter,
  CheckCircle2,
  Loader2,
  Clock,
} from "lucide-react";
import {
  WORKFLOW_DOCUMENT_TYPES,
  getAllWorkflowDocumentTypes,
  ASSIGNEE_TYPE_OPTIONS,
  MANAGEMENT_LEVEL_LABELS,
  CONDITION_TYPE_OPTIONS,
  StructuredConditionRule,
  formatAssigneeLabel,
} from "@/lib/workflowCatalog";
import { ERP_MODULES } from "@/lib/erpnextPermissions";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  createWorkflowDefinition,
  updateWorkflowDefinition,
  addWorkflowStep,
  updateWorkflowStepRule,
  restoreWorkflowVersion,
  createWorkflowDelegation,
  StepInputPayload,
} from "./actions";

export interface RoleOption {
  id: string;
  code: string | null;
  name: string;
  approvalLevel: number;
  financialLimit: number | null;
}

export interface UserOption {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  jobTitle: string | null;
  department: string | null;
  roleCode?: string | null;
}

export interface DepartmentOption {
  id: string;
  code: string;
  name: string;
}

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export interface SerializedWorkflowStep {
  id: string;
  workflowId: string;
  stepNumber: number;
  stageOrder: number;
  executionMode: string;
  parallelQuorum: string;
  stepName: string;
  assigneeType: string;
  requiredRoleCode: string;
  assigneeUserId: string | null;
  assigneeUserName: string | null;
  assigneePosition: string | null;
  responsibleDepartment: string | null;
  managementLevel: number | null;
  approvalLevel: number;
  slaHours: number;
  isMandatory: boolean;
  isOptional: boolean;
  conditionType: string;
  minAmount: number | null;
  maxAmount: number | null;
  projectIdsJson: string | null;
  departmentsJson: string | null;
  categoriesJson: string | null;
  conditionExpression: string | null;
  allowRevision: boolean;
  allowDelegation: boolean;
}

export interface SerializedWorkflowVersion {
  id: string;
  workflowId: string;
  versionNumber: number;
  changeSummary: string | null;
  createdByName: string | null;
  createdAt: string;
  snapshotJson: any;
}

export interface SerializedWorkflowDefinition {
  id: string;
  code: string;
  module: string;
  title: string;
  description: string | null;
  entityType: string;
  documentCategory: string | null;
  currentVersion: number;
  isActive: boolean;
  slaHours: number;
  steps: SerializedWorkflowStep[];
  versions: SerializedWorkflowVersion[];
  instanceCount: number;
}

// =========================================================================
// 1. CREATE NEW WORKFLOW MODAL
// =========================================================================
export function NewWorkflowModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg: string, newId?: string) => void;
}) {
  const [entityType, setEntityType] = useState("MaterialRequest");
  const [customEntity, setCustomEntity] = useState("");
  const [code, setCode] = useState("WF_MATERIAL_CUSTOM");
  const [module, setModule] = useState("WAREHOUSE");
  const [title, setTitle] = useState("");
  const [documentCategory, setDocumentCategory] = useState("ALL");
  const [description, setDescription] = useState("");
  const [slaHours, setSlaHours] = useState(48);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      const doc = WORKFLOW_DOCUMENT_TYPES[0];
      setEntityType(doc.entityType);
      setModule(doc.module);
      setCode(`${doc.defaultCode}_V2`);
      setTitle(`${doc.label} Workflow`);
      setDocumentCategory("ALL");
      setDescription(doc.description);
      setError("");
    }
  }, [isOpen]);

  const allWorkflowDocTypes = React.useMemo(() => getAllWorkflowDocumentTypes(), []);

  if (!isOpen) return null;

  const selectedDocMeta = allWorkflowDocTypes.find((d) => d.entityType === entityType);

  const handleEntityChange = (val: string) => {
    setEntityType(val);
    const found = allWorkflowDocTypes.find((d) => d.entityType === val);
    if (found) {
      setModule(found.module);
      setCode(`${found.defaultCode}_CUSTOM`);
      setTitle(`${found.label} Approval Process`);
      setDescription(found.description);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const finalEntity = entityType === "__CUSTOM__" ? customEntity.trim() : entityType;
    const res = await createWorkflowDefinition({
      code,
      title,
      module,
      entityType: finalEntity,
      documentCategory,
      description,
      slaHours,
      isActive,
    });
    setSaving(false);
    if (res.success) {
      onSuccess(res.message || "Workflow created.", res.workflowId);
      onClose();
    } else {
      setError(res.message || "Failed to create workflow.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-xl w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <GitMerge className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Create Document Approval Workflow
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Target Document / Transaction Type ({allWorkflowDocTypes.length} ERP Docs + Custom)
            </label>
            <SearchableSelect
              options={[
                ...allWorkflowDocTypes.map((d) => ({
                  value: d.entityType,
                  label: `${d.label} (${d.entityType})`,
                  subLabel: `${d.module}${d.isCore ? " • Core Workflow" : ""} • ${d.amharicLabel}`,
                })),
                { value: "__CUSTOM__", label: "+ Custom Document Entity Type", subLabel: "Define a new document key" },
              ]}
              value={entityType}
              onChange={handleEntityChange}
              placeholder="Search any ERP document type..."
              size="sm"
              allowCustom={false}
              clearable={false}
            />
          </div>

          {entityType === "__CUSTOM__" && (
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Custom Entity Identifier
              </label>
              <input
                required
                value={customEntity}
                onChange={(e) => setCustomEntity(e.target.value)}
                placeholder="e.g. VariationOrder, PettyCashRequest"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Unique Workflow Code
              </label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono uppercase"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Document Category Scope
              </label>
              <input
                value={documentCategory}
                onChange={(e) => setDocumentCategory(e.target.value)}
                placeholder="ALL or specific category (e.g. TRANSFER_EMPLOYEE)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              {selectedDocMeta && (
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Known: ALL, {selectedDocMeta.categories.join(", ")}
                </span>
              )}
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Workflow Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. High-Value Material Requisition Workflow"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Module
              </label>
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {ERP_MODULES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Target SLA (Hours)
              </label>
              <input
                type="number"
                min={1}
                value={slaHours}
                onChange={(e) => setSlaHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Policy Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Activate immediately for new transactions
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create Workflow
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 2. EDIT WORKFLOW METADATA MODAL
// =========================================================================
export function EditWorkflowModal({
  workflow,
  onClose,
  onSuccess,
}: {
  workflow: SerializedWorkflowDefinition | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [module, setModule] = useState("FINANCE");
  const [entityType, setEntityType] = useState("");
  const [documentCategory, setDocumentCategory] = useState("ALL");
  const [description, setDescription] = useState("");
  const [slaHours, setSlaHours] = useState(48);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (workflow) {
      setTitle(workflow.title);
      setModule(workflow.module);
      setEntityType(workflow.entityType);
      setDocumentCategory(workflow.documentCategory || "ALL");
      setDescription(workflow.description || "");
      setSlaHours(workflow.slaHours);
      setIsActive(workflow.isActive);
      setError("");
    }
  }, [workflow]);

  if (!workflow) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await updateWorkflowDefinition(workflow.id, {
      title,
      module,
      entityType,
      documentCategory,
      description,
      slaHours,
      isActive,
    });
    setSaving(false);
    if (res.success) {
      onSuccess(res.message || "Workflow updated.");
      onClose();
    } else {
      setError(res.message || "Update failed.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Configure Workflow Properties
            </h3>
            <p className="text-[11px] text-slate-400 font-mono">
              {workflow.code} • Current Version v{workflow.currentVersion}
            </p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-xs text-rose-700 border border-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Workflow Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Category Filter Scope
              </label>
              <input
                value={documentCategory}
                onChange={(e) => setDocumentCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Overall SLA (Hours)
              </label>
              <input
                type="number"
                min={1}
                value={slaHours}
                onChange={(e) => setSlaHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Workflow Active (when unchecked, newly submitted documents skip approval routing)
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Publish New Version
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 3. ADD / EDIT STEP & CONDITIONAL RULE MODAL
// =========================================================================
export function StepRuleModal({
  isOpen,
  mode,
  workflow,
  editingStep,
  presetStageOrder,
  presetInsertMode,
  roles,
  users,
  departments,
  projects,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  mode: "ADD" | "EDIT";
  workflow: SerializedWorkflowDefinition;
  editingStep?: SerializedWorkflowStep | null;
  presetStageOrder?: number;
  presetInsertMode?: "NEW_STAGE" | "PARALLEL_IN_STAGE";
  roles: RoleOption[];
  users: UserOption[];
  departments: DepartmentOption[];
  projects: ProjectOption[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [stepName, setStepName] = useState("");
  const [stageOrder, setStageOrder] = useState(1);
  const [executionMode, setExecutionMode] = useState<"SEQUENTIAL" | "PARALLEL">("SEQUENTIAL");
  const [parallelQuorum, setParallelQuorum] = useState<"ALL" | "ANY">("ALL");

  const [assigneeType, setAssigneeType] = useState("ROLE");
  const [requiredRoleCode, setRequiredRoleCode] = useState("ROLE_PMO_MGR");
  const [assigneeUserId, setAssigneeUserId] = useState("");
  const [assigneePosition, setAssigneePosition] = useState("");
  const [responsibleDepartment, setResponsibleDepartment] = useState("");
  const [managementLevel, setManagementLevel] = useState(3);
  const [approvalLevel, setApprovalLevel] = useState(3);
  const [slaHours, setSlaHours] = useState(24);

  const [isOptional, setIsOptional] = useState(false);
  const [isMandatory, setIsMandatory] = useState(true);
  const [allowRevision, setAllowRevision] = useState(true);
  const [allowDelegation, setAllowDelegation] = useState(true);

  const [conditionType, setConditionType] = useState("ALWAYS");
  const [minAmount, setMinAmount] = useState<string>("0");
  const [maxAmount, setMaxAmount] = useState<string>("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [categoryTags, setCategoryTags] = useState<string>("");
  const [rules, setRules] = useState<StructuredConditionRule[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const maxStage = workflow.steps.reduce((m, s) => Math.max(m, s.stageOrder), 0);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (mode === "EDIT" && editingStep) {
      setStepName(editingStep.stepName);
      setStageOrder(editingStep.stageOrder);
      setExecutionMode((editingStep.executionMode as "SEQUENTIAL" | "PARALLEL") || "SEQUENTIAL");
      setParallelQuorum((editingStep.parallelQuorum as "ALL" | "ANY") || "ALL");
      setAssigneeType(editingStep.assigneeType || "ROLE");
      setRequiredRoleCode(editingStep.requiredRoleCode || "ROLE_PMO_MGR");
      setAssigneeUserId(editingStep.assigneeUserId || "");
      setAssigneePosition(editingStep.assigneePosition || "");
      setResponsibleDepartment(editingStep.responsibleDepartment || "");
      setManagementLevel(editingStep.managementLevel || editingStep.approvalLevel || 3);
      setApprovalLevel(editingStep.approvalLevel || 2);
      setSlaHours(editingStep.slaHours || 24);
      setIsOptional(editingStep.isOptional);
      setIsMandatory(editingStep.isMandatory);
      setAllowRevision(editingStep.allowRevision);
      setAllowDelegation(editingStep.allowDelegation);
      setConditionType(editingStep.conditionType || "ALWAYS");
      setMinAmount(editingStep.minAmount !== null && editingStep.minAmount !== undefined ? String(editingStep.minAmount) : "0");
      setMaxAmount(editingStep.maxAmount !== null && editingStep.maxAmount !== undefined ? String(editingStep.maxAmount) : "");
      try {
        setSelectedProjectIds(editingStep.projectIdsJson ? JSON.parse(editingStep.projectIdsJson) : []);
      } catch {
        setSelectedProjectIds([]);
      }
      try {
        setSelectedDepartments(editingStep.departmentsJson ? JSON.parse(editingStep.departmentsJson) : []);
      } catch {
        setSelectedDepartments([]);
      }
      try {
        const cats = editingStep.categoriesJson ? JSON.parse(editingStep.categoriesJson) : [];
        setCategoryTags(Array.isArray(cats) ? cats.join(", ") : "");
      } catch {
        setCategoryTags("");
      }
      try {
        setRules(editingStep.conditionExpression ? JSON.parse(editingStep.conditionExpression) : []);
      } catch {
        setRules([]);
      }
    } else {
      const targetStage = presetStageOrder || maxStage + 1;
      setStepName("");
      setStageOrder(targetStage);
      setExecutionMode(presetInsertMode === "PARALLEL_IN_STAGE" ? "PARALLEL" : "SEQUENTIAL");
      setParallelQuorum("ALL");
      setAssigneeType("ROLE");
      setRequiredRoleCode(roles[0]?.code || "ROLE_PMO_MGR");
      setAssigneeUserId(users[0]?.id || "");
      setAssigneePosition("");
      setResponsibleDepartment(departments[0]?.name || "");
      setManagementLevel(3);
      setApprovalLevel(3);
      setSlaHours(24);
      setIsOptional(false);
      setIsMandatory(true);
      setAllowRevision(true);
      setAllowDelegation(true);
      setConditionType("ALWAYS");
      setMinAmount("0");
      setMaxAmount("");
      setSelectedProjectIds([]);
      setSelectedDepartments([]);
      setCategoryTags("");
      setRules([]);
    }
  }, [isOpen, mode, editingStep, presetStageOrder, presetInsertMode, maxStage, roles, users, departments]);

  if (!isOpen) return null;

  const docMeta = WORKFLOW_DOCUMENT_TYPES.find((d) => d.entityType === workflow.entityType);
  const distinctPositions = Array.from(new Set(users.map((u) => u.jobTitle).filter(Boolean) as string[]));

  const handleToggleProject = (id: string) => {
    setSelectedProjectIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const handleToggleDept = (name: string) => {
    setSelectedDepartments((prev) => (prev.includes(name) ? prev.filter((d) => d !== name) : [...prev, name]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const selectedUser = users.find((u) => u.id === assigneeUserId);
    const parsedCats = categoryTags
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: StepInputPayload = {
      stepName,
      stageOrder: Number(stageOrder) || 1,
      insertMode: presetInsertMode || (executionMode === "PARALLEL" ? "PARALLEL_IN_STAGE" : "NEW_STAGE"),
      executionMode,
      parallelQuorum,
      assigneeType,
      requiredRoleCode:
        assigneeType === "USER" && selectedUser?.roleCode
          ? selectedUser.roleCode
          : requiredRoleCode,
      assigneeUserId: assigneeType === "USER" ? assigneeUserId || null : null,
      assigneeUserName:
        assigneeType === "USER" && selectedUser
          ? `${selectedUser.firstName} ${selectedUser.lastName}`
          : null,
      assigneePosition: assigneeType === "POSITION" ? assigneePosition || null : null,
      responsibleDepartment: assigneeType === "DEPARTMENT_HEAD" ? responsibleDepartment || null : null,
      managementLevel: assigneeType === "MANAGEMENT_LEVEL" ? Number(managementLevel) : null,
      approvalLevel: Number(approvalLevel) || 2,
      slaHours: Number(slaHours) || 24,
      isOptional,
      isMandatory: isOptional ? false : isMandatory,
      conditionType,
      minAmount: minAmount !== "" ? Number(minAmount) : 0,
      maxAmount: maxAmount !== "" ? Number(maxAmount) : null,
      projectIdsJson: selectedProjectIds.length > 0 ? JSON.stringify(selectedProjectIds) : null,
      departmentsJson: selectedDepartments.length > 0 ? JSON.stringify(selectedDepartments) : null,
      categoriesJson: parsedCats.length > 0 ? JSON.stringify(parsedCats) : null,
      conditionExpression: rules.length > 0 ? JSON.stringify(rules) : null,
      allowRevision,
      allowDelegation,
    };

    const res =
      mode === "EDIT" && editingStep
        ? await updateWorkflowStepRule(editingStep.id, payload)
        : await addWorkflowStep(workflow.id, payload);

    setSaving(false);
    if (res.success) {
      onSuccess(res.message || "Step saved.");
      onClose();
    } else {
      setError(res.message || "Failed to save approval step.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600" />
              {mode === "EDIT" ? `Edit Approval Step • Stage ${editingStep?.stageOrder}` : presetInsertMode === "PARALLEL_IN_STAGE" ? `Add Parallel Approver to Stage ${presetStageOrder}` : "Add New Approval Stage"}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {workflow.title} ({workflow.code}) • Saving automatically creates Version v{workflow.currentVersion + 1}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
              {error}
            </div>
          )}

          {/* Section 1: Stage Sequence & Sequential/Parallel Execution */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
              1. Step Identity, Sequence & Execution Mode
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Approval Step Name *
                </label>
                <input
                  required
                  value={stepName}
                  onChange={(e) => setStepName(e.target.value)}
                  placeholder="e.g. Budget Controller Sign-Off / Technical Director Clearance"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-medium"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Stage Order (Sequence)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={stageOrder}
                  onChange={(e) => setStageOrder(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Execution Mode
                </label>
                <select
                  value={executionMode}
                  onChange={(e) => setExecutionMode(e.target.value as "SEQUENTIAL" | "PARALLEL")}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="SEQUENTIAL">Sequential (One After Another)</option>
                  <option value="PARALLEL">Parallel (Concurrent in Same Stage)</option>
                </select>
              </div>
              {executionMode === "PARALLEL" && (
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Parallel Quorum Rule
                  </label>
                  <select
                    value={parallelQuorum}
                    onChange={(e) => setParallelQuorum(e.target.value as "ALL" | "ANY")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="ALL">ALL Approvers Required</option>
                    <option value="ANY">ANY One Approver Advances</option>
                  </select>
                </div>
              )}
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Step SLA (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  value={slaHours}
                  onChange={(e) => setSlaHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isOptional}
                  onChange={(e) => {
                    setIsOptional(e.target.checked);
                    if (e.target.checked) setIsMandatory(false);
                  }}
                />
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  Optional Approval (Can be skipped / conditional)
                </span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={allowRevision} onChange={(e) => setAllowRevision(e.target.checked)} />
                <span className="font-medium text-slate-700 dark:text-slate-300">Allow Return for Revision</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={allowDelegation} onChange={(e) => setAllowDelegation(e.target.checked)} />
                <span className="font-medium text-slate-700 dark:text-slate-300">Allow Delegation</span>
              </label>
            </div>
          </div>

          {/* Section 2: Flexible Approver Assignment */}
          <div className="p-4 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/50 space-y-3">
            <div className="font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              2. Approver Assignment Target
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Assignment Mode
                </label>
                <select
                  value={assigneeType}
                  onChange={(e) => setAssigneeType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                >
                  {ASSIGNEE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {assigneeType === "ROLE" && (
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Target RBAC Role
                  </label>
                  <select
                    value={requiredRoleCode}
                    onChange={(e) => {
                      setRequiredRoleCode(e.target.value);
                      const found = roles.find((r) => r.code === e.target.value);
                      if (found) setApprovalLevel(found.approvalLevel);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.code || r.name}>
                        {r.name} ({r.code}) • L{r.approvalLevel}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {assigneeType === "USER" && (
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Specific Named User
                  </label>
                  <select
                    value={assigneeUserId}
                    onChange={(e) => setAssigneeUserId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.firstName} {u.lastName} ({u.username}) {u.jobTitle ? `— ${u.jobTitle}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {assigneeType === "POSITION" && (
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Position / Job Title
                  </label>
                  <input
                    list="workflow-positions-list"
                    required
                    value={assigneePosition}
                    onChange={(e) => setAssigneePosition(e.target.value)}
                    placeholder="e.g. Chief Financial Officer, Senior Quantity Surveyor"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <datalist id="workflow-positions-list">
                    {distinctPositions.map((pos) => (
                      <option key={pos} value={pos} />
                    ))}
                  </datalist>
                </div>
              )}

              {assigneeType === "DEPARTMENT_HEAD" && (
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Responsible Department (leave blank for Originating Dept)
                  </label>
                  <select
                    value={responsibleDepartment}
                    onChange={(e) => setResponsibleDepartment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">Originating Department Lead (Dynamic)</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {assigneeType === "MANAGEMENT_LEVEL" && (
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Minimum Management Authority Tier
                  </label>
                  <select
                    value={managementLevel}
                    onChange={(e) => {
                      const lvl = Number(e.target.value);
                      setManagementLevel(lvl);
                      setApprovalLevel(lvl);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {Object.entries(MANAGEMENT_LEVEL_LABELS).map(([k, lbl]) => (
                      <option key={k} value={Number(k)}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {assigneeType === "PROJECT_MANAGER" && (
                <div className="flex items-center px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 font-medium">
                  Dynamically routes to the Manager assigned to the transaction&apos;s Project.
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Conditional Approval Rules */}
          <div className="p-4 rounded-xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Filter className="w-4 h-4" />
                3. Approval Conditions (Amount, Project, Department, Category &amp; Custom Rules)
              </span>
              <select
                value={conditionType}
                onChange={(e) => setConditionType(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-950 font-semibold text-xs"
              >
                {CONDITION_TYPE_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {conditionType !== "ALWAYS" && (
              <div className="space-y-3 pt-1">
                {(conditionType === "AMOUNT_RANGE" || conditionType === "COMPOSITE") && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        Minimum Transaction Amount (ETB)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        Maximum Amount (ETB, blank = unlimited)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={maxAmount}
                        onChange={(e) => setMaxAmount(e.target.value)}
                        placeholder="Unlimited"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>
                )}

                {(conditionType === "PROJECT" || conditionType === "COMPOSITE") && (
                  <div>
                    <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Restrict to Specific Projects (none selected = All Projects)
                    </label>
                    <div className="max-h-28 overflow-y-auto p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {projects.map((p) => (
                        <label key={p.id} className="flex items-center gap-1.5 text-[11px] cursor-pointer truncate">
                          <input
                            type="checkbox"
                            checked={selectedProjectIds.includes(p.id)}
                            onChange={() => handleToggleProject(p.id)}
                          />
                          <span className="truncate">{p.code} — {p.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {(conditionType === "DEPARTMENT" || conditionType === "COMPOSITE") && (
                  <div>
                    <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Restrict to Departments (none selected = All Departments)
                    </label>
                    <div className="max-h-28 overflow-y-auto p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 grid grid-cols-2 sm:grid-cols-3 gap-1">
                      {departments.map((d) => (
                        <label key={d.id} className="flex items-center gap-1.5 text-[11px] cursor-pointer truncate">
                          <input
                            type="checkbox"
                            checked={selectedDepartments.includes(d.name)}
                            onChange={() => handleToggleDept(d.name)}
                          />
                          <span className="truncate">{d.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {(conditionType === "CATEGORY" || conditionType === "COMPOSITE") && (
                  <div>
                    <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Document Sub-Categories (comma-separated, e.g. EMERGENCY, TRANSFER_EMPLOYEE)
                    </label>
                    <input
                      value={categoryTags}
                      onChange={(e) => setCategoryTags(e.target.value)}
                      placeholder={docMeta ? docMeta.categories.join(", ") : "e.g. CAPEX, URGENT"}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    {docMeta && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {docMeta.categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              const current = categoryTags.split(",").map((s) => s.trim()).filter(Boolean);
                              if (!current.includes(cat)) {
                                setCategoryTags([...current, cat].join(", "));
                              }
                            }}
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] hover:border-blue-400"
                          >
                            + {cat}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {conditionType === "COMPOSITE" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-600 dark:text-slate-400">
                        Structured Attribute Expressions (AND)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setRules((prev) => [
                            ...prev,
                            { field: "amount", operator: "GTE", value: "50000" },
                          ])
                        }
                        className="px-2 py-1 rounded-lg bg-amber-600 text-white text-[10px] font-bold flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add Rule
                      </button>
                    </div>
                    {rules.map((rule, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <select
                          value={rule.field}
                          onChange={(e) => {
                            const next = [...rules];
                            next[idx] = { ...next[idx], field: e.target.value as any };
                            setRules(next);
                          }}
                          className="col-span-4 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="amount">Transaction Amount</option>
                          <option value="days">Leave Duration (Days)</option>
                          <option value="urgency">Urgency / Priority</option>
                          <option value="department">Department</option>
                          <option value="category">Document Category</option>
                        </select>
                        <select
                          value={rule.operator}
                          onChange={(e) => {
                            const next = [...rules];
                            next[idx] = { ...next[idx], operator: e.target.value as any };
                            setRules(next);
                          }}
                          className="col-span-3 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="GTE">&gt;=</option>
                          <option value="GT">&gt;</option>
                          <option value="LTE">&lt;=</option>
                          <option value="LT">&lt;</option>
                          <option value="EQ">Equals</option>
                          <option value="NEQ">Not Equal</option>
                          <option value="IN">In List</option>
                          <option value="CONTAINS">Contains</option>
                        </select>
                        <input
                          value={rule.value}
                          onChange={(e) => {
                            const next = [...rules];
                            next[idx] = { ...next[idx], value: e.target.value };
                            setRules(next);
                          }}
                          className="col-span-4 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() => setRules(rules.filter((_, i) => i !== idx))}
                          className="col-span-1 text-rose-500 hover:text-rose-700 flex justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {mode === "EDIT" ? "Save & Publish New Version" : "Add Step & Publish Version"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 4. WORKFLOW VERSION HISTORY & RESTORE MODAL
// =========================================================================
export function VersionHistoryModal({
  workflow,
  onClose,
  onSuccess,
}: {
  workflow: SerializedWorkflowDefinition | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [restoringId, setRestoringId] = useState<string | null>(null);

  if (!workflow) return null;

  const handleRestore = async (ver: SerializedWorkflowVersion) => {
    setRestoringId(ver.id);
    const res = await restoreWorkflowVersion(ver.id);
    setRestoringId(null);
    if (res.success) {
      onSuccess(res.message || `Restored v${ver.versionNumber}`);
      onClose();
    } else {
      alert(res.message || "Restore failed");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Workflow Version Control • {workflow.title}
              </h3>
              <p className="text-[11px] text-slate-500">
                Active Version: <strong className="text-indigo-600">v{workflow.currentVersion}</strong> • Previously submitted documents remain pinned to their original submitted version.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-3 text-xs flex-1">
          {workflow.versions.map((ver) => {
            const snapSteps: any[] = Array.isArray(ver.snapshotJson?.steps) ? ver.snapshotJson.steps : [];
            const isCurrent = ver.versionNumber === workflow.currentVersion;
            return (
              <div
                key={ver.id}
                className={`p-4 rounded-xl border space-y-2.5 ${
                  isCurrent
                    ? "border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-indigo-950/20"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white font-mono font-bold text-[11px]">
                      v{ver.versionNumber}
                    </span>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px] flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Active Version
                      </span>
                    )}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {ver.changeSummary || "Configuration Snapshot"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(ver.createdAt).toLocaleString("en-GB")} • {ver.createdByName || "Admin"}
                    </span>
                    {!isCurrent && (
                      <button
                        onClick={() => handleRestore(ver)}
                        disabled={restoringId === ver.id}
                        className="px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-50 flex items-center gap-1"
                      >
                        {restoringId === ver.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <RotateCcw className="w-3 h-3" />
                        )}
                        Restore v{ver.versionNumber}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {snapSteps.length === 0 ? (
                    <span className="text-[11px] italic text-slate-400">0 approval steps (direct auto-clear)</span>
                  ) : (
                    snapSteps.map((st, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px]"
                      >
                        <strong>S{st.stageOrder || st.stepNumber}</strong>: {st.stepName} ({formatAssigneeLabel(st)})
                        {st.executionMode === "PARALLEL" ? " [Parallel]" : ""}
                      </span>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 5. NEW DELEGATION PROXY MODAL
// =========================================================================
export function NewDelegationModal({
  isOpen,
  workflows,
  roles,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  workflows: SerializedWorkflowDefinition[];
  roles: RoleOption[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [workflowId, setWorkflowId] = useState("");
  const [delegatorRole, setDelegatorRole] = useState("ROLE_FIN_DIR");
  const [assigneeRole, setAssigneeRole] = useState("ROLE_CON_MGR");
  const [reason, setReason] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0]
  );
  const [maxAmount, setMaxAmount] = useState("");
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await createWorkflowDelegation({
      workflowId: workflowId || null,
      delegatorRole,
      assigneeRole,
      reason,
      startDate,
      endDate,
      maxAmount: maxAmount ? Number(maxAmount) : null,
    });
    setSaving(false);
    if (res.success) {
      onSuccess(res.message || "Delegation created.");
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Delegate Authority Proxy
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">Workflow Scope</label>
            <select
              value={workflowId}
              onChange={(e) => setWorkflowId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="">Enterprise-Wide (All Workflows)</option>
              {workflows.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title} ({w.code})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">From Role (Delegator)</label>
              <select
                value={delegatorRole}
                onChange={(e) => setDelegatorRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.code || r.name}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">To Proxy Role</label>
              <select
                value={assigneeRole}
                onChange={(e) => setAssigneeRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.code || r.name}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">End Date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">Limit (ETB)</label>
              <input type="number" placeholder="Unlimited" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
          </div>
          <div>
            <label className="font-bold text-slate-600 dark:text-slate-400 block mb-1">Reason / Authorization Memo</label>
            <textarea required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold">
              {saving ? "Activating..." : "Activate Delegation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
