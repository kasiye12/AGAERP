import { createEmployee } from "./actions";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NewEmployeePage() {
  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-6">
        <Link href="/hr/directory" className="flex items-center text-sm text-blue-600 hover:text-blue-900 mb-2">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Directory
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Onboard New Employee</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Register a new hire into the HR system.</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-6 border border-gray-200 dark:border-slate-800">
        <form action={createEmployee} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">First Name *</label>
              <input type="text" name="firstName" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name *</label>
              <input type="text" name="lastName" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Employee Code *</label>
              <input type="text" name="employeeCode" required placeholder="e.g. EMP-1004" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input type="email" name="email" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
              <input type="text" name="phone" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Department *</label>
              <select name="department" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2">
                <option value="Engineering">Engineering</option>
                <option value="Construction">Construction</option>
                <option value="Finance">Finance</option>
                <option value="HR">Human Resources</option>
                <option value="Procurement">Procurement</option>
                <option value="Logistics">Logistics</option>
                <option value="Executive">Executive</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Position *</label>
              <input type="text" name="position" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Basic Salary (ETB)</label>
              <input type="number" step="0.01" name="basicSalary" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hire Date *</label>
              <input type="date" name="hireDate" required className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border px-3 py-2" />
            </div>
          </div>
          
          <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
            <Link href="/hr/directory" className="bg-white dark:bg-slate-900 border border-gray-300 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md hover:bg-gray-50 dark:bg-slate-950 text-sm font-medium shadow-sm">
              Cancel
            </Link>
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm font-medium shadow-sm">
              Save Employee
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
