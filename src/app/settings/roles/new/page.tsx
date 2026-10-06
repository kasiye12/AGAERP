import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, ShieldPlus, Layers, Banknote, Shield } from "lucide-react";
import { createRole } from "../actions";
import { ENTERPRISE_MODULES } from "@/lib/rbac-defaults";

export default async function NewRolePage() {
  const permissions = await prisma.permission.findMany({
    orderBy: [{ module: "asc" }, { name: "asc" }],
  });

  // Group permissions by module
  const permissionsByModule = new Map<string, typeof permissions>();
  for (const p of permissions) {
    if (!permissionsByModule.has(p.module)) permissionsByModule.set(p.module, []);
    permissionsByModule.get(p.module)!.push(p);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div>
        <Link
          href="/settings/roles"
          className="inline-flex items-center text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 mb-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to RBAC Security Console
        </Link>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
            <ShieldPlus className="w-6 h-6" />
          </span>
          Define Enterprise Security Role
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
          Configure role classification, Delegation of Authority (DoA) financial ceiling, and module authorization scope.
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 sm:p-8">
        <form action={createRole} className="space-y-6">
          {/* Identity Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                Canonical Role Title *
              </label>
              <input
                type="text"
                name="name"
                required
                placeholder="e.g. Senior Quantity Surveyor, Logistics Officer"
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                Role Code Identifier
              </label>
              <input
                type="text"
                name="code"
                placeholder="Auto-generated if left blank (e.g. ROLE_QS_SNR)"
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs font-mono text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Classification & Financial Ceiling */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                Organizational Hierarchy Category *
              </label>
              <select
                name="category"
                defaultValue="OPERATIONAL"
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              >
                <option value="OPERATIONAL">OPERATIONAL (Site, Stores, Workshop, Logistics)</option>
                <option value="MANAGEMENT">MANAGEMENT (Project Manager, Dept Heads)</option>
                <option value="EXECUTIVE">EXECUTIVE (Directors, C-Suite, General Manager)</option>
                <option value="COMPLIANCE">COMPLIANCE (Auditors, QC Inspection, Legal)</option>
                <option value="SYSTEM">SYSTEM (Security, Core Infrastructure)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                Delegation of Authority (DoA) Limit (ETB)
              </label>
              <input
                type="number"
                name="financialLimit"
                placeholder="Leave blank for unlimited / Board level"
                min="0"
                step="10000"
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
              Role Authority Description & Scope
            </label>
            <textarea
              name="description"
              rows={2}
              placeholder="Operational responsibilities, sign-off limits, and system capabilities..."
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
            />
          </div>

          {/* Module-Grouped Permissions */}
          <div className="border-t border-gray-100 dark:border-slate-800 pt-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" />
                  Grant Initial Privileges ({permissions.length} Available)
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  Select authorizations across the 11 functional modules. You can further refine privileges from the live interactive matrix anytime.
                </p>
              </div>
            </div>

            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {Array.from(permissionsByModule.entries()).map(([moduleKey, perms]) => {
                const meta = ENTERPRISE_MODULES.find((m) => m.key === moduleKey);
                return (
                  <div
                    key={moduleKey}
                    className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-950/40 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
                        {meta?.shortCode || moduleKey}
                      </span>
                      <span className="text-xs font-bold text-gray-900 dark:text-white">
                        {meta?.name || moduleKey}
                      </span>
                      <span className="text-[10px] text-gray-400">({perms.length} privileges)</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {perms.map((p) => (
                        <label
                          key={p.id}
                          className="flex items-start gap-2.5 p-2 rounded-lg border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400/60 dark:hover:border-blue-600/60 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            name="permissions"
                            value={p.id}
                            className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono font-bold text-[11px] text-gray-900 dark:text-white truncate">
                                {p.name}
                              </span>
                              <span className="text-[9px] font-semibold px-1 rounded bg-gray-100 dark:bg-slate-800 text-gray-500">
                                {p.action}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">
                              {p.description}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
            <Link
              href="/settings/roles"
              className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all hover:scale-[1.02]"
            >
              Provision Enterprise Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
