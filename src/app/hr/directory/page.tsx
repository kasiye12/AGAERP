import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Users, UserPlus, Search, Briefcase } from "lucide-react";

export default async function EmployeeDirectoryPage() {
  const employees = await prisma.employee.findMany({
    orderBy: { hireDate: 'asc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/hr`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to HR Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Employee Directory (HR-ER)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Search and manage comprehensive employee records.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          <UserPlus className="w-5 h-5 mr-2" />
          Add Employee
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg mb-6 p-4 flex gap-4">
        <div className="flex-1 relative">
          <Search className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search by name, ID, or department..." 
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <select className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
          <option>All Departments</option>
          <option>Engineering</option>
          <option>HR & Admin</option>
          <option>Finance</option>
          <option>Procurement</option>
        </select>
        <select className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
          <option>All Employment Types</option>
          <option>PERMANENT</option>
          <option>TEMPORARY</option>
          <option>APPRENTICE</option>
        </select>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 dark:bg-slate-950">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Employee</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Role / Dept</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Employment Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200">
            {employees.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">No employees found.</td>
              </tr>
            ) : employees.map(emp => (
              <tr key={emp.id} className="hover:bg-gray-50 dark:bg-slate-950 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                      <Users className="h-6 w-6 text-gray-500 dark:text-gray-400" />
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{emp.firstName} {emp.lastName}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{emp.employeeCode} | TIN: {emp.tinNumber || 'N/A'}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900 dark:text-white">{emp.position}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{emp.department}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${emp.employmentType === 'PERMANENT' ? 'bg-blue-100 text-blue-800' : 
                      emp.employmentType === 'APPRENTICE' ? 'bg-purple-100 text-purple-800' : 
                      'bg-orange-100 text-orange-800'}`}>
                    {emp.employmentType}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${emp.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {emp.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                  <Link href={`/hr/employee/${emp.id}`} className="text-blue-600 hover:text-blue-900 bg-blue-50 px-3 py-1 rounded">
                    View File
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
