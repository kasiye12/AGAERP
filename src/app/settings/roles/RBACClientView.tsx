"use client";

import { useState, useTransition, useMemo } from "react";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldPlus,
  Key,
  Users,
  Copy,
  Trash2,
  Edit,
  Search,
  Filter,
  CheckSquare,
  Square,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Download,
  Printer,
  ChevronDown,
  ChevronRight,
  UserCheck,
  FileText,
  Activity,
  Layers,
  Banknote,
  Eye,
  ArrowRight,
  SlidersHorizontal,
  FolderLock,
  GitMerge,
  Clock,
  ExternalLink,
  FileCheck,
  Calendar,
} from "lucide-react";
import {
  toggleRolePermission,
  batchToggleModulePermissions,
  deleteRole,
  resetEnterpriseDefaultRoles,
  revokeApprovalDelegation,
} from "./actions";
import {
  ENTERPRISE_MODULES,
  SOD_RULES,
  SoDRuleDef,
} from "@/lib/rbac-defaults";
import {
  CreateRoleModal,
  EditRoleModal,
  CloneRoleModal,
  AssignUserRoleModal,
  RoleDetailsDrawer,
  CreatePermissionModal,
  EditPermissionModal,
  PermissionDetailsModal,
  DeletePermissionModal,
  EditApprovalPrivilegesModal,
  EditWorkflowStepModal,
  CreateDelegationModal,
} from "./RoleModals";
import { AdminGovernanceNav } from "@/components/common/AdminGovernanceNav";

interface Permission {
  id: string;
  name: string;
  code: string | null;
  module: string;
  action: string;
  isSensitive: boolean;
  description: string | null;
  roles?: { id: string; name: string; code: string | null; category: string }[];
  _count?: { roles: number };
}

interface Role {
  id: string;
  name: string;
  code: string | null;
  category: string;
  financialLimit: number | null;
  approvalLevel?: number;
  canApprove?: boolean;
  canReject?: boolean;
  canRequestRevision?: boolean;
  canDelegate?: boolean;
  canEscalate?: boolean;
  departmentScope?: string;
  isProtected: boolean;
  description: string | null;
  permissions: { id: string; name: string; module: string; action: string }[];
  users: { id: string; username: string; firstName: string; lastName: string; email: string | null }[];
  _count: { users: number; permissions?: number };
}

interface WorkflowStep {
  id: string;
  workflowId: string;
  stepNumber: number;
  stepName: string;
  requiredRoleCode: string;
  approvalLevel: number;
  slaHours: number;
  minAmount: number;
  maxAmount: number | null;
  allowRevision: boolean;
  allowDelegation: boolean;
  isMandatory: boolean;
  workflow?: { code: string; title: string };
}

interface WorkflowDefinition {
  id: string;
  code: string;
  title: string;
  module: string;
  targetEntity: string;
  description: string | null;
  isActive: boolean;
  steps: WorkflowStep[];
  delegations?: any[];
}

interface Delegation {
  id: string;
  workflowId: string | null;
  delegatorRole: string;
  assigneeRole: string;
  reason: string;
  startDate: Date | string;
  endDate: Date | string;
  maxAmount: number | null;
  status: string;
  createdAt: Date | string;
  workflow?: { id: string; code: string; title: string } | null;
}

interface User {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string | null;
  isActive: boolean;
  role: {
    id: string;
    name: string;
    code: string | null;
    category: string;
    financialLimit: number | null;
  };
}

interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  changes: any;
  timestamp: Date | string;
  user?: {
    username: string;
    firstName: string;
    lastName: string;
  } | null;
}

export default function RBACClientView({
  initialRoles,
  initialPermissions,
  initialUsers,
  initialAuditLogs,
  initialWorkflows = [],
  initialDelegations = [],
}: {
  initialRoles: Role[];
  initialPermissions: Permission[];
  initialUsers: User[];
  initialAuditLogs: AuditLog[];
  initialWorkflows?: WorkflowDefinition[];
  initialDelegations?: Delegation[];
}) {
  const [activeTab, setActiveTab] = useState<
    "roles" | "matrix" | "permissions" | "users" | "sod" | "audit" | "workflows"
  >("roles");

  // Workflow & DoA State
  const [editApprovalRole, setEditApprovalRole] = useState<Role | null>(null);
  const [editStep, setEditStep] = useState<any | null>(null);
  const [createDelegationOpen, setCreateDelegationOpen] = useState(false);
  const [workflowSearch, setWorkflowSearch] = useState("");
  const [roleDoaFilter, setRoleDoaFilter] = useState<string>("ALL");
  const [roleScopeFilter, setRoleScopeFilter] = useState<string>("ALL");

  // Filter States
  const [roleSearch, setRoleSearch] = useState("");
  const [roleCategoryFilter, setRoleCategoryFilter] = useState<string>("ALL");
  const [permSearch, setPermSearch] = useState("");
  const [permModuleFilter, setPermModuleFilter] = useState<string>("ALL");
  const [permActionFilter, setPermActionFilter] = useState<string>("ALL");
  const [permSensitiveOnly, setPermSensitiveOnly] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("ALL");
  const [auditActionFilter, setAuditActionFilter] = useState<string>("ALL");

  // Matrix Active Role for Batch Operations
  const [batchTargetRoleId, setBatchTargetRoleId] = useState<string>(initialRoles[1]?.id || initialRoles[0]?.id || "");

  // Transitions & Live Status Feedback
  const [isPending, startTransition] = useTransition();
  const [activeToggle, setActiveToggle] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  // Modals & Drawer State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editRole, setEditRole] = useState<Role | null>(null);
  const [cloneSourceRole, setCloneSourceRole] = useState<Role | null>(null);
  const [assignUser, setAssignUser] = useState<User | null>(null);
  const [inspectRole, setInspectRole] = useState<Role | null>(null);

  // Permission Modals State
  const [createPermModalOpen, setCreatePermModalOpen] = useState(false);
  const [editPerm, setEditPerm] = useState<Permission | null>(null);
  const [inspectPerm, setInspectPerm] = useState<Permission | null>(null);
  const [deletePerm, setDeletePerm] = useState<Permission | null>(null);

  // Helper flash notification
  const showFeedback = (text: string, isError = false) => {
    setStatusMessage({ text, isError });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // -------------------------------------------------------------
  // Filtered Roles
  // -------------------------------------------------------------
  const filteredRoles = useMemo(() => {
    return initialRoles.filter((r) => {
      const matchesSearch =
        r.name.toLowerCase().includes(roleSearch.toLowerCase()) ||
        (r.code && r.code.toLowerCase().includes(roleSearch.toLowerCase())) ||
        (r.description && r.description.toLowerCase().includes(roleSearch.toLowerCase()));
      const matchesCat =
        roleCategoryFilter === "ALL" ? true : r.category === roleCategoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [initialRoles, roleSearch, roleCategoryFilter]);

  // -------------------------------------------------------------
  // Filtered Permissions for Matrix
  // -------------------------------------------------------------
  const filteredPermissions = useMemo(() => {
    return initialPermissions.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(permSearch.toLowerCase()) ||
        (p.code && p.code.toLowerCase().includes(permSearch.toLowerCase())) ||
        (p.description && p.description.toLowerCase().includes(permSearch.toLowerCase()));
      const matchesMod =
        permModuleFilter === "ALL" ? true : p.module === permModuleFilter;
      const matchesAction =
        permActionFilter === "ALL" ? true : p.action === permActionFilter;
      const matchesSens = permSensitiveOnly ? p.isSensitive : true;
      return matchesSearch && matchesMod && matchesAction && matchesSens;
    });
  }, [initialPermissions, permSearch, permModuleFilter, permActionFilter, permSensitiveOnly]);

  // Group filtered permissions by module
  const permissionsByModule = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const p of filteredPermissions) {
      if (!map.has(p.module)) map.set(p.module, []);
      map.get(p.module)!.push(p);
    }
    return map;
  }, [filteredPermissions]);

  // -------------------------------------------------------------
  // Filtered Users
  // -------------------------------------------------------------
  const filteredUsers = useMemo(() => {
    return initialUsers.filter((u) => {
      const q = userSearch.toLowerCase();
      const matchesSearch =
        u.username.toLowerCase().includes(q) ||
        u.firstName.toLowerCase().includes(q) ||
        u.lastName.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        u.role.name.toLowerCase().includes(q);
      const matchesRole =
        userRoleFilter === "ALL" ? true : u.role.id === userRoleFilter;
      return matchesSearch && matchesRole;
    });
  }, [initialUsers, userSearch, userRoleFilter]);

  // -------------------------------------------------------------
  // SoD Conflict Evaluation Engine
  // -------------------------------------------------------------
  const sodEvaluation = useMemo(() => {
    const violations: {
      rule: SoDRuleDef;
      violatingRoles: { role: Role; isSuperUser: boolean }[];
    }[] = [];

    for (const rule of SOD_RULES) {
      const conflictingRoles: { role: Role; isSuperUser: boolean }[] = [];

      for (const role of initialRoles) {
        const hasA = role.permissions.some((p) => p.name === rule.permA);
        const hasB = role.permissions.some((p) => p.name === rule.permB);

        if (hasA && hasB) {
          const isSuperUser = role.code === "ROLE_SYS_ADMIN" || role.name === "System Administrator";
          conflictingRoles.push({ role, isSuperUser });
        }
      }

      violations.push({
        rule,
        violatingRoles: conflictingRoles,
      });
    }

    // Calculate Operational SoD Health Score
    // Exclude superuser root admin
    const nonAdminViolations = violations.reduce(
      (acc, v) => acc + v.violatingRoles.filter((r) => !r.isSuperUser).length,
      0
    );

    const healthScore = Math.max(0, 100 - nonAdminViolations * 10);

    return {
      violations,
      nonAdminViolations,
      healthScore,
    };
  }, [initialRoles]);

  // -------------------------------------------------------------
  // Filtered Audit Logs
  // -------------------------------------------------------------
  const filteredAuditLogs = useMemo(() => {
    return initialAuditLogs.filter((log) => {
      if (auditActionFilter === "ALL") return true;
      return log.action === auditActionFilter;
    });
  }, [initialAuditLogs, auditActionFilter]);

  // -------------------------------------------------------------
  // Role & Permission Toggles
  // -------------------------------------------------------------
  const handleToggle = (roleId: string, permId: string, roleName: string) => {
    if (roleName === "Admin" || roleName === "System Administrator") {
      showFeedback("Root System Administrator privileges are globally locked.", true);
      return;
    }

    setActiveToggle(`${roleId}-${permId}`);
    startTransition(async () => {
      const res = await toggleRolePermission(roleId, permId);
      setActiveToggle(null);
      if (!res.success) {
        showFeedback(res.message || "Failed to update permission.", true);
      } else {
        showFeedback("Permission updated and audit logged.", false);
      }
    });
  };

  const handleBatchModuleToggle = (roleId: string, moduleKey: string, grant: boolean) => {
    const role = initialRoles.find((r) => r.id === roleId);
    if (!role) return;

    if (role.code === "ROLE_SYS_ADMIN") {
      showFeedback("Cannot alter root System Administrator.", true);
      return;
    }

    const actionText = grant ? "GRANT ALL" : "REVOKE ALL";
    if (!confirm(`Are you sure you want to ${actionText} permissions for module "${moduleKey}" in role "${role.name}"?`)) {
      return;
    }

    startTransition(async () => {
      const res = await batchToggleModulePermissions(roleId, moduleKey, grant);
      if (!res.success) {
        showFeedback(res.message || "Batch operation failed.", true);
      } else {
        showFeedback(res.message || "Batch update succeeded.", false);
      }
    });
  };

  const handleDeleteRole = (role: Role) => {
    if (role.isProtected) {
      showFeedback(`Cannot delete protected enterprise role "${role.name}".`, true);
      return;
    }

    if (role._count.users > 0) {
      showFeedback(`Role has ${role._count.users} active assigned users. Reassign them first.`, true);
      return;
    }

    if (!confirm(`Are you sure you want to delete role "${role.name}" permanently?`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteRole(role.id);
      if (!res.success) {
        showFeedback(res.message || "Failed to delete role.", true);
      } else {
        showFeedback(res.message || `Role "${role.name}" deleted.`, false);
      }
    });
  };

  const handleResetDefaults = () => {
    if (
      !confirm(
        "WARNING: This will synchronize all 15 canonical roles and 60 permissions to standard enterprise defaults. Custom roles will remain intact. Proceed?"
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await resetEnterpriseDefaultRoles();
      if (!res.success) {
        showFeedback(res.message || "Reset failed.", true);
      } else {
        showFeedback(res.message || "Enterprise defaults re-aligned successfully.", false);
      }
    });
  };

  const handleRevokeDelegation = (id: string, rolesStr: string) => {
    if (!confirm(`Are you sure you want to formally revoke this delegation (${rolesStr})?`)) return;
    startTransition(async () => {
      const res = await revokeApprovalDelegation(id);
      if (res.success) {
        showFeedback("Delegation revoked successfully.");
      } else {
        showFeedback(res.message || "Failed to revoke delegation.", true);
      }
    });
  };

  // -------------------------------------------------------------
  // CSV Export
  // -------------------------------------------------------------
  const handleExportCSV = () => {
    try {
      const headers = ["Module", "Permission Code", "Permission Name", "Action", "Sensitive", ...initialRoles.map((r) => `"${r.name} (${r.code || "CUSTOM"})"`)];
      const rows = initialPermissions.map((perm) => {
        const row = [
          `"${perm.module}"`,
          `"${perm.code || ""}"`,
          `"${perm.name}"`,
          `"${perm.action}"`,
          perm.isSensitive ? "YES" : "NO",
        ];
        for (const role of initialRoles) {
          const has = role.permissions.some((p) => p.id === perm.id);
          row.push(has ? "GRANTED" : "NO");
        }
        return row.join(",");
      });

      const csvContent = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `AGA_ERP_RBAC_Matrix_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showFeedback("RBAC Matrix CSV exported successfully.");
    } catch {
      showFeedback("Failed to export CSV.", true);
    }
  };

  // Color helper for category pills
  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case "SYSTEM":
        return "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800";
      case "EXECUTIVE":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800";
      case "MANAGEMENT":
        return "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800";
      case "OPERATIONAL":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
      case "COMPLIANCE":
        return "bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border-gray-200 dark:border-slate-700";
    }
  };

  const getActionBadgeClass = (action: string) => {
    switch (action) {
      case "READ":
        return "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-800";
      case "WRITE":
        return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800";
      case "APPROVE":
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800";
      case "EXPORT":
        return "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 border-teal-200 dark:border-teal-800";
      case "ADMIN":
        return "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border-red-200 dark:border-red-800";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300";
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <AdminGovernanceNav />
      {/* ------------------------------------------------------------- */}
      {/* 1. COMMAND CONSOLE & EXECUTIVE KPI BAR */}
      {/* ------------------------------------------------------------- */}
      <div className="space-y-4">
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/90 text-white border border-slate-800 rounded-2xl shadow-lg p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shadow-xs">
                  <Shield className="w-5 h-5" />
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  Enterprise Access Governance &amp; Security Console
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  RBAC &bull; 5-Tier DoA &bull; Four-Eyes SoD
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Role-Based Access Control (RBAC) &amp; SoD Matrix
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
                Enterprise authorization studio governing operational module permissions, Delegation of Authority financial limits, Segregation of Duties conflict checks, and security audit compliance.
              </p>
            </div>

            {/* Header Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={() => setCreateModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-sm text-xs font-bold transition-all cursor-pointer"
              >
                <ShieldPlus className="w-4 h-4" />
                Define New Role
              </button>
              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                title="Download full authorization matrix as CSV"
              >
                <Download className="w-4 h-4 text-sky-400" />
                Export CSV
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                title="Print security audit report"
              >
                <Printer className="w-4 h-4 text-slate-300" />
                Print
              </button>
              <button
                onClick={handleResetDefaults}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                title="Synchronize and re-align canonical roles to factory specification"
              >
                <RotateCcw className={`w-4 h-4 ${isPending ? "animate-spin" : ""}`} />
                Sync Defaults
              </button>
            </div>
          </div>

          {/* Real-time Status Message Toast */}
          {statusMessage && (
            <div
              className={`mt-4 p-3 rounded-xl text-xs font-medium flex items-center justify-between transition-all ${
                statusMessage.isError
                  ? "bg-red-950/70 text-red-200 border border-red-700"
                  : "bg-emerald-950/70 text-emerald-200 border border-emerald-700"
              }`}
            >
              <div className="flex items-center gap-2">
                {statusMessage.isError ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
              <button onClick={() => setStatusMessage(null)} className="opacity-70 hover:opacity-100">
                ✕
              </button>
            </div>
          )}
        </div>

        {/* Executive KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          {/* KPI 1 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 border-t-4 border-t-blue-600 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Configured Roles</span>
              <Shield className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-gray-900 dark:text-white">
              {initialRoles.length}
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              Across 5 Org Categories
            </div>
          </div>

          {/* KPI 2 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 border-t-4 border-t-emerald-600 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Granular Privileges</span>
              <Key className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-gray-900 dark:text-white">
              {initialPermissions.length}
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              {new Set(initialPermissions.map((p) => p.module)).size} Enterprise Modules
            </div>
          </div>

          {/* KPI 3 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 border-t-4 border-t-cyan-600 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Mapped Users</span>
              <Users className="w-4 h-4 text-cyan-600" />
            </div>
            <div className="text-2xl font-black text-gray-900 dark:text-white">
              {initialUsers.length}
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              {initialUsers.filter((u) => u.isActive).length} Active Accounts
            </div>
          </div>

          {/* KPI 4 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 border-t-4 border-t-purple-600 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">SoD Health Score</span>
              <ShieldCheck className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-1.5">
              <span>{sodEvaluation.healthScore}%</span>
              {sodEvaluation.nonAdminViolations === 0 ? (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                  CLEAN
                </span>
              ) : (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 font-bold">
                  {sodEvaluation.nonAdminViolations} ALERT
                </span>
              )}
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              Four-Eyes Verification
            </div>
          </div>

          {/* KPI 5 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 border-t-4 border-t-rose-500 shadow-xs col-span-2 md:col-span-1">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Audit Trail Feed</span>
              <Activity className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-black text-gray-900 dark:text-white">
              {initialAuditLogs.length}
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              Security Events Logged
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. TABBED WORKSPACE CONTROLS */}
      {/* ------------------------------------------------------------- */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-t-xl px-4 pt-2 gap-1 sm:gap-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab("roles")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "roles"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <Shield className="w-4 h-4" />
          Roles Catalog & Profiles ({initialRoles.length})
        </button>

        <button
          onClick={() => setActiveTab("matrix")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "matrix"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Interactive Permission Matrix
        </button>

        <button
          onClick={() => setActiveTab("permissions")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "permissions"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <Key className="w-4 h-4" />
          Permission Master ({initialPermissions.length})
        </button>

        <button
          onClick={() => setActiveTab("users")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "users"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <Users className="w-4 h-4" />
          User Role Assignment Desk ({initialUsers.length})
        </button>

        <button
          onClick={() => setActiveTab("sod")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "sod"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Segregation of Duties (SoD)
          {sodEvaluation.nonAdminViolations > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("audit")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "audit"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <Activity className="w-4 h-4" />
          Security Audit Trail
        </button>

        <button
          onClick={() => setActiveTab("workflows")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "workflows"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <GitMerge className="w-4 h-4" />
          Approval Workflows &amp; DoA Privileges ({initialWorkflows.length})
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: ROLES CATALOG & PROFILES */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "roles" && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search roles by title, code (e.g. ROLE_PRC_MGR), or description..."
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-[11px] font-semibold text-gray-400 mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3" /> Category:
              </span>
              {["ALL", "EXECUTIVE", "MANAGEMENT", "OPERATIONAL", "COMPLIANCE", "SYSTEM"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setRoleCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    roleCategoryFilter === cat
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Role Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoles.map((role) => {
              const isAdmin = role.code === "ROLE_SYS_ADMIN" || role.name === "System Administrator";
              const canDelete = !role.isProtected && role._count.users === 0;

              return (
                <div
                  key={role.id}
                  className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-blue-400/60 dark:hover:border-blue-500/60 transition-all group"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${getCategoryBadgeClass(role.category)}`}>
                          {role.category}
                        </span>
                        {role.isProtected && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400 border border-red-200 dark:border-red-900 flex items-center gap-0.5">
                            <Lock className="w-2.5 h-2.5" /> Protected
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400">
                        {role.code || "CUSTOM"}
                      </span>
                    </div>

                    {/* Role Title */}
                    <h3 className="text-base font-bold text-gray-900 dark:text-white tracking-tight flex items-center justify-between">
                      <span className="truncate" title={role.name}>
                        {role.name}
                      </span>
                      <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-full shrink-0">
                        {role._count.users} Users
                      </span>
                    </h3>

                    {/* Delegation of Authority (DoA) Limit */}
                    <div className="mt-2 flex items-center gap-1.5 text-xs">
                      <Banknote className="w-3.5 h-3.5 text-amber-600" />
                      <span className="text-gray-500 dark:text-gray-400">Authority Ceiling:</span>
                      <strong className="text-gray-900 dark:text-white font-semibold">
                        {role.financialLimit !== null
                          ? `${role.financialLimit.toLocaleString()} ETB`
                          : "Unlimited / Board Level"}
                      </strong>
                    </div>

                    {/* Description */}
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 line-clamp-2 min-h-[32px]">
                      {role.description || "Enterprise authorization role."}
                    </p>

                    {/* Assigned Personnel */}
                    {role.users.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-slate-800/80">
                        <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">
                          Assigned Staff ({role.users.length}):
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {role.users.slice(0, 3).map((u) => (
                            <span
                              key={u.id}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300"
                            >
                              @{u.username}
                            </span>
                          ))}
                          {role.users.length > 3 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] text-gray-400">
                              +{role.users.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Bottom Controls */}
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 text-[11px]">
                      <Key className="w-3.5 h-3.5" />
                      {role.permissions.length} Privileges
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setInspectRole(role)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                        title="Inspect full role specification"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setCloneSourceRole(role)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                        title="Clone role profile"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditRole(role)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                        title="Edit role metadata"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => handleDeleteRole(role)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                          title="Delete unused role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: INTERACTIVE PERMISSION MATRIX */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "matrix" && (
        <div className="space-y-4">
          {/* Matrix Header Filters & Batch Controls */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Filter permissions by keyword (e.g. JOURNAL, WHT, DISPATCH)..."
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Batch Role Selector */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Batch Target Role:
                </span>
                <select
                  value={batchTargetRoleId}
                  onChange={(e) => setBatchTargetRoleId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold focus:ring-2 focus:ring-blue-500"
                >
                  {initialRoles
                    .filter((r) => r.code !== "ROLE_SYS_ADMIN")
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-slate-800 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-400 mr-1">Module:</span>
                <button
                  onClick={() => setPermModuleFilter("ALL")}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    permModuleFilter === "ALL"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400"
                  }`}
                >
                  ALL
                </button>
                {ENTERPRISE_MODULES.map((m) => (
                  <button
                    key={m.key}
                    onClick={() => setPermModuleFilter(m.key)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      permModuleFilter === m.key
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {m.shortCode}
                  </button>
                ))}
              </div>

              {/* Action Filter & Sensitive Only */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-semibold text-gray-400">Action:</span>
                  <select
                    value={permActionFilter}
                    onChange={(e) => setPermActionFilter(e.target.value)}
                    className="px-2 py-0.5 text-[11px] rounded border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="ALL">ALL</option>
                    <option value="READ">READ</option>
                    <option value="WRITE">WRITE</option>
                    <option value="APPROVE">APPROVE</option>
                    <option value="EXPORT">EXPORT</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>

                <label className="flex items-center gap-1 text-[11px] font-semibold text-gray-600 dark:text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permSensitiveOnly}
                    onChange={(e) => setPermSensitiveOnly(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                  />
                  <span>Sensitive Privileges Only</span>
                </label>
              </div>
            </div>
          </div>

          {/* Matrix Table with Module Groupings */}
          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50/90 dark:bg-slate-950/90 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800 sticky top-0 z-20">
                  <tr>
                    <th className="py-3 px-4 font-bold sticky left-0 bg-gray-50 dark:bg-slate-950 z-30 border-r border-gray-200 dark:border-slate-800 min-w-[320px]">
                      Privilege Specification & Authorization Scope
                    </th>
                    {initialRoles.map((role) => (
                      <th
                        key={role.id}
                        className="py-3 px-3 text-center font-bold min-w-[130px] border-r border-gray-100 dark:border-slate-800/60"
                      >
                        <div className="flex flex-col items-center">
                          <span className="font-mono text-[10px] text-gray-400">
                            {role.code || "CUSTOM"}
                          </span>
                          <span className="font-bold text-gray-900 dark:text-white text-[11px] truncate max-w-[120px]" title={role.name}>
                            {role.name}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded mt-0.5 bg-gray-100 dark:bg-slate-800 text-gray-500">
                            {role._count.users} users
                          </span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
                  {Array.from(permissionsByModule.entries()).map(([moduleKey, perms]) => {
                    const moduleMeta = ENTERPRISE_MODULES.find((m) => m.key === moduleKey);
                    const batchRole = initialRoles.find((r) => r.id === batchTargetRoleId);

                    return (
                      <tr key={`module-${moduleKey}`} className="contents">
                        {/* Module Section Banner Header */}
                        <tr className="bg-blue-50/60 dark:bg-slate-800/80 border-y border-blue-200/60 dark:border-slate-700">
                          <td
                            className="py-2.5 px-4 sticky left-0 bg-blue-50/90 dark:bg-slate-800/95 z-10 border-r border-blue-200/60 dark:border-slate-700"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-blue-600 text-white">
                                  {moduleMeta?.shortCode || moduleKey}
                                </span>
                                <span className="font-bold text-gray-900 dark:text-white text-xs">
                                  {moduleMeta?.name || moduleKey}
                                </span>
                                <span className="text-[10px] text-gray-500 dark:text-gray-400">
                                  ({perms.length} perms)
                                </span>
                              </div>

                              {batchRole && (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleBatchModuleToggle(batchRole.id, moduleKey, true)}
                                    className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold hover:bg-blue-200 transition-colors"
                                    title={`Grant all in ${moduleKey} to ${batchRole.name}`}
                                  >
                                    Grant All to {batchRole.name.split(" ")[0]}
                                  </button>
                                  <button
                                    onClick={() => handleBatchModuleToggle(batchRole.id, moduleKey, false)}
                                    className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 text-[10px] font-bold hover:bg-red-200 transition-colors"
                                    title={`Revoke all in ${moduleKey} from ${batchRole.name}`}
                                  >
                                    Revoke
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Empty Header Span across roles */}
                          <td colSpan={initialRoles.length} className="py-2 px-3 text-right text-[10px] text-gray-400 italic">
                            Module Scope: {moduleMeta?.description || "Enterprise Functions"}
                          </td>
                        </tr>

                        {/* Module Permission Rows */}
                        {perms.map((perm) => (
                          <tr
                            key={perm.id}
                            className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            {/* Sticky Left Column */}
                            <td className="py-2.5 px-4 sticky left-0 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800/60 z-10">
                              <div className="flex items-center justify-between gap-1 mb-0.5">
                                <span className="font-mono font-bold text-[11px] text-gray-900 dark:text-white">
                                  {perm.name}
                                </span>
                                <div className="flex items-center gap-1">
                                  {perm.code && (
                                    <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-gray-100 dark:bg-slate-800 text-gray-500">
                                      {perm.code}
                                    </span>
                                  )}
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${getActionBadgeClass(perm.action)}`}>
                                    {perm.action}
                                  </span>
                                  {perm.isSensitive && (
                                    <span title="Sensitive Governance Privilege: Supervised by Internal Audit">
                                      <Lock className="w-3 h-3 text-red-500 shrink-0" />
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-1">
                                {perm.description}
                              </p>
                            </td>

                            {/* Checkbox Cells per Role */}
                            {initialRoles.map((role) => {
                              const hasPerm = role.permissions.some((p) => p.id === perm.id);
                              const isAdmin =
                                role.code === "ROLE_SYS_ADMIN" || role.name === "System Administrator";
                              const isThisPending = activeToggle === `${role.id}-${perm.id}`;

                              return (
                                <td
                                  key={role.id}
                                  className="py-2.5 px-3 text-center border-r border-gray-100 dark:border-slate-800/60"
                                >
                                  {isThisPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin text-blue-600 mx-auto" />
                                  ) : (
                                    <button
                                      onClick={() => handleToggle(role.id, perm.id, role.name)}
                                      disabled={isAdmin || isPending}
                                      className={`inline-flex items-center justify-center p-1 rounded transition-transform ${
                                        isAdmin
                                          ? "cursor-not-allowed opacity-60"
                                          : "hover:scale-110 cursor-pointer"
                                      }`}
                                      title={
                                        isAdmin
                                          ? "Root Administrator privileges are globally immutable"
                                          : `${hasPerm ? "Revoke" : "Grant"} ${perm.name} for ${role.name}`
                                      }
                                    >
                                      {isAdmin ? (
                                        <Lock className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                      ) : hasPerm ? (
                                        <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-500" />
                                      ) : (
                                        <Square className="w-5 h-5 text-gray-300 dark:text-slate-600" />
                                      )}
                                    </button>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB: PERMISSION MASTER (CREATE, UPDATE, DELETE, VIEW) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "permissions" && (
        <div className="space-y-4">
          {/* Header Banner */}
          <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
                  <Key className="w-5 h-5" />
                </span>
                Enterprise Permissions Catalog & Privilege Administration
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Create, inspect, update, and manage authorization privileges with granular CRUD action control across 12 operational modules.
              </p>
            </div>
            <button
              onClick={() => setCreatePermModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-2 self-start sm:self-auto shrink-0"
            >
              <Key className="w-4 h-4" />
              <span>Create New Permission</span>
            </button>
          </div>

          {/* KPI Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block mb-0.5">
                Total Privileges
              </span>
              <span className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Key className="w-5 h-5 text-emerald-600" />
                {initialPermissions.length}
              </span>
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                Across 12 functional domains
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block mb-0.5">
                Sensitive Privileges
              </span>
              <span className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Lock className="w-5 h-5 text-amber-600" />
                {initialPermissions.filter((p) => p.isSensitive).length}
              </span>
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                Monitored for SoD conflicts
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block mb-0.5">
                CRUD Operations
              </span>
              <div className="flex flex-wrap gap-1 mt-1 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold">
                  VIEW: {initialPermissions.filter((p) => ["VIEW", "READ"].includes(p.action)).length}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                  CREATE: {initialPermissions.filter((p) => p.action === "CREATE").length}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold">
                  UPDATE: {initialPermissions.filter((p) => ["UPDATE", "WRITE"].includes(p.action)).length}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-semibold">
                  DELETE: {initialPermissions.filter((p) => p.action === "DELETE").length}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block mb-0.5">
                Filtered Results
              </span>
              <span className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Layers className="w-5 h-5 text-blue-600" />
                {filteredPermissions.length}
              </span>
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                Matching active search filters
              </span>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Search permissions by name (e.g. ROLE_CREATE, VIEW, DELETE), code, description..."
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <select
                  value={permModuleFilter}
                  onChange={(e) => setPermModuleFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Modules ({ENTERPRISE_MODULES.length})</option>
                  {ENTERPRISE_MODULES.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.name} ({m.key})
                    </option>
                  ))}
                </select>

                <select
                  value={permActionFilter}
                  onChange={(e) => setPermActionFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Actions</option>
                  <option value="VIEW">VIEW (Inquire, Read)</option>
                  <option value="CREATE">CREATE (Register, Add)</option>
                  <option value="UPDATE">UPDATE (Edit, Revise)</option>
                  <option value="DELETE">DELETE (Remove, Purge)</option>
                  <option value="READ">READ</option>
                  <option value="WRITE">WRITE</option>
                  <option value="APPROVE">APPROVE</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="EXPORT">EXPORT</option>
                </select>

                <label className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={permSensitiveOnly}
                    onChange={(e) => setPermSensitiveOnly(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                  />
                  <span>Sensitive Only</span>
                </label>

                {(permSearch || permModuleFilter !== "ALL" || permActionFilter !== "ALL" || permSensitiveOnly) && (
                  <button
                    onClick={() => {
                      setPermSearch("");
                      setPermModuleFilter("ALL");
                      setPermActionFilter("ALL");
                      setPermSensitiveOnly(false);
                    }}
                    className="px-3 py-2 text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Permissions Master Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50/75 dark:bg-slate-950/60 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 font-semibold">
                    <th className="py-3 px-4">Privilege Name & Code</th>
                    <th className="py-3 px-3">Module</th>
                    <th className="py-3 px-3">Action Type</th>
                    <th className="py-3 px-4">Scope Description</th>
                    <th className="py-3 px-3">Assigned Roles</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium">
                  {filteredPermissions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">
                        <div className="flex flex-col items-center justify-center">
                          <Key className="w-8 h-8 text-gray-300 dark:text-slate-700 mb-2" />
                          <p className="font-semibold text-gray-600 dark:text-gray-400">No permissions match your filter criteria.</p>
                          <p className="text-[11px] text-gray-400 mt-1">Try refining your search keyword or clearing module filters.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredPermissions.map((perm) => {
                      const modMeta = ENTERPRISE_MODULES.find((m) => m.key === perm.module);
                      const roleCount = perm._count?.roles || perm.roles?.length || 0;

                      // Action Badge Styling
                      let actionBadgeStyle = "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300";
                      if (["VIEW", "READ"].includes(perm.action)) {
                        actionBadgeStyle = "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-900";
                      } else if (perm.action === "CREATE") {
                        actionBadgeStyle = "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900";
                      } else if (["UPDATE", "WRITE"].includes(perm.action)) {
                        actionBadgeStyle = "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-900";
                      } else if (perm.action === "DELETE") {
                        actionBadgeStyle = "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900";
                      } else if (perm.action === "APPROVE") {
                        actionBadgeStyle = "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-900";
                      } else if (perm.action === "ADMIN") {
                        actionBadgeStyle = "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900";
                      } else if (perm.action === "EXPORT") {
                        actionBadgeStyle = "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-900";
                      }

                      return (
                        <tr
                          key={perm.id}
                          className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* Name & Code */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-gray-900 dark:text-white">
                                {perm.name}
                              </span>
                              {perm.isSensitive && (
                                <span
                                  title="Sensitive privilege flagged for SoD audit monitoring"
                                  className="p-1 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900"
                                >
                                  <Lock className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] text-gray-400 dark:text-gray-500">
                              {perm.code || "AUTH-GEN-XXX"}
                            </span>
                          </td>

                          {/* Module */}
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                              {modMeta?.shortCode || perm.module.slice(0, 3)} • {perm.module}
                            </span>
                          </td>

                          {/* Action Type */}
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${actionBadgeStyle}`}>
                              {perm.action}
                            </span>
                          </td>

                          {/* Scope Description */}
                          <td className="py-3 px-4 text-gray-600 dark:text-gray-400 max-w-xs">
                            <p className="line-clamp-2 text-xs">
                              {perm.description || "Authorization privilege."}
                            </p>
                          </td>

                          {/* Assigned Roles */}
                          <td className="py-3 px-3">
                            <button
                              onClick={() => setInspectPerm(perm)}
                              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                            >
                              {roleCount} Role{roleCount === 1 ? "" : "s"}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setInspectPerm(perm)}
                                title="Inspect Privilege"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditPerm(perm)}
                                title="Edit Permission"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeletePerm(perm)}
                                title="Delete Permission"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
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
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: USER ROLE ASSIGNMENT DESK */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "users" && (
        <div className="space-y-4">
          {/* Search & Filter */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search staff by full name, username (@abebe), or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-400">Filter by Role:</span>
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Roles ({initialRoles.length})</option>
                {initialRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* User Table */}
          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-950/80 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-4 font-bold">Personnel Identity</th>
                  <th className="py-3.5 px-4 font-bold">Assigned Enterprise Role</th>
                  <th className="py-3.5 px-4 font-bold">Authority Category</th>
                  <th className="py-3.5 px-4 font-bold">Delegation of Authority Ceiling</th>
                  <th className="py-3.5 px-4 font-bold text-center">Status</th>
                  <th className="py-3.5 px-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No personnel match the search filter.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center text-xs">
                            {user.firstName[0]}
                            {user.lastName[0]}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 dark:text-white">
                              {user.firstName} {user.lastName}
                            </div>
                            <div className="text-[11px] text-gray-400">
                              @{user.username} {user.email && `• ${user.email}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {user.role.name}
                        </div>
                        <div className="text-[10px] font-mono text-gray-400">
                          {user.role.code || "CUSTOM"}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getCategoryBadgeClass(user.role.category)}`}>
                          {user.role.category}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {user.role.financialLimit !== null
                            ? `${user.role.financialLimit.toLocaleString()} ETB`
                            : "Unlimited / Board Level"}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          user.isActive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400"
                        }`}>
                          {user.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setAssignUser(user)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-lg font-semibold text-xs transition-colors"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Reassign Role
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: SEGREGATION OF DUTIES (SoD) ENGINE */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "sod" && (
        <div className="space-y-4">
          {/* SoD Governance Header */}
          <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 rounded-2xl shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-white/10 text-white">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </span>
              <h2 className="text-base font-bold">
                Segregation of Duties (SoD) & Four-Eyes Principle Engine
              </h2>
            </div>
            <p className="text-xs text-blue-100/80 max-w-3xl leading-relaxed">
              In modern construction enterprise systems (SAP GRC / Oracle Risk Management), critical business processes require that no single individual possesses authority across incompatible stages (e.g. creating a Purchase Order and approving it, or preparing double-entry journal vouchers and releasing Treasury bank payouts).
            </p>
          </div>

          {/* SoD Rules List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sodEvaluation.violations.map(({ rule, violatingRoles }) => {
              const nonAdminViolations = violatingRoles.filter((r) => !r.isSuperUser);
              const hasOperationalRisk = nonAdminViolations.length > 0;

              return (
                <div
                  key={rule.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    hasOperationalRisk
                      ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800"
                      : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800"
                  }`}
                >
                  {/* Top Badge */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                      {rule.code}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        rule.riskLevel === "CRITICAL"
                          ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                          : rule.riskLevel === "HIGH"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                      }`}
                    >
                      {rule.riskLevel} RISK
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1.5">
                    {rule.title}
                  </h3>

                  {/* Toxic Pair */}
                  <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700 my-2 text-xs">
                    <div className="font-semibold text-gray-500 dark:text-gray-400 mb-1">
                      Incompatible Privilege Pair:
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      <span className="px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
                        {rule.permA}
                      </span>
                      <span className="text-gray-400">⚡</span>
                      <span className="px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
                        {rule.permB}
                      </span>
                    </div>
                  </div>

                  {/* Rationale & Remediation */}
                  <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400 mb-3">
                    <p>
                      <strong>Fraud/Error Risk:</strong> {rule.rationale}
                    </p>
                    <p>
                      <strong>Remediation:</strong> {rule.remediation}
                    </p>
                  </div>

                  {/* Impacted Roles Status */}
                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800/80 text-xs">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        Roles Holding Both Privileges:
                      </span>
                      <span className="text-[10px] font-bold text-gray-400">
                        {violatingRoles.length} detected
                      </span>
                    </div>

                    {violatingRoles.length === 0 ? (
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 100% Segregated (No Conflicts)
                      </span>
                    ) : (
                      <div className="space-y-1.5">
                        {violatingRoles.map(({ role, isSuperUser }) => (
                          <div
                            key={role.id}
                            className={`p-2 rounded-lg flex items-center justify-between text-[11px] ${
                              isSuperUser
                                ? "bg-gray-100 dark:bg-slate-800/80 text-gray-600 dark:text-gray-400"
                                : "bg-amber-100/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800"
                            }`}
                          >
                            <span className="font-semibold">
                              {role.name} {isSuperUser && "(Superuser Root Bypass)"}
                            </span>
                            {!isSuperUser && (
                              <button
                                onClick={() => {
                                  // Find permA ID and revoke
                                  const permAObj = initialPermissions.find((p) => p.name === rule.permA);
                                  if (permAObj) handleToggle(role.id, permAObj.id, role.name);
                                }}
                                className="px-2 py-0.5 rounded bg-amber-600 text-white font-bold hover:bg-amber-700 transition-colors"
                              >
                                Remediate: Revoke {rule.permA.split("_").slice(-1)}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 5: SECURITY AUDIT TRAIL */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "audit" && (
        <div className="space-y-4">
          {/* Action Filter */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Showing <strong className="text-gray-900 dark:text-white">{filteredAuditLogs.length}</strong> RBAC & governance security events.
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-400">Filter Action:</span>
              <select
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Security Actions</option>
                <option value="GRANT_PERMISSION">GRANT_PERMISSION</option>
                <option value="REVOKE_PERMISSION">REVOKE_PERMISSION</option>
                <option value="CREATE_ROLE">CREATE_ROLE</option>
                <option value="UPDATE_ROLE">UPDATE_ROLE</option>
                <option value="CLONE_ROLE">CLONE_ROLE</option>
                <option value="DELETE_ROLE">DELETE_ROLE</option>
                <option value="ASSIGN_USER_ROLE">ASSIGN_USER_ROLE</option>
                <option value="BATCH_GRANT_MODULE">BATCH_GRANT_MODULE</option>
                <option value="BATCH_REVOKE_MODULE">BATCH_REVOKE_MODULE</option>
                <option value="RESET_RBAC_DEFAULTS">RESET_RBAC_DEFAULTS</option>
              </select>
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-950/80 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-bold">Timestamp</th>
                  <th className="py-3 px-4 font-bold">Security Operator</th>
                  <th className="py-3 px-4 font-bold">Action</th>
                  <th className="py-3 px-4 font-bold">Entity</th>
                  <th className="py-3 px-4 font-bold">Audit Delta Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 font-mono text-[11px]">
                {filteredAuditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400 font-sans">
                      No security audit logs recorded for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredAuditLogs.map((log) => {
                    const changes = log.changes as any;
                    return (
                      <tr key={log.id} className="hover:bg-gray-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-2.5 px-4 text-gray-500 dark:text-gray-400 whitespace-nowrap font-sans text-xs">
                          {new Date(log.timestamp).toLocaleString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>

                        <td className="py-2.5 px-4 font-sans font-semibold text-gray-900 dark:text-white">
                          {changes?.operator ? `@${changes.operator}` : log.user ? `@${log.user.username}` : "System"}
                        </td>

                        <td className="py-2.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.action.includes("REVOKE") || log.action.includes("DELETE")
                              ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                              : log.action.includes("GRANT") || log.action.includes("CREATE")
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                          }`}>
                            {log.action}
                          </span>
                        </td>

                        <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 font-sans">
                          {log.entity}
                        </td>

                        <td className="py-2.5 px-4 text-gray-600 dark:text-gray-400">
                          {changes ? (
                            <div className="truncate max-w-md font-mono text-[10px]" title={JSON.stringify(changes)}>
                              {changes.roleName && `Role: ${changes.roleName} • `}
                              {changes.permissionName && `Perm: ${changes.permissionName} • `}
                              {changes.username && `User: ${changes.username} • `}
                              {changes.newRole && `New Role: ${changes.newRole} • `}
                              {JSON.stringify(changes)}
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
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

      {/* ------------------------------------------------------------- */}
      {/* TAB 7: APPROVAL WORKFLOWS & DELEGATION OF AUTHORITY (DoA) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "workflows" && (
        <div className="space-y-6">
          {/* 1. 5-Tier DoA Framework Hero Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[
              {
                lvl: "Level 1",
                title: "Originator / Field",
                ceiling: "0 – 50,000 ETB",
                roles: "Storekeepers, Dispatchers, Junior Engineers",
                desc: "Initial requisition initiation, site delivery inspection, physical voucher creation.",
                bg: "from-blue-500/10 to-blue-600/5 dark:from-blue-950/40 dark:to-blue-900/20",
                border: "border-blue-200 dark:border-blue-900/60",
                badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
              },
              {
                lvl: "Level 2",
                title: "Section Reviewer",
                ceiling: "Up to 500,000 ETB",
                roles: "Resident Engineers, Senior Accountants",
                desc: "Technical specification verification, measurement audit, initial payment certification.",
                bg: "from-emerald-500/10 to-emerald-600/5 dark:from-emerald-950/40 dark:to-emerald-900/20",
                border: "border-emerald-200 dark:border-emerald-900/60",
                badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
              },
              {
                lvl: "Level 3",
                title: "Department Manager",
                ceiling: "Up to 5,000,000 ETB",
                roles: "PMs, Contracts Mgr, Procurement Mgr",
                desc: "Commercial vetting, project budget control, procurement commitment sign-off.",
                bg: "from-amber-500/10 to-amber-600/5 dark:from-amber-950/40 dark:to-amber-900/20",
                border: "border-amber-200 dark:border-amber-900/60",
                badge: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
              },
              {
                lvl: "Level 4",
                title: "Corporate Director",
                ceiling: "Up to 12,000,000 ETB",
                roles: "Commercial Director, Equipment Director",
                desc: "High-value subcontract variations, major machinery overhaul, critical supply commitments.",
                bg: "from-indigo-500/10 to-indigo-600/5 dark:from-indigo-950/40 dark:to-indigo-900/20",
                border: "border-indigo-200 dark:border-indigo-900/60",
                badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
              },
              {
                lvl: "Level 5",
                title: "Managing Director / GM",
                ceiling: "Unlimited Authority",
                roles: "Finance Director, GM, Sys Admin",
                desc: "Statutory bank sign-offs, final contract closure, board-level financial authorizations.",
                bg: "from-purple-500/10 to-purple-600/5 dark:from-purple-950/40 dark:to-purple-900/20",
                border: "border-purple-200 dark:border-purple-900/60",
                badge: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
              },
            ].map((tier, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl bg-gradient-to-br ${tier.bg} border ${tier.border} shadow-sm flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${tier.badge}`}>
                      {tier.lvl}
                    </span>
                    <Shield className="w-3.5 h-3.5 opacity-60" />
                  </div>
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white">
                    {tier.title}
                  </h4>
                  <div className="text-xs font-mono font-black text-blue-600 dark:text-blue-400 mt-1">
                    {tier.ceiling}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
                    {tier.desc}
                  </p>
                </div>
                <div className="pt-3 mt-3 border-t border-gray-200/50 dark:border-slate-800/80 text-[10px] font-medium text-gray-600 dark:text-gray-300">
                  <span className="text-gray-400 block text-[9px] uppercase tracking-wider font-bold">Appointed Roles:</span>
                  {tier.roles}
                </div>
              </div>
            ))}
          </div>

          {/* 2. Role Approval Privileges & Financial Limits Matrix */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-gray-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Role Approval Authority &amp; DoA Ceilings Register
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Granular approval privileges, action capabilities, and financial ceiling thresholds in Ethiopian Birr (ETB).
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="font-semibold text-gray-400">Tier:</span>
                  <select
                    value={roleDoaFilter}
                    onChange={(e) => setRoleDoaFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="ALL">All Tiers (L1-L5)</option>
                    <option value="1">L1: Originator</option>
                    <option value="2">L2: Reviewer</option>
                    <option value="3">L3: Manager</option>
                    <option value="4">L4: Director</option>
                    <option value="5">L5: Executive</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="font-semibold text-gray-400">Scope:</span>
                  <select
                    value={roleScopeFilter}
                    onChange={(e) => setRoleScopeFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="ALL">All Scopes</option>
                    <option value="FINANCE">Finance</option>
                    <option value="COMMERCIAL">Commercial</option>
                    <option value="ENGINEERING">Engineering</option>
                    <option value="PROCUREMENT">Procurement</option>
                    <option value="WAREHOUSE">Warehouse</option>
                    <option value="EQUIPMENT">Equipment</option>
                    <option value="HR">HR</option>
                    <option value="HSE">HSE</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Role &amp; Code</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">DoA Tier</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Financial Ceiling (ETB)</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider text-center">Permitted Actions</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Department Scope</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider text-right">Configure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialRoles
                    .filter((r) => {
                      const matchesTier =
                        roleDoaFilter === "ALL"
                          ? true
                          : (r.approvalLevel || 1) === parseInt(roleDoaFilter);
                      const matchesScope =
                        roleScopeFilter === "ALL"
                          ? true
                          : (r.departmentScope || "ALL") === roleScopeFilter;
                      return matchesTier && matchesScope;
                    })
                    .map((role) => (
                      <tr
                        key={role.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900 dark:text-white">
                            {role.name}
                          </div>
                          <div className="text-[10px] font-mono text-gray-400 flex items-center gap-1.5 mt-0.5">
                            <span>{role.code || "CUSTOM"}</span>
                            <span>•</span>
                            <span className="capitalize">{role.category.toLowerCase()}</span>
                          </div>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              (role.approvalLevel || 1) >= 4
                                ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                                : (role.approvalLevel || 1) === 3
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                                : (role.approvalLevel || 1) === 2
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                            }`}
                          >
                            Level {role.approvalLevel || 1}
                          </span>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          {role.financialLimit === null ? (
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-mono">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Unlimited
                            </span>
                          ) : (
                            <span className="font-mono font-bold text-gray-900 dark:text-gray-100">
                              {Number(role.financialLimit).toLocaleString()} ETB
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                role.canApprove
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : "bg-gray-100 text-gray-400 dark:bg-slate-800 line-through opacity-50"
                              }`}
                              title={role.canApprove ? "Can Approve" : "No Approve Right"}
                            >
                              Approve
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                role.canReject
                                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                  : "bg-gray-100 text-gray-400 dark:bg-slate-800 line-through opacity-50"
                              }`}
                              title={role.canReject ? "Can Reject" : "No Reject Right"}
                            >
                              Reject
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                role.canRequestRevision
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                  : "bg-gray-100 text-gray-400 dark:bg-slate-800 line-through opacity-50"
                              }`}
                              title={role.canRequestRevision ? "Can Request Revision" : "No Revision Right"}
                            >
                              Revision
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                role.canDelegate
                                  ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                                  : "bg-gray-100 text-gray-400 dark:bg-slate-800 line-through opacity-50"
                              }`}
                              title={role.canDelegate ? "Can Delegate Authority" : "No Delegation Right"}
                            >
                              Delegate
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                role.canEscalate
                                  ? "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
                                  : "bg-gray-100 text-gray-400 dark:bg-slate-800 line-through opacity-50"
                              }`}
                              title={role.canEscalate ? "Can Escalate" : "No Escalate Right"}
                            >
                              Escalate
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-[11px] font-semibold">
                            {role.departmentScope || "ALL"}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => setEditApprovalRole(role)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-300 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-semibold text-gray-700 dark:text-gray-300 transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-600" />
                            Configure DoA
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. 6 Core Enterprise Multi-Step Approval Workflows */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <GitMerge className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Enterprise Sequential Multi-Step Approval Pipelines
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Standard Operating Procedures (SOP) with role assignments, SLA response windows, and step thresholds.
                </p>
              </div>
              <a
                href="/settings/workflows"
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5"
              >
                <GitMerge className="w-3.5 h-3.5" />
                Open Dynamic Workflow Studio (Add / Remove / Parallel / Conditions)
              </a>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {initialWorkflows.map((wf) => (
                <div
                  key={wf.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm p-5 space-y-4"
                >
                  {/* Workflow Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <span className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                        <FileCheck className="w-5 h-5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                            {wf.title}
                          </h4>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                            {wf.code}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            ACTIVE
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {wf.description} • Target Entity: <code className="font-mono font-semibold">{wf.targetEntity}</code>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Stepper Pipeline */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {wf.steps.map((step) => (
                      <div
                        key={step.id}
                        className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 relative flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                              {step.stepNumber}
                            </span>
                            <span className="text-[10px] font-mono text-gray-500 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-500" />
                              {step.slaHours}h SLA
                            </span>
                          </div>

                          <h5 className="text-xs font-bold text-gray-900 dark:text-white">
                            {step.stepName}
                          </h5>

                          <div className="mt-2 space-y-1 text-[11px]">
                            <div className="flex justify-between text-gray-600 dark:text-gray-400">
                              <span>Role Required:</span>
                              <span className="font-mono font-bold text-gray-900 dark:text-white">
                                {step.requiredRoleCode}
                              </span>
                            </div>
                            <div className="flex justify-between text-gray-600 dark:text-gray-400">
                              <span>Required Tier:</span>
                              <span className="font-bold text-blue-600 dark:text-blue-400">
                                Level {step.approvalLevel}
                              </span>
                            </div>
                            <div className="flex justify-between text-gray-600 dark:text-gray-400">
                              <span>Threshold:</span>
                              <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                                {step.maxAmount
                                  ? `${Number(step.minAmount).toLocaleString()} – ${Number(step.maxAmount).toLocaleString()} ETB`
                                  : `≥ ${Number(step.minAmount).toLocaleString()} ETB (Unlimited)`}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                            {step.isMandatory && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-bold">
                                Mandatory
                              </span>
                            )}
                            {step.allowRevision && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 font-bold">
                                Revision Allowed
                              </span>
                            )}
                            {step.allowDelegation && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold">
                                Delegable
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pt-3 mt-3 border-t border-gray-200/60 dark:border-slate-800 flex justify-end">
                          <button
                            onClick={() => setEditStep({ ...step, workflow: { title: wf.title } })}
                            className="text-[11px] text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold flex items-center gap-1"
                          >
                            <Edit className="w-3 h-3" /> Configure Step
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Active Delegation of Authority (DoA) Register */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <ShieldPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Delegation of Authority (DoA) Proxy Register
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Formal temporary proxy authorizations granted across executive and managerial positions with validity windows.
                </p>
              </div>

              <button
                onClick={() => setCreateDelegationOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm text-xs font-bold transition-all hover:scale-[1.02] shrink-0"
              >
                <ShieldPlus className="w-4 h-4" />
                Grant Delegation of Authority
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Delegator (Principal)</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Assignee (Proxy)</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Workflow Scope</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Validity Period</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Financial Ceiling (ETB)</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Authority Reference / Reason</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider">Status</th>
                    <th className="py-3 px-4 font-bold uppercase tracking-wider text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialDelegations.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-400 italic">
                        No active Delegation of Authority appointments registered.
                      </td>
                    </tr>
                  ) : (
                    initialDelegations.map((d) => (
                      <tr
                        key={d.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-bold font-mono text-gray-900 dark:text-white">
                          {d.delegatorRole}
                        </td>
                        <td className="py-3 px-4 font-bold font-mono text-indigo-600 dark:text-indigo-400">
                          {d.assigneeRole}
                        </td>
                        <td className="py-3 px-4">
                          {d.workflow ? (
                            <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold text-[11px]">
                              {d.workflow.title}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-semibold text-[11px]">
                              Enterprise-Wide (All Workflows)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                          {new Date(d.startDate).toLocaleDateString()} – {new Date(d.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                          {d.maxAmount ? `${Number(d.maxAmount).toLocaleString()} ETB` : "Unlimited"}
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate text-gray-600 dark:text-gray-400" title={d.reason}>
                          {d.reason}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              d.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {d.status === "ACTIVE" && (
                            <button
                              onClick={() => handleRevokeDelegation(d.id, `${d.delegatorRole} -> ${d.assigneeRole}`)}
                              className="px-2.5 py-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                            >
                              Revoke
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. Corporate Governance & Statutory Standard Matrix */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-white/10 border border-white/20">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              </span>
              <div>
                <h3 className="text-base font-black tracking-tight">
                  Corporate Governance &amp; Delegation of Authority (DoA) Compliance Policy
                </h3>
                <p className="text-xs text-gray-300">
                  Strict alignment with Ethiopian Commercial Code (Art. 72), PPPA Directive No. 433/2021, and FIDIC Multi-Tier Controls.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Four-Eyes Principle
                </div>
                <p className="text-gray-300 text-[11px] leading-relaxed">
                  No individual user can originate and authorize the same transaction. Requisitions, purchase orders, and payment certificates strictly require distinct review and approval actors.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Banknote className="w-4 h-4 shrink-0" />
                  Financial Threshold Strict Enforcement
                </div>
                <p className="text-gray-300 text-[11px] leading-relaxed">
                  Transactions exceeding a role&apos;s financial ceiling automatically enforce escalation to the next supervisory tier (Level 1 &rarr; Level 5). Splitting transactions to evade thresholds is flagged as an audit violation.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <GitMerge className="w-4 h-4 shrink-0" />
                  Formal Proxy Delegation
                </div>
                <p className="text-gray-300 text-[11px] leading-relaxed">
                  Delegations of authority are strictly time-bounded, capped with ceiling limits, and logged into the immutable enterprise security audit trail. Delegators remain legally accountable for proxy actions.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL DIALOGS */}
      {/* ------------------------------------------------------------- */}
      <CreateRoleModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        allPermissions={initialPermissions}
        onSuccess={() => showFeedback("Role defined successfully.")}
      />

      <EditRoleModal
        role={editRole}
        isOpen={!!editRole}
        onClose={() => setEditRole(null)}
        onSuccess={() => showFeedback("Role metadata updated.")}
      />

      <CloneRoleModal
        sourceRole={cloneSourceRole}
        isOpen={!!cloneSourceRole}
        onClose={() => setCloneSourceRole(null)}
        onSuccess={() => showFeedback("Role cloned successfully.")}
      />

      <AssignUserRoleModal
        user={assignUser}
        roles={initialRoles}
        isOpen={!!assignUser}
        onClose={() => setAssignUser(null)}
        onSuccess={() => showFeedback("User role reassigned.")}
      />

      <RoleDetailsDrawer
        role={inspectRole}
        isOpen={!!inspectRole}
        onClose={() => setInspectRole(null)}
      />

      <CreatePermissionModal
        isOpen={createPermModalOpen}
        onClose={() => setCreatePermModalOpen(false)}
        availableModules={ENTERPRISE_MODULES.map((m) => m.key)}
        onSuccess={() => showFeedback("Permission registered successfully.")}
      />

      <EditPermissionModal
        permission={editPerm}
        isOpen={!!editPerm}
        onClose={() => setEditPerm(null)}
        availableModules={ENTERPRISE_MODULES.map((m) => m.key)}
        onSuccess={() => showFeedback("Permission updated successfully.")}
      />

      <PermissionDetailsModal
        permission={inspectPerm}
        roles={initialRoles}
        isOpen={!!inspectPerm}
        onClose={() => setInspectPerm(null)}
      />

      <DeletePermissionModal
        permission={deletePerm}
        isOpen={!!deletePerm}
        onClose={() => setDeletePerm(null)}
        onSuccess={() => showFeedback("Permission removed successfully.")}
      />

      {/* Workflow & DoA Modals */}
      <EditApprovalPrivilegesModal
        isOpen={!!editApprovalRole}
        role={editApprovalRole}
        onClose={() => setEditApprovalRole(null)}
        onSuccess={() => showFeedback("Role approval privileges & DoA ceiling updated.")}
      />

      <EditWorkflowStepModal
        isOpen={!!editStep}
        step={editStep}
        allRoles={initialRoles}
        onClose={() => setEditStep(null)}
        onSuccess={() => showFeedback("Workflow step configuration saved.")}
      />

      <CreateDelegationModal
        isOpen={createDelegationOpen}
        allRoles={initialRoles}
        onClose={() => setCreateDelegationOpen(false)}
        onSuccess={() => showFeedback("Delegation of authority granted.")}
      />
    </div>
  );
}
