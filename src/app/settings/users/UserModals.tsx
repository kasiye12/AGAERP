"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  User,
  Shield,
  Key,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Building2,
  Phone,
  Mail,
  DollarSign,
  Briefcase,
  Copy,
  Lock,
  UserCheck,
  FileText,
  BadgeCheck,
} from "lucide-react";
import {
  createERPUser,
  updateERPUser,
  resetERPUserPassword,
  assignUserProjects,
} from "./actions";
import { CompanyLogo } from "@/components/common/CompanyLogo";

export const ERP_DEPARTMENTS = [
  "Executive Directorate",
  "Project Operations & Engineering",
  "Commercial & Quantity Surveying",
  "Finance & Treasury Directorate",
  "Finance & Accounts",
  "Procurement & Logistics",
  "Equipment & Fleet Directorate",
  "Warehousing & Materials",
  "Health, Safety & Environment (HSE)",
  "Audit & Supervision Directorate",
  "Information Technology & Systems",
];

// ========================================================
// 1. CREATE USER MODAL
// ========================================================
export function CreateUserModal({
  isOpen,
  onClose,
  roles,
}: {
  isOpen: boolean;
  onClose: () => void;
  roles: any[];
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const res = await createERPUser(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to create user.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-xs">
              <UserCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Provision New ERP User</h2>
              <p className="text-xs text-blue-100">
                Create staff credentials and assign RBAC delegation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Username *
              </label>
              <input
                type="text"
                name="username"
                required
                placeholder="e.g. jdoe"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Initial Password *
              </label>
              <input
                type="password"
                name="password"
                required
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                First Name *
              </label>
              <input
                type="text"
                name="firstName"
                required
                placeholder="e.g. Abebe"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Last Name *
              </label>
              <input
                type="text"
                name="lastName"
                required
                placeholder="e.g. Kebede"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Corporate Email
              </label>
              <input
                type="email"
                name="email"
                placeholder="user@tntconstruction.com"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Phone Number
              </label>
              <input
                type="text"
                name="phoneNumber"
                placeholder="+251 911 000 000"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Staff ID
              </label>
              <input
                type="text"
                name="staffId"
                placeholder="e.g. TNT/ENG/1045"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                System Role *
              </label>
              <select
                name="roleId"
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              >
                <option value="">Select an RBAC Role...</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Department
              </label>
              <select
                name="department"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              >
                <option value="">Select Department...</option>
                {ERP_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Job Title / Position
              </label>
              <input
                type="text"
                name="jobTitle"
                placeholder="e.g. Senior Project Manager"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Financial Sign-off Limit (ETB)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  name="approvalLimit"
                  placeholder="0.00 (Max transaction approval authority)"
                  className="w-full pl-8 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">
                  ETB
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Delegation ceiling for purchase requisitions, payment vouchers, and subcontractor IPC approvals.
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Administrative Notes
              </label>
              <textarea
                name="notes"
                rows={2}
                placeholder="Duty station, security clearance, or site assignment remarks..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 text-white shadow-md shadow-indigo-500/25 transition-all disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 2. EDIT USER MODAL
// ========================================================
export function EditUserModal({
  user,
  isOpen,
  onClose,
  roles,
}: {
  user: any;
  isOpen: boolean;
  onClose: () => void;
  roles: any[];
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !user) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("id", user.id);
    const res = await updateERPUser(formData);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to update user.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center font-bold text-indigo-400 text-lg">
              {user.firstName?.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-bold">Edit User Profile</h2>
              <p className="text-xs text-slate-400">
                @{user.username} • {user.role?.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                First Name *
              </label>
              <input
                type="text"
                name="firstName"
                defaultValue={user.firstName}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Last Name *
              </label>
              <input
                type="text"
                name="lastName"
                defaultValue={user.lastName}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Corporate Email
              </label>
              <input
                type="email"
                name="email"
                defaultValue={user.email || ""}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Phone Number
              </label>
              <input
                type="text"
                name="phoneNumber"
                defaultValue={user.phoneNumber || ""}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Staff ID
              </label>
              <input
                type="text"
                name="staffId"
                defaultValue={user.staffId || ""}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                System Role *
              </label>
              <select
                name="roleId"
                defaultValue={user.roleId}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Department
              </label>
              <select
                name="department"
                defaultValue={user.department || ""}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              >
                <option value="">Select Department...</option>
                {ERP_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Job Title / Position
              </label>
              <input
                type="text"
                name="jobTitle"
                defaultValue={user.jobTitle || ""}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Financial Sign-off Limit (ETB)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  name="approvalLimit"
                  defaultValue={user.approvalLimit || 0}
                  className="w-full pl-8 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">
                  ETB
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-6">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={user.isActive}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                <span className="ml-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Account Active & Enabled
                </span>
              </label>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Administrative Notes
              </label>
              <textarea
                name="notes"
                rows={2}
                defaultValue={user.notes || ""}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/25 transition-all disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 3. RESET PASSWORD MODAL
// ========================================================
export function ResetPasswordModal({
  user,
  isOpen,
  onClose,
}: {
  user: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !user) return null;

  function generatePassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    let gen = "";
    for (let i = 0; i < 10; i++) {
      gen += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(gen);
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await resetERPUserPassword(user.id, password);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to reset password.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Key className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">Reset Password</h2>
              <p className="text-xs text-amber-100">User: @{user.username}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <p className="text-sm text-slate-600 dark:text-slate-400">
            Set a new temporary password for <strong>{user.firstName} {user.lastName}</strong>.
            The user should change this upon their next sign-in.
          </p>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                New Password
              </label>
              <button
                type="button"
                onClick={generatePassword}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
              >
                Generate Strong
              </button>
            </div>
            <div className="relative">
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter or generate password"
                required
                className="w-full px-3 py-2 pr-10 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-hidden"
              />
              {password && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="absolute right-2 top-2 p-1 text-slate-400 hover:text-indigo-600 transition-colors"
                  title="Copy password"
                >
                  {copied ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
            {copied && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                Password copied to clipboard!
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-500/25 disabled:opacity-50"
            >
              {loading ? "Updating..." : "Confirm Reset"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 4. USER PERMISSIONS MODAL
// ========================================================
export function UserPermissionsModal({
  user,
  isOpen,
  onClose,
}: {
  user: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !user) return null;

  const permissions = user.role?.permissions || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white flex items-center justify-between border-b border-indigo-800/40">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-400/30">
              <Shield className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-bold">Assigned RBAC Privileges</h2>
              <p className="text-xs text-slate-400">
                {user.firstName} {user.lastName} • {user.role?.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-slate-500">
                Role Category
              </span>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {user.role?.category}
              </p>
            </div>
            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-slate-500">
                Financial Sign-off Limit
              </span >
              <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                {user.approvalLimit
                  ? `ETB ${user.approvalLimit.toLocaleString()}`
                  : "Unlimited Authority"}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 mb-2">
              Granted Module Access & Permissions ({permissions.length})
            </h3>
            {permissions.length === 0 ? (
              <p className="text-sm text-slate-500 italic p-4 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                This role has general operational access with no fine-grained restriction overrides.
              </p>
            ) : (
              <div className="space-y-2">
                {permissions.map((p: any) => (
                  <div
                    key={p.id}
                    className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-900 dark:text-white">
                          {p.name}
                        </span>
                        {p.isSensitive && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                            CRITICAL
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {p.description || "System authority grant"}
                      </p>
                    </div>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold">
                      {p.module} • {p.action}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-bold rounded-xl bg-slate-900 hover:bg-black dark:bg-slate-700 dark:hover:bg-slate-600 text-white transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ========================================================
// 5. OFFICIAL STAFF AUTHORIZATION CARD & FORM OF-057 (PRINTABLE)
// ========================================================
export function OfficialStaffAuthorizationCardModal({
  user,
  isOpen,
  onClose,
}: {
  user: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !user) return null;

  function handlePrint() {
    window.print();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full my-8 border border-slate-300 overflow-hidden flex flex-col">
        {/* Modal Toolbar (hidden in print) */}
        <div className="no-print px-6 py-3 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BadgeCheck className="w-5 h-5 text-indigo-400" />
            <span className="text-sm font-bold">
              Official ERP Authorization Card — Form OF/TNT/IT/009 (OF-057)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form OF-057</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Form OF-057 */}
        <div className="printable-sheet p-8 sm:p-12 space-y-6 bg-white text-slate-900 font-sans">
          {/* Header Block */}
          <div className="border-b-2 border-slate-900 pb-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <CompanyLogo size={64} className="shadow-md shrink-0" />
                <div>
                  <h1 className="text-xl font-black tracking-tight text-slate-950 uppercase">
                    ቲ ኤን ቲ ኮንስትራክሽን እና ትሬዲንግ
                  </h1>
                  <h2 className="text-base font-extrabold text-slate-800 tracking-wide">
                    TNT CONSTRUCTION &amp; TRADING S.C.
                  </h2>
                  <p className="text-xs text-slate-600 font-serif">
                    IT Systems &amp; Enterprise Governance Directorate • Head Office, Addis Ababa, Ethiopia
                  </p>
                </div>
              </div>
              <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5 text-xs font-mono">
                <div className="font-bold text-slate-900">FORM OF-057</div>
                <div className="text-slate-600">DOC: OF/TNT/IT/009</div>
                <div className="text-slate-600">ISSUE: 03 • 2026</div>
                <div className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold uppercase inline-block mt-1">
                  SECURITY: RESTRICTED
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-center">
              <h3 className="text-base font-black uppercase tracking-wider text-slate-900">
                የስርዓት ተጠቃሚ ፈቃድ እና የደህንነት መታወቂያ ሰነድ
              </h3>
              <h4 className="text-sm font-bold text-indigo-900 uppercase tracking-wide">
                ENTERPRISE ERP ACCESS AUTHORIZATION &amp; STAFF CREDENTIAL PASS
              </h4>
            </div>
          </div>

          {/* User Badge Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-slate-50 rounded-2xl border-2 border-slate-300">
            {/* Left Photo & ID Column */}
            <div className="flex flex-col items-center justify-center text-center p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
              <div className="w-28 h-28 rounded-2xl bg-gradient-to-tr from-slate-800 to-indigo-900 text-white flex items-center justify-center text-4xl font-black border-4 border-white shadow-md mb-3">
                {user.firstName?.charAt(0)}
                {user.lastName?.charAt(0)}
              </div>
              <span className="text-base font-black text-slate-950">
                {user.firstName} {user.lastName}
              </span>
              <span className="text-xs font-mono font-bold text-indigo-600">
                @{user.username}
              </span>
              <span className="mt-2 text-xs px-2.5 py-0.5 bg-slate-900 text-white rounded-full font-bold">
                {user.staffId || "TNT/EMP/1000"}
              </span>

              {/* Barcode SVG */}
              <div className="mt-4 w-full flex flex-col items-center">
                <div className="flex items-center gap-[2px] h-8 justify-center">
                  {[4, 2, 5, 2, 3, 6, 2, 4, 2, 5, 3, 2, 4, 6, 2, 3, 5, 2].map((w, i) => (
                    <div
                      key={i}
                      className="bg-slate-900 h-full"
                      style={{ width: `${w}px` }}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-mono tracking-widest text-slate-500 mt-1">
                  *TNT-ERP-{user.username.toUpperCase()}*
                </span>
              </div>
            </div>

            {/* Middle & Right Details Column */}
            <div className="md:col-span-2 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    Job Title / Position
                  </span>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {user.jobTitle || "Executive Officer"}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    Assigned Department
                  </span>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {user.department || "Operations Directorate"}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    Assigned RBAC Role
                  </span>
                  <p className="text-sm font-extrabold text-indigo-700 mt-0.5">
                    {user.role?.name} ({user.role?.category})
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    Account Status
                  </span>
                  <p className="text-sm font-extrabold text-emerald-700 mt-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                    <span>{user.isActive ? "ACTIVE & AUTHORIZED" : "SUSPENDED"}</span>
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    Contact Email
                  </span>
                  <p className="text-xs font-mono text-slate-800 mt-0.5">
                    {user.email || "N/A"}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    Telephone
                  </span>
                  <p className="text-xs font-mono text-slate-800 mt-0.5">
                    {user.phoneNumber || "+251 911 000 000"}
                  </p>
                </div>
              </div>

              {/* Financial Delegation Authority Block */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                <span className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wider block">
                  የፋይናንስ ፈቃድ ጣሪያ • FINANCIAL APPROVAL DELEGATION CEILING
                </span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-black text-amber-950 font-mono">
                    {user.approvalLimit
                      ? `ETB ${user.approvalLimit.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                      : "UNLIMITED CORPORATE DISCRETION"}
                  </span>
                  <span className="text-xs font-semibold text-amber-800">
                    Max Sign-off per Single Voucher
                  </span>
                </div>
              </div>

              {/* Security & Access Scope */}
              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <strong>Security Clearance:</strong> Authorized to perform certified transactions under FIDIC Subcontract, Ethiopian Public Procurement (FPPA), and statutory ERCA/MoR tax regulations.
                </p>
                <p>
                  <strong>Duty Station / Remarks:</strong> {user.notes || "Standard enterprise deployment."}
                </p>
              </div>
            </div>
          </div>

          {/* Module Privileges Matrix */}
          <div>
            <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-2">
              Authorized Operational Subsystems &amp; Clearance Level
            </h5>
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-700">
                  <th className="p-2 border-r border-slate-300">Subsystem / Module</th>
                  <th className="p-2 border-r border-slate-300">Authorization Scope</th>
                  <th className="p-2 border-r border-slate-300">Max Transaction Limit</th>
                  <th className="p-2">Compliance Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-2 font-semibold border-r border-slate-300">Subcontracts &amp; IPC Certification</td>
                  <td className="p-2 border-r border-slate-300">Certify &amp; Deduct (Form OF-055 / OF-056)</td>
                  <td className="p-2 border-r border-slate-300 font-mono">ETB {user.approvalLimit?.toLocaleString() || "Unlimited"}</td>
                  <td className="p-2 text-emerald-700 font-bold">Compliant (FIDIC Cl. 14)</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold border-r border-slate-300">Finance &amp; Treasury Disbursals</td>
                  <td className="p-2 border-r border-slate-300">Payment Vouchers (PV-01) &amp; WHT</td>
                  <td className="p-2 border-r border-slate-300 font-mono">ETB {user.approvalLimit?.toLocaleString() || "Unlimited"}</td>
                  <td className="p-2 text-emerald-700 font-bold">Audited (IFRS / GAAP)</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold border-r border-slate-300">Procurement &amp; Materials Stores</td>
                  <td className="p-2 border-r border-slate-300">Purchase Orders &amp; Store Requisitions (M-19)</td>
                  <td className="p-2 border-r border-slate-300 font-mono">Full Authority</td>
                  <td className="p-2 text-emerald-700 font-bold">Standard ERP</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Institutional Circular Stamp SVG & 3-Tier Sign-off Matrix */}
          <div className="pt-4 border-t-2 border-slate-900 grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
            {/* SVG Verification Seal */}
            <div className="flex justify-center md:justify-start">
              <svg width="120" height="120" viewBox="0 0 140 140" className="text-indigo-900">
                <circle cx="70" cy="70" r="66" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="70" cy="70" r="58" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                <circle cx="70" cy="70" r="38" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path
                  id="userStampPath"
                  d="M 22,70 A 48,48 0 1,1 118,70 A 48,48 0 1,1 22,70"
                  fill="none"
                />
                <text className="text-[8px] font-black tracking-widest uppercase" fill="currentColor">
                  <textPath href="#userStampPath" startOffset="5%">
                    ★ TNT CONSTRUCTION &amp; TRADING ★ ERP USER AUTH
                  </textPath>
                </text>
                <text x="70" y="65" textAnchor="middle" className="text-[7px] font-bold" fill="currentColor">
                  የስርዓት ተጠቃሚ
                </text>
                <text x="70" y="75" textAnchor="middle" className="text-[6px] font-bold" fill="currentColor">
                  ማረጋገጫ ማህተም
                </text>
                <text x="70" y="85" textAnchor="middle" className="text-[6px] font-mono font-bold" fill="currentColor">
                  ISO 27001
                </text>
              </svg>
            </div>

            {/* 3 Sign-off Columns */}
            <div className="space-y-6 text-center text-xs">
              <div className="font-bold text-slate-800 uppercase">IT Systems Director</div>
              <div className="border-b border-dashed border-slate-400 pb-1 font-serif italic text-slate-600">
                Solomon Kebede, MSc.
              </div>
              <div className="text-[10px] text-slate-500">Sign &amp; Date</div>
            </div>

            <div className="space-y-6 text-center text-xs">
              <div className="font-bold text-slate-800 uppercase">HR &amp; Personnel Lead</div>
              <div className="border-b border-dashed border-slate-400 pb-1 font-serif italic text-slate-600">
                Tigist Wolde, BA.
              </div>
              <div className="text-[10px] text-slate-500">Sign &amp; Date</div>
            </div>

            <div className="space-y-6 text-center text-xs">
              <div className="font-bold text-slate-800 uppercase">Managing Director</div>
              <div className="border-b border-dashed border-slate-400 pb-1 font-serif italic text-slate-600">
                Executive Endorsement
              </div>
              <div className="text-[10px] text-slate-500">Corporate Seal &amp; Date</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ========================================================
// 6. ASSIGN USER PROJECTS MODAL
// ========================================================
export function AssignUserProjectsModal({
  isOpen,
  onClose,
  user,
  allProjects,
}: {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  allProjects: any[];
}) {
  const router = useRouter();
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && user) {
      setSelectedProjectIds(user.projectsManaged?.map((p: any) => p.id) || []);
      setError(null);
      setSearchQuery("");
    }
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const filteredProjects = allProjects.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.status && p.status.toLowerCase().includes(q))
    );
  });

  const toggleProject = (projectId: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await assignUserProjects(user.id, selectedProjectIds);
    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to update project assignments.");
    } else {
      router.refresh();
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-xs">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">Assigned Projects Portfolio</h2>
              <p className="text-xs text-blue-100">
                {user.firstName} {user.lastName} • @{user.username}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Info */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-3">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select the construction projects managed or led by this user. Changes will update project leadership in the portfolio.
          </p>

          <input
            type="text"
            placeholder="Filter projects by code, name, or status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Form Body - Projects Checkboxes */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-2">
          {filteredProjects.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No construction projects match your query.
            </div>
          ) : (
            filteredProjects.map((p) => {
              const isChecked = selectedProjectIds.includes(p.id);
              const isManagedByOther =
                p.managerId && p.managerId !== user.id;

              return (
                <div
                  key={p.id}
                  onClick={() => toggleProject(p.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                    isChecked
                      ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pointer-events-none">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                          {p.code}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {p.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>Status: <strong className="text-slate-600 dark:text-slate-300">{p.status}</strong></span>
                        {isManagedByOther && !isChecked && (
                          <span className="text-amber-600 dark:text-amber-400">
                            (Currently assigned to another manager)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Sticky Actions */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {selectedProjectIds.length} project(s) assigned
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-xs font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs disabled:opacity-50"
              >
                {loading ? "Updating..." : "Save Assigned Projects"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

