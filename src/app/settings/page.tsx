import { prisma } from "@/lib/prisma";
import {
  Building2,
  ShieldAlert,
  Database,
  Server,
  Activity,
  CheckCircle,
  FileSpreadsheet,
  Clock,
  User as UserIcon,
  Layers,
  FileCheck,
  Percent,
  Briefcase,
  Users,
  ShoppingCart
} from "lucide-react";
import DiagnosticButton from "./DiagnosticButton";

export default async function SettingsPage() {
  const [
    auditLogs,
    projectCount,
    activeProjectCount,
    employeeCount,
    poCount,
    docCount,
    subcontractorCount,
    certCount,
    totalAuditCount,
  ] = await Promise.all([
    prisma.auditLog.findMany({
      take: 25,
      orderBy: {
        timestamp: "desc",
      },
      include: {
        user: true,
      },
    }),
    prisma.project.count(),
    prisma.project.count({ where: { status: "ACTIVE" } }),
    prisma.employee.count(),
    prisma.purchaseOrder.count(),
    prisma.documentRecord.count(),
    prisma.subContractor.count(),
    prisma.paymentCertificate.count(),
    prisma.auditLog.count(),
  ]);

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
          <Server className="w-7 h-7 text-blue-600" />
          Enterprise Settings & System Administration
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Corporate master profile, statutory tax configuration, database telemetry, and immutable audit logs.
        </p>
      </div>

      {/* Top 3 Core Pillar Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Company Profile */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 rounded-lg">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">TNT Construction & Trading</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Grade 1 General Contractor (GC-1 / BC-1)</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Tax Identification (TIN)</span>
              <span className="font-mono font-semibold text-gray-900 dark:text-white">0048192841</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">VAT Registration No.</span>
              <span className="font-mono font-semibold text-gray-900 dark:text-white">9812749102</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Registered Office</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">Bole Sub-City, Addis Ababa</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Official Contact</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">+251 11 663 1234</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Corporate Email</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">info@tntconstruction.et</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-gray-500 dark:text-gray-400">Base Currency</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">ETB (Ethiopian Birr)</span>
            </div>
          </div>
        </div>

        {/* Statutory & Fiscal Configuration */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 rounded-lg">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Statutory & Fiscal Policies</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">FDRE Ministry of Revenues & Labor Rules</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Value Added Tax (VAT)</span>
              <span className="font-bold text-gray-900 dark:text-white bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded">15.00%</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Subcontractor Retention</span>
              <span className="font-bold text-gray-900 dark:text-white bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded">5.00%</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Employee Pension Contribution</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">7.00% (Procl. 979/2016)</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Employer Pension Contribution</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">11.00%</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
              <span className="text-gray-500 dark:text-gray-400">Corporate Profit Tax</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">30.00%</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-gray-500 dark:text-gray-400">Ethiopian Fiscal Year</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">Hamle 1 - Sene 30</span>
            </div>
          </div>
        </div>

        {/* Database Telemetry & Diagnostics */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 rounded-lg">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">Database Engine & Health</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">PostgreSQL 16 Engine Status</p>
              </div>
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
                <span className="text-gray-500 dark:text-gray-400">Connection Status</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle className="w-3.5 h-3.5" /> Healthy & Connected
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
                <span className="text-gray-500 dark:text-gray-400">Host & Port</span>
                <span className="font-mono text-gray-800 dark:text-gray-200">localhost:5432</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-slate-800/60">
                <span className="text-gray-500 dark:text-gray-400">Target Database</span>
                <span className="font-mono text-gray-800 dark:text-gray-200">postgresql (public)</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-gray-500 dark:text-gray-400">Total Audit Logs</span>
                <span className="font-semibold text-gray-900 dark:text-white">{totalAuditCount} events</span>
              </div>
            </div>
          </div>

          <DiagnosticButton />
        </div>
      </div>

      {/* Live Entity Counter Telemetry */}
      <div>
        <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600" />
          Enterprise Live Entity Metrics
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400">Total Projects</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{projectCount}</p>
            <span className="text-[11px] text-green-600 font-medium">{activeProjectCount} active</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400">Staff / Employees</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{employeeCount}</p>
            <span className="text-[11px] text-blue-600 font-medium">Headcount</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400">Purchase Orders</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{poCount}</p>
            <span className="text-[11px] text-indigo-600 font-medium">Procurement</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400">Subcontractors</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{subcontractorCount}</p>
            <span className="text-[11px] text-amber-600 font-medium">Registered</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400">IPC Certificates</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{certCount}</p>
            <span className="text-[11px] text-purple-600 font-medium">Valuations</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400">Vault Documents</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{docCount}</p>
            <span className="text-[11px] text-emerald-600 font-medium">Cataloged</span>
          </div>
        </div>
      </div>

      {/* Immutable Audit Trail */}
      <div className="bg-white dark:bg-slate-900 shadow-sm rounded-xl border border-gray-200 dark:border-slate-800 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-gray-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              System Audit Trail & Event Stream
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Chronological log of system actions, financial approvals, user mutations, and database diagnostics.
            </p>
          </div>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-800 px-3 py-1 rounded-full w-fit">
            Showing latest {auditLogs.length} events
          </span>
        </div>

        <div className="flow-root">
          <ul className="-mb-8">
            {auditLogs.length === 0 ? (
              <li className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">
                No system audit events recorded yet.
              </li>
            ) : (
              auditLogs.map((log, logIdx) => {
                const isDiagnostic = log.action === "SYSTEM_DIAGNOSTIC";
                const isCreate = log.action.includes("CREATE");
                const isUpdate = log.action.includes("UPDATE") || log.action.includes("APPROVE");
                const isDelete = log.action.includes("DELETE");

                let badgeColor = "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
                if (isDiagnostic) badgeColor = "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
                else if (isCreate) badgeColor = "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300";
                else if (isUpdate) badgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
                else if (isDelete) badgeColor = "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";

                return (
                  <li key={log.id}>
                    <div className="relative pb-6">
                      {logIdx !== auditLogs.length - 1 ? (
                        <span
                          className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-slate-800"
                          aria-hidden="true"
                        />
                      ) : null}
                      <div className="relative flex items-start space-x-3">
                        <div>
                          <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-4 ring-white dark:ring-slate-900 ${badgeColor}`}>
                            <span className="text-xs font-bold">{log.action[0]}</span>
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 pt-0.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                          <div>
                            <p className="text-sm text-gray-800 dark:text-gray-200">
                              <span className="font-semibold text-gray-900 dark:text-white mr-1.5">
                                {log.user?.username || (log.userId ? `User #${log.userId.slice(0, 6)}` : "System Daemon")}
                              </span>
                              performed{" "}
                              <span className={`inline-block px-1.5 py-0.5 text-[11px] font-bold rounded font-mono ${badgeColor}`}>
                                {log.action}
                              </span>{" "}
                              on <span className="font-semibold text-gray-900 dark:text-white">{log.entity}</span>
                              {log.entityId && (
                                <span className="text-xs font-mono text-gray-400 ml-1">
                                  ({log.entityId.slice(0, 8)}...)
                                </span>
                              )}
                            </p>
                            {log.changes && (
                              <div className="mt-1 text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-800/60 p-2 rounded max-w-xl truncate">
                                {typeof log.changes === "string"
                                  ? log.changes
                                  : JSON.stringify(log.changes)}
                              </div>
                            )}
                          </div>
                          <div className="text-right text-xs text-gray-400 dark:text-gray-500 shrink-0 font-medium">
                            <time dateTime={log.timestamp.toISOString()}>
                              {new Date(log.timestamp).toLocaleString("en-US", {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                              })}
                            </time>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
