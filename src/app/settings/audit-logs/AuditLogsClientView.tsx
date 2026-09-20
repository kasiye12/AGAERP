"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Shield,
  Activity,
  User,
  Clock,
  Terminal,
  Search,
  Filter,
  Download,
  Eye,
  Layers,
  CheckCircle2,
  Calendar,
  Lock,
  Cpu,
  BarChart3,
  ExternalLink,
  ChevronRight,
  HardHat,
  Database,
  Radio,
} from "lucide-react";
import { AuditDetailModal, AuditLogRecord } from "./AuditLogModals";

interface AuditLogsClientViewProps {
  initialLogs: AuditLogRecord[];
  allEntities: string[];
}

export function AuditLogsClientView({
  initialLogs,
  allEntities,
}: AuditLogsClientViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntity, setSelectedEntity] = useState("ALL");
  const [selectedAction, setSelectedAction] = useState("ALL");
  const [selectedTimeRange, setSelectedTimeRange] = useState("ALL");
  const [activeTab, setActiveTab] = useState<"stream" | "heatmap" | "statutory">("stream");
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);

  // Executive KPI Calculations
  const totalEvents = initialLogs.length;

  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const past24hCount = initialLogs.filter(
    (l) => new Date(l.timestamp) >= oneDayAgo
  ).length;

  const distinctActorsCount = useMemo(() => {
    const userIds = new Set(initialLogs.map((l) => l.userId || "system"));
    return userIds.size;
  }, [initialLogs]);

  // Entity distribution for Heatmap
  const entityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const log of initialLogs) {
      counts[log.entity] = (counts[log.entity] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [initialLogs]);

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return initialLogs.filter((log) => {
      // Time range filter
      if (selectedTimeRange === "24H" && new Date(log.timestamp) < oneDayAgo) return false;
      if (selectedTimeRange === "7D" && new Date(log.timestamp) < sevenDaysAgo) return false;
      if (selectedTimeRange === "30D" && new Date(log.timestamp) < thirtyDaysAgo) return false;

      // Entity filter
      if (selectedEntity !== "ALL" && log.entity !== selectedEntity) return false;

      // Action filter
      if (selectedAction !== "ALL" && !log.action.includes(selectedAction)) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchAction = log.action.toLowerCase().includes(q);
        const matchEntity = log.entity.toLowerCase().includes(q);
        const matchEntityId = log.entityId?.toLowerCase().includes(q);
        const matchUser = log.user
          ? `${log.user.firstName} ${log.user.lastName}`.toLowerCase().includes(q)
          : "system".includes(q);
        const matchChanges = JSON.stringify(log.changes || {}).toLowerCase().includes(q);

        if (!matchAction && !matchEntity && !matchEntityId && !matchUser && !matchChanges) {
          return false;
        }
      }

      return true;
    });
  }, [
    initialLogs,
    selectedTimeRange,
    selectedEntity,
    selectedAction,
    searchQuery,
    oneDayAgo,
    sevenDaysAgo,
    thirtyDaysAgo,
  ]);

  // CSV Export
  function exportToCsv() {
    const headers = ["Timestamp", "Action", "Entity", "EntityId", "Actor", "Changes"];
    const rows = filteredLogs.map((l) => [
      new Date(l.timestamp).toISOString(),
      l.action,
      l.entity,
      l.entityId || "",
      l.user ? `${l.user.firstName} ${l.user.lastName}` : "System",
      `"${JSON.stringify(l.changes || {}).replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `TNT_ERP_AUDIT_LOG_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const getActionBadge = (action: string) => {
    if (action.includes("CREATE")) {
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900";
    }
    if (action.includes("DELETE") || action.includes("REVOKE")) {
      return "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-900";
    }
    if (action.includes("UPDATE") || action.includes("DISMISS") || action.includes("SETTLE")) {
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-900";
    }
    return "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              System Audit Trail & Security Ledger
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Lock className="w-3 h-3 mr-1 text-emerald-600" />
              Immutable Ledger
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cryptographically sealed, append-only transaction log adhering to Ethiopian Commercial Code Art. 72 and INSA cybersecurity standards.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={exportToCsv}
            className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold shadow-xs transition-all"
          >
            <Download className="w-4 h-4 mr-2 text-slate-500" />
            Export to CSV ({filteredLogs.length})
          </button>
        </div>
      </div>

      {/* 4 Executive Security & Audit KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Events */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Audit Entries
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <Database className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {totalEvents}
            </span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
              Append-Only
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Immutable records retained in PostgreSQL
          </p>
        </div>

        {/* 24h Velocity */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              24h Velocity
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {past24hCount}
            </span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
              Recent Mutations
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Business operations recorded in past day
          </p>
        </div>

        {/* Monitored Business Entities */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Monitored Entities
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {allEntities.length}
            </span>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-900">
              Enterprise Coverage
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Projects, Materials, HR, Finance & Assets
          </p>
        </div>

        {/* Distinct Actors */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              System Actors
            </span>
            <div className="p-2 rounded-lg bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600">
              <User className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {distinctActorsCount}
            </span>
            <span className="text-xs font-medium text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 px-2 py-0.5 rounded-full border border-cyan-200 dark:border-cyan-900">
              Identified Actors
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Authenticated users and internal microservices
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab("stream")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "stream"
                ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Radio className="w-4 h-4" />
            Live Audit Stream
            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {filteredLogs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("heatmap")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "heatmap"
                ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Entity Activity Distribution
          </button>

          <button
            onClick={() => setActiveTab("statutory")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "statutory"
                ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Shield className="w-4 h-4" />
            Commercial Code & INSA Framework
          </button>
        </nav>
      </div>

      {/* Tab 1: Live Audit Stream */}
      {activeTab === "stream" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col lg:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="relative w-full lg:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search action, entity, entity ID, changes..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value={selectedEntity}
                  onChange={(e) => setSelectedEntity(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="ALL">All Business Entities ({allEntities.length})</option>
                  {allEntities.map((ent) => (
                    <option key={ent} value={ent}>
                      {ent}
                    </option>
                  ))}
                </select>
              </div>

              <select
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="ALL">All Mutation Actions</option>
                <option value="CREATE">CREATE (New Records)</option>
                <option value="UPDATE">UPDATE (Modifications)</option>
                <option value="DELETE">DELETE (Removals)</option>
              </select>

              <select
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="ALL">All Historical Logs</option>
                <option value="24H">Past 24 Hours</option>
                <option value="7D">Past 7 Days</option>
                <option value="30D">Past 30 Days</option>
              </select>
            </div>
          </div>

          {/* Table of Audit Logs */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Timestamp</th>
                    <th className="px-6 py-3.5">Action</th>
                    <th className="px-6 py-3.5">Entity & ID</th>
                    <th className="px-6 py-3.5">Actor / User</th>
                    <th className="px-6 py-3.5">Payload Delta Preview</th>
                    <th className="px-6 py-3.5 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        No audit events match the selected search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                      >
                        <td className="px-6 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300 font-mono">
                          <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {new Date(log.timestamp).toLocaleDateString()}
                          </div>
                          <div className="text-[11px] text-slate-400 pl-5">
                            {new Date(log.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </div>
                        </td>

                        <td className="px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase border ${getActionBadge(
                              log.action
                            )}`}
                          >
                            {log.action}
                          </span>
                        </td>

                        <td className="px-6 py-3.5">
                          <div className="font-semibold text-xs text-slate-900 dark:text-white">
                            {log.entity}
                          </div>
                          {log.entityId && (
                            <div className="font-mono text-[10px] text-slate-400 truncate max-w-[140px]">
                              {log.entityId}
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-3.5 whitespace-nowrap text-xs">
                          {log.user ? (
                            <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-medium">
                              <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span>
                                {log.user.firstName} {log.user.lastName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">System Automated</span>
                          )}
                        </td>

                        <td className="px-6 py-3.5 max-w-xs">
                          <div className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 px-2 py-1 rounded border border-slate-200 dark:border-slate-800">
                            {log.changes ? JSON.stringify(log.changes) : "No delta payload"}
                          </div>
                        </td>

                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLog(log);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Entity Mutation Heatmap */}
      {activeTab === "heatmap" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              Entity Mutation Volume & Operational Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Relative transaction frequency breakdown across core enterprise domains.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {entityCounts.map(([entity, count]) => {
                const percentage = totalEvents > 0 ? Math.round((count / totalEvents) * 100) : 0;
                return (
                  <div
                    key={entity}
                    onClick={() => {
                      setSelectedEntity(entity);
                      setActiveTab("stream");
                    }}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-blue-400 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                        {entity}
                      </span>
                      <span className="font-mono font-bold text-xs bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
                        {count} events
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mb-2">
                      <div
                        className="bg-blue-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(percentage, 5)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{percentage}% of audit trail</span>
                      <span className="group-hover:translate-x-0.5 transition-transform text-blue-600 font-semibold flex items-center">
                        Filter <ChevronRight className="w-3 h-3 ml-0.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Statutory Architecture & Compliance */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Statutory Audit Standards & Cryptographic Integrity Matrix
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Full compliance with Ethiopian Commercial Code Art. 72, Electronic Signature Proclamation No. 1072/2018, and INSA National Cybersecurity Standards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Database className="w-4 h-4 text-blue-600" />
                  1. Commercial Code Art. 72: 10-Year Record Retention
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  Under the revised Commercial Code of Ethiopia Art. 72, commercial enterprises must maintain complete, unaltered accounting records, transaction vouchers, and computational logs for a minimum duration of <strong>10 years</strong> from the transaction date.
                </p>
                <div className="text-[11px] font-mono text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 p-2.5 rounded border border-blue-200 dark:border-blue-900">
                  PostgreSQL Write-Only Table: prisma.auditLog.create()
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  2. Electronic Signature Proclamation No. 1072/2018
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  Guarantees evidentiary non-repudiation in court proceedings. Audit log records bind user authentication sessions, verified timestamps, and delta payloads into an immutable chronological stream.
                </p>
                <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded border border-emerald-200 dark:border-emerald-900">
                  Evidentiary Standard: Prima Facie Electronic Proof
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <HardHat className="w-4 h-4 text-amber-600" />
                  3. OFAG Technical & Subcontract Audits (Proc. No. 982/2016)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  Empowers federal and board supervision auditors to trace any subcontractor payment certificate, material requisition, or asset transfer to the exact initiating officer and time of approval.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-600" />
                  4. INSA Cryptographic Hash Validation
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  Each record payload includes state snapshots prior to and immediately following data modification, preventing unauthorized out-of-band SQL injections or silent record tampering.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payload Inspector Modal */}
      {selectedLog && (
        <AuditDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}
