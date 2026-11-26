"use client";

import { useState } from "react";
import {
  Users,
  UserCheck,
  Shield,
  Key,
  Search,
  Filter,
  Download,
  Plus,
  Briefcase,
  Building2,
  Phone,
  Mail,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Edit,
  Trash2,
  Printer,
  BadgeCheck,
  LayoutGrid,
  List,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  FileText,
  UserX,
  ExternalLink,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  CreateUserModal,
  EditUserModal,
  ResetPasswordModal,
  UserPermissionsModal,
  OfficialStaffAuthorizationCardModal,
  AssignUserProjectsModal,
  ERP_DEPARTMENTS,
} from "./UserModals";
import { ProjectAssignmentMatrixView } from "./ProjectAssignmentMatrixView";
import { toggleERPUserStatus, deleteERPUser } from "./actions";
import { AdminGovernanceNav } from "@/components/common/AdminGovernanceNav";

export function UserManagementClientView({
  users,
  roles,
  auditLogs,
  allProjects = [],
  employees = [],
}: {
  users: any[];
  roles: any[];
  auditLogs: any[];
  allProjects?: any[];
  employees?: any[];
}) {
  const [activeTab, setActiveTab] = useState<
    "all" | "matrix" | "departments" | "financial" | "audit"
  >("all");

  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isPermsOpen, setIsPermsOpen] = useState(false);
  const [isPrintCardOpen, setIsPrintCardOpen] = useState(false);
  const [isAssignProjectsOpen, setIsAssignProjectsOpen] = useState(false);
  const [assignUser, setAssignUser] = useState<any>(null);
  const [selectedUser, setSelectedUser] = useState<any>(users[0] || null);

  // Inline action loading
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const query = searchQuery.toLowerCase();
    const userAssignments = u.projectAssignments || [];
    const userManaged = u.projectsManaged || [];
    const assignedProjectNames = [
      ...userAssignments.map((a: any) => `${a.project?.code || ""} ${a.project?.name || ""}`),
      ...userManaged.map((p: any) => `${p.code} ${p.name}`),
    ].join(" ").toLowerCase();

    const matchesSearch =
      u.username.toLowerCase().includes(query) ||
      u.firstName.toLowerCase().includes(query) ||
      u.lastName.toLowerCase().includes(query) ||
      (u.email && u.email.toLowerCase().includes(query)) ||
      (u.jobTitle && u.jobTitle.toLowerCase().includes(query)) ||
      (u.staffId && u.staffId.toLowerCase().includes(query)) ||
      (u.department && u.department.toLowerCase().includes(query)) ||
      assignedProjectNames.includes(query);

    const matchesRole = roleFilter === "ALL" || u.roleId === roleFilter;
    const matchesDept =
      departmentFilter === "ALL" || u.department === departmentFilter;
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && u.isActive) ||
      (statusFilter === "INACTIVE" && !u.isActive);

    const allUserProjectIds = Array.from(
      new Set([
        ...userAssignments.map((a: any) => a.projectId || a.project?.id),
        ...userManaged.map((p: any) => p.id),
      ].filter(Boolean))
    );

    const matchesProject =
      projectFilter === "ALL" || allUserProjectIds.includes(projectFilter);

    return matchesSearch && matchesRole && matchesDept && matchesStatus && matchesProject;
  });

  // KPI Computations
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.isActive).length;
  const executiveUsers = users.filter(
    (u) =>
      u.role?.category === "EXECUTIVE" ||
      u.role?.category === "MANAGEMENT" ||
      u.role?.name?.toLowerCase().includes("director") ||
      u.role?.name?.toLowerCase().includes("manager")
  ).length;

  const totalFinancialCeiling = users.reduce(
    (sum, u) => sum + (u.approvalLimit || 0),
    0
  );

  async function handleToggleStatus(u: any) {
    if (u.username === "admin") {
      alert("The root administrator account cannot be suspended.");
      return;
    }
    setActionLoading(u.id);
    await toggleERPUserStatus(u.id);
    setActionLoading(null);
  }

  async function handleDelete(u: any) {
    if (u.username === "admin") {
      alert("The root administrator account cannot be deleted.");
      return;
    }
    if (
      !confirm(
        `Are you sure you want to deactivate or remove user account '@${u.username}'?`
      )
    ) {
      return;
    }
    setActionLoading(u.id);
    const res = await deleteERPUser(u.id);
    setActionLoading(null);
    if (!res.success) {
      alert(res.error || "Failed to remove user.");
    }
  }

  // Export CSV
  function exportCSV() {
    const headers = [
      "Staff ID",
      "Username",
      "Full Name",
      "Role",
      "Category",
      "Department",
      "Job Title",
      "Email",
      "Phone",
      "Sign-off Limit (ETB)",
      "Status",
      "Created At",
    ];

    const rows = filteredUsers.map((u) => [
      `"${u.staffId || ""}"`,
      `"${u.username}"`,
      `"${u.firstName} ${u.lastName}"`,
      `"${u.role?.name || ""}"`,
      `"${u.role?.category || ""}"`,
      `"${u.department || ""}"`,
      `"${u.jobTitle || ""}"`,
      `"${u.email || ""}"`,
      `"${u.phoneNumber || ""}"`,
      u.approvalLimit || 0,
      u.isActive ? "ACTIVE" : "INACTIVE",
      `"${formatDeterministicDate(u.createdAt)}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_ERP_User_Directory_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      <AdminGovernanceNav />
      {/* ========================================================
          1. EXECUTIVE BANNER & KPIS
      ======================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                ENTERPRISE ACCESS CONTROL
              </span>
              <span className="text-xs text-slate-400">
                ISO 27001 Security Standard
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              User Management &amp; Access Control
              <span className="text-xs font-mono font-normal text-cyan-400 px-2 py-0.5 rounded-md bg-cyan-950/60 border border-cyan-800/60">
                ERP v2.5
              </span>
            </h1>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Centralized staff credential provisioning, RBAC role assignment, financial sign-off limits, and Form OF-057 digital authorization passes.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={exportCSV}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-all shadow-sm"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>Export Directory</span>
            </button>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 text-white text-xs font-black shadow-lg shadow-indigo-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Provision User</span>
            </button>
          </div>
        </div>

        {/* 4 Metric KPI Cards */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Total System Users</span>
              <Users className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-1">
              {totalUsers}
            </div>
            <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{activeUsers} active ({Math.round((activeUsers / totalUsers) * 100)}%)</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Executive / Leads</span>
              <Shield className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-1">
              {executiveUsers}
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              Directors, PMs &amp; Department Chiefs
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Financial Sign-off Ceiling</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
              ETB {(totalFinancialCeiling / 1000000).toFixed(1)}M
            </div>
            <div className="text-[11px] text-amber-300 mt-1">
              Cumulative delegated approval limit
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Security Audits</span>
              <Clock className="w-4 h-4 text-violet-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-1">
              {auditLogs.length}
            </div>
            <div className="text-[11px] text-violet-300 mt-1">
              Real-time audit log stream captured
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. TAB NAVIGATION & FILTERS BAR
      ======================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
                activeTab === "all"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Master Directory ({users.length})
            </button>
            <button
              onClick={() => setActiveTab("matrix")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
                activeTab === "matrix"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Project Assignment Matrix ({allProjects.length} Sites)</span>
            </button>
            <button
              onClick={() => setActiveTab("departments")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
                activeTab === "departments"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Departmental Matrix
            </button>
            <button
              onClick={() => setActiveTab("financial")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
                activeTab === "financial"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Financial Delegation Limits
            </button>
            <button
              onClick={() => setActiveTab("audit")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
                activeTab === "audit"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Security Audit Stream ({auditLogs.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode("table")}
              className={`p-2 rounded-xl transition-all ${
                viewMode === "table"
                  ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                  : "text-slate-400 hover:text-slate-600"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-xl transition-all ${
                viewMode === "grid"
                  ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                  : "text-slate-400 hover:text-slate-600"
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filters (Shown for Master Directory) */}
        {activeTab === "all" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, username, email, staff ID..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              />
            </div>

            <div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              >
                <option value="ALL">All Roles ({roles.length})</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              >
                <option value="ALL">All Departments</option>
                {ERP_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              >
                <option value="ALL">All Projects ({allProjects.length})</option>
                {allProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name.length > 20 ? p.name.slice(0, 20) + "..." : p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-hidden"
              >
                <option value="ALL">All Account Status</option>
                <option value="ACTIVE">Active Accounts Only</option>
                <option value="INACTIVE">Suspended / Inactive Only</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================
          3. TAB CONTENT
      ======================================================== */}

      {/* TAB 1: MASTER DIRECTORY */}
      {activeTab === "all" && (
        <div>
          {filteredUsers.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              <UserX className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No users match your filter criteria
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search query, role filter, or department dropdown.
              </p>
            </div>
          ) : viewMode === "table" ? (
            /* TABLE VIEW */
            <div className="overflow-hidden bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3.5 px-4">Staff / User</th>
                      <th className="py-3.5 px-4">Role &amp; Category</th>
                      <th className="py-3.5 px-4">Department &amp; Title</th>
                      <th className="py-3.5 px-4">Contact</th>
                      <th className="py-3.5 px-4">Sign-off Limit</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Assigned Projects</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredUsers.map((u) => (
                      <tr
                        key={u.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* User Identity */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-slate-700 to-indigo-700 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                                {u.firstName?.charAt(0)}
                                {u.lastName?.charAt(0)}
                              </div>
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
                                  u.isActive ? "bg-emerald-500" : "bg-rose-500"
                                }`}
                              />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>{u.firstName} {u.lastName}</span>
                                {u.username === "admin" && (
                                  <span className="px-1.5 py-0.2 text-[9px] font-black uppercase rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                                    ROOT
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span>@{u.username}</span>
                                <span>•</span>
                                {(() => {
                                  const linkedEmp = employees.find(
                                    (e) =>
                                      e.employeeCode === u.staffId ||
                                      (e.firstName?.toLowerCase() === u.firstName?.toLowerCase() &&
                                        e.lastName?.toLowerCase() === u.lastName?.toLowerCase())
                                  );
                                  if (linkedEmp) {
                                    return (
                                      <a
                                        href={`/hr/employee/${linkedEmp.id}`}
                                        className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
                                        title={`Linked to HR Employee Record: ${linkedEmp.firstName} ${linkedEmp.lastName} (${linkedEmp.department})`}
                                      >
                                        <UserCheck className="w-2.5 h-2.5 text-emerald-600" />
                                        <span>HR: {linkedEmp.employeeCode}</span>
                                      </a>
                                    );
                                  }
                                  return (
                                    <span
                                      className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                      title="Unlinked - No matching employee in HR Master List"
                                    >
                                      <AlertCircle className="w-2.5 h-2.5 text-amber-600" />
                                      <span>{u.staffId || "Unlinked"}</span>
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {u.role?.name}
                          </div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 text-[9px] font-bold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {u.role?.category}
                          </span>
                        </td>

                        {/* Department & Title */}
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {u.department || "Operations"}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {u.jobTitle || "Officer"}
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-4">
                          <div className="text-xs text-slate-700 dark:text-slate-300">
                            {u.email || "—"}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {u.phoneNumber || "—"}
                          </div>
                        </td>

                        {/* Approval Limit */}
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {u.approvalLimit
                              ? `ETB ${u.approvalLimit.toLocaleString()}`
                              : "Unlimited"}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => handleToggleStatus(u)}
                            disabled={actionLoading === u.id || u.username === "admin"}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${
                              u.isActive
                                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-rose-50 hover:text-rose-600 border border-emerald-200 dark:border-emerald-800"
                                : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 hover:bg-emerald-50 hover:text-emerald-600 border border-rose-200 dark:border-rose-800"
                            }`}
                            title="Click to toggle account status"
                          >
                            {u.isActive ? "● ACTIVE" : "○ SUSPENDED"}
                          </button>
                        </td>

                        {/* Assigned Projects */}
                        <td className="py-3.5 px-4">
                          {(() => {
                            const assignments = u.projectAssignments || [];
                            const managed = u.projectsManaged || [];
                            const totalCount =
                              assignments.length > 0 ? assignments.length : managed.length;

                            return (
                              <div className="space-y-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssignUser(u);
                                    setIsAssignProjectsOpen(true);
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-all shadow-2xs ${
                                    totalCount > 0
                                      ? "bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
                                      : "bg-slate-50 dark:bg-slate-800/40 text-slate-500 border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-100"
                                  }`}
                                  title="Click to view or configure project assignments & task clearances"
                                >
                                  <Briefcase className="w-3.5 h-3.5" />
                                  <span>
                                    {totalCount > 0
                                      ? `${totalCount} Project${totalCount > 1 ? "s" : ""}`
                                      : "+ Assign"}
                                  </span>
                                </button>

                                {assignments.length > 0 && (
                                  <div className="flex flex-wrap gap-1 max-w-[220px]">
                                    {assignments.slice(0, 3).map((a: any) => (
                                      <span
                                        key={a.id || a.projectId}
                                        className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                                        title={`${a.project?.name || "Project"} (${a.projectRole})`}
                                      >
                                        <span>{a.project?.code || "PRJ"}</span>
                                        {a.isPrimary && <span className="text-amber-500 font-bold">★</span>}
                                      </span>
                                    ))}
                                    {assignments.length > 3 && (
                                      <span className="text-[10px] text-slate-400 font-semibold self-center">
                                        +{assignments.length - 3}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setIsPrintCardOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
                              title="Print Form OF-057 Staff Authorization Pass"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setIsPermsOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
                              title="View Assigned Permissions"
                            >
                              <Shield className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setIsResetOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
                              title="Reset Password"
                            >
                              <Key className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setIsEditOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                              title="Edit Profile"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            {u.username !== "admin" && (
                              <button
                                onClick={() => handleDelete(u)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                title="Deactivate / Delete User"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* CARD GRID VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-slate-800 to-indigo-900 text-white font-bold flex items-center justify-center text-lg shadow-xs">
                            {u.firstName?.charAt(0)}
                            {u.lastName?.charAt(0)}
                          </div>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${
                              u.isActive ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                            {u.firstName} {u.lastName}
                          </h4>
                          <div className="text-xs text-indigo-600 dark:text-indigo-400 font-mono flex items-center gap-1.5 flex-wrap">
                            <span>@{u.username}</span>
                            <span>•</span>
                            {(() => {
                              const linkedEmp = employees.find(
                                (e) =>
                                  e.employeeCode === u.staffId ||
                                  (e.firstName?.toLowerCase() === u.firstName?.toLowerCase() &&
                                    e.lastName?.toLowerCase() === u.lastName?.toLowerCase())
                              );
                              if (linkedEmp) {
                                return (
                                  <a
                                    href={`/hr/employee/${linkedEmp.id}`}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
                                  >
                                    <UserCheck className="w-2.5 h-2.5 text-emerald-600" />
                                    <span>HR: {linkedEmp.employeeCode}</span>
                                  </a>
                                );
                              }
                              return (
                                <span className="text-[10px] text-amber-600">
                                  {u.staffId || "Unlinked"}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 text-[9px] font-black uppercase rounded-full ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                      >
                        {u.isActive ? "ACTIVE" : "SUSPENDED"}
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Position:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[170px]">
                          {u.jobTitle || "Officer"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Department:</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[170px]">
                          {u.department || "Operations"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">RBAC Role:</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {u.role?.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Sign-off Ceiling:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {u.approvalLimit
                            ? `ETB ${u.approvalLimit.toLocaleString()}`
                            : "Unlimited"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-slate-400">Assigned Sites:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAssignUser(u);
                            setIsAssignProjectsOpen(true);
                          }}
                          className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Briefcase className="w-3 h-3" />
                          <span>
                            {(u.projectAssignments?.length || u.projectsManaged?.length || 0)} Project
                            {(u.projectAssignments?.length || u.projectsManaged?.length || 0) !== 1
                              ? "s"
                              : ""}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setSelectedUser(u);
                        setIsPrintCardOpen(true);
                      }}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Form OF-057</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setIsResetOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Reset Password"
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setIsEditOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Edit Profile"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROJECT ASSIGNMENT MATRIX */}
      {activeTab === "matrix" && (
        <ProjectAssignmentMatrixView
          users={users}
          allProjects={allProjects}
          onAssignUser={(u) => {
            setAssignUser(u);
            setIsAssignProjectsOpen(true);
          }}
        />
      )}

      {/* TAB 3: DEPARTMENTAL BREAKDOWN */}
      {activeTab === "departments" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ERP_DEPARTMENTS.map((dept) => {
              const deptUsers = users.filter((u) => u.department === dept);
              const deptCeiling = deptUsers.reduce(
                (sum, u) => sum + (u.approvalLimit || 0),
                0
              );
              return (
                <div
                  key={dept}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-indigo-500" />
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {dept}
                      </h4>
                    </div>
                    <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {deptUsers.length} staff
                    </span>
                  </div>

                  <div className="py-2 text-[11px] text-slate-500 flex justify-between">
                    <span>Delegated Ceiling:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      ETB {deptCeiling.toLocaleString()}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    {deptUsers.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-2">
                        No active users assigned to this department.
                      </p>
                    ) : (
                      deptUsers.map((u) => (
                        <div
                          key={u.id}
                          className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block">
                              {u.firstName} {u.lastName}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {u.jobTitle || u.role?.name}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedUser(u);
                              setIsEditOpen(true);
                            }}
                            className="p-1 text-slate-400 hover:text-indigo-600"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: FINANCIAL DELEGATION RADAR */}
      {activeTab === "financial" && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Delegation of Financial Approval Authority
            </h3>
            <p className="text-xs text-slate-500">
              Contractual and operational transaction approval ceilings in Ethiopian Birr (ETB).
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {users
              .slice()
              .sort((a, b) => (b.approvalLimit || 0) - (a.approvalLimit || 0))
              .map((u, index) => {
                const limit = u.approvalLimit || 0;
                const percentage = totalFinancialCeiling
                  ? Math.min(100, Math.round((limit / 50000000) * 100))
                  : 0;
                return (
                  <div
                    key={u.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-center font-mono text-xs font-bold text-slate-400">
                        #{index + 1}
                      </span>
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{u.firstName} {u.lastName}</span>
                          <span className="text-xs font-mono text-slate-400 font-normal">
                            (@{u.username})
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {u.jobTitle || u.role?.name} • {u.department || "Operations"}
                        </div>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <span className="text-base font-black font-mono text-indigo-600 dark:text-indigo-400">
                        {limit ? `ETB ${limit.toLocaleString()}` : "Unlimited"}
                      </span>
                      <div className="w-48 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-full rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT STREAM */}
      {activeTab === "audit" && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Live Security &amp; Access Audit Logs
              </h3>
              <p className="text-xs text-slate-500">
                Immutable audit trail of credential modifications and RBAC events.
              </p>
            </div>
            <span className="px-3 py-1 bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 rounded-full text-xs font-bold">
              {auditLogs.length} Events Logged
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.map((log: any) => (
              <div
                key={log.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                    {log.action}
                  </span>
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {log.entity}
                    </span>
                    {log.user && (
                      <span className="text-slate-500 ml-1">
                        by @{log.user.username} ({log.user.firstName} {log.user.lastName})
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-slate-400 font-mono text-[11px]">
                  {formatDeterministicDate(log.timestamp)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================
          4. MODALS
      ======================================================== */}
      <CreateUserModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        roles={roles}
        employees={employees}
        existingUsers={users}
      />

      <EditUserModal
        user={selectedUser}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        roles={roles}
      />

      <ResetPasswordModal
        user={selectedUser}
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
      />

      <UserPermissionsModal
        user={selectedUser}
        isOpen={isPermsOpen}
        onClose={() => setIsPermsOpen(false)}
      />

      <OfficialStaffAuthorizationCardModal
        user={selectedUser}
        isOpen={isPrintCardOpen}
        onClose={() => setIsPrintCardOpen(false)}
      />

      <AssignUserProjectsModal
        isOpen={isAssignProjectsOpen}
        onClose={() => {
          setIsAssignProjectsOpen(false);
          setAssignUser(null);
        }}
        user={assignUser}
        allProjects={allProjects}
      />
    </div>
  );
}
