import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, ShieldPlus, CheckSquare } from "lucide-react";
import { createRole } from "../actions";

export default async function NewRolePage() {
  const permissions = await prisma.permission.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div>
        <Link
          href="/settings/roles"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to RBAC Matrix
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ShieldPlus className="w-6 h-6 text-blue-600" />
          Create New Enterprise Role
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Define a tailored security profile and configure authorization scopes for corporate staff.
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 sm:p-8">
        <form action={createRole} className="space-y-6">
          {/* Role Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Role Name *
            </label>
            <input
              type="text"
              name="name"
              required
              placeholder="e.g. SiteEngineer, InternalAuditor, StoreKeeper"
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Role Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Role Description / Scope of Authority
            </label>
            <textarea
              name="description"
              rows={3}
              placeholder="Briefly describe the operational duties and departmental privileges associated with this role..."
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
            />
          </div>

          {/* Initial Permissions Assignment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Initial Permissions Assignment ({permissions.length} available)
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
              Select the capabilities granted to users with this role. You can further adjust permissions at any time from the RBAC matrix.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto p-1 border border-gray-100 dark:border-slate-800 rounded-lg">
              {permissions.map((perm) => (
                <label
                  key={perm.id}
                  className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    name="permissions"
                    value={perm.id}
                    className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <div>
                    <div className="text-xs font-bold text-gray-900 dark:text-white font-mono">
                      {perm.name}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                      {perm.description}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
            <Link
              href="/settings/roles"
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm transition-colors"
            >
              Create Role & Grant Permissions
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
