import { prisma } from "@/lib/prisma";
import { Activity, Shield, User, Clock, Terminal } from "lucide-react";

export default async function AuditLogsPage() {
  const logs = await prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { timestamp: 'desc' },
    take: 100 // Only show last 100 for performance
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">System Audit Logs</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Track and monitor all data modifications to comply with GR-GR-004.</p>
        </div>
        <button className="flex items-center justify-center p-3 border border-gray-300 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-slate-950 font-medium text-sm">
          Export Logs to CSV
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
          <Terminal className="w-5 h-5 mr-2 text-gray-600" /> Recent Activity (Latest 100)
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">User / Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Entity</th>
                <th className="py-3 px-4 font-medium">Changes Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.length === 0 ? (
                <tr><td colSpan={5} className="py-4 text-center text-gray-500 dark:text-gray-400 italic">No audit logs found.</td></tr>
              ) : logs.map(log => (
                <tr key={log.id} className="hover:bg-gray-50 dark:bg-slate-950">
                  <td className="py-3 px-4">
                    <div className="flex items-center text-gray-900 dark:text-white font-medium">
                      <Clock className="w-4 h-4 mr-1 text-gray-400" /> {log.timestamp.toLocaleString()}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {log.user ? (
                      <div className="flex items-center text-gray-900 dark:text-white">
                        <User className="w-4 h-4 mr-2 text-indigo-500" />
                        <span className="font-medium">{log.user.firstName} {log.user.lastName}</span>
                      </div>
                    ) : (
                      <span className="text-gray-400 italic">System</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                      log.action === 'CREATE' ? 'bg-green-100 text-green-700' :
                      log.action === 'UPDATE' ? 'bg-blue-100 text-blue-700' :
                      log.action === 'DELETE' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700 dark:text-gray-300'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs text-gray-800">{log.entity}</div>
                    {log.entityId && <div className="text-[10px] text-gray-400 mt-1">ID: {log.entityId}</div>}
                  </td>
                  <td className="py-3 px-4">
                    <div className="max-w-xs truncate font-mono text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-950 p-2 rounded border border-gray-100">
                      {log.changes ? JSON.stringify(log.changes) : 'No delta recorded'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
