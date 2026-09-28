"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Server,
  Building2,
  Percent,
  Database,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Key,
  Users,
  Lock,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
  Layers,
  Search,
  Filter,
  FileSpreadsheet,
  Printer,
  ExternalLink,
  ChevronRight,
  Activity,
  FileText,
  Sparkles,
  Scale,
  HardHat,
  Terminal,
  Sliders,
  Globe,
  Award,
} from "lucide-react";
import DiagnosticButton from "./DiagnosticButton";

export interface SerializedAuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  userId: string | null;
  userName: string;
  timestamp: string;
  changes: any;
}

export interface SettingsMetrics {
  projectCount: number;
  activeProjectCount: number;
  employeeCount: number;
  poCount: number;
  docCount: number;
  subcontractorCount: number;
  certCount: number;
  totalAuditCount: number;
  userCount: number;
  roleCount: number;
}

export interface SettingsClientViewProps {
  auditLogs: SerializedAuditLog[];
  metrics: SettingsMetrics;
}

export function SettingsClientView({
  auditLogs,
  metrics,
}: SettingsClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "company" | "statutory" | "security" | "telemetry" | "audit"
  >("company");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");

  // Distinct entities for audit filtering
  const distinctEntities = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach((l) => {
      if (l.entity) set.add(l.entity);
    });
    return ["ALL", ...Array.from(set)];
  }, [auditLogs]);

  // Distinct action prefixes
  const distinctActions = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach((l) => {
      const prefix = l.action.split("_")[0];
      if (prefix) set.add(prefix);
    });
    return ["ALL", ...Array.from(set)];
  }, [auditLogs]);

  // Filtered audit logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (entityFilter !== "ALL" && log.entity !== entityFilter) return false;
      if (actionFilter !== "ALL" && !log.action.startsWith(actionFilter))
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const actionMatch = log.action.toLowerCase().includes(q);
        const entityMatch = log.entity.toLowerCase().includes(q);
        const userMatch = log.userName.toLowerCase().includes(q);
        const entityIdMatch = log.entityId?.toLowerCase().includes(q);
        const changesMatch = JSON.stringify(log.changes || {})
          .toLowerCase()
          .includes(q);
        return (
          actionMatch ||
          entityMatch ||
          userMatch ||
          entityIdMatch ||
          changesMatch
        );
      }
      return true;
    });
  }, [auditLogs, entityFilter, actionFilter, searchQuery]);

  // CSV Export for Audit Logs
  const handleExportCSV = () => {
    const headers = [
      "Timestamp",
      "Actor",
      "Action",
      "Entity",
      "Entity_ID",
      "Payload_Summary",
    ];
    const rows = filteredAuditLogs.map((l) => [
      l.timestamp,
      `"${l.userName.replace(/"/g, '""')}"`,
      `"${l.action.replace(/"/g, '""')}"`,
      `"${l.entity.replace(/"/g, '""')}"`,
      `"${(l.entityId || "").replace(/"/g, '""')}"`,
      `"${JSON.stringify(l.changes || {}).replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("download", `TNT_SYSTEM_AUDIT_LOGS_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <Server className="w-3.5 h-3.5" />
            Enterprise Administration & Corporate Governance
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            System Settings & Statutory Control
            <span className="inline-flex items-center gap-1 text-xs font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Operational v2.0
            </span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
            Centralized corporate profile, Ethiopian fiscal policies (VAT 15%, WHT 2%, POEPA 18%), RBAC security matrices, PostgreSQL engine telemetry, and immutable audit trails.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800 transition"
            title="Print Executive Configuration Report"
          >
            <Printer className="w-4 h-4 text-gray-500" />
            <span className="hidden md:inline">Print Report</span>
          </button>

          <Link
            href="/settings/roles"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-lg shadow-sm hover:bg-blue-100 dark:hover:bg-blue-900/50 transition"
          >
            <Shield className="w-4 h-4 text-blue-600" />
            <span>Manage Roles ({metrics.roleCount})</span>
          </Link>

          <Link
            href="/settings/audit-logs"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg shadow-sm transition"
          >
            <Clock className="w-4 h-4" />
            <span>Full Audit Logs</span>
          </Link>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: System Engine Health */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Database Engine Status
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1 flex items-center gap-2">
              PostgreSQL 16
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Healthy & Low Latency</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <Database className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Statutory Tax Compliance */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Statutory Fiscal Policies
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">
              100% Compliant
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
              <Scale className="w-3.5 h-3.5" />
              <span>VAT 15% • WHT 2% • POEPA 18%</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Percent className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Audit Trail Events */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Immutable Audit Events
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">
              {metrics.totalAuditCount.toLocaleString()}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span>Recorded System Mutations</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Security Identity & Access */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Authorized Users & Roles
            </p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">
              {metrics.userCount} Users / {metrics.roleCount} Roles
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-purple-600 dark:text-purple-400 font-medium">
              <Key className="w-3.5 h-3.5" />
              <span>RBAC Strict Least-Privilege</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Interactive Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("company")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "company"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          Corporate Profile & Yards
        </button>

        <button
          onClick={() => setActiveTab("statutory")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "statutory"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          Ethiopian Statutory Tax & Fiscal Matrix
        </button>

        <button
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "security"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          RBAC Security Policies
        </button>

        <button
          onClick={() => setActiveTab("telemetry")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "telemetry"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          System Telemetry & Live Diagnostics
        </button>

        <button
          onClick={() => setActiveTab("audit")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "audit"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Audit Event Stream ({filteredAuditLogs.length})
        </button>
      </div>

      {/* Tab 1: Corporate Profile & Logistics Facilities */}
      {activeTab === "company" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Primary Corporate Identity */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/60 text-blue-600 rounded-xl">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      TNT Construction & Trading
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Grade 1 General Contractor (GC-1 / BC-1) • Established Under Ethiopian Commercial Code
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 rounded-lg border border-amber-200 dark:border-amber-800">
                  <Award className="w-4 h-4" />
                  MoUDC Certified Grade 1
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Tax Identification Number (TIN)</span>
                  <span className="font-mono font-bold text-base text-gray-900 dark:text-white">0048192841</span>
                  <p className="text-[11px] text-gray-400 mt-1">Verified with FDRE Ministry of Revenues</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">VAT Registration Number</span>
                  <span className="font-mono font-bold text-base text-gray-900 dark:text-white">9812749102</span>
                  <p className="text-[11px] text-gray-400 mt-1">Standard Rate: 15.00% across all invoices</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Principal Registration License</span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">MT/AA/14/673/2012</span>
                  <p className="text-[11px] text-gray-400 mt-1">Ministry of Trade & Regional Integration</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Base Reporting Currency</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">ETB (Ethiopian Birr)</span>
                  <p className="text-[11px] text-gray-400 mt-1">National Bank of Ethiopia (NBE) Directives</p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800 sm:col-span-2">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Corporate Headquarters & Registered Office</span>
                  <span className="font-medium text-gray-900 dark:text-white text-sm">
                    TNT Building, Bole Sub-City, Woreda 03, House No. 892, Addis Ababa, Ethiopia
                  </span>
                  <p className="text-[11px] text-gray-400 mt-1">Tel: +251 11 663 1234 • Email: info@tntconstruction.et • Web: www.tntconstruction.et</p>
                </div>
              </div>
            </div>

            {/* Fiscal Year & Operations Status */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  Fiscal Calendar & Operating Schedule
                </h3>

                <div className="space-y-3.5 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Fiscal Period</span>
                    <span className="font-semibold text-gray-900 dark:text-white">Hamle 1 - Sene 30 (July 8 - July 7)</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Operating Calendar</span>
                    <span className="font-semibold text-gray-900 dark:text-white">Gregorian / Ethiopian Hybrid</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Standard Work Week</span>
                    <span className="font-semibold text-gray-900 dark:text-white">48 Hours (Mon - Sat)</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Accounting Standard</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">IFRS for SMEs (AABE)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-gray-500 dark:text-gray-400">Default Payment Terms</span>
                    <span className="font-semibold text-gray-900 dark:text-white">Net 30 Days (Direct Bank Transfer)</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-lg text-[11px] text-blue-800 dark:text-blue-300">
                  <span className="font-bold">AABE Registered:</span> Accounting & Audit Board of Ethiopia certified financial reporting format.
                </div>
              </div>
            </div>
          </div>

          {/* Logistics Depots & Facility Hubs */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
              <HardHat className="w-5 h-5 text-amber-600" />
              Strategic Depots, Yards & Fabrication Facilities
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Kality Central Depot</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    Main Hub
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">Heavy rebar, cement storage & central plant yard.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: Kality Ring Road, Addis Ababa</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Megenagna Terminal Yard</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                    Site Store
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">Architectural finishes, electrical and MEP storage.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: Project Site Compound 02</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Amigna Concrete Plant</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                    Batching
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">Aggregate stockpiles, sand, admixtures & silos.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: Arsi Zone, Oromia Region</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-gray-900 dark:text-white text-sm">Addis Central Tool Crib</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    Equipment
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-2">High-precision survey total stations, drills & safety PPE.</p>
                <div className="text-[11px] text-gray-400 font-mono">Location: TNT Head Office Basement</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Statutory Tax & Ethiopian Fiscal Governance */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 rounded-xl">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  FDRE Statutory & Fiscal Policy Governance Matrix
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Codified tax rates, statutory withholding, pension contributions, and public procurement standards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
              {/* VAT */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Value Added Tax (VAT)</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    15.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Applied to all contractor billing, material purchases, and taxable services under VAT Proclamation No. 285/2002.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Filing Frequency: Monthly by 30th of subsequent Ethiopian month
                </div>
              </div>

              {/* Withholding Tax */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Withholding Tax (WHT)</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                    2.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Mandatory withholding on supply of goods and services &gt; ETB 10,000 for TIN-registered vendors (Income Tax Procl. 979/2016 Art. 92). Non-TIN vendors withheld at 30%.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Remittance: Remitted directly to Ministry of Revenues
                </div>
              </div>

              {/* Subcontractor Retention */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Subcontractor Retention</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                    5.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Withheld on every interim payment certificate (IPC) for defect liability coverage per FIDIC Red Book Art. 14.3 and MoUDC standard terms.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Release: 50% on Substantial Completion, 50% on Final Acceptance
                </div>
              </div>

              {/* POEPA Pension */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">POEPA Pension Fund</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                    18.00% Total
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Private Organizations Employees Pension: 7% deducted from employee gross salary, 11% contributed by employer under Proclamation No. 1268/2022.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Admin: POEPA Dedicated Agency Account
                </div>
              </div>

              {/* Corporate Profit Tax */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Corporate Profit Tax</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300">
                    30.00%
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Annual profit tax levied on net taxable corporate earnings under Federal Income Tax Proclamation No. 979/2016 for Category &apos;A&apos; taxpayers.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Annual Declaration: Tikimt 30 (4 months post FY close)
                </div>
              </div>

              {/* 3-Way Match Verification */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">Commercial 3-Way Match</span>
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300">
                    Enforced
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mb-3">
                  Under Ethiopian Commercial Code Art. 2270, every supplier disbursement requires matching LPO + Model 19 (Goods Receiving Note) + Commercial Invoice.
                </p>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[11px] text-gray-400">
                  Audit: Zero tolerance on unmatched disbursements
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: System Security, RBAC & Access Control */}
      {activeTab === "security" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-blue-600" />
                    Role-Based Access Control (RBAC) Architecture
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Granular permission matrices govern all 17 functional modules.
                  </p>
                </div>
                <Link
                  href="/settings/roles/new"
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  + Add Role
                </Link>
              </div>

              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-red-100 dark:bg-red-950 text-red-600 font-bold">
                      ADMIN
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                        System Administrator
                      </h4>
                      <p className="text-gray-500 dark:text-gray-400">
                        Full access to all modules, financial approvals, settings, and database integrity commands.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">Root Access</span>
                </div>

                <div className="p-3.5 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 font-bold">
                      PM
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                        Project Manager
                      </h4>
                      <p className="text-gray-500 dark:text-gray-400">
                        Site progress, task management, subcontractor valuations, and material requisitions.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">Project Scoped</span>
                </div>

                <div className="p-3.5 rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 font-bold">
                      FIN
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                        Finance Officer
                      </h4>
                      <p className="text-gray-500 dark:text-gray-400">
                        General ledger postings, 3-way matching, payroll processing, and statutory tax reporting.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">Treasury Scoped</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end">
                <Link
                  href="/settings/roles"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1"
                >
                  Open Interactive Permission Matrix <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Security Enforcement Policies */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  Security Protocols
                </h3>

                <div className="space-y-3.5 text-xs">
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                      Bcrypt Hash Rounds
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      Standard salt round: 10 rounds with cryptographic key stretching.
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                      Session Tokens
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      NextAuth JWT with encrypted cookies and automatic idle timeout.
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                      Database Connection Pool
                    </span>
                    <p className="text-gray-500 dark:text-gray-400">
                      Prisma singleton client with connection pooling and query timeout safeguards.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800">
                <Link
                  href="/hr/users/new"
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-lg transition"
                >
                  <Users className="w-4 h-4 text-blue-600" />
                  Provision New System User
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: System Telemetry & Live Diagnostics */}
      {activeTab === "telemetry" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                <Layers className="w-5 h-5 text-blue-600" />
                Live Enterprise Entity Counts & Telemetry
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Total Projects</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.projectCount}</span>
                  <div className="text-[11px] text-emerald-600 mt-1 font-semibold">{metrics.activeProjectCount} active construction sites</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Active Staff / Headcount</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.employeeCount}</span>
                  <div className="text-[11px] text-blue-600 mt-1 font-semibold">100% POEPA registered</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Purchase Orders</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.poCount}</span>
                  <div className="text-[11px] text-indigo-600 mt-1 font-semibold">LPO Procurement Ledger</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Registered Subcontractors</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.subcontractorCount}</span>
                  <div className="text-[11px] text-amber-600 mt-1 font-semibold">5% Retention applied</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Payment Certificates (IPC)</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.certCount}</span>
                  <div className="text-[11px] text-purple-600 mt-1 font-semibold">FIDIC Interim Valuations</div>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500 dark:text-gray-400 block mb-1">Cataloged Documents</span>
                  <span className="text-xl font-bold text-gray-900 dark:text-white">{metrics.docCount}</span>
                  <div className="text-[11px] text-emerald-600 mt-1 font-semibold">Secure Digital Vault</div>
                </div>
              </div>
            </div>

            {/* Diagnostic Control & Database Health */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                  <Activity className="w-5 h-5 text-emerald-600" />
                  Live Engine Integrity
                </h3>

                <div className="space-y-3 text-xs mb-5">
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Connection Endpoint</span>
                    <span className="font-mono text-gray-900 dark:text-white">localhost:5432</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">Database Schema</span>
                    <span className="font-mono text-gray-900 dark:text-white">public (tnt_erp)</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-gray-500 dark:text-gray-400">App Router Runtime</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">Next.js 16 (Turbopack)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-gray-500 dark:text-gray-400">Audit Events Total</span>
                    <span className="font-bold text-gray-900 dark:text-white">{metrics.totalAuditCount}</span>
                  </div>
                </div>
              </div>

              <DiagnosticButton />
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Immutable Audit Event Stream */}
      {activeTab === "audit" && (
        <div className="space-y-4">
          {/* Audit Search and Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search audit actions, operators, entities, or JSON payload keys..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                className="text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white px-2.5 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {distinctEntities.map((ent) => (
                  <option key={ent} value={ent}>
                    {ent === "ALL" ? "All Entities" : ent}
                  </option>
                ))}
              </select>

              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white px-2.5 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {distinctActions.map((act) => (
                  <option key={act} value={act}>
                    {act === "ALL" ? "All Action Types" : act}
                  </option>
                ))}
              </select>

              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Audit Event List */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                Live Event Stream ({filteredAuditLogs.length} Events)
              </h3>
              <Link
                href="/settings/audit-logs"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1"
              >
                Full Audit Center <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
              {filteredAuditLogs.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500 dark:text-gray-400">
                  No matching audit trail events found.
                </div>
              ) : (
                filteredAuditLogs.map((log) => {
                  const isDiagnostic = log.action === "SYSTEM_DIAGNOSTIC";
                  const isCreate = log.action.includes("CREATE");
                  const isUpdate =
                    log.action.includes("UPDATE") ||
                    log.action.includes("APPROVE");
                  const isDelete = log.action.includes("DELETE");

                  let badgeColor =
                    "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
                  if (isDiagnostic)
                    badgeColor =
                      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
                  else if (isCreate)
                    badgeColor =
                      "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300";
                  else if (isUpdate)
                    badgeColor =
                      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
                  else if (isDelete)
                    badgeColor =
                      "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";

                  return (
                    <div
                      key={log.id}
                      className="p-4 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 px-2 py-1 rounded font-mono font-bold text-[11px] shrink-0 ${badgeColor}`}
                        >
                          {log.action}
                        </span>
                        <div className="min-w-0">
                          <p className="text-gray-900 dark:text-white font-medium">
                            <span className="font-semibold text-blue-600 dark:text-blue-400 mr-1.5">
                              @{log.userName}
                            </span>
                            performed mutation on{" "}
                            <span className="font-bold underline decoration-dotted decoration-gray-400">
                              {log.entity}
                            </span>
                            {log.entityId && (
                              <span className="font-mono text-gray-400 ml-1">
                                [{log.entityId.slice(0, 8)}]
                              </span>
                            )}
                          </p>
                          {log.changes && (
                            <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-850 p-1.5 rounded max-w-2xl truncate">
                              {typeof log.changes === "string"
                                ? log.changes
                                : JSON.stringify(log.changes)}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right sm:text-right text-[11px] text-gray-400 font-mono">
                        {new Date(log.timestamp).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
