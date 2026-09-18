import { getLiveNotifications } from "@/lib/notifications";
import Link from "next/link";
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCircle,
  Clock,
  Package,
  Calendar,
  Wrench,
  ShieldAlert,
  ArrowRight,
  ExternalLink
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const alerts = await getLiveNotifications();

  const criticalCount = alerts.filter((a) => a.severity === "CRITICAL").length;
  const warningCount = alerts.filter((a) => a.severity === "WARNING").length;
  const infoCount = alerts.filter((a) => a.severity === "INFO").length;
  const pendingApprovals = alerts.filter((a) => a.type === "APPROVAL").length;
  const inventoryAlerts = alerts.filter((a) => a.type === "INVENTORY").length;
  const taskAlerts = alerts.filter((a) => a.type === "TASK").length;

  const getIcon = (type: string) => {
    switch (type) {
      case "INVENTORY":
        return <Package className="w-5 h-5 text-amber-500" />;
      case "APPROVAL":
        return <Clock className="w-5 h-5 text-blue-500" />;
      case "TASK":
        return <Calendar className="w-5 h-5 text-rose-500" />;
      case "ASSET":
        return <Wrench className="w-5 h-5 text-orange-500" />;
      default:
        return <ShieldAlert className="w-5 h-5 text-indigo-500" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-200 dark:border-red-900";
      case "WARNING":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-900";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-900";
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Operations & Alert Command Center
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Real-time proactive monitoring across procurement, inventory, projects, and workforce approvals.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/approvals"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            Review Approvals Inbox &rarr;
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Critical Alerts
            </span>
            <AlertOctagon className="w-5 h-5 text-red-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{criticalCount}</span>
            <span className="text-xs text-red-600 font-medium">Require immediate action</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Pending Approvals
            </span>
            <Clock className="w-5 h-5 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{pendingApprovals}</span>
            <span className="text-xs text-blue-600 font-medium">Awaiting sign-off</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Low Stock Warnings
            </span>
            <Package className="w-5 h-5 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{inventoryAlerts}</span>
            <span className="text-xs text-amber-600 font-medium">Under reorder level</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Overdue Tasks
            </span>
            <Calendar className="w-5 h-5 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{taskAlerts}</span>
            <span className="text-xs text-rose-600 font-medium">Past project milestone</span>
          </div>
        </div>
      </div>

      {/* Alerts Table/List */}
      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Operational Alerts Log ({alerts.length})
          </h2>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Auto-refreshing via database triggers
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="py-16 text-center">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              All Systems Optimal
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
              There are currently no active bottlenecks, low-stock warnings, or delayed project deliverables.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-slate-800">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-5 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-lg bg-gray-100 dark:bg-slate-800 shrink-0 mt-0.5">
                    {getIcon(alert.type)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-sm text-gray-900 dark:text-white">
                        {alert.title}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${getSeverityBadge(
                          alert.severity
                        )}`}
                      >
                        {alert.severity}
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        • {new Date(alert.timestamp).toLocaleDateString()} at{" "}
                        {new Date(alert.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {alert.message}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-3 sm:self-center">
                  <Link
                    href={alert.href}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 transition-colors"
                  >
                    Action Item <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
