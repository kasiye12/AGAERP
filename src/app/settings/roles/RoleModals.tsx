"use client";

import { useState } from "react";
import {
  X,
  Shield,
  ShieldPlus,
  Copy,
  UserCheck,
  AlertTriangle,
  Lock,
  Layers,
  Banknote,
  CheckCircle2,
  AlertCircle,
  FileText,
  Users,
  Key,
  Plus,
  Trash2,
  Eye,
  Edit,
  GitMerge,
  CheckSquare,
  Square,
  ArrowRight,
} from "lucide-react";
import {
  createEnterpriseRole,
  updateEnterpriseRole,
  cloneRole,
  assignUserRole,
  createEnterprisePermission,
  updateEnterprisePermission,
  deleteEnterprisePermission,
  updateRoleApprovalPrivileges,
  updateWorkflowStep,
  createApprovalDelegation,
} from "./actions";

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
  isProtected: boolean;
  approvalLevel?: number;
  canApprove?: boolean;
  canReject?: boolean;
  canRequestRevision?: boolean;
  canDelegate?: boolean;
  canEscalate?: boolean;
  departmentScope?: string;
  description: string | null;
  permissions: { id: string; name: string; module: string; action: string }[];
  users: { id: string; username: string; firstName: string; lastName: string; email: string | null }[];
  _count: { users: number; permissions?: number };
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

// -------------------------------------------------------------
// 1. CREATE ROLE MODAL
// -------------------------------------------------------------
export function CreateRoleModal({
  isOpen,
  onClose,
  allPermissions,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  allPermissions: Permission[];
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("OPERATIONAL");
  const [isUnlimitedLimit, setIsUnlimitedLimit] = useState(false);
  const [financialLimit, setFinancialLimit] = useState<string>("0");
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<string>("ALL");

  if (!isOpen) return null;

  // Auto-generate code slug on name change
  const handleNameChange = (val: string) => {
    setName(val);
    const slug = `ROLE_${val
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "_")
      .replace(/_+/g, "_")
      .slice(0, 20)}`;
    setCode(slug);
  };

  const modules = Array.from(new Set(allPermissions.map((p) => p.module))).sort();

  const filteredPerms = allPermissions.filter((p) =>
    selectedModuleFilter === "ALL" ? true : p.module === selectedModuleFilter
  );

  const togglePerm = (id: string) => {
    setSelectedPermIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleSelectAllInModule = (moduleKey: string) => {
    const modulePermIds = allPermissions
      .filter((p) => p.module === moduleKey)
      .map((p) => p.id);
    const allSelected = modulePermIds.every((id) => selectedPermIds.includes(id));
    if (allSelected) {
      setSelectedPermIds((prev) => prev.filter((id) => !modulePermIds.includes(id)));
    } else {
      setSelectedPermIds((prev) => Array.from(new Set([...prev, ...modulePermIds])));
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const limit = isUnlimitedLimit ? null : financialLimit ? parseFloat(financialLimit) : 0;

    const res = await createEnterpriseRole({
      name,
      code,
      description,
      category,
      financialLimit: limit,
      permissionIds: selectedPermIds,
    });

    setLoading(false);
    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.message || "Failed to create role.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                <ShieldPlus className="w-5 h-5" />
              </span>
              Define Enterprise Security Role
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Configure corporate security profile, financial ceiling, and permission authorization scope.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Canonical Role Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Chief Surveyor, Lead Estimator"
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Unique Role Code *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. ROLE_SRV_CHF"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Organizational Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="OPERATIONAL">OPERATIONAL (Site, Stores, Workshop, Logistics)</option>
                <option value="MANAGEMENT">MANAGEMENT (Project Manager, Dept Heads)</option>
                <option value="EXECUTIVE">EXECUTIVE (Directors, C-Suite, General Manager)</option>
                <option value="COMPLIANCE">COMPLIANCE (Auditors, QC Inspection, Legal)</option>
                <option value="SYSTEM">SYSTEM (Security, Infrastructure)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Delegation of Authority (DoA) Limit (ETB)
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isUnlimitedLimit}
                    onChange={(e) => setIsUnlimitedLimit(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                  />
                  <span>Unlimited / Board</span>
                </label>
              </div>
              <input
                type="number"
                disabled={isUnlimitedLimit}
                value={isUnlimitedLimit ? "" : financialLimit}
                onChange={(e) => setFinancialLimit(e.target.value)}
                placeholder={isUnlimitedLimit ? "No limit imposed" : "0"}
                min="0"
                step="5000"
                className={`w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 ${
                  isUnlimitedLimit ? "opacity-50 cursor-not-allowed bg-gray-100 dark:bg-slate-800/40" : ""
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Scope of Duty & Authority Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Operational responsibilities, sign-off limits, and system capabilities..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Permissions Selection Header */}
          <div className="border-t border-gray-200 dark:border-slate-800 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h4 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-600" />
                  Grant Initial Permissions ({selectedPermIds.length} of {allPermissions.length} selected)
                </h4>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Select permissions by functional module. You can also fine-tune them anytime in the interactive matrix.
                </p>
              </div>

              {/* Module Filter Chips */}
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedModuleFilter("ALL")}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    selectedModuleFilter === "ALL"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200"
                  }`}
                >
                  ALL
                </button>
                {modules.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedModuleFilter(m)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                      selectedModuleFilter === m
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Permission Checkbox Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1 border border-gray-200 dark:border-slate-800 rounded-xl bg-gray-50/50 dark:bg-slate-950/40">
              {filteredPerms.map((perm) => {
                const isSelected = selectedPermIds.includes(perm.id);
                return (
                  <div
                    key={perm.id}
                    onClick={() => togglePerm(perm.id)}
                    className={`p-2 rounded-lg border text-xs cursor-pointer transition-all flex items-start gap-2.5 ${
                      isSelected
                        ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-100"
                        : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 pointer-events-none"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono font-bold text-[11px] truncate">
                          {perm.name}
                        </span>
                        <span className="text-[9px] font-semibold px-1 rounded bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400">
                          {perm.action}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">
                        {perm.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? "Provisioning..." : "Provision Enterprise Role"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. EDIT ROLE MODAL
// -------------------------------------------------------------
export function EditRoleModal({
  role,
  isOpen,
  onClose,
  onSuccess,
}: {
  role: Role | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !role) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const code = (formData.get("code") as string) || undefined;
    const category = formData.get("category") as string;
    const description = (formData.get("description") as string) || undefined;
    const isUnlimited = formData.get("isUnlimited") === "on";
    const limitStr = formData.get("financialLimit") as string;
    const financialLimit = isUnlimited ? null : limitStr ? parseFloat(limitStr) : 0;

    const res = await updateEnterpriseRole(role!.id, {
      name,
      code,
      category,
      description,
      financialLimit,
    });

    setLoading(false);
    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.message || "Failed to update role.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-900">
                <Shield className="w-5 h-5" />
              </span>
              Edit Role Configuration: {role.name}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Code: <span className="font-mono font-semibold">{role.code || "N/A"}</span> • {role._count.users} Assigned User(s)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {role.isProtected && (
            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl text-xs text-blue-700 dark:text-blue-300 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-blue-600" />
              <span>
                <strong>Protected System Role:</strong> System code is locked to maintain ERP kernel stability. You may update description and authority delegation limits.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Role Name *
              </label>
              <input
                type="text"
                name="name"
                required
                defaultValue={role.name}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Role Code
              </label>
              <input
                type="text"
                name="code"
                readOnly={role.isProtected}
                defaultValue={role.code || ""}
                className={`w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white ${
                  role.isProtected ? "opacity-60 cursor-not-allowed bg-gray-100 dark:bg-slate-800/40" : ""
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Category
              </label>
              <select
                name="category"
                defaultValue={role.category}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="OPERATIONAL">OPERATIONAL</option>
                <option value="MANAGEMENT">MANAGEMENT</option>
                <option value="EXECUTIVE">EXECUTIVE</option>
                <option value="COMPLIANCE">COMPLIANCE</option>
                <option value="SYSTEM">SYSTEM</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Financial Sign-off Limit (ETB)
              </label>
              <input
                type="number"
                name="financialLimit"
                defaultValue={role.financialLimit !== null ? role.financialLimit : ""}
                placeholder="Leave blank for unlimited"
                min="0"
                step="5000"
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Description & Authority Scope
            </label>
            <textarea
              name="description"
              rows={3}
              defaultValue={role.description || ""}
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Role Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. CLONE ROLE MODAL
// -------------------------------------------------------------
export function CloneRoleModal({
  sourceRole,
  isOpen,
  onClose,
  onSuccess,
}: {
  sourceRole: Role | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [targetName, setTargetName] = useState("");
  const [targetCode, setTargetCode] = useState("");

  if (!isOpen || !sourceRole) return null;

  const handleNameChange = (val: string) => {
    setTargetName(val);
    const slug = `ROLE_${val
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "_")
      .replace(/_+/g, "_")
      .slice(0, 20)}`;
    setTargetCode(slug);
  };

  async function handleClone(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await cloneRole(
      sourceRole!.id,
      targetName,
      targetCode,
      `Cloned from ${sourceRole!.name}.`
    );

    setLoading(false);
    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.message || "Failed to clone role.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400 border border-violet-200 dark:border-violet-900">
                <Copy className="w-5 h-5" />
              </span>
              Clone Role Profile
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Copy all permissions from <strong className="text-gray-800 dark:text-gray-200">{sourceRole.name}</strong> ({sourceRole.permissions.length} privileges)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleClone} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 text-xs space-y-1">
            <div className="font-semibold text-gray-700 dark:text-gray-300">Source Profile Template:</div>
            <div className="text-gray-500 dark:text-gray-400 flex justify-between">
              <span>Category: <strong>{sourceRole.category}</strong></span>
              <span>DoA Limit: <strong>{sourceRole.financialLimit ? `${sourceRole.financialLimit.toLocaleString()} ETB` : "Unlimited"}</strong></span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              New Role Name *
            </label>
            <input
              type="text"
              required
              value={targetName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Deputy Project Manager, Substation Resident Engineer"
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              New Role Code *
            </label>
            <input
              type="text"
              required
              value={targetCode}
              onChange={(e) => setTargetCode(e.target.value.toUpperCase())}
              placeholder="e.g. ROLE_DPM_MGR"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !targetName}
              className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? "Cloning..." : "Execute Role Clone"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. ASSIGN USER ROLE MODAL
// -------------------------------------------------------------
export function AssignUserRoleModal({
  user,
  roles,
  isOpen,
  onClose,
  onSuccess,
}: {
  user: User | null;
  roles: Role[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string>(user?.role.id || "");

  if (!isOpen || !user) return null;

  const currentRole = user.role;
  const targetRole = roles.find((r) => r.id === (selectedRoleId || user.role.id));

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRoleId || selectedRoleId === user!.role.id) {
      onClose();
      return;
    }

    setLoading(true);
    setError(null);

    const res = await assignUserRole(user!.id, selectedRoleId);
    setLoading(false);

    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.message || "Failed to reassign user role.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-900">
                <UserCheck className="w-5 h-5" />
              </span>
              Reassign User Role & Authority
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Assign a new security profile to personnel.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleAssign} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* User Preview */}
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center text-xs">
              {user.firstName[0]}
              {user.lastName[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-xs text-gray-900 dark:text-white truncate">
                {user.firstName} {user.lastName} (@{user.username})
              </div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                Current Role: <span className="font-semibold text-blue-600 dark:text-blue-400">{currentRole.name}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Select Target Enterprise Role *
            </label>
            <select
              value={selectedRoleId || currentRole.id}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} [{r.category}] {r.financialLimit ? `(DoA: ${r.financialLimit.toLocaleString()} ETB)` : "(Unlimited DoA)"}
                </option>
              ))}
            </select>
          </div>

          {targetRole && targetRole.id !== currentRole.id && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Authority Impact Notice:</strong> Changing from <em>{currentRole.name}</em> to <em>{targetRole.name}</em> will immediately modify this user's menu access, document sign-off ceilings, and voucher authorizations.
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Reassigning..." : "Confirm Reassignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. ROLE DETAILS DRAWER / INSPECTION MODAL
// -------------------------------------------------------------
export function RoleDetailsDrawer({
  role,
  isOpen,
  onClose,
}: {
  role: Role | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !role) return null;

  // Group role permissions by module
  const permsByModule: Record<string, typeof role.permissions> = {};
  for (const p of role.permissions) {
    if (!permsByModule[p.module]) permsByModule[p.module] = [];
    permsByModule[p.module].push(p);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm p-0 overflow-hidden">
      <div className="bg-white dark:bg-slate-900 border-l border-gray-200 dark:border-slate-800 h-full w-full max-w-xl shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-bold">
                {role.code || "ROLE_CUSTOM"}
              </span>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                {role.category}
              </span>
              {role.isProtected && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-400">
                  PROTECTED
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {role.name}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
              {role.description || "Enterprise authorization role."}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-semibold text-gray-400 block mb-0.5">Assigned Staff</span>
              <span className="text-base font-bold text-gray-900 dark:text-white flex items-center justify-center gap-1">
                <Users className="w-4 h-4 text-blue-600" />
                {role._count.users}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-semibold text-gray-400 block mb-0.5">Privileges</span>
              <span className="text-base font-bold text-gray-900 dark:text-white flex items-center justify-center gap-1">
                <Shield className="w-4 h-4 text-emerald-600" />
                {role.permissions.length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-semibold text-gray-400 block mb-0.5">DoA Ceiling</span>
              <span className="text-xs font-bold text-gray-900 dark:text-white flex items-center justify-center gap-1 truncate">
                <Banknote className="w-3.5 h-3.5 text-amber-600" />
                {role.financialLimit !== null ? `${(role.financialLimit / 1000).toLocaleString()}k` : "Unlimited"}
              </span>
            </div>
          </div>

          {/* Assigned Personnel */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2.5 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Assigned Personnel ({role.users.length})
            </h4>
            {role.users.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic p-3 rounded-lg border border-dashed border-gray-200 dark:border-slate-800 text-center">
                No active users currently mapped to this role.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {role.users.map((u) => (
                  <div key={u.id} className="p-2.5 flex items-center justify-between text-xs hover:bg-gray-50 dark:hover:bg-slate-800/40">
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {u.firstName} {u.lastName}
                      </span>
                      <span className="text-gray-400 text-[11px] ml-1.5">@{u.username}</span>
                    </div>
                    {u.email && <span className="text-[11px] text-gray-400">{u.email}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Granted Permissions by Module */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2.5 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Granted Permissions ({role.permissions.length})
            </h4>

            <div className="space-y-3">
              {Object.keys(permsByModule).length === 0 ? (
                <p className="text-xs text-gray-400 italic">No permissions assigned.</p>
              ) : (
                Object.entries(permsByModule).map(([mod, perms]) => (
                  <div key={mod} className="border border-gray-200 dark:border-slate-800 rounded-xl p-3 bg-gray-50/40 dark:bg-slate-950/40">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                        {mod}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                        {perms.length} perms
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {perms.map((p) => (
                        <span
                          key={p.id}
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300"
                        >
                          {p.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-slate-800 hover:bg-gray-300 dark:hover:bg-slate-700 text-xs font-semibold text-gray-800 dark:text-gray-200 transition-colors"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 6. CREATE PERMISSION MODAL
// -------------------------------------------------------------
export function CreatePermissionModal({
  isOpen,
  onClose,
  onSuccess,
  availableModules = [
    "FINANCE",
    "PROCUREMENT",
    "WAREHOUSE",
    "EQUIPMENT",
    "FLEET",
    "PROJECTS",
    "CONTRACTS",
    "HR",
    "AUDIT",
    "HSE",
    "DOCUMENTS",
    "SYSTEM",
  ],
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  availableModules?: string[];
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [module, setModule] = useState(availableModules[0] || "SYSTEM");
  const [action, setAction] = useState("VIEW");
  const [description, setDescription] = useState("");
  const [isSensitive, setIsSensitive] = useState(false);

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    const slug = val
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, "_")
      .replace(/_+/g, "_");
    setName(slug);
    if (!code || code.startsWith("AUTH-")) {
      const modPrefix = module.slice(0, 3).toUpperCase();
      setCode(`AUTH-${modPrefix}-${Math.floor(100 + Math.random() * 900)}`);
    }
  };

  const handleModuleChange = (newMod: string) => {
    setModule(newMod);
    const modPrefix = newMod.slice(0, 3).toUpperCase();
    setCode(`AUTH-${modPrefix}-${Math.floor(100 + Math.random() * 900)}`);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await createEnterprisePermission({
      name,
      code,
      module,
      action,
      description,
      isSensitive,
    });

    setLoading(false);
    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.message || "Failed to create permission.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
                <Key className="w-5 h-5" />
              </span>
              Create Enterprise Permission
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Register a new authorization privilege with granular CRUD action control.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Permission Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. ROLE_CREATE, BOQ_EXPORT"
                className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Authorization Code *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. AUTH-SYS-008"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Functional Module *
              </label>
              <select
                value={module}
                onChange={(e) => handleModuleChange(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {availableModules.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Action / Operation Type *
              </label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="VIEW">VIEW (Inquire, Read, Inspect)</option>
                <option value="CREATE">CREATE (Register, Provision, Add)</option>
                <option value="UPDATE">UPDATE (Edit, Modify, Revise)</option>
                <option value="DELETE">DELETE (Remove, Purge, Retire)</option>
                <option value="APPROVE">APPROVE (Authorize, Endorse, Sign-off)</option>
                <option value="ADMIN">ADMIN (Full Governance, Reconfigure)</option>
                <option value="EXPORT">EXPORT (Data Manifest, CSV/PDF)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Privilege Description & Scope
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain the operational boundaries and security impact of this permission..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600" />
              <div>
                <span className="text-xs font-bold text-gray-900 dark:text-white block">
                  Sensitive / High-Risk Privilege
                </span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                  Flag as restricted capability subject to Segregation of Duties (SoD) audits.
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isSensitive}
              onChange={(e) => setIsSensitive(e.target.checked)}
              className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
            />
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? "Registering..." : "Register Permission"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 7. EDIT PERMISSION MODAL
// -------------------------------------------------------------
export function EditPermissionModal({
  permission,
  isOpen,
  onClose,
  onSuccess,
  availableModules = [
    "FINANCE",
    "PROCUREMENT",
    "WAREHOUSE",
    "EQUIPMENT",
    "FLEET",
    "PROJECTS",
    "CONTRACTS",
    "HR",
    "AUDIT",
    "HSE",
    "DOCUMENTS",
    "SYSTEM",
  ],
}: {
  permission: Permission | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  availableModules?: string[];
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !permission) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const code = (formData.get("code") as string) || undefined;
    const module = formData.get("module") as string;
    const action = formData.get("action") as string;
    const description = (formData.get("description") as string) || undefined;
    const isSensitive = formData.get("isSensitive") === "on";

    const res = await updateEnterprisePermission(permission!.id, {
      name,
      code,
      module,
      action,
      description,
      isSensitive,
    });

    setLoading(false);
    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.message || "Failed to update permission.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                <Edit className="w-5 h-5" />
              </span>
              Edit Permission: {permission.name}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Code: <span className="font-mono font-semibold">{permission.code || "N/A"}</span> • {permission._count?.roles || permission.roles?.length || 0} Assigned Role(s)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Permission Name *
              </label>
              <input
                type="text"
                name="name"
                required
                defaultValue={permission.name}
                className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Authorization Code
              </label>
              <input
                type="text"
                name="code"
                defaultValue={permission.code || ""}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Module
              </label>
              <select
                name="module"
                defaultValue={permission.module}
                className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {availableModules.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Action / Operation Type
              </label>
              <select
                name="action"
                defaultValue={permission.action}
                className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="VIEW">VIEW (Inquire, Read, Inspect)</option>
                <option value="CREATE">CREATE (Register, Provision, Add)</option>
                <option value="UPDATE">UPDATE (Edit, Modify, Revise)</option>
                <option value="DELETE">DELETE (Remove, Purge, Retire)</option>
                <option value="READ">READ</option>
                <option value="WRITE">WRITE</option>
                <option value="APPROVE">APPROVE (Authorize, Endorse)</option>
                <option value="ADMIN">ADMIN (Full Governance)</option>
                <option value="EXPORT">EXPORT (Data Manifest, CSV/PDF)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Description & Operational Scope
            </label>
            <textarea
              name="description"
              rows={2}
              defaultValue={permission.description || ""}
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600" />
              <div>
                <span className="text-xs font-bold text-gray-900 dark:text-white block">
                  Sensitive Privilege
                </span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                  Critical privilege monitored under enterprise SoD compliance.
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              name="isSensitive"
              defaultChecked={permission.isSensitive}
              className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
            />
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 8. PERMISSION DETAILS MODAL
// -------------------------------------------------------------
export function PermissionDetailsModal({
  permission,
  roles,
  isOpen,
  onClose,
}: {
  permission: Permission | null;
  roles: Role[];
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !permission) return null;

  // Find all roles that hold this permission
  const rolesWithPermission = roles.filter((r) =>
    r.permissions.some((p) => p.id === permission.id || p.name === permission.name)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold">
                {permission.code || "AUTH-SYS-XXX"}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                {permission.module}
              </span>
              {permission.isSensitive && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400">
                  SENSITIVE
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              {permission.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">
              Description & Operational Impact
            </span>
            <p className="text-xs text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-200 dark:border-slate-800">
              {permission.description || "No detailed description registered."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-semibold text-gray-400 block mb-0.5">Action Type</span>
              <span className="text-xs font-bold font-mono text-gray-900 dark:text-white">
                {permission.action}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-semibold text-gray-400 block mb-0.5">Assigned Roles</span>
              <span className="text-xs font-bold text-gray-900 dark:text-white">
                {rolesWithPermission.length} Roles
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2.5 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Roles Holding This Privilege ({rolesWithPermission.length})
            </h4>

            {rolesWithPermission.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic p-3 rounded-lg border border-dashed border-gray-200 dark:border-slate-800 text-center">
                This permission is currently unassigned across all roles.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {rolesWithPermission.map((r) => (
                  <div key={r.id} className="p-2.5 flex items-center justify-between text-xs hover:bg-gray-50 dark:hover:bg-slate-800/40">
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {r.name}
                      </span>
                      <span className="text-[10px] font-mono text-gray-400 ml-2">
                        {r.code}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                      {r.category}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-slate-800 hover:bg-gray-300 dark:hover:bg-slate-700 text-xs font-semibold text-gray-800 dark:text-gray-200 transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 9. DELETE PERMISSION CONFIRMATION MODAL
// -------------------------------------------------------------
export function DeletePermissionModal({
  permission,
  isOpen,
  onClose,
  onSuccess,
}: {
  permission: Permission | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !permission) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);

    const res = await deleteEnterprisePermission(permission!.id);
    setLoading(false);

    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.message || "Failed to delete permission.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>

          <div className="text-center">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Permanently Remove Permission?
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              You are about to delete <strong className="font-mono text-gray-800 dark:text-gray-200">{permission.name}</strong> ({permission.code || "N/A"}).
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Impact on Enterprise Roles
            </div>
            <p className="text-[11px] leading-relaxed">
              This will automatically unbind this privilege from all {permission._count?.roles || permission.roles?.length || 0} role(s) currently configured with it. System audit logs will capture this action.
            </p>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? "Deleting..." : "Confirm & Delete"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 10. EDIT ROLE APPROVAL PRIVILEGES & DoA MODAL
// -------------------------------------------------------------
export function EditApprovalPrivilegesModal({
  isOpen,
  onClose,
  role,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  role: Role | null;
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [approvalLevel, setApprovalLevel] = useState<number>(role?.approvalLevel || 1);
  const [isUnlimited, setIsUnlimited] = useState<boolean>(role?.financialLimit === null);
  const [financialLimit, setFinancialLimit] = useState<string>(
    role?.financialLimit !== null && role?.financialLimit !== undefined
      ? String(role.financialLimit)
      : "0"
  );
  const [canApprove, setCanApprove] = useState<boolean>(role?.canApprove || false);
  const [canReject, setCanReject] = useState<boolean>(role?.canReject || false);
  const [canRequestRevision, setCanRequestRevision] = useState<boolean>(role?.canRequestRevision || false);
  const [canDelegate, setCanDelegate] = useState<boolean>(role?.canDelegate || false);
  const [canEscalate, setCanEscalate] = useState<boolean>(role?.canEscalate || false);
  const [departmentScope, setDepartmentScope] = useState<string>(role?.departmentScope || "ALL");

  if (!isOpen || !role) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const limitVal = isUnlimited ? null : parseFloat(financialLimit) || 0;

    const res = await updateRoleApprovalPrivileges(role.id, {
      approvalLevel,
      canApprove,
      canReject,
      canRequestRevision,
      canDelegate,
      canEscalate,
      departmentScope,
      financialLimit: limitVal,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to update privileges.");
    } else {
      if (onSuccess) onSuccess();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Configure Approval Privileges &amp; DoA</h3>
              <p className="text-xs text-gray-500 font-mono">{role.name} ({role.code || "N/A"})</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 font-bold p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          {/* Approval Level */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Delegation of Authority (DoA) Approval Tier
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[
                { lvl: 1, label: "L1: Originator", desc: "Field Operatives & Storekeepers" },
                { lvl: 2, label: "L2: Reviewer", desc: "Site Engineers & Section Accountants" },
                { lvl: 3, label: "L3: Manager", desc: "PMs & Department Heads" },
                { lvl: 4, label: "L4: Director", desc: "Corporate & Commercial Directors" },
                { lvl: 5, label: "L5: Executive", desc: "Managing Director / GM (Statutory)" },
              ].map((tier) => (
                <button
                  key={tier.lvl}
                  type="button"
                  onClick={() => setApprovalLevel(tier.lvl)}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    approvalLevel === tier.lvl
                      ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold ring-2 ring-blue-500/20"
                      : "border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  <div className="text-xs font-bold">{tier.label}</div>
                  <div className="text-[10px] text-gray-500 line-clamp-1 mt-0.5">{tier.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Financial Ceiling */}
          <div className="bg-gray-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Banknote className="w-4 h-4 text-emerald-600" />
                Financial Sign-Off Ceiling (ETB)
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-600 dark:text-gray-400">
                <input
                  type="checkbox"
                  checked={isUnlimited}
                  onChange={(e) => setIsUnlimited(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Unlimited Authority</span>
              </label>
            </div>

            {!isUnlimited ? (
              <div>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={financialLimit}
                  onChange={(e) => setFinancialLimit(e.target.value)}
                  placeholder="e.g. 5000000"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {[50000, 250000, 500000, 1000000, 2000000, 5000000, 12000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFinancialLimit(String(preset))}
                      className="px-2 py-0.5 text-[10px] font-mono rounded bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300"
                    >
                      {(preset / 1000000 >= 1 ? `${preset / 1000000}M` : `${preset / 1000}k`)} ETB
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Uninhibited financial sign-off ceiling (Executive Board &amp; Treasury Level).
              </div>
            )}
          </div>

          {/* Action Privileges */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-2">
              Permitted Approval Actions
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canApprove}
                  onChange={(e) => setCanApprove(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400">Can Approve (Sign-Off)</div>
                  <div className="text-[11px] text-gray-500">Authorize transactions within DoA ceiling</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canReject}
                  onChange={(e) => setCanReject(e.target.checked)}
                  className="mt-0.5 rounded text-rose-600 focus:ring-rose-500"
                />
                <div>
                  <div className="font-bold text-rose-700 dark:text-rose-400">Can Reject</div>
                  <div className="text-[11px] text-gray-500">Formally reject with mandatory remarks</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canRequestRevision}
                  onChange={(e) => setCanRequestRevision(e.target.checked)}
                  className="mt-0.5 rounded text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <div className="font-bold text-amber-700 dark:text-amber-400">Can Request Revision</div>
                  <div className="text-[11px] text-gray-500">Send back to initiator for amendments</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canDelegate}
                  onChange={(e) => setCanDelegate(e.target.checked)}
                  className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <div className="font-bold text-indigo-700 dark:text-indigo-400">Can Delegate Authority</div>
                  <div className="text-[11px] text-gray-500">Delegate signing privileges to proxy</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer col-span-1 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={canEscalate}
                  onChange={(e) => setCanEscalate(e.target.checked)}
                  className="mt-0.5 rounded text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <div className="font-bold text-sky-700 dark:text-sky-400">Can Escalate</div>
                  <div className="text-[11px] text-gray-500">Forward item to next higher tier if ceiling is exceeded</div>
                </div>
              </label>
            </div>
          </div>

          {/* Department Scope */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
              Department Approval Scope
            </label>
            <select
              value={departmentScope}
              onChange={(e) => setDepartmentScope(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="ALL">ALL Enterprise Departments</option>
              <option value="FINANCE">Finance &amp; Treasury</option>
              <option value="COMMERCIAL">Contracts &amp; Commercial (FIDIC)</option>
              <option value="ENGINEERING">Project Delivery &amp; Site Engineering</option>
              <option value="PROCUREMENT">Procurement &amp; Sourcing</option>
              <option value="WAREHOUSE">Warehouse &amp; Logistics</option>
              <option value="EQUIPMENT">Heavy Equipment &amp; Plant</option>
              <option value="HR">Human Capital &amp; Payroll</option>
              <option value="HSE">Health, Safety &amp; Environment</option>
            </select>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? "Saving..." : "Save Approval Privileges"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 11. EDIT WORKFLOW STEP MODAL
// -------------------------------------------------------------
export function EditWorkflowStepModal({
  isOpen,
  onClose,
  step,
  allRoles,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  step: any | null;
  allRoles: Role[];
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [stepName, setStepName] = useState(step?.stepName || "");
  const [requiredRoleCode, setRequiredRoleCode] = useState(step?.requiredRoleCode || "ROLE_PMO_MGR");
  const [approvalLevel, setApprovalLevel] = useState<number>(step?.approvalLevel || 2);
  const [minAmount, setMinAmount] = useState<string>(step?.minAmount ? String(step.minAmount) : "0");
  const [maxAmount, setMaxAmount] = useState<string>(step?.maxAmount ? String(step.maxAmount) : "");
  const [isUnlimitedMax, setIsUnlimitedMax] = useState<boolean>(!step?.maxAmount);
  const [allowRevision, setAllowRevision] = useState<boolean>(step?.allowRevision !== false);
  const [allowDelegation, setAllowDelegation] = useState<boolean>(step?.allowDelegation !== false);
  const [isMandatory, setIsMandatory] = useState<boolean>(step?.isMandatory !== false);

  if (!isOpen || !step) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const maxVal = isUnlimitedMax ? null : parseFloat(maxAmount) || null;
    const minVal = parseFloat(minAmount) || 0;

    const res = await updateWorkflowStep(step.id, {
      stepName,
      requiredRoleCode,
      approvalLevel,
      minAmount: minVal,
      maxAmount: maxVal,
      allowRevision,
      allowDelegation,
      isMandatory,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to update workflow step.");
    } else {
      if (onSuccess) onSuccess();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Edit Workflow Step #{step.stepNumber}</h3>
              <p className="text-xs text-gray-500 font-mono">{step.workflow?.title || "Workflow"}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 font-bold p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
              Step Title / Designation
            </label>
            <input
              type="text"
              required
              value={stepName}
              onChange={(e) => setStepName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                Required Role Code
              </label>
              <select
                value={requiredRoleCode}
                onChange={(e) => setRequiredRoleCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {allRoles.map((r) => (
                  <option key={r.id} value={r.code || r.name}>
                    [{r.code || "CUSTOM"}] {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                Required Tier (L1 - L5)
              </label>
              <select
                value={approvalLevel}
                onChange={(e) => setApprovalLevel(parseInt(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value={1}>Level 1: Originator</option>
                <option value={2}>Level 2: Section Reviewer</option>
                <option value={3}>Level 3: Department Manager</option>
                <option value={4}>Level 4: Commercial/Director</option>
                <option value={5}>Level 5: Executive GM</option>
              </select>
            </div>
          </div>

          {/* Thresholds */}
          <div className="bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                Applicable Transaction Range (ETB)
              </label>
              <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUnlimitedMax}
                  onChange={(e) => setIsUnlimitedMax(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <span>No Upper Limit</span>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase">Min Threshold</label>
                <input
                  type="number"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              {!isUnlimitedMax && (
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase">Max Threshold</label>
                  <input
                    type="number"
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Flags */}
          <div className="grid grid-cols-3 gap-2 text-xs pt-1">
            <label className="flex items-center gap-2 p-2 rounded-lg border border-gray-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={allowRevision}
                onChange={(e) => setAllowRevision(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span>Allow Revision</span>
            </label>
            <label className="flex items-center gap-2 p-2 rounded-lg border border-gray-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={allowDelegation}
                onChange={(e) => setAllowDelegation(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span>Allow Delegation</span>
            </label>
            <label className="flex items-center gap-2 p-2 rounded-lg border border-gray-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isMandatory}
                onChange={(e) => setIsMandatory(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span>Mandatory Step</span>
            </label>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50"
            >
              {loading ? "Updating..." : "Save Step Configuration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 12. CREATE DELEGATION OF AUTHORITY (DoA) MODAL
// -------------------------------------------------------------
export function CreateDelegationModal({
  isOpen,
  onClose,
  allRoles,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  allRoles: Role[];
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [delegatorRole, setDelegatorRole] = useState(allRoles[0]?.code || "ROLE_FIN_DIR");
  const [assigneeRole, setAssigneeRole] = useState(allRoles[1]?.code || "ROLE_CON_MGR");
  const [reason, setReason] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [maxAmount, setMaxAmount] = useState<string>("5000000");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await createApprovalDelegation({
      delegatorRole,
      assigneeRole,
      reason,
      startDate,
      endDate,
      maxAmount: maxAmount ? parseFloat(maxAmount) : null,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.message || "Failed to create delegation.");
    } else {
      if (onSuccess) onSuccess();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
        <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
              <ShieldPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Grant Delegation of Authority (DoA)</h3>
              <p className="text-xs text-gray-500">Formal proxy appointment with audit trail</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 font-bold p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                Principal (Delegator Role)
              </label>
              <select
                value={delegatorRole}
                onChange={(e) => setDelegatorRole(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-semibold"
              >
                {allRoles.map((r) => (
                  <option key={r.id} value={r.code || r.name}>
                    [{r.code || "CUSTOM"}] {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                Acting Proxy (Assignee Role)
              </label>
              <select
                value={assigneeRole}
                onChange={(e) => setAssigneeRole(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-semibold"
              >
                {allRoles.map((r) => (
                  <option key={r.id} value={r.code || r.name}>
                    [{r.code || "CUSTOM"}] {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
              Delegation Reason &amp; Executive Authorization Reference
            </label>
            <textarea
              required
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Standing delegation for routine site procurement & IPC review during annual leave..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                Effective Start Date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                Expiry End Date
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
              Delegated Financial Ceiling (ETB)
            </label>
            <input
              type="number"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              placeholder="e.g. 5000000 (leave blank for unconstrained)"
              className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm disabled:opacity-50"
            >
              {loading ? "Activating..." : "Authorize Delegation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

