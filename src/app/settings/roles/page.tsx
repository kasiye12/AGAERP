import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Shield, ShieldAlert, Key, Users, CheckSquare, Square } from "lucide-react";

export default async function RBACPage() {
  const roles = await prisma.role.findMany({
    include: {
      permissions: true,
      _count: { select: { users: true } }
    },
    orderBy: { name: 'asc' }
  });

  const allPermissions = await prisma.permission.findMany({
    orderBy: { name: 'asc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Role-Based Access Control (RBAC)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage organizational roles and system permissions.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + Create New Role
        </button>
      </div>

      {/* Role Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {roles.map(role => (
          <div key={role.id} className="bg-white dark:bg-slate-900 p-5 rounded-lg shadow border border-gray-200 dark:border-slate-800">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-gray-900 dark:text-white truncate pr-2" title={role.name}>{role.name}</h3>
              <Shield className={`w-5 h-5 flex-shrink-0 ${role.name === 'System Administrator' ? 'text-red-500' : 'text-blue-500'}`} />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 line-clamp-2 min-h-[32px]">{role.description || 'No description provided.'}</p>
            
            <div className="flex justify-between items-center border-t border-gray-100 pt-3">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center">
                <Users className="w-3.5 h-3.5 mr-1" /> {role._count.users} Users
              </span>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center">
                <Key className="w-3.5 h-3.5 mr-1" /> {role.permissions.length} Perms
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Permission Matrix */}
      <div className="bg-white dark:bg-slate-900 shadow rounded-lg border border-gray-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-slate-950">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <ShieldAlert className="w-5 h-5 mr-2 text-gray-600" /> Permission Matrix
          </h3>
          <span className="text-xs text-gray-500 dark:text-gray-400">Toggle checkboxes to update role access. Changes apply immediately on next login.</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-bold sticky left-0 bg-gray-100 z-10 border-r border-gray-200 dark:border-slate-800 w-1/4">System Permission</th>
                {roles.map(role => (
                  <th key={role.id} className="py-3 px-4 font-medium text-center text-xs truncate max-w-[120px]" title={role.name}>
                    {role.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {allPermissions.map(perm => (
                <tr key={perm.id} className="hover:bg-gray-50 dark:bg-slate-950">
                  <td className="py-3 px-4 sticky left-0 bg-white dark:bg-slate-900 border-r border-gray-100 hover:bg-gray-50 dark:bg-slate-950">
                    <div className="font-bold text-gray-900 dark:text-white text-xs font-mono">{perm.name}</div>
                    <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">{perm.description}</div>
                  </td>
                  
                  {roles.map(role => {
                    const hasPerm = role.permissions.some(p => p.id === perm.id);
                    const isAdmin = role.name === 'System Administrator';
                    return (
                      <td key={role.id} className="py-3 px-4 text-center">
                        <button 
                          className={`inline-flex items-center justify-center rounded p-1 transition-colors ${
                            isAdmin ? 'cursor-not-allowed opacity-50' : 'hover:bg-gray-200'
                          }`}
                          disabled={isAdmin}
                          title={isAdmin ? "Admin permissions cannot be revoked" : `Toggle ${perm.name} for ${role.name}`}
                        >
                          {hasPerm ? (
                            <CheckSquare className="w-5 h-5 text-blue-600" />
                          ) : (
                            <Square className="w-5 h-5 text-gray-300" />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
