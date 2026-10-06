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
  Users
} from "lucide-react";
import {
  createEnterpriseRole,
  updateEnterpriseRole,
  cloneRole,
  assignUserRole
} from "./actions";

interface Permission {
  id: string;
  name: string;
  code: string | null;
  module: string;
  action: string;
  isSensitive: boolean;
  description: string | null;
}

interface Role {
  id: string;
  name: string;
  code: string | null;
  category: string;
  financialLimit: number | null;
  isProtected: boolean;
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
