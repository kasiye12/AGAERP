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
  AlertCircle,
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
  Package,
  ArrowLeftRight,
  ShoppingCart,
  Truck,
  Scale,
  Users,
  Check,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Sliders,
  Star,
} from "lucide-react";
import {
  createERPUser,
  updateERPUser,
  resetERPUserPassword,
  assignUserProjects,
  assignUserProjectsWithPermissions,
  getUserProjectAssignmentConfigs,
} from "./actions";
import { PROJECT_ROLES, TASK_PERMISSION_DEFS, ProjectAssignmentConfig } from "@/lib/projectAccessConstants";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";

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
// ========================================================
// 1. CREATE USER MODAL (HR INTEGRATED)
// ========================================================
export function CreateUserModal({
  isOpen,
  onClose,
  roles,
  employees = [],
  existingUsers = [],
}: {
  isOpen: boolean;
  onClose: () => void;
  roles: any[];
  employees?: any[];
  existingUsers?: any[];
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Integration modes: "existing" (select from HR) or "new" (register new HR employee + create user)
  const [integrationMode, setIntegrationMode] = useState<"existing" | "new">("existing");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  
  // Controlled fields for auto-sync
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [staffId, setStaffId] = useState("");
  const [department, setDepartment] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [basicSalary, setBasicSalary] = useState("25000");
  const [employmentType, setEmploymentType] = useState("PERMANENT");
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setDuplicateWarning(null);
      setSelectedEmployeeId("");
      setFirstName("");
      setLastName("");
      setStaffId("");
      setDepartment("");
      setJobTitle("");
      setUsername("");
      setEmail("");
      setPhoneNumber("");
      setIntegrationMode("existing");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  function handleSelectEmployee(empId: string) {
    setSelectedEmployeeId(empId);
    setError(null);
    setDuplicateWarning(null);

    if (!empId) {
      setFirstName("");
      setLastName("");
      setStaffId("");
      setDepartment("");
      setJobTitle("");
      setUsername("");
      return;
    }

    const emp = employees.find((e) => e.id === empId);
    if (!emp) return;

    // Check if this employee already has an active user account
    const existing = existingUsers.find(
      (u) =>
        u.staffId === emp.employeeCode ||
        (u.firstName?.toLowerCase() === emp.firstName?.toLowerCase() &&
          u.lastName?.toLowerCase() === emp.lastName?.toLowerCase())
    );

    if (existing) {
      setDuplicateWarning(
        `⚠️ Warning: ${emp.firstName} ${emp.lastName} (${emp.employeeCode}) already has an active login account (@${existing.username}). To avoid duplicates, please edit their existing account instead of creating a new one.`
      );
    }

    setFirstName(emp.firstName || "");
    setLastName(emp.lastName || "");
    setStaffId(emp.employeeCode || "");
    setDepartment(emp.department || "");
    setJobTitle(emp.position || "");

    // Suggest clean username: firstname.lastname
    const cleanFirst = (emp.firstName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const cleanLast = (emp.lastName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    setUsername(`${cleanFirst}.${cleanLast}`);
  }

  function handleSwitchToNew() {
    setIntegrationMode("new");
    setSelectedEmployeeId("");
    setDuplicateWarning(null);
    setFirstName("");
    setLastName("");
    setStaffId(`EMP-TNT-${Math.floor(100 + Math.random() * 900)}`);
    setDepartment("Project Operations & Engineering");
    setJobTitle("Site Engineer");
    setUsername("");
  }

  function handleSwitchToExisting() {
    setIntegrationMode("existing");
    setDuplicateWarning(null);
    setStaffId("");
    setFirstName("");
    setLastName("");
    setUsername("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (duplicateWarning) {
      setError("Cannot provision user: this employee already has an active user account.");
      return;
    }
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("employeeMode", integrationMode);
    if (selectedEmployeeId) {
      formData.append("employeeId", selectedEmployeeId);
    }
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-xs">
              <UserCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Provision New ERP User</h2>
              <p className="text-xs text-blue-100">
                Integrated with Master HR Employee List &amp; RBAC Security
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

        {/* Integration Mode Switcher */}
        <div className="px-6 pt-4 pb-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSwitchToExisting}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                integrationMode === "existing"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Link Existing HR Employee</span>
            </button>
            <button
              type="button"
              onClick={handleSwitchToNew}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                integrationMode === "new"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register New Employee First</span>
            </button>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            {employees.length} Active Staff in HR
          </span>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {duplicateWarning && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{duplicateWarning}</span>
            </div>
          )}

          {/* HR INTEGRATION SECTION */}
          {integrationMode === "existing" ? (
            <div className="p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-3">
              <div>
                <label className="block text-xs font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Select Employee from HR List *</span>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-normal">
                    Prevents duplicate employee registration
                  </span>
                </label>
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => handleSelectEmployee(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
                >
                  <option value="">-- Choose registered HR employee ({employees.length} available) --</option>
                  {employees.map((emp) => {
                    const hasUser = existingUsers.some(
                      (u) =>
                        u.staffId === emp.employeeCode ||
                        (u.firstName?.toLowerCase() === emp.firstName?.toLowerCase() &&
                          u.lastName?.toLowerCase() === emp.lastName?.toLowerCase())
                    );
                    return (
                      <option key={emp.id} value={emp.id}>
                        {emp.employeeCode} • {emp.firstName} {emp.lastName} — {emp.department} ({emp.position}) {hasUser ? "⚠️ [Has User Account]" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedEmployeeId && (
                <div className="p-3 bg-white dark:bg-slate-800/80 rounded-lg border border-indigo-200 dark:border-indigo-800 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {firstName} {lastName}
                      </span>
                      <span className="text-slate-500 text-[11px] block">
                        Code: {staffId} • {jobTitle} • {department}
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                    HR Synchronized
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/20 space-y-3">
              <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200 font-bold text-xs">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>Employee is Not Registered: HR Dual-Registration Mode</span>
              </div>
              <p className="text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">
                The employee is not currently in the HR Employee List. The system will first create their permanent HR employee record with statutory employment details, and then link this user account to that employee.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Employee Code *
                  </label>
                  <input
                    type="text"
                    name="staffId"
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    required
                    placeholder="e.g. EMP-TNT-106"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Basic Salary (ETB) *
                  </label>
                  <input
                    type="number"
                    name="basicSalary"
                    value={basicSalary}
                    onChange={(e) => setBasicSalary(e.target.value)}
                    required
                    placeholder="25000"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Employment Type
                  </label>
                  <select
                    name="employmentType"
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="PERMANENT">Permanent Staff</option>
                    <option value="CONTRACT">Contract Project Staff</option>
                    <option value="TEMPORARY">Temporary / Casual</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* EMPLOYEE IDENTITY FIELDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                First Name *
              </label>
              <input
                type="text"
                name="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                readOnly={integrationMode === "existing" && !!selectedEmployeeId}
                placeholder="e.g. Abebe"
                className={`w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all ${
                  integrationMode === "existing" && selectedEmployeeId
                    ? "bg-slate-100 dark:bg-slate-800/50 cursor-not-allowed"
                    : "bg-white dark:bg-slate-800"
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Last Name *
              </label>
              <input
                type="text"
                name="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                readOnly={integrationMode === "existing" && !!selectedEmployeeId}
                placeholder="e.g. Kebede"
                className={`w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all ${
                  integrationMode === "existing" && selectedEmployeeId
                    ? "bg-slate-100 dark:bg-slate-800/50 cursor-not-allowed"
                    : "bg-white dark:bg-slate-800"
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Department *
              </label>
              <select
                name="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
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
                Job Title / Position *
              </label>
              <input
                type="text"
                name="jobTitle"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                required
                placeholder="e.g. Senior Project Manager"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
              />
            </div>
            {integrationMode === "existing" && (
              <input type="hidden" name="staffId" value={staffId} />
            )}
          </div>

          {/* USER ACCOUNT CREDENTIALS */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-indigo-600" />
              <span>Login Credentials &amp; Access Roles</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  name="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="e.g. abebe.kebede"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all font-mono"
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
                  System Role (RBAC) *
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
                  Financial Sign-off Limit (ETB)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    name="approvalLimit"
                    placeholder="0.00 (Max transaction authority)"
                    className="w-full pl-8 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">
                    ETB
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Corporate Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@enterprise.et"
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
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+251 911 000 000"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Administrative Notes / Duty Assignment
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Duty station, security clearance, or site assignment remarks..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden transition-all"
                />
              </div>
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
              disabled={loading || !!duplicateWarning}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 text-white shadow-md shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <span>Processing...</span>
              ) : integrationMode === "new" ? (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Register Employee &amp; Create User</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Link Employee &amp; Create User</span>
                </>
              )}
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
  const settings = useCompanySettings();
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
              Official ERP Authorization Card — Form OF/AGA/IT/009 (OF-057)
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
                    {settings.companyNameAm}
                  </h1>
                  <h2 className="text-base font-extrabold text-slate-800 tracking-wide">
                    {settings.companyNameEn}
                  </h2>
                  <p className="text-xs text-slate-600 font-serif">
                    IT Systems &amp; Enterprise Governance Directorate • {settings.address}
                  </p>
                </div>
              </div>
              <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5 text-xs font-mono">
                <div className="font-bold text-slate-900">FORM OF-057</div>
                <div className="text-slate-600">DOC: OF/AGA/IT/009</div>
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
                {user.staffId || "AGA/EMP/1000"}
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
                  *AGA-ERP-{user.username.toUpperCase()}*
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
                    ★ {settings.companyNameEn} ★ USER AUTH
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
// 6. ASSIGN USER PROJECTS MODAL (MULTI-PROJECT & TASK-BASED PERMISSIONS)
// ========================================================
interface AssignmentConfigItem {
  projectId: string;
  projectCode: string;
  projectName: string;
  projectStatus: string;
  projectLocation?: string;
  projectRole: string;
  isPrimary: boolean;
  canMaterialRequests: boolean;
  canMaterialTransfers: boolean;
  canPurchaseRequests: boolean;
  canEquipmentRequests: boolean;
  canQualityReports: boolean;
  canSiteDiary: boolean;
  canMeasurements: boolean;
  canSubcontractors: boolean;
  canViewFinancials: boolean;
  isExpanded: boolean;
}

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
  const [assignments, setAssignments] = useState<AssignmentConfigItem[]>([]);
  const [addSearchQuery, setAddSearchQuery] = useState("");
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load existing assignments when modal opens
  useEffect(() => {
    if (!isOpen || !user) return;
    setError(null);
    setAddSearchQuery("");
    setIsAddingProject(false);

    let isMounted = true;
    async function loadData() {
      setFetching(true);
      try {
        const res = await getUserProjectAssignmentConfigs(user.id);
        if (isMounted && res.success && res.assignments && res.assignments.length > 0) {
          setAssignments(
            res.assignments.map((a: any) => ({
              projectId: a.projectId,
              projectCode: a.projectCode,
              projectName: a.projectName,
              projectStatus: a.projectStatus,
              projectLocation: a.projectLocation,
              projectRole: a.projectRole || "PROJECT_COORDINATOR",
              isPrimary: Boolean(a.isPrimary),
              canMaterialRequests: a.canMaterialRequests !== false,
              canMaterialTransfers: Boolean(a.canMaterialTransfers),
              canPurchaseRequests: a.canPurchaseRequests !== false,
              canEquipmentRequests: Boolean(a.canEquipmentRequests),
              canQualityReports: Boolean(a.canQualityReports),
              canSiteDiary: Boolean(a.canSiteDiary),
              canMeasurements: Boolean(a.canMeasurements),
              canSubcontractors: Boolean(a.canSubcontractors),
              canViewFinancials: Boolean(a.canViewFinancials),
              isExpanded: false,
            }))
          );
        } else if (isMounted) {
          // Fallback to user.projectAssignments or user.projectsManaged
          const initial: AssignmentConfigItem[] = [];
          if (user.projectAssignments && user.projectAssignments.length > 0) {
            user.projectAssignments.forEach((pa: any) => {
              initial.push({
                projectId: pa.project?.id || pa.projectId,
                projectCode: pa.project?.code || "PRJ",
                projectName: pa.project?.name || "Project",
                projectStatus: pa.project?.status || "ACTIVE",
                projectLocation: pa.project?.location,
                projectRole: pa.projectRole || "PROJECT_COORDINATOR",
                isPrimary: Boolean(pa.isPrimary),
                canMaterialRequests: pa.canMaterialRequests !== false,
                canMaterialTransfers: Boolean(pa.canMaterialTransfers),
                canPurchaseRequests: pa.canPurchaseRequests !== false,
                canEquipmentRequests: Boolean(pa.canEquipmentRequests),
                canQualityReports: Boolean(pa.canQualityReports),
                canSiteDiary: Boolean(pa.canSiteDiary),
                canMeasurements: Boolean(pa.canMeasurements),
                canSubcontractors: Boolean(pa.canSubcontractors),
                canViewFinancials: Boolean(pa.canViewFinancials),
                isExpanded: false,
              });
            });
          } else if (user.projectsManaged && user.projectsManaged.length > 0) {
            user.projectsManaged.forEach((p: any, idx: number) => {
              initial.push({
                projectId: p.id,
                projectCode: p.code,
                projectName: p.name,
                projectStatus: p.status,
                projectLocation: p.location,
                projectRole: idx === 0 ? "PROJECT_MANAGER" : "PROJECT_COORDINATOR",
                isPrimary: idx === 0,
                canMaterialRequests: true,
                canMaterialTransfers: false,
                canPurchaseRequests: true,
                canEquipmentRequests: false,
                canQualityReports: false,
                canSiteDiary: true,
                canMeasurements: true,
                canSubcontractors: false,
                canViewFinancials: true,
                isExpanded: false,
              });
            });
          }
          setAssignments(initial);
        }
      } catch (err: any) {
        console.error("Failed to load user project assignments:", err);
      } finally {
        if (isMounted) setFetching(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  // Remaining projects available to assign
  const assignedIds = new Set(assignments.map((a) => a.projectId));
  const availableProjects = allProjects.filter((p) => {
    if (assignedIds.has(p.id)) return false;
    const q = addSearchQuery.toLowerCase();
    return (
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.location && p.location.toLowerCase().includes(q))
    );
  });

  // Add project to user's portfolio
  const handleAddProject = (project: any) => {
    setAssignments((prev) => [
      ...prev,
      {
        projectId: project.id,
        projectCode: project.code,
        projectName: project.name,
        projectStatus: project.status,
        projectLocation: project.location,
        projectRole: prev.length === 0 ? "PROJECT_COORDINATOR" : "OFFICE_ENGINEER",
        isPrimary: prev.length === 0,
        canMaterialRequests: true,
        canMaterialTransfers: false,
        canPurchaseRequests: true,
        canEquipmentRequests: false,
        canQualityReports: false,
        canSiteDiary: false,
        canMeasurements: false,
        canSubcontractors: false,
        canViewFinancials: false,
        isExpanded: true,
      },
    ]);
    setIsAddingProject(false);
    setAddSearchQuery("");
  };

  // Remove project from assignments
  const handleRemoveProject = (projectId: string) => {
    setAssignments((prev) => {
      const next = prev.filter((a) => a.projectId !== projectId);
      // If we removed the primary project, make the first remaining primary
      if (next.length > 0 && !next.some((a) => a.isPrimary)) {
        next[0].isPrimary = true;
      }
      return next;
    });
  };

  // Toggle card expansion
  const toggleExpand = (projectId: string) => {
    setAssignments((prev) =>
      prev.map((a) =>
        a.projectId === projectId ? { ...a, isExpanded: !a.isExpanded } : a
      )
    );
  };

  // Update specific property on an assignment
  const updateAssignment = (projectId: string, patch: Partial<AssignmentConfigItem>) => {
    setAssignments((prev) =>
      prev.map((a) => {
        if (a.projectId !== projectId) {
          // If setting primary, ensure other assignments are not primary
          if (patch.isPrimary) {
            return { ...a, isPrimary: false };
          }
          return a;
        }
        return { ...a, ...patch };
      })
    );
  };

  // Apply quick role preset
  const applyPreset = (
    projectId: string,
    preset: "COORDINATOR" | "SITE_ENG" | "STOREKEEPER" | "PROCUREMENT" | "MANAGER"
  ) => {
    if (preset === "COORDINATOR") {
      updateAssignment(projectId, {
        projectRole: "OFFICE_ENGINEER",
        canMaterialRequests: true,
        canMaterialTransfers: false,
        canPurchaseRequests: true,
        canEquipmentRequests: true,
        canQualityReports: false,
        canSiteDiary: true,
        canMeasurements: true,
        canSubcontractors: true,
        canViewFinancials: true,
      });
    } else if (preset === "SITE_ENG") {
      updateAssignment(projectId, {
        projectRole: "SITE_ENGINEER",
        canMaterialRequests: true,
        canMaterialTransfers: false,
        canPurchaseRequests: false,
        canEquipmentRequests: true,
        canQualityReports: true,
        canSiteDiary: true,
        canMeasurements: true,
        canSubcontractors: true,
        canViewFinancials: false,
      });
    } else if (preset === "STOREKEEPER") {
      updateAssignment(projectId, {
        projectRole: "STOREKEEPER",
        canMaterialRequests: true,
        canMaterialTransfers: true,
        canPurchaseRequests: true,
        canEquipmentRequests: false,
        canQualityReports: false,
        canSiteDiary: false,
        canMeasurements: false,
        canSubcontractors: false,
        canViewFinancials: false,
      });
    } else if (preset === "PROCUREMENT") {
      updateAssignment(projectId, {
        projectRole: "PROCUREMENT_OFFICER",
        canMaterialRequests: true,
        canMaterialTransfers: false,
        canPurchaseRequests: true,
        canEquipmentRequests: false,
        canQualityReports: false,
        canSiteDiary: false,
        canMeasurements: false,
        canSubcontractors: false,
        canViewFinancials: true,
      });
    } else if (preset === "MANAGER") {
      updateAssignment(projectId, {
        projectRole: "PROJECT_MANAGER",
        canMaterialRequests: true,
        canMaterialTransfers: true,
        canPurchaseRequests: true,
        canEquipmentRequests: true,
        canQualityReports: true,
        canSiteDiary: true,
        canMeasurements: true,
        canSubcontractors: true,
        canViewFinancials: true,
      });
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const configs: ProjectAssignmentConfig[] = assignments.map((a) => ({
      projectId: a.projectId,
      projectRole: a.projectRole,
      isPrimary: a.isPrimary,
      canMaterialRequests: a.canMaterialRequests,
      canMaterialTransfers: a.canMaterialTransfers,
      canPurchaseRequests: a.canPurchaseRequests,
      canEquipmentRequests: a.canEquipmentRequests,
      canQualityReports: a.canQualityReports,
      canSiteDiary: a.canSiteDiary,
      canMeasurements: a.canMeasurements,
      canSubcontractors: a.canSubcontractors,
      canViewFinancials: a.canViewFinancials,
    }));

    const res = await assignUserProjectsWithPermissions(user.id, configs);
    setLoading(false);

    if (!res.success) {
      setError(res.error || "Failed to update project assignments.");
    } else {
      router.refresh();
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-xs">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">User Project Assignments &amp; Operation Permissions</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/20 text-white border border-white/30">
                  Multi-Project Access
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-0.5">
                {user.firstName} {user.lastName} • @{user.username} • {user.department || user.jobTitle || "Enterprise Staff"}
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

        {/* Guidance Notice */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs space-y-2 shrink-0">
          <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
            <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Enterprise Multi-Project Architecture:</strong> Assign one or multiple projects to this user (e.g. Head Office coordinators tracking Projects A, B, and C). Configure project-specific roles and task-based clearances (Material Requests, Transfers, Purchase Requests, Equipment) independently for each site.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {fetching ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Loading user project assignments...
            </div>
          ) : (
            <>
              {/* Portfolio Header Row */}
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Assigned Portfolio ({assignments.length})
                  </span>
                  {assignments.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                      {assignments.length} Project{assignments.length > 1 ? "s" : ""} Selected
                    </span>
                  )}
                </div>

                {!isAddingProject && (
                  <button
                    type="button"
                    onClick={() => setIsAddingProject(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 transition-colors shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Project to User</span>
                  </button>
                )}
              </div>

              {/* Add Project Selector Dialog/Drawer */}
              {isAddingProject && (
                <div className="p-4 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      Select Project to Assign:
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingProject(false)}
                      className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      Close ✕
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Search by project code, name, or region..."
                    value={addSearchQuery}
                    onChange={(e) => setAddSearchQuery(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    autoFocus
                  />

                  <div className="max-h-48 overflow-y-auto space-y-1.5 pt-1">
                    {availableProjects.length === 0 ? (
                      <div className="py-4 text-center text-xs text-slate-400 italic">
                        No additional projects available to assign.
                      </div>
                    ) : (
                      availableProjects.map((p) => (
                        <div
                          key={p.id}
                          onClick={() => handleAddProject(p)}
                          className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-900 shrink-0">
                              {p.code}
                            </span>
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                              {p.name}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                            {p.location || "Ethiopia"} • {p.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Assigned Projects List */}
              {assignments.length === 0 ? (
                <div className="py-12 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-6 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    No Projects Assigned Yet
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    This user does not currently have any assigned projects. Click below to assign one or multiple projects.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddingProject(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Assign First Project</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {assignments.map((a, index) => {
                    const isExpanded = a.isExpanded;
                    return (
                      <div
                        key={a.projectId}
                        className={`rounded-2xl border transition-all ${
                          a.isPrimary
                            ? "border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 shadow-sm"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                        }`}
                      >
                        {/* Card Header Bar */}
                        <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                          <div
                            onClick={() => toggleExpand(a.projectId)}
                            className="flex items-center gap-3 min-w-0 cursor-pointer flex-1"
                          >
                            <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-900 shrink-0">
                              {a.projectCode}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {a.projectName}
                                </span>
                                {a.isPrimary && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 shrink-0">
                                    <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                    <span>Primary Duty</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                                  {PROJECT_ROLES.find((r) => r.value === a.projectRole)?.label || a.projectRole}
                                </span>
                                <span>•</span>
                                <span>
                                  {[
                                    a.canMaterialRequests && "MR",
                                    a.canMaterialTransfers && "MT",
                                    a.canPurchaseRequests && "PR",
                                    a.canEquipmentRequests && "EQ",
                                    a.canSiteDiary && "Diary",
                                    a.canMeasurements && "Take-Off",
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || "View Access"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Quick Controls */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleExpand(a.projectId)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title={isExpanded ? "Collapse permissions" : "Configure permissions"}
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveProject(a.projectId)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title="Unassign project"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Collapsible Details: Role & Task Permissions */}
                        {isExpanded && (
                          <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-4 bg-slate-50/50 dark:bg-slate-950/30 rounded-b-2xl animate-in fade-in duration-100">
                            {/* Role and Primary Flag */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2">
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                                  Assigned Project Role &amp; Responsibility
                                </label>
                                <select
                                  value={a.projectRole}
                                  onChange={(e) =>
                                    updateAssignment(a.projectId, {
                                      projectRole: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                                >
                                  {PROJECT_ROLES.map((r) => (
                                    <option key={r.value} value={r.value}>
                                      {r.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label
                                  onClick={() =>
                                    updateAssignment(a.projectId, {
                                      isPrimary: !a.isPrimary,
                                    })
                                  }
                                  className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200 select-none hover:bg-slate-50"
                                >
                                  <input
                                    type="checkbox"
                                    checked={a.isPrimary}
                                    onChange={(e) =>
                                      updateAssignment(a.projectId, {
                                        isPrimary: e.target.checked,
                                      })
                                    }
                                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                  />
                                  <span>Primary Project</span>
                                </label>
                              </div>
                            </div>

                            {/* Quick Presets Ribbon */}
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                                Quick Operational Presets:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => applyPreset(a.projectId, "COORDINATOR")}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50"
                                >
                                  Head Office Coordinator
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyPreset(a.projectId, "SITE_ENG")}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-50"
                                >
                                  Site Resident Engineer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyPreset(a.projectId, "STOREKEEPER")}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50"
                                >
                                  Site Storekeeper
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyPreset(a.projectId, "PROCUREMENT")}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-50"
                                >
                                  Procurement Officer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyPreset(a.projectId, "MANAGER")}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-50"
                                >
                                  Full Project Manager
                                </button>
                              </div>
                            </div>

                            {/* Task-based Permissions Matrix */}
                            <div className="space-y-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                Operational Task Responsibilities &amp; Authorization:
                              </span>

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {TASK_PERMISSION_DEFS.map((t) => {
                                  const isChecked = Boolean(a[t.field]);
                                  return (
                                    <label
                                      key={t.key}
                                      onClick={() =>
                                        updateAssignment(a.projectId, {
                                          [t.field]: !isChecked,
                                        } as any)
                                      }
                                      className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all select-none ${
                                        isChecked
                                          ? "bg-white dark:bg-slate-900 border-indigo-300 dark:border-indigo-800 shadow-2xs"
                                          : "bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 hover:bg-white"
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={(e) =>
                                          updateAssignment(a.projectId, {
                                            [t.field]: e.target.checked,
                                          } as any)
                                        }
                                        className="h-4 w-4 mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            {t.label}
                                          </span>
                                        </div>
                                        <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold block">
                                          {t.amharicLabel}
                                        </span>
                                        <p className="text-[10px] text-slate-400 leading-tight line-clamp-1 mt-0.5">
                                          {t.description}
                                        </p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Sticky Actions */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {assignments.length} project(s) assigned
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-xs font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Saving Assignments..." : "Save Project Assignments & Permissions"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

