"use client";

import { useState, useTransition } from "react";
import {
  Shield,
  ShieldAlert,
  CheckSquare,
  Square,
  Search,
  Lock,
  Loader2,
  Trash2,
  AlertCircle
} from "lucide-react";
import { toggleRolePermission, deleteRole } from "./actions";

interface Permission {
  id: string;
  name: string;
  description: string | null;
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  permissions: { id: string }[];
  _count: { users: number };
}

export default function PermissionMatrix({
  roles,
  permissions,
}: {
  roles: Role[];
  permissions: Permission[];
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isPending, startTransition] = useTransition();
  const [activeToggle, setActiveToggle] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const filteredPermissions = permissions.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description &&
        p.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleToggle = (roleId: string, permId: string, roleName: string) => {
    if (roleName === "Admin" || roleName === "System Administrator") return;

    setActiveToggle(`${roleId}-${permId}`);
    setStatusMessage(null);

    startTransition(async () => {
      const res = await toggleRolePermission(roleId, permId);
      setActiveToggle(null);
      if (!res.success) {
        setStatusMessage({ text: res.message || "Failed to update.", isError: true });
        setTimeout(() => setStatusMessage(null), 4000);
      } else {
        setStatusMessage({ text: "Permission updated successfully.", isError: false });
        setTimeout(() => setStatusMessage(null), 3000);
      }
    });
  };

  const handleDeleteRole = (roleId: string, roleName: string) => {
    if (!confirm(`Are you sure you want to delete role "${roleName}"?`)) return;

    startTransition(async () => {
      const res = await deleteRole(roleId);
      if (!res.success) {
        setStatusMessage({ text: res.message || "Cannot delete role.", isError: true });
        setTimeout(() => setStatusMessage(null), 4000);
      } else {
        setStatusMessage({ text: `Role "${roleName}" deleted.`, isError: false });
        setTimeout(() => setStatusMessage(null), 3000);
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Search & Feedback Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search permissions by keyword..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {statusMessage && (
          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
              statusMessage.isError
                ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            {statusMessage.text}
          </div>
        )}

        <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">
          Showing {filteredPermissions.length} of {permissions.length} permissions
        </div>
      </div>

      {/* Permission Table */}
      <div className="bg-white dark:bg-slate-900 shadow-sm rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-slate-950/80 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-bold sticky left-0 bg-gray-50 dark:bg-slate-950/80 z-10 border-r border-gray-200 dark:border-slate-800 min-w-[240px]">
                  System Permission
                </th>
                {roles.map((role) => {
                  const isAdmin =
                    role.name === "Admin" || role.name === "System Administrator";
                  const canDelete = !isAdmin && role._count.users === 0;

                  return (
                    <th
                      key={role.id}
                      className="py-3.5 px-4 text-center font-bold min-w-[130px]"
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span className="truncate max-w-[120px]" title={role.name}>
                          {role.name}
                        </span>
                        <div className="flex items-center gap-1 text-[10px] text-gray-500 font-normal">
                          <span>{role._count.users} users</span>
                          {canDelete && (
                            <button
                              onClick={() => handleDeleteRole(role.id, role.name)}
                              className="text-gray-400 hover:text-red-600 transition-colors ml-1"
                              title={`Delete unused role "${role.name}"`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
              {filteredPermissions.length === 0 ? (
                <tr>
                  <td
                    colSpan={roles.length + 1}
                    className="py-8 text-center text-gray-400 dark:text-gray-500"
                  >
                    No permissions match "{searchTerm}".
                  </td>
                </tr>
              ) : (
                filteredPermissions.map((perm) => (
                  <tr
                    key={perm.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 sticky left-0 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800/60 z-10">
                      <div className="font-bold text-gray-900 dark:text-white font-mono text-[11px]">
                        {perm.name}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {perm.description}
                      </div>
                    </td>

                    {roles.map((role) => {
                      const hasPerm = role.permissions.some((p) => p.id === perm.id);
                      const isAdmin =
                        role.name === "Admin" || role.name === "System Administrator";
                      const isThisPending = activeToggle === `${role.id}-${perm.id}`;

                      return (
                        <td key={role.id} className="py-3 px-4 text-center">
                          {isThisPending ? (
                            <Loader2 className="w-4 h-4 animate-spin text-blue-600 mx-auto" />
                          ) : (
                            <button
                              onClick={() => handleToggle(role.id, permId(perm.id), role.name)}
                              disabled={isAdmin || isPending}
                              className={`inline-flex items-center justify-center rounded p-1 transition-transform ${
                                isAdmin
                                  ? "cursor-not-allowed opacity-60"
                                  : "hover:scale-110 cursor-pointer"
                              }`}
                              title={
                                isAdmin
                                  ? "Administrator permissions are globally enforced"
                                  : `Toggle ${perm.name} for ${role.name}`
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  function permId(id: string) {
    return id;
  }
}
