import { prisma } from "@/lib/prisma";

export default async function SettingsPage() {
  const auditLogs = await prisma.auditLog.findMany({
    take: 20,
    orderBy: {
      timestamp: "desc"
    },
    include: {
      user: true
    }
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">System Settings & Audit</h1>
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
          System configuration and recent audit trail.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Configuration</h2>
            <div className="space-y-4 text-sm text-gray-600">
              <div className="flex justify-between border-b pb-2">
                <span>System Version</span>
                <span className="font-medium text-gray-900 dark:text-white">v1.0.0-rc</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span>Environment</span>
                <span className="font-medium text-gray-900 dark:text-white">Production</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span>Database Status</span>
                <span className="font-medium text-green-600">Connected</span>
              </div>
            </div>
            <div className="mt-6">
              <button className="w-full inline-flex justify-center rounded-md border border-gray-300 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 shadow-sm hover:bg-gray-50 dark:bg-slate-950">
                Manage Lookups
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Audit Trail</h2>
            <div className="flow-root">
              <ul className="-mb-8">
                {auditLogs.length === 0 ? (
                  <li className="text-sm text-gray-500 dark:text-gray-400 py-4">No audit logs available.</li>
                ) : auditLogs.map((log, logIdx) => (
                  <li key={log.id}>
                    <div className="relative pb-8">
                      {logIdx !== auditLogs.length - 1 ? (
                        <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true" />
                      ) : null}
                      <div className="relative flex space-x-3">
                        <div>
                          <span className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center ring-8 ring-white">
                            <span className="text-xs font-semibold text-blue-600">{log.action[0]}</span>
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              <span className="font-medium text-gray-900 dark:text-white mr-1">{log.user?.username || 'System'}</span>
                              performed <span className="font-bold text-gray-900 dark:text-white">{log.action}</span> on <span className="font-semibold text-gray-700 dark:text-gray-300">{log.entity}</span>
                            </p>
                          </div>
                          <div className="text-right text-sm whitespace-nowrap text-gray-500 dark:text-gray-400">
                            <time dateTime={log.timestamp.toISOString()}>{log.timestamp.toLocaleString()}</time>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
