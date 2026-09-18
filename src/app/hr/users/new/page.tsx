import { createUser } from "./actions";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function NewUserPage() {
  const roles = await prisma.role.findMany({
    orderBy: { name: 'asc' }
  });

  const employees = await prisma.employee.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { firstName: 'asc' }
  });

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-6">
        <Link href="/hr" className="flex items-center text-sm text-blue-600 hover:text-blue-900 mb-2">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to HR Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Provision System User</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Create a login account and assign RBAC roles.</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6 border border-gray-200 dark:border-slate-800">
        <form action={createUser} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Username *</label>
              <input type="text" name="username" required placeholder="e.g. jdoe" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Temporary Password *</label>
              <input type="password" name="password" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">First Name *</label>
              <input type="text" name="firstName" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name *</label>
              <input type="text" name="lastName" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">System Role *</label>
              <select name="roleId" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2">
                <option value="">Select a Role...</option>
                {roles.map(role => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Link to Employee Profile (Optional)</label>
              <select name="employeeId" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2">
                <option value="">None</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeCode})</option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
            <Link href="/hr" className="bg-white dark:bg-slate-900 border border-gray-300 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md hover:bg-gray-50 dark:bg-slate-950 text-sm font-medium shadow-sm">
              Cancel
            </Link>
            <button type="submit" className="bg-slate-900 text-white px-4 py-2 rounded-md hover:bg-slate-800 text-sm font-medium shadow-sm">
              Create User Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
