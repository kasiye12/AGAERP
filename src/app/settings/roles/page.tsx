import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Shield,
  ShieldAlert,
  Key,
  Users,
  Plus,
  Lock,
  FileKey,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import PermissionMatrix from "./PermissionMatrix";

export default async function RBACPage() {
  const [roles, allPermissions, totalUsers] = await Promise.all([
    prisma.role.findMany({
      include: {
        permissions: { select: { id: true, name: true } },
        users: { select: { id: true, username: true, firstName: true, lastName: true }, take: 4 },
        _count: { select: { users: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.permission.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.user.count(),
  ]);

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-blue-600" />
            Role-Based Access Control (RBAC) & Security Policies
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Define organizational roles, manage permission matrices, and enforce least-privilege security controls.
          </p>
        </div>
        <Link
          href="/settings/roles/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create New Role
        </Link>
      </div>

      {/* Role Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {roles.map((role) => {
          const isAdmin =
            role.name === "Admin" || role.name === "System Administrator";

          return (
            <div
              key={role.id}
              className="bg-white dark:bg-slate-900 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`p-2 rounded-lg ${
                        isAdmin
                          ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                          : "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"
                      }`}
                    >
                      <Shield className="w-4 h-4" />
                    </span>
                    <div>
                      <h3
                        className="font-bold text-gray-900 dark:text-white text-sm truncate max-w-[170px]"
                        title={role.name}
                      >
                        {role.name}
                      </h3>
                      {isAdmin && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                          Root Administrator
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                    {role._count.users} active
                  </span>
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 line-clamp-2 min-h-[32px]">
                  {role.description || "Enterprise authorization role."}
                </p>

                {/* Assigned Users list */}
                {role.users.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[11px] font-medium text-gray-400 mb-1.5">Assigned Members:</p>
                    <div className="flex flex-wrap gap-1">
                      {role.users.map((u) => (
                        <span
                          key={u.id}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300"
                        >
                          @{u.username}
                        </span>
                      ))}
                      {role._count.users > role.users.length && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] text-gray-400">
                          +{role._count.users - role.users.length} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center border-t border-gray-100 dark:border-slate-800 pt-3 text-xs text-gray-600 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-gray-400" />
                  {role._count.users} Users
                </span>
                <span className="flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                  <Key className="w-3.5 h-3.5" />
                  {role.permissions.length} Permissions
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Permission Matrix Component with Live Toggles */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-blue-600" />
              Interactive Authorization Matrix
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Click any checkbox to grant or revoke specific privileges in real time. Changes are written to the database audit trail immediately.
            </p>
          </div>
        </div>

        <PermissionMatrix roles={roles} permissions={allPermissions} />
      </div>

      {/* Security Architecture & Password Policy Overview */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <Lock className="w-4 h-4 text-emerald-600" />
          Enterprise Security Policies & Enforcements
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800">
            <span className="font-semibold text-gray-800 dark:text-gray-200 block mb-1">
              Authentication Standard
            </span>
            <p className="text-gray-500 dark:text-gray-400">
              NextAuth JWT Session tokens with HTTP-only cookies and cryptographic signatures.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800">
            <span className="font-semibold text-gray-800 dark:text-gray-200 block mb-1">
              Password Hashing
            </span>
            <p className="text-gray-500 dark:text-gray-400">
              Bcrypt algorithm with 10 salt rounds and constant-time comparison checks.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800">
            <span className="font-semibold text-gray-800 dark:text-gray-200 block mb-1">
              Session Timeout
            </span>
            <p className="text-gray-500 dark:text-gray-400">
              Automatic idle session termination after 30 minutes of inactivity.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-800">
            <span className="font-semibold text-gray-800 dark:text-gray-200 block mb-1">
              Immutable Audit Logs
            </span>
            <p className="text-gray-500 dark:text-gray-400">
              Every role and permission toggle is logged with operator identity, role delta, and timestamp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
