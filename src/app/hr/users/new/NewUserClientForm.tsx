"use client";

import { useState } from "react";
import Link from "next/link";
import {
  UserCheck,
  Plus,
  AlertTriangle,
  AlertCircle,
  Key,
  CheckCircle2,
  Sparkles,
  Shield,
} from "lucide-react";
import { createERPUser } from "@/app/settings/users/actions";
import { ERP_DEPARTMENTS } from "@/app/settings/users/UserModals";
import { useRouter } from "next/navigation";

export function NewUserClientForm({
  roles,
  employees = [],
  existingUsers = [],
}: {
  roles: any[];
  employees: any[];
  existingUsers: any[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Integration mode: "existing" (link existing employee) or "new" (register new HR employee + create user)
  const [integrationMode, setIntegrationMode] = useState<"existing" | "new">("existing");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");

  // Controlled form state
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

    // Check if employee already has an account
    const existing = existingUsers.find(
      (u) =>
        u.staffId === emp.employeeCode ||
        (u.firstName?.toLowerCase() === emp.firstName?.toLowerCase() &&
          u.lastName?.toLowerCase() === emp.lastName?.toLowerCase())
    );

    if (existing) {
      setDuplicateWarning(
        `⚠️ Warning: ${emp.firstName} ${emp.lastName} (${emp.employeeCode}) already has an active login account (@${existing.username}). To avoid duplicate registrations, please edit their existing account instead.`
      );
    }

    setFirstName(emp.firstName || "");
    setLastName(emp.lastName || "");
    setStaffId(emp.employeeCode || "");
    setDepartment(emp.department || "");
    setJobTitle(emp.position || "");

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
      router.push("/settings/users");
      router.refresh();
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 overflow-hidden">
      {/* Mode Navigation Bar */}
      <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwitchToExisting}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${
              integrationMode === "existing"
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Link Registered HR Employee</span>
          </button>
          <button
            type="button"
            onClick={handleSwitchToNew}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${
              integrationMode === "new"
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register New Employee in HR First</span>
          </button>
        </div>
        <span className="text-xs font-mono text-slate-500">
          {employees.length} Active Staff in HR
        </span>
      </div>

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
        {error && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {duplicateWarning && (
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>{duplicateWarning}</span>
          </div>
        )}

        {/* HR Integration Block */}
        {integrationMode === "existing" ? (
          <div className="p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-3">
            <label className="block text-xs font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-wider">
              Select Registered HR Employee *
            </label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => handleSelectEmployee(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-hidden"
            >
              <option value="">-- Choose employee from HR Master Directory ({employees.length} available) --</option>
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

            {selectedEmployeeId && (
              <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-indigo-200 dark:border-indigo-800 text-xs flex items-center justify-between">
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
              <span>Register New Employee into HR Directory First</span>
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
              This staff member is not yet in the HR Employee List. The system will create their official HR record first, avoiding unlinked accounts or duplicates.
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
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Basic Monthly Salary (ETB) *
                </label>
                <input
                  type="number"
                  name="basicSalary"
                  value={basicSalary}
                  onChange={(e) => setBasicSalary(e.target.value)}
                  required
                  placeholder="25000"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="PERMANENT">Permanent Staff</option>
                  <option value="CONTRACT">Contract Project Staff</option>
                  <option value="TEMPORARY">Temporary / Casual</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Name & Department Fields */}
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
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white ${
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
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white ${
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
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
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
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          {integrationMode === "existing" && (
            <input type="hidden" name="staffId" value={staffId} />
          )}
        </div>

        {/* Credentials & Access Roles */}
        <div className="pt-4 border-t border-gray-200 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-1.5">
            <Key className="w-4 h-4 text-indigo-600" />
            <span>Login Credentials &amp; Delegation Authority</span>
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
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Temporary Password *
              </label>
              <input
                type="password"
                name="password"
                required
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                System RBAC Role *
              </label>
              <select
                name="roleId"
                required
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">Select a Role...</option>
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
                  placeholder="0.00"
                  className="w-full pl-8 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <span className="absolute left-3 top-3 text-xs text-slate-400 font-bold">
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
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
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
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-3">
          <Link
            href="/settings/users"
            className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading || !!duplicateWarning}
            className="px-5 py-2.5 text-sm font-bold rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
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
  );
}
