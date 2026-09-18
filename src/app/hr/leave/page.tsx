import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Calendar, User, Clock, CheckCircle } from "lucide-react";

export default async function LeaveManagementPage() {
  const leaves = await prisma.leaveRequest.findMany({
    include: { employee: true },
    orderBy: { appliedAt: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Leave Management</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Track and approve employee leave requests.</p>
        </div>
        <button className="flex items-center justify-center p-3 border border-gray-300 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-slate-950 font-medium text-sm">
          + Request Leave
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
          <Calendar className="w-5 h-5 mr-2 text-indigo-600" /> Recent Requests
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Employee</th>
                <th className="py-3 px-4 font-medium">Leave Type</th>
                <th className="py-3 px-4 font-medium">Date Range</th>
                <th className="py-3 px-4 font-medium">Duration</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leaves.length === 0 ? (
                <tr><td colSpan={6} className="py-4 text-center text-gray-500 dark:text-gray-400 italic">No leave requests found.</td></tr>
              ) : leaves.map(leave => {
                const days = Math.ceil((leave.endDate.getTime() - leave.startDate.getTime()) / (1000 * 3600 * 24)) + 1;
                return (
                  <tr key={leave.id} className="hover:bg-gray-50 dark:bg-slate-950">
                    <td className="py-3 px-4">
                      <div className="flex items-center text-gray-900 dark:text-white font-medium">
                        {leave.employee.firstName} {leave.employee.lastName}
                      </div>
                      <div className="text-[10px] text-gray-400 uppercase mt-0.5">{leave.employee.department}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 dark:text-gray-300 rounded text-xs font-bold uppercase tracking-wider">
                        {leave.leaveType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {leave.startDate.toLocaleDateString()} - {leave.endDate.toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-gray-900 dark:text-white font-medium">
                      {days} {days === 1 ? 'day' : 'days'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        leave.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        leave.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {leave.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {leave.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button className="text-green-600 hover:text-green-800 font-medium text-xs">Approve</button>
                          <button className="text-red-600 hover:text-red-800 font-medium text-xs">Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
