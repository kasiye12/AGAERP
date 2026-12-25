"use client";

import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Users,
  Plus,
  Trash2,
  Copy,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Lock,
  Layers,
  Filter,
  Sparkles,
  UserCheck,
  Eye,
  Database,
  SlidersHorizontal,
  GitMerge,
  Key,
  AlertTriangle,
  Search,
  ArrowRight,
  Download,
} from "lucide-react";
import { AdminGovernanceNav } from "@/components/common/AdminGovernanceNav";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  ERP_DOCTYPES,
  ERP_MODULES,
  ERPNEXT_PERMISSION_FLAGS,
  ALLOW_SCOPE_DOCTYPES,
  ErpNextPermFlagKey,
  mergeDocTypesWithCustom,
} from "@/lib/erpnextPermissions";
import { SOD_RULES, ENTERPRISE_MODULES } from "@/lib/rbac-defaults";
import {
  seedErpNextDefaults,
  toggleDocTypePermissionFlag,
  setRowPermissionsBulk,
  addDocTypePermissionRule,
  syncDocumentToMatrixForAllRoles,
  deleteDocTypePermissionRule,
  copyDocTypeRulesBetweenRoles,
  addUserDataScope,
  deleteUserDataScope,
  upsertRoleProfile,
  deleteRoleProfile,
  applyRoleProfileToUser,
} from "./erpnext-actions";
import { toggleRolePermission } from "./actions";
import {
  CreateRoleModal,
  EditRoleModal,
  CloneRoleModal,
  AssignUserRoleModal,
  EditApprovalPrivilegesModal,
  CreatePermissionModal,
  EditPermissionModal,
  DeletePermissionModal,
} from "./RoleModals";
import RBACClientView from "./RBACClientView";

export interface SerializedDocTypeRule {
  id: string;
  roleId: string;
  roleName: string;
  roleCode: string | null;
  roleCategory: string;
  docType: string;
  module: string;
  permLevel: number;
  canSelect: boolean;
  canRead: boolean;
  canWrite: boolean;
  canCreate: boolean;
  canDelete: boolean;
  canSubmit: boolean;
  canCancel: boolean;
  canAmend: boolean;
  canReport: boolean;
  canExport: boolean;
  canImport: boolean;
  canPrint: boolean;
  canEmail: boolean;
  canShare: boolean;
  canApprove: boolean;
  ifOwner: boolean;
}

export interface SerializedUserDataScope {
  id: string;
  userId: string;
  userName: string;
  userUsername: string;
  allowDocType: string;
  forValue: string;
  forLabel: string;
  applicableFor: string | null;
  isDefault: boolean;
  createdBy: string | null;
  createdAt: string;
}

export interface SerializedRoleProfile {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string;
  roleIds: string[];
  primaryRoleId: string | null;
  isSystem: boolean;
}

export interface StudioProps {
  initialRoles: any[];
  initialPermissions: any[];
  initialUsers: any[];
  initialAuditLogs: any[];
  initialWorkflows: any[];
  initialDelegations: any[];
  initialDocTypeRules: SerializedDocTypeRule[];
  initialDataScopes: SerializedUserDataScope[];
  initialRoleProfiles: SerializedRoleProfile[];
  projects: { id: string; code: string; name: string }[];
  departments: { id: string; code: string; name: string }[];
  locations: { id: string; code: string; name: string }[];
  stores: { id: string; code: string; name: string }[];
}

const FLAG_GROUPS = ["Core", "Lifecycle", "Output", "Scope"] as const;

export default function RolePermissionsStudio(props: StudioProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<
    "matrix" | "customPerms" | "scopes" | "profiles" | "roles" | "simulator" | "sod" | "legacy"
  >("matrix");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  // Matrix state
  const [rules, setRules] = useState<SerializedDocTypeRule[]>(props.initialDocTypeRules);
  const [filterRoleId, setFilterRoleId] = useState<string>("ALL");
  const [filterModule, setFilterModule] = useState<string>("ALL");
  const [filterDocType, setFilterDocType] = useState<string>("ALL");
  const [filterLevel, setFilterLevel] = useState<string>("ALL");
  const [searchText, setSearchText] = useState("");

  // Add Rule form state
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRuleRoleId, setNewRuleRoleId] = useState(props.initialRoles[0]?.id || "");
  const [newRuleDocType, setNewRuleDocType] = useState(ERP_DOCTYPES[0].docType);
  const [newRuleLevel, setNewRuleLevel] = useState<number>(0);
  const [newRuleIsCustom, setNewRuleIsCustom] = useState(false);
  const [newCustomDocType, setNewCustomDocType] = useState("");
  const [newCustomModule, setNewCustomModule] = useState("CUSTOM");
  const [newRulePreset, setNewRulePreset] = useState<"READ_ONLY" | "CREATOR" | "FULL">("READ_ONLY");

  // Custom Permission Keys tab & modal state
  const [customPermSearch, setCustomPermSearch] = useState("");
  const [customPermModuleFilter, setCustomPermModuleFilter] = useState("ALL");
  const [createPermOpen, setCreatePermOpen] = useState(false);
  const [editPermTarget, setEditPermTarget] = useState<any | null>(null);
  const [deletePermTarget, setDeletePermTarget] = useState<any | null>(null);

  // Copy Rules state
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copySourceId, setCopySourceId] = useState(props.initialRoles[0]?.id || "");
  const [copyTargetId, setCopyTargetId] = useState(props.initialRoles[1]?.id || "");

  // Bulk Assign DocType to Multiple Roles state
  const [showBulkDocModal, setShowBulkDocModal] = useState(false);
  const [bulkDocIsCustom, setBulkDocIsCustom] = useState(false);
  const [bulkDocType, setBulkDocType] = useState(ERP_DOCTYPES[0].docType);
  const [bulkCustomDocType, setBulkCustomDocType] = useState("");
  const [bulkCustomModule, setBulkCustomModule] = useState("CUSTOM");
  const [bulkPermLevel, setBulkPermLevel] = useState<number>(0);
  const [bulkPreset, setBulkPreset] = useState<"READ_ONLY" | "CREATOR" | "FULL">("READ_ONLY");
  const [bulkRoleIds, setBulkRoleIds] = useState<string[]>([]);

  // User Data Scope form state
  const [scopeUserId, setScopeUserId] = useState(props.initialUsers[0]?.id || "");
  const [scopeAllowType, setScopeAllowType] = useState<string>("Project");
  const [scopeValue, setScopeValue] = useState("");
  const [scopeLabel, setScopeLabel] = useState("");
  const [scopeApplicableFor, setScopeApplicableFor] = useState("");
  const [scopeDefault, setScopeDefault] = useState(true);

  // Role Profile form state
  const [profileName, setProfileName] = useState("");
  const [profileCategory, setProfileCategory] = useState("OPERATIONAL");
  const [profileDesc, setProfileDesc] = useState("");
  const [profileRoleIds, setProfileRoleIds] = useState<string[]>([]);
  const [applyTargetUserByProfile, setApplyTargetUserByProfile] = useState<Record<string, string>>({});

  // Simulator state
  const [simUserId, setSimUserId] = useState(props.initialUsers[0]?.id || "");
  const [simDocType, setSimDocType] = useState("PurchaseOrder");
  const [simLevel, setSimLevel] = useState<number>(0);
  const [simAmount, setSimAmount] = useState<string>("250000");
  const [simIsOwner, setSimIsOwner] = useState(false);

  // Legacy role modals
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [editRole, setEditRole] = useState<any | null>(null);
  const [cloneRoleTarget, setCloneRoleTarget] = useState<any | null>(null);
  const [assignRoleUser, setAssignRoleUser] = useState<any | null>(null);
  const [editPrivilegesRole, setEditPrivilegesRole] = useState<any | null>(null);

  // Synchronize rules when props refresh
  React.useEffect(() => {
    setRules(props.initialDocTypeRules);
  }, [props.initialDocTypeRules]);

  const roleOptions = useMemo(
    () =>
      props.initialRoles.map((r) => ({
        value: r.id,
        label: r.name,
        subLabel: `${r.code || "CUSTOM"} • L${r.approvalLevel || 1}`,
      })),
    [props.initialRoles]
  );

  const userOptions = useMemo(
    () =>
      props.initialUsers.map((u) => ({
        value: u.id,
        label: `${u.firstName} ${u.lastName} (@${u.username})`,
        subLabel: u.role?.name || "No Role",
      })),
    [props.initialUsers]
  );

  const allDocTypes = useMemo(() => mergeDocTypesWithCustom(rules), [rules]);
  const customDocTypeCount = useMemo(
    () => allDocTypes.filter((d) => d.isCustom).length,
    [allDocTypes]
  );

  const docTypeOptions = useMemo(
    () =>
      allDocTypes.map((d) => ({
        value: d.docType,
        label: d.isCustom ? `${d.label} [CUSTOM]` : `${d.label}`,
        subLabel: `${d.module} • ${d.amharic}`,
      })),
    [allDocTypes]
  );

  const filteredRules = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return rules.filter((r) => {
      if (filterRoleId !== "ALL" && r.roleId !== filterRoleId) return false;
      if (filterModule !== "ALL" && r.module !== filterModule) return false;
      if (filterDocType !== "ALL" && r.docType !== filterDocType) return false;
      if (filterLevel !== "ALL" && String(r.permLevel) !== filterLevel) return false;
      if (q) {
        const docMeta = allDocTypes.find((d) => d.docType === r.docType);
        const hay = `${r.roleName} ${r.roleCode || ""} ${r.docType} ${docMeta?.label || ""} ${r.module}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rules, allDocTypes, filterRoleId, filterModule, filterDocType, filterLevel, searchText]);

  const filteredPermissions = useMemo(() => {
    const q = customPermSearch.trim().toLowerCase();
    return props.initialPermissions.filter((p) => {
      if (customPermModuleFilter !== "ALL" && p.module !== customPermModuleFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.code || ""} ${p.module} ${p.action} ${p.description || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [props.initialPermissions, customPermSearch, customPermModuleFilter]);

  const scopeValueOptions = useMemo(() => {
    if (scopeAllowType === "Project") return props.projects.map((p) => ({ value: p.id, label: `${p.code} — ${p.name}` }));
    if (scopeAllowType === "Department") return props.departments.map((d) => ({ value: d.name, label: `${d.name} (${d.code})` }));
    if (scopeAllowType === "WorkLocation") return props.locations.map((l) => ({ value: l.name, label: `${l.name} (${l.code})` }));
    if (scopeAllowType === "Store") return props.stores.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` }));
    return [];
  }, [scopeAllowType, props.projects, props.departments, props.locations, props.stores]);

  // SoD live violations across roles
  const sodAnalysis = useMemo(() => {
    return SOD_RULES.map((rule) => {
      const violatedRoles = props.initialRoles.filter((role) => {
        const pNames = new Set((role.permissions || []).map((p: any) => p.name));
        return pNames.has(rule.permA) && pNames.has(rule.permB);
      });
      return { rule, violatedRoles };
    });
  }, [props.initialRoles]);

  // Live Effective Permission Simulator computation
  const simResult = useMemo(() => {
    const user = props.initialUsers.find((u) => u.id === simUserId);
    const role = props.initialRoles.find((r) => r.id === user?.role?.id);
    const docMeta = allDocTypes.find((d) => d.docType === simDocType);
    const matchedRule = rules.find(
      (r) => r.roleId === role?.id && r.docType === simDocType && r.permLevel === simLevel
    );
    const isSysAdmin = role?.code === "ROLE_SYS_ADMIN" || role?.category === "SYSTEM";
    const amt = Number(simAmount || 0);
    const limit = role?.financialLimit;
    const withinDoa = isSysAdmin || limit === null || limit === undefined || amt <= limit;

    const scopes = props.initialDataScopes.filter(
      (s) => s.userId === simUserId && (!s.applicableFor || s.applicableFor === simDocType)
    );

    const flags: Record<ErpNextPermFlagKey, { allowed: boolean; note: string }> = {} as any;
    for (const f of ERPNEXT_PERMISSION_FLAGS) {
      if (isSysAdmin) {
        flags[f.key] = { allowed: f.key !== "ifOwner", note: "System Admin Override" };
      } else if (!matchedRule) {
        flags[f.key] = { allowed: false, note: `No rule at PermLevel ${simLevel}` };
      } else if (f.key === "ifOwner") {
        flags[f.key] = { allowed: matchedRule.ifOwner, note: matchedRule.ifOwner ? "Restricted to Creator" : "All Accessible Records" };
      } else if (matchedRule.ifOwner && !simIsOwner && ["canWrite", "canDelete", "canSubmit", "canCancel"].includes(f.key)) {
        flags[f.key] = { allowed: false, note: "Blocked: Rule requires If Owner" };
      } else if (f.key === "canApprove" && !withinDoa) {
        flags[f.key] = { allowed: false, note: `Exceeds DoA ceiling (${Number(limit).toLocaleString()} ETB)` };
      } else {
        flags[f.key] = {
          allowed: Boolean(matchedRule[f.key]),
          note: matchedRule[f.key] ? "Granted by Role Rule" : "Denied by Role Rule",
        };
      }
    }

    return { user, role, docMeta, matchedRule, isSysAdmin, withinDoa, scopes, flags };
  }, [simUserId, simDocType, simLevel, simAmount, simIsOwner, props.initialUsers, props.initialRoles, props.initialDataScopes, rules, allDocTypes]);

  const handleToggleFlag = (rule: SerializedDocTypeRule, flag: ErpNextPermFlagKey) => {
    const nextVal = !rule[flag];
    // Optimistic update
    setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, [flag]: nextVal } : r)));
    startTransition(async () => {
      const res = await toggleDocTypePermissionFlag({ ruleId: rule.id, flag, value: nextVal });
      if (!res.success) {
        setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, [flag]: !nextVal } : r)));
        notify("err", res.message || "Update failed.");
      }
    });
  };

  const handleExportMatrixCsv = () => {
    const headers = ["Role", "Code", "Module", "DocType", "PermLevel", ...ERPNEXT_PERMISSION_FLAGS.map((f) => f.label)];
    const rows = filteredRules.map((r) => [
      `"${r.roleName}"`,
      r.roleCode || "",
      r.module,
      r.docType,
      r.permLevel,
      ...ERPNEXT_PERMISSION_FLAGS.map((f) => (r[f.key] ? "1" : "0")),
    ]);
    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `role-permission-matrix-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = useMemo(() => {
    const violatedSod = sodAnalysis.filter((s) => s.violatedRoles.length > 0).length;
    return {
      roles: props.initialRoles.length,
      rules: rules.length,
      scopes: props.initialDataScopes.length,
      profiles: props.initialRoleProfiles.length,
      violatedSod,
    };
  }, [props.initialRoles.length, rules.length, props.initialDataScopes.length, props.initialRoleProfiles.length, sodAnalysis]);

  return (
    <div className="space-y-5">
      <AdminGovernanceNav />

      {/* Studio Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border border-slate-800 p-5 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" /> ERPNext-Style Role Permission Manager &amp; Enterprise DoA Studio
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              Roles, Permissions, Data Scopes &amp; Profiles
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              DocType × PermLevel (0/1/2) granular matrix • Submit/Cancel/Amend lifecycle • Row-level User Permissions • Live Access Simulator
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await seedErpNextDefaults();
                  if (res.success) {
                    notify("ok", res.message || "Defaults synced.");
                    router.refresh();
                  } else notify("err", res.message || "Sync failed.");
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold border border-white/15"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync Default Matrix
            </button>
            <button
              type="button"
              onClick={handleExportMatrixCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold border border-white/15"
            >
              <Download className="w-3.5 h-3.5" /> Export Matrix CSV
            </button>
            <button
              type="button"
              onClick={() => setCreatePermOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 text-xs font-bold shadow"
            >
              <Key className="w-3.5 h-3.5" /> + Custom Permission
            </button>
            <button
              type="button"
              onClick={() => setCreateRoleOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold shadow"
            >
              <Plus className="w-4 h-4" /> New Role
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">Documents Catalog</div>
            <div className="text-xl font-bold text-white mt-0.5">
              {ERP_DOCTYPES.length}
              {customDocTypeCount > 0 && (
                <span className="text-xs font-mono text-sky-300 ml-1">+{customDocTypeCount}</span>
              )}
            </div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">DocType Perm Rules</div>
            <div className="text-xl font-bold text-emerald-300 mt-0.5">{stats.rules}</div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">Permission Keys</div>
            <div className="text-xl font-bold text-sky-300 mt-0.5">{props.initialPermissions.length}</div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">Role Profiles</div>
            <div className="text-xl font-bold text-purple-300 mt-0.5">{stats.profiles}</div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">SoD Conflicts</div>
            <div className={`text-xl font-bold mt-0.5 ${stats.violatedSod > 0 ? "text-amber-300" : "text-emerald-300"}`}>
              {stats.violatedSod}
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300"
              : "bg-red-50 border-red-300 text-red-800 dark:bg-red-950/50 dark:border-red-800 dark:text-red-300"
          }`}
        >
          {feedback.type === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { key: "matrix" as const, label: "Role Permission Manager", icon: SlidersHorizontal, badge: `${filteredRules.length}` },
          { key: "customPerms" as const, label: "Custom Permissions", icon: Key, badge: `${props.initialPermissions.length}` },
          { key: "scopes" as const, label: "User Permissions (Data Scopes)", icon: Database, badge: `${props.initialDataScopes.length}` },
          { key: "profiles" as const, label: "Role Profiles (Bundles)", icon: Layers, badge: `${props.initialRoleProfiles.length}` },
          { key: "roles" as const, label: "Roles & DoA Hierarchy", icon: Shield, badge: `${props.initialRoles.length}` },
          { key: "simulator" as const, label: "Effective Permission Simulator", icon: Eye },
          { key: "sod" as const, label: "SoD Conflict Audit", icon: ShieldAlert, badge: stats.violatedSod > 0 ? `${stats.violatedSod}` : "OK" },
          { key: "legacy" as const, label: "Module Action Keys & Audit", icon: Key },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                active
                  ? "bg-emerald-600 text-white shadow-md"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {t.badge && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    active ? "bg-emerald-700 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: ERPNEXT ROLE PERMISSION MANAGER MATRIX                     */}
      {/* ================================================================= */}
      {activeTab === "matrix" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-sm">
          {/* Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-end">
            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Role Filter</label>
              <SearchableSelect
                options={[{ value: "ALL", label: "All Roles" }, ...roleOptions]}
                value={filterRoleId}
                onChange={setFilterRoleId}
                placeholder="Select Role..."
                size="sm"
                allowCustom={false}
                clearable={false}
              />
            </div>
            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Document Type (DocType)</label>
              <SearchableSelect
                options={[{ value: "ALL", label: "All DocTypes" }, ...docTypeOptions]}
                value={filterDocType}
                onChange={setFilterDocType}
                placeholder="Search DocType..."
                size="sm"
                allowCustom={false}
                clearable={false}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Module</label>
              <select
                value={filterModule}
                onChange={(e) => setFilterModule(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="ALL">All Modules</option>
                {Array.from(new Set(allDocTypes.map((d) => d.module))).sort().map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Level</label>
              <select
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="ALL">All</option>
                <option value="0">L0</option>
                <option value="1">L1</option>
                <option value="2">L2</option>
              </select>
            </div>
            <div className="md:col-span-3 flex gap-1.5 justify-end flex-wrap">
              <button
                type="button"
                onClick={() => setShowBulkDocModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 font-bold"
              >
                <Layers className="w-3.5 h-3.5" /> Bulk Assign
              </button>
              <button
                type="button"
                onClick={() => setShowCopyModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 font-bold"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
              <button
                type="button"
                onClick={() => setShowAddRule((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Rule
              </button>
            </div>
          </div>

          {showAddRule && (
            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-200">
                  Add Document Permission Rule (Built-in or Custom DocType)
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-sky-700 dark:text-sky-300">
                  <input
                    type="checkbox"
                    checked={newRuleIsCustom}
                    onChange={(e) => setNewRuleIsCustom(e.target.checked)}
                    className="accent-sky-600"
                  />
                  Create Custom Document Type (not in default list)
                </label>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-56">
                  <label className="block font-bold mb-1">Role</label>
                  <SearchableSelect options={roleOptions} value={newRuleRoleId} onChange={setNewRuleRoleId} size="sm" allowCustom={false} clearable={false} />
                </div>
                {!newRuleIsCustom ? (
                  <div className="w-72">
                    <label className="block font-bold mb-1">ERP Document Type ({allDocTypes.length})</label>
                    <SearchableSelect options={docTypeOptions} value={newRuleDocType} onChange={setNewRuleDocType} size="sm" allowCustom={false} clearable={false} />
                  </div>
                ) : (
                  <>
                    <div className="w-56">
                      <label className="block font-bold mb-1">Custom DocType Key *</label>
                      <input
                        value={newCustomDocType}
                        onChange={(e) => setNewCustomDocType(e.target.value)}
                        placeholder="e.g. SiteSafetyPermit"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </div>
                    <div className="w-40">
                      <label className="block font-bold mb-1">Module</label>
                      <select
                        value={newCustomModule}
                        onChange={(e) => setNewCustomModule(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                      >
                        {ERP_MODULES.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
                <div className="w-36">
                  <label className="block font-bold mb-1">PermLevel</label>
                  <select
                    value={newRuleLevel}
                    onChange={(e) => setNewRuleLevel(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value={0}>Level 0 (Standard)</option>
                    <option value={1}>Level 1 (Sensitive)</option>
                    <option value={2}>Level 2 (Executive)</option>
                  </select>
                </div>
                <div className="w-40">
                  <label className="block font-bold mb-1">Access Preset</label>
                  <select
                    value={newRulePreset}
                    onChange={(e) => setNewRulePreset(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                  >
                    <option value="READ_ONLY">Read Only</option>
                    <option value="CREATOR">Creator (If Owner)</option>
                    <option value="FULL">Full Access</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={isPending || (newRuleIsCustom && !newCustomDocType.trim())}
                  onClick={() =>
                    startTransition(async () => {
                      const targetDoc = newRuleIsCustom ? newCustomDocType.trim() : newRuleDocType;
                      const res = await addDocTypePermissionRule({
                        roleId: newRuleRoleId,
                        docType: targetDoc,
                        permLevel: newRuleLevel,
                        customModule: newRuleIsCustom ? newCustomModule : undefined,
                        isCustom: newRuleIsCustom,
                        preset: newRulePreset,
                      });
                      if (res.success) {
                        notify("ok", res.message || "Permission rule added.");
                        setShowAddRule(false);
                        setNewCustomDocType("");
                        router.refresh();
                      } else notify("err", res.message || "Failed to add rule.");
                    })
                  }
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50"
                >
                  {newRuleIsCustom ? "Create Custom Rule" : "Create Rule"}
                </button>
              </div>
              {newRuleIsCustom && (
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Custom DocTypes are saved directly to the database and automatically granted to System Administrator with full rights. Use alphanumeric / underscore characters (e.g. <code className="font-mono">GatePassRequest</code>).
                </p>
              )}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex flex-wrap gap-3">
              <span><strong>L0</strong> = Standard Fields</span>
              <span><strong>L1</strong> = Sensitive / Salary / Rates</span>
              <span><strong>L2</strong> = Executive / Audit Controls</span>
              <span><strong>OWN</strong> = Only If Creator</span>
            </div>
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Quick search matrix..."
                className="w-full pl-8 pr-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          {/* Interactive Matrix Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl max-h-[600px]">
            <table className="w-full text-[11px] border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                <tr>
                  <th rowSpan={2} className="border-b border-r border-slate-200 dark:border-slate-700 p-2 text-left min-w-44">Role</th>
                  <th rowSpan={2} className="border-b border-r border-slate-200 dark:border-slate-700 p-2 text-left min-w-48">DocType (Module)</th>
                  <th rowSpan={2} className="border-b border-r border-slate-200 dark:border-slate-700 p-2 text-center">Lvl</th>
                  {FLAG_GROUPS.map((g) => {
                    const count = ERPNEXT_PERMISSION_FLAGS.filter((f) => f.group === g).length;
                    return (
                      <th
                        key={g}
                        colSpan={count}
                        className="border-b border-r border-slate-200 dark:border-slate-700 px-1 py-1 text-center text-[10px] uppercase tracking-wider font-extrabold"
                      >
                        {g}
                      </th>
                    );
                  })}
                  <th rowSpan={2} className="border-b border-slate-200 dark:border-slate-700 p-2 text-center min-w-28">Quick Actions</th>
                </tr>
                <tr>
                  {ERPNEXT_PERMISSION_FLAGS.map((f) => (
                    <th
                      key={f.key}
                      title={`${f.label}: ${f.desc}`}
                      className="border-b border-r border-slate-200 dark:border-slate-700 px-1.5 py-1 text-center font-mono text-[10px]"
                    >
                      {f.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRules.length === 0 ? (
                  <tr>
                    <td colSpan={20} className="p-10 text-center text-slate-400">
                      No permission rules match your filters. Click <strong>+ Add Rule</strong> or <strong>Sync Default Matrix</strong>.
                    </td>
                  </tr>
                ) : (
                  filteredRules.map((rule) => {
                    const docMeta = allDocTypes.find((d) => d.docType === rule.docType);
                    return (
                      <tr key={rule.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="border-r border-slate-100 dark:border-slate-800 px-2.5 py-2">
                          <div className="font-bold text-slate-900 dark:text-white">{rule.roleName}</div>
                          <div className="text-[10px] font-mono text-slate-400">{rule.roleCode}</div>
                        </td>
                        <td className="border-r border-slate-100 dark:border-slate-800 px-2.5 py-2">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{docMeta?.label || rule.docType}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-[9px] font-mono font-bold text-slate-500">
                              {rule.module}
                            </span>
                            {docMeta?.isCustom && (
                              <span className="px-1.5 py-0.2 rounded bg-sky-100 dark:bg-sky-950/60 text-[9px] font-bold text-sky-700 dark:text-sky-300">
                                CUSTOM
                              </span>
                            )}
                            {docMeta?.isSubmittable && !docMeta?.isCustom && (
                              <span className="px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/60 text-[9px] font-bold text-indigo-600 dark:text-indigo-300">
                                Submittable
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="border-r border-slate-100 dark:border-slate-800 px-2 py-2 text-center">
                          <span
                            className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                              rule.permLevel === 0
                                ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                : rule.permLevel === 1
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                            }`}
                          >
                            L{rule.permLevel}
                          </span>
                        </td>
                        {ERPNEXT_PERMISSION_FLAGS.map((f) => {
                          const checked = Boolean(rule[f.key]);
                          return (
                            <td key={f.key} className="border-r border-slate-100 dark:border-slate-800 px-1 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleFlag(rule, f.key)}
                                title={`${rule.roleName} → ${rule.docType} → ${f.label}`}
                                className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer rounded"
                              />
                            </td>
                          );
                        })}
                        <td className="px-2 py-1.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="Grant All"
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await setRowPermissionsBulk({ ruleId: rule.id, mode: "ALL" });
                                  if (res.success) router.refresh();
                                })
                              }
                              className="px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold"
                            >
                              All
                            </button>
                            <button
                              type="button"
                              title="Read Only"
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await setRowPermissionsBulk({ ruleId: rule.id, mode: "READ_ONLY" });
                                  if (res.success) router.refresh();
                                })
                              }
                              className="px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold"
                            >
                              RO
                            </button>
                            <button
                              type="button"
                              title="Delete Rule"
                              onClick={() => {
                                if (!confirm(`Remove rule for ${rule.roleName} on ${rule.docType}?`)) return;
                                startTransition(async () => {
                                  const res = await deleteDocTypePermissionRule(rule.id);
                                  if (res.success) router.refresh();
                                });
                              }}
                              className="p-1 rounded hover:bg-red-50 text-red-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1B: CUSTOM PERMISSION KEYS (ADMIN MANAGED)                    */}
      {/* ================================================================= */}
      {activeTab === "customPerms" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-sky-600" /> System Admin Custom Permission Keys
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Define customized action permissions (e.g. <code className="font-mono">OVERRIDE_TAX_RATE</code>, <code className="font-mono">PRINT_EXECUTIVE_PAYSLIP</code>) and toggle role assignments inline.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatePermOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold shadow shrink-0"
            >
              <Plus className="w-4 h-4" /> Create Custom Permission
            </button>
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-56">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                value={customPermSearch}
                onChange={(e) => setCustomPermSearch(e.target.value)}
                placeholder="Search permission name, code, module, or description..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <select
              value={customPermModuleFilter}
              onChange={(e) => setCustomPermModuleFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
            >
              <option value="ALL">All Modules</option>
              {Array.from(new Set([...ERP_MODULES, ...props.initialPermissions.map((p: any) => p.module)])).sort().map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl max-h-[600px]">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                <tr>
                  <th className="p-2.5 text-left min-w-56">Permission Key &amp; Code</th>
                  <th className="p-2.5 text-left">Module / Action</th>
                  <th className="p-2.5 text-left min-w-80">Assigned Roles (Click to Toggle)</th>
                  <th className="p-2.5 text-right min-w-28">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">
                      No permissions match your search. Click <strong>Create Custom Permission</strong> to add one.
                    </td>
                  </tr>
                ) : (
                  filteredPermissions.map((perm: any) => {
                    const assignedIds = new Set((perm.roles || []).map((r: any) => r.id));
                    return (
                      <tr key={perm.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top">
                        <td className="p-2.5">
                          <div className="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            {perm.name}
                            {perm.isSensitive && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 text-[9px] font-sans font-bold">
                                SENSITIVE
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">{perm.code || "NO-CODE"}</div>
                          {perm.description && (
                            <div className="text-[11px] text-slate-500 mt-0.5">{perm.description}</div>
                          )}
                        </td>
                        <td className="p-2.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold text-[10px] mr-1">
                            {perm.module}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-bold text-[10px]">
                            {perm.action}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <div className="flex flex-wrap gap-1">
                            {props.initialRoles.map((role: any) => {
                              const active = assignedIds.has(role.id);
                              const isProtectedAdmin = role.isProtected && role.code === "ROLE_SYS_ADMIN";
                              return (
                                <button
                                  key={role.id}
                                  type="button"
                                  disabled={isPending || isProtectedAdmin}
                                  onClick={() =>
                                    startTransition(async () => {
                                      const res = await toggleRolePermission(role.id, perm.id);
                                      if (res.success) {
                                        notify("ok", `${!active ? "Granted" : "Revoked"} ${perm.name} on ${role.name}.`);
                                        router.refresh();
                                      } else {
                                        notify("err", res.message || "Update blocked.");
                                      }
                                    })
                                  }
                                  title={
                                    isProtectedAdmin
                                      ? "System Administrator root privileges are protected"
                                      : `${active ? "Revoke from" : "Grant to"} ${role.name} (${role.code})`
                                  }
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                                    active
                                      ? "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700"
                                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 hover:border-slate-400"
                                  } ${isProtectedAdmin ? "opacity-80 cursor-not-allowed" : ""}`}
                                >
                                  {role.code?.replace("ROLE_", "") || role.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="p-2.5 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => setEditPermTarget(perm)}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 font-semibold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletePermTarget(perm)}
                            className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-300 font-semibold"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: USER PERMISSIONS / ROW-LEVEL DATA SCOPES                   */}
      {/* ================================================================= */}
      {activeTab === "scopes" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-sky-600" /> Add User Data Restriction (ERPNext Style)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Restrict a user to see only records linked to a specific Project, Department, Work Location, or Store.
              </p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">User *</label>
                <SearchableSelect options={userOptions} value={scopeUserId} onChange={setScopeUserId} size="sm" allowCustom={false} clearable={false} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Allow DocType *</label>
                <select
                  value={scopeAllowType}
                  onChange={(e) => {
                    setScopeAllowType(e.target.value);
                    setScopeValue("");
                    setScopeLabel("");
                  }}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  {ALLOW_SCOPE_DOCTYPES.map((a) => (
                    <option key={a.value} value={a.value}>{a.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">For Value *</label>
                {scopeValueOptions.length > 0 ? (
                  <SearchableSelect
                    options={scopeValueOptions}
                    value={scopeValue}
                    onChange={(v, opt) => {
                      setScopeValue(v);
                      setScopeLabel(opt?.label || v);
                    }}
                    placeholder={`Select ${scopeAllowType}...`}
                    size="sm"
                  />
                ) : (
                  <input
                    value={scopeValue}
                    onChange={(e) => {
                      setScopeValue(e.target.value);
                      setScopeLabel(e.target.value);
                    }}
                    placeholder={`Enter ${scopeAllowType} value...`}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                )}
              </div>
              <div>
                <label className="block font-semibold mb-1">Applicable For DocType (Blank = All)</label>
                <SearchableSelect
                  options={[{ value: "", label: "All DocTypes (Global Restriction)" }, ...docTypeOptions]}
                  value={scopeApplicableFor}
                  onChange={setScopeApplicableFor}
                  size="sm"
                  allowCustom={false}
                />
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={scopeDefault} onChange={(e) => setScopeDefault(e.target.checked)} />
                <span className="font-semibold">Set as Default Value on New Forms</span>
              </label>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await addUserDataScope({
                      userId: scopeUserId,
                      allowDocType: scopeAllowType,
                      forValue: scopeValue,
                      forLabel: scopeLabel || scopeValue,
                      applicableFor: scopeApplicableFor || null,
                      isDefault: scopeDefault,
                    });
                    if (res.success) {
                      notify("ok", "User data restriction saved.");
                      setScopeValue("");
                      setScopeLabel("");
                      router.refresh();
                    } else notify("err", res.message || "Failed to save.");
                  })
                }
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold shadow"
              >
                + Save Data Scope Restriction
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Active User Data Scopes ({props.initialDataScopes.length})
            </h3>
            <div className="overflow-x-auto max-h-[520px] border border-slate-200 dark:border-slate-700 rounded-xl">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  <tr>
                    <th className="p-2.5 text-left">User</th>
                    <th className="p-2.5 text-left">Allow</th>
                    <th className="p-2.5 text-left">For Value</th>
                    <th className="p-2.5 text-left">Applicable For</th>
                    <th className="p-2.5 text-center">Default</th>
                    <th className="p-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {props.initialDataScopes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        No row-level User Permissions configured yet. All users follow their Role &amp; Project Assignments.
                      </td>
                    </tr>
                  ) : (
                    props.initialDataScopes.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-2.5">
                          <div className="font-bold text-slate-900 dark:text-white">{s.userName}</div>
                          <div className="text-[10px] font-mono text-slate-400">@{s.userUsername}</div>
                        </td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-bold text-[10px]">
                            {s.allowDocType}
                          </span>
                        </td>
                        <td className="p-2.5 font-semibold text-slate-800 dark:text-slate-200">{s.forLabel}</td>
                        <td className="p-2.5 text-slate-500">{s.applicableFor || "All DocTypes"}</td>
                        <td className="p-2.5 text-center">{s.isDefault ? "✓" : "—"}</td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              startTransition(async () => {
                                await deleteUserDataScope(s.id);
                                router.refresh();
                              })
                            }
                            className="p-1 text-red-500 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: ROLE PROFILES (BUNDLES)                                    */}
      {/* ================================================================= */}
      {activeTab === "profiles" && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {props.initialRoleProfiles.map((prof) => {
              const includedRoles = prof.roleIds
                .map((id) => props.initialRoles.find((r) => r.id === id))
                .filter(Boolean);
              return (
                <div
                  key={prof.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between space-y-3 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 text-[10px] font-bold uppercase">
                          {prof.category}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">{prof.name}</h4>
                        <div className="text-[10px] font-mono text-slate-400">{prof.code}</div>
                      </div>
                      {!prof.isSystem && (
                        <button
                          type="button"
                          onClick={() =>
                            startTransition(async () => {
                              await deleteRoleProfile(prof.id);
                              router.refresh();
                            })
                          }
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">{prof.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {includedRoles.map((r: any) => (
                        <span
                          key={r.id}
                          className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[10px]"
                        >
                          {r.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <label className="block text-[10px] font-bold uppercase text-slate-400">Apply Bundle to User</label>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <SearchableSelect
                          options={userOptions}
                          value={applyTargetUserByProfile[prof.id] || ""}
                          onChange={(v) => setApplyTargetUserByProfile((p) => ({ ...p, [prof.id]: v }))}
                          placeholder="Pick user..."
                          size="sm"
                          allowCustom={false}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={!applyTargetUserByProfile[prof.id] || isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await applyRoleProfileToUser({
                              profileId: prof.id,
                              userId: applyTargetUserByProfile[prof.id],
                            });
                            if (res.success) {
                              notify("ok", res.message || "Profile applied.");
                              router.refresh();
                            } else notify("err", res.message || "Failed.");
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold disabled:opacity-40"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Create New Profile Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-purple-300 dark:border-purple-800 p-5 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-purple-600" /> Create Custom Role Profile
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Profile Name (e.g. Regional Branch Lead)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <select
                value={profileCategory}
                onChange={(e) => setProfileCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="EXECUTIVE">EXECUTIVE</option>
                <option value="MANAGEMENT">MANAGEMENT</option>
                <option value="OPERATIONAL">OPERATIONAL</option>
                <option value="COMPLIANCE">COMPLIANCE</option>
              </select>
              <input
                value={profileDesc}
                onChange={(e) => setProfileDesc(e.target.value)}
                placeholder="Short description..."
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {props.initialRoles.map((r) => {
                const selected = profileRoleIds.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      setProfileRoleIds((prev) =>
                        selected ? prev.filter((id) => id !== r.id) : [...prev, r.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                      selected
                        ? "bg-purple-600 border-purple-600 text-white"
                        : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await upsertRoleProfile({
                      name: profileName,
                      category: profileCategory,
                      description: profileDesc,
                      roleIds: profileRoleIds,
                    });
                    if (res.success) {
                      notify("ok", "Role Profile created.");
                      setProfileName("");
                      setProfileDesc("");
                      setProfileRoleIds([]);
                      router.refresh();
                    } else notify("err", res.message || "Failed to create profile.");
                  })
                }
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold"
              >
                Save Role Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: ROLES & 5-TIER DOA HIERARCHY                               */}
      {/* ================================================================= */}
      {activeTab === "roles" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                <tr>
                  <th className="p-3 text-left">Role &amp; Code</th>
                  <th className="p-3 text-center">Tier</th>
                  <th className="p-3 text-right">DoA Ceiling (ETB)</th>
                  <th className="p-3 text-center">Workflow Rights</th>
                  <th className="p-3 text-center">Users</th>
                  <th className="p-3 text-center">DocType Rules</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {props.initialRoles.map((r) => {
                  const ruleCount = rules.filter((ru) => ru.roleId === r.id).length;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {r.name}
                          {r.isProtected && <Lock className="w-3 h-3 text-amber-500" />}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">{r.code} • {r.category}</div>
                      </td>
                      <td className="p-3 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-bold">
                          L{r.approvalLevel || 1}
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                        {r.financialLimit ? `${Number(r.financialLimit).toLocaleString()} ETB` : "Unlimited"}
                      </td>
                      <td className="p-3 text-center">
                        <div className="inline-flex gap-1 text-[10px] font-bold">
                          {r.canApprove && <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">APR</span>}
                          {r.canReject && <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">REJ</span>}
                          {r.canRequestRevision && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">REV</span>}
                          {r.canDelegate && <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">DEL</span>}
                          {r.canEscalate && <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">ESC</span>}
                        </div>
                      </td>
                      <td className="p-3 text-center font-bold">{r._count?.users ?? 0}</td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setFilterRoleId(r.id);
                            setActiveTab("matrix");
                          }}
                          className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold"
                        >
                          {ruleCount} rules →
                        </button>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => setEditPrivilegesRole(r)}
                          className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold"
                        >
                          DoA
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditRole(r)}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setCloneRoleTarget(r)}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 font-semibold"
                        >
                          Clone
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: EFFECTIVE PERMISSION SIMULATOR                             */}
      {/* ================================================================= */}
      {activeTab === "simulator" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-sm text-xs">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Eye className="w-5 h-5 text-emerald-600" /> Effective Permission Simulator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Preview exactly what any user can execute on a DocType, including PermLevel sensitivity, If-Owner rules, DoA ceiling, and User Data Scopes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="md:col-span-2">
              <label className="block font-bold mb-1">Simulate User</label>
              <SearchableSelect options={userOptions} value={simUserId} onChange={setSimUserId} size="sm" allowCustom={false} clearable={false} />
            </div>
            <div>
              <label className="block font-bold mb-1">DocType</label>
              <SearchableSelect options={docTypeOptions} value={simDocType} onChange={setSimDocType} size="sm" allowCustom={false} clearable={false} />
            </div>
            <div>
              <label className="block font-bold mb-1">PermLevel &amp; Ownership</label>
              <div className="flex gap-2">
                <select
                  value={simLevel}
                  onChange={(e) => setSimLevel(Number(e.target.value))}
                  className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  <option value={0}>L0</option>
                  <option value={1}>L1</option>
                  <option value={2}>L2</option>
                </select>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={simIsOwner} onChange={(e) => setSimIsOwner(e.target.checked)} />
                  <span className="font-semibold">Owner?</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1">Document Amount (ETB)</label>
              <input
                type="number"
                value={simAmount}
                onChange={(e) => setSimAmount(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-right"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="font-bold uppercase text-[10px] text-slate-400">Resolved Identity &amp; DoA</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {simResult.user?.firstName} {simResult.user?.lastName}
              </div>
              <div className="text-slate-500">
                Role: <strong>{simResult.role?.name || "None"}</strong> ({simResult.role?.code})
              </div>
              <div>
                DoA Ceiling:{" "}
                <strong className={simResult.withinDoa ? "text-emerald-600" : "text-rose-600"}>
                  {simResult.role?.financialLimit ? `${Number(simResult.role.financialLimit).toLocaleString()} ETB` : "Unlimited"}
                  {simResult.withinDoa ? " ✓ Within Limit" : " ✗ EXCEEDS LIMIT"}
                </strong>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                <div className="font-bold uppercase text-[10px] text-slate-400 mb-1">Matching User Data Scopes</div>
                {simResult.scopes.length === 0 ? (
                  <div className="text-slate-400 italic">No explicit restriction rules for {simDocType}.</div>
                ) : (
                  simResult.scopes.map((s) => (
                    <div key={s.id} className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                      • Only {s.allowDocType} = <strong>{s.forLabel}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ERPNEXT_PERMISSION_FLAGS.map((f) => {
                const outcome = simResult.flags[f.key];
                return (
                  <div
                    key={f.key}
                    className={`p-3 rounded-xl border ${
                      outcome.allowed
                        ? "bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800"
                        : "bg-slate-50 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700 opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">{f.label}</span>
                      <span className={`text-[10px] font-black ${outcome.allowed ? "text-emerald-700" : "text-rose-600"}`}>
                        {outcome.allowed ? "ALLOW" : "DENY"}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">{outcome.note}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 6: SOD CONFLICT AUDIT                                         */}
      {/* ================================================================= */}
      {activeTab === "sod" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {sodAnalysis.map(({ rule, violatedRoles }) => (
            <div
              key={rule.id}
              className={`rounded-2xl border p-4 space-y-2 shadow-sm ${
                violatedRoles.length > 0
                  ? "bg-amber-50/60 border-amber-300 dark:bg-amber-950/20 dark:border-amber-800"
                  : "bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  {violatedRoles.length > 0 ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  )}
                  {rule.title}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">
                  {rule.riskLevel}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-400">{rule.description}</p>
              <div className="font-mono text-[10px] text-slate-500">
                Conflict Pair: <strong>{rule.permA}</strong> ↔ <strong>{rule.permB}</strong>
              </div>
              {violatedRoles.length > 0 ? (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {violatedRoles.map((r: any) => (
                    <span key={r.id} className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                      Violation: {r.name}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-emerald-700 font-bold text-[11px]">✓ No role violations detected</div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 7: LEGACY MODULE ACTION KEYS & AUDIT TRAIL                    */}
      {/* ================================================================= */}
      {activeTab === "legacy" && (
        <RBACClientView
          initialRoles={props.initialRoles}
          initialPermissions={props.initialPermissions}
          initialUsers={props.initialUsers}
          initialAuditLogs={props.initialAuditLogs}
          initialWorkflows={props.initialWorkflows}
          initialDelegations={props.initialDelegations}
        />
      )}

      {/* Bulk Assign DocType to Multiple Roles Modal */}
      {showBulkDocModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 w-full max-w-lg space-y-4 text-xs shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Bulk Assign Document to Multiple Roles
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Push any built-in or custom DocType permission rule across multiple roles in one click (existing rules are preserved).
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                <input
                  type="checkbox"
                  checked={bulkDocIsCustom}
                  onChange={(e) => setBulkDocIsCustom(e.target.checked)}
                  className="accent-sky-600"
                />
                Custom Doc
              </label>
            </div>

            {!bulkDocIsCustom ? (
              <div>
                <label className="block font-bold mb-1">ERP Document Type ({allDocTypes.length})</label>
                <SearchableSelect
                  options={docTypeOptions}
                  value={bulkDocType}
                  onChange={setBulkDocType}
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Custom DocType Key *</label>
                  <input
                    value={bulkCustomDocType}
                    onChange={(e) => setBulkCustomDocType(e.target.value)}
                    placeholder="e.g. GatePassRequest"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Module</label>
                  <select
                    value={bulkCustomModule}
                    onChange={(e) => setBulkCustomModule(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                  >
                    {ERP_MODULES.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">PermLevel</label>
                <select
                  value={bulkPermLevel}
                  onChange={(e) => setBulkPermLevel(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value={0}>Level 0 (Standard)</option>
                  <option value={1}>Level 1 (Sensitive)</option>
                  <option value={2}>Level 2 (Executive)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Access Preset</label>
                <select
                  value={bulkPreset}
                  onChange={(e) => setBulkPreset(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  <option value="READ_ONLY">Read Only</option>
                  <option value="CREATOR">Creator (If Owner)</option>
                  <option value="FULL">Full Access</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold">Target Roles ({bulkRoleIds.length} selected)</label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBulkRoleIds(props.initialRoles.map((r) => r.id))}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 font-semibold"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkRoleIds(props.initialRoles.filter((r) => (r.approvalLevel || 1) >= 3).map((r) => r.id))}
                    className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold"
                  >
                    L3+ Managers
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkRoleIds([])}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 font-semibold"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                {props.initialRoles.map((r) => {
                  const selected = bulkRoleIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() =>
                        setBulkRoleIds((prev) =>
                          selected ? prev.filter((id) => id !== r.id) : [...prev, r.id]
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        selected
                          ? "bg-sky-600 border-sky-600 text-white"
                          : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {r.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDocModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending || bulkRoleIds.length === 0 || (bulkDocIsCustom && !bulkCustomDocType.trim())}
                onClick={() =>
                  startTransition(async () => {
                    const res = await syncDocumentToMatrixForAllRoles({
                      docType: bulkDocIsCustom ? bulkCustomDocType.trim() : bulkDocType,
                      customModule: bulkDocIsCustom ? bulkCustomModule : undefined,
                      roleIds: bulkRoleIds,
                      permLevel: bulkPermLevel,
                      preset: bulkPreset,
                    });
                    if (res.success) {
                      notify("ok", res.message || "Rules assigned.");
                      setShowBulkDocModal(false);
                      setBulkCustomDocType("");
                      setBulkRoleIds([]);
                      router.refresh();
                    } else {
                      notify("err", res.message || "Bulk assign failed.");
                    }
                  })
                }
                className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold disabled:opacity-50"
              >
                Assign to {bulkRoleIds.length} Role(s)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Copy Role Rules Modal */}
      {showCopyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 w-full max-w-md space-y-4 text-xs shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Copy DocType Permission Rules</h3>
            <p className="text-slate-500">
              Duplicate every ERPNext permission matrix rule from one role onto another.
            </p>
            <div>
              <label className="block font-bold mb-1">Source Role</label>
              <SearchableSelect options={roleOptions} value={copySourceId} onChange={setCopySourceId} size="sm" allowCustom={false} clearable={false} />
            </div>
            <div>
              <label className="block font-bold mb-1">Target Role</label>
              <SearchableSelect options={roleOptions} value={copyTargetId} onChange={setCopyTargetId} size="sm" allowCustom={false} clearable={false} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCopyModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await copyDocTypeRulesBetweenRoles({
                      sourceRoleId: copySourceId,
                      targetRoleId: copyTargetId,
                    });
                    if (res.success) {
                      notify("ok", res.message || "Rules copied.");
                      setShowCopyModal(false);
                      router.refresh();
                    } else notify("err", res.message || "Copy failed.");
                  })
                }
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
              >
                Copy Rules
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Role Modals */}
      <CreateRoleModal
        isOpen={createRoleOpen}
        onClose={() => setCreateRoleOpen(false)}
        allPermissions={props.initialPermissions}
        onSuccess={() => router.refresh()}
      />
      {editRole && <EditRoleModal role={editRole} isOpen={!!editRole} onClose={() => setEditRole(null)} />}
      {cloneRoleTarget && (
        <CloneRoleModal sourceRole={cloneRoleTarget} isOpen={!!cloneRoleTarget} onClose={() => setCloneRoleTarget(null)} />
      )}
      {assignRoleUser && (
        <AssignUserRoleModal user={assignRoleUser} roles={props.initialRoles} isOpen={!!assignRoleUser} onClose={() => setAssignRoleUser(null)} />
      )}
      {editPrivilegesRole && (
        <EditApprovalPrivilegesModal role={editPrivilegesRole} isOpen={!!editPrivilegesRole} onClose={() => setEditPrivilegesRole(null)} />
      )}
      <CreatePermissionModal
        isOpen={createPermOpen}
        onClose={() => setCreatePermOpen(false)}
        availableModules={[...ERP_MODULES]}
        onSuccess={() => {
          notify("ok", "Custom permission created and granted to System Admin.");
          router.refresh();
        }}
      />
      {editPermTarget && (
        <EditPermissionModal
          permission={editPermTarget}
          isOpen={!!editPermTarget}
          onClose={() => setEditPermTarget(null)}
          availableModules={[...ERP_MODULES]}
          onSuccess={() => {
            notify("ok", "Permission updated.");
            router.refresh();
          }}
        />
      )}
      {deletePermTarget && (
        <DeletePermissionModal
          permission={deletePermTarget}
          isOpen={!!deletePermTarget}
          onClose={() => setDeletePermTarget(null)}
          onSuccess={() => {
            notify("ok", "Permission removed.");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
