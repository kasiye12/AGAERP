"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCircle2,
  Clock,
  Package,
  Calendar,
  Wrench,
  ShieldAlert,
  ArrowRight,
  Search,
  Filter,
  Flame,
  Radio,
  FileCheck2,
  Building2,
  CheckCircle,
  HardHat,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { NotificationItem } from "@/lib/notifications";
import {
  BroadcastAlertModal,
  DismissAlertButton,
  ClearAllAlertsButton,
} from "./NotificationModals";

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

interface NotificationsClientViewProps {
  alerts: NotificationItem[];
  projects: ProjectOption[];
}

export function NotificationsClientView({
  alerts,
  projects,
}: NotificationsClientViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");
  const [selectedDomain, setSelectedDomain] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<
    "feed" | "critical" | "approvals" | "compliance"
  >("feed");

  // KPI Calculations
  const criticalCount = alerts.filter((a) => a.severity === "CRITICAL").length;
  const warningCount = alerts.filter((a) => a.severity === "WARNING").length;
  const pendingApprovals = alerts.filter((a) => a.type === "APPROVAL").length;
  const inventoryAlerts = alerts.filter((a) => a.type === "INVENTORY").length;
  const taskAlerts = alerts.filter((a) => a.type === "TASK").length;

  // Filtered Alerts
  const filteredAlerts = alerts.filter((alert) => {
    // Tab filter
    if (activeTab === "critical" && alert.severity !== "CRITICAL") return false;
    if (activeTab === "approvals" && alert.type !== "APPROVAL") return false;

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = alert.title.toLowerCase().includes(q);
      const matchMsg = alert.message.toLowerCase().includes(q);
      if (!matchTitle && !matchMsg) return false;
    }

    // Severity filter
    if (selectedSeverity !== "ALL" && alert.severity !== selectedSeverity) {
      return false;
    }

    // Domain filter
    if (selectedDomain !== "ALL" && alert.type !== selectedDomain) {
      return false;
    }

    return true;
  });

  const getDomainIcon = (type: string) => {
    switch (type) {
      case "INVENTORY":
        return <Package className="w-4 h-4 text-amber-500" />;
      case "APPROVAL":
        return <Clock className="w-4 h-4 text-blue-500" />;
      case "TASK":
        return <Calendar className="w-4 h-4 text-rose-500" />;
      case "ASSET":
        return <Wrench className="w-4 h-4 text-orange-500" />;
      default:
        return <ShieldAlert className="w-4 h-4 text-indigo-500" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900";
      case "WARNING":
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900";
      default:
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Title & Action Modals */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Operations & Alert Command Center
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
              <Radio className="w-3 h-3 mr-1 animate-pulse text-blue-600" />
              Live Stream
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time proactive monitoring across procurement, inventory, projects, and workforce approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ClearAllAlertsButton />
          <BroadcastAlertModal projects={projects} />
          <Link
            href="/approvals"
            className="inline-flex items-center px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all"
          >
            Approvals Inbox
            <ChevronRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      </div>

      {/* 4 Executive Alert KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Critical Alerts */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Critical Blockers
            </span>
            <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600">
              <AlertOctagon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {criticalCount}
            </span>
            <span className="text-xs font-medium text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-900">
              Immediate Action
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Zero-stock items and overdue CPM milestones
          </p>
        </div>

        {/* Pending Approvals */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pending Approvals
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {pendingApprovals}
            </span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
              Awaiting Sign-off
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Material requests, leaves & payment certificates
          </p>
        </div>

        {/* Supply Chain / Low Stock */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Low Stock Warnings
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {inventoryAlerts}
            </span>
            <span className="text-xs font-medium text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
              Below Safety Buffer
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            ESA materials under depot minimum reorder points
          </p>
        </div>

        {/* Schedule & Task Overdue */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Delayed CPM Tasks
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {taskAlerts}
            </span>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-900">
              Schedule Risk
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            WBS activities exceeding planned target finish dates
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab("feed")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "feed"
                ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Radio className="w-4 h-4" />
            Live Operational Stream
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {alerts.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("critical")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "critical"
                ? "border-rose-600 text-rose-600 dark:border-rose-400 dark:text-rose-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Flame className="w-4 h-4" />
            Critical Infrastructure & Early Warnings
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300">
              {criticalCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("approvals")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "approvals"
                ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            Approval Bottlenecks & Sign-offs
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
              {pendingApprovals}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("compliance")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "compliance"
                ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <HardHat className="w-4 h-4" />
            Statutory Safety & Escalation Protocols
          </button>
        </nav>
      </div>

      {/* Main Content Area */}
      {activeTab !== "compliance" ? (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search alerts, vouchers, projects..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value={selectedSeverity}
                  onChange={(e) => setSelectedSeverity(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Severities</option>
                  <option value="CRITICAL">Critical Only</option>
                  <option value="WARNING">Warnings</option>
                  <option value="INFO">Informational</option>
                </select>
              </div>

              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Operational Domains</option>
                <option value="APPROVAL">Approvals & Workflow</option>
                <option value="INVENTORY">Inventory & ESA Stock</option>
                <option value="TASK">CPM Schedule & Tasks</option>
                <option value="ASSET">Equipment & Plant</option>
                <option value="SYSTEM">Notices & Directives</option>
              </select>
            </div>
          </div>

          {/* Alerts Feed */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Active Dispatch Stream ({filteredAlerts.length})
                </h2>
                {activeTab === "critical" && (
                  <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    (Filtered to Critical Hazards)
                  </span>
                )}
                {activeTab === "approvals" && (
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                    (Filtered to Awaiting Sign-offs)
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                Auto-refreshed via transactional triggers
              </span>
            </div>

            {filteredAlerts.length === 0 ? (
              <div className="py-16 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  All Systems Optimal
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  No active operational alerts or bottlenecks match the selected filters.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0 mt-0.5">
                        {getDomainIcon(alert.type)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-semibold text-sm text-slate-900 dark:text-white">
                            {alert.title}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${getSeverityBadge(
                              alert.severity
                            )}`}
                          >
                            {alert.severity}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                            {alert.type}
                          </span>
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            • {new Date(alert.timestamp).toLocaleDateString()} at{" "}
                            {new Date(alert.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                          {alert.message}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2.5 sm:self-center">
                      {alert.id.startsWith("sys-") && (
                        <DismissAlertButton
                          id={alert.id}
                          title={alert.title}
                        />
                      )}
                      <Link
                        href={alert.href}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 transition-colors"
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
      ) : (
        /* Statutory Safety & Escalation Matrix Tab */
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600">
                <HardHat className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Ethiopian Construction Safety & Emergency Escalation Matrix
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mandatory operational alert protocols under ECWC Site Safety Directives, Ministry of Urban and Infrastructure (MoUI) guidelines, and FIDIC Clause 20 Early Warning Notices.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              {/* Level 1: Red Alert */}
              <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                    <h4 className="font-bold text-sm text-rose-900 dark:text-rose-200">
                      Tier 1: Red Critical Hazard
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200 uppercase">
                    &lt; 30 Min Response
                  </span>
                </div>
                <p className="text-xs text-rose-800 dark:text-rose-300 mb-3">
                  Severe structural displacement, deep trench collapses, fuel/explosive spills, or fatal safety incidents.
                </p>
                <ul className="text-xs text-rose-700 dark:text-rose-300 space-y-1 list-disc pl-4 font-mono">
                  <li>Trigger immediate emergency sirens and evacuate active work zone.</li>
                  <li>Notify Resident Engineer and Project Manager within 15 minutes.</li>
                  <li>File Form HSE-IR-01 to MoUI and local district police within 24h.</li>
                </ul>
              </div>

              {/* Level 2: Amber Operational Bottleneck */}
              <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <h4 className="font-bold text-sm text-amber-900 dark:text-amber-200">
                      Tier 2: Amber Supply / Schedule Risk
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200 uppercase">
                    &lt; 4 Hour Action
                  </span>
                </div>
                <p className="text-xs text-amber-800 dark:text-amber-300 mb-3">
                  Critical path milestone delay (&gt; 5 days), zero rebar/cement depot stock, or major batching plant failure.
                </p>
                <ul className="text-xs text-amber-700 dark:text-amber-300 space-y-1 list-disc pl-4 font-mono">
                  <li>Dispatch emergency replenishment PO to Mugher/Derba factories.</li>
                  <li>Issue FIDIC Clause 20.1 Early Warning Notice to Client Engineer.</li>
                  <li>Reallocate reserve concrete batchers and shift labor crews.</li>
                </ul>
              </div>

              {/* Level 3: Yellow Workflow Bottleneck */}
              <div className="p-4 rounded-xl border border-yellow-200 dark:border-yellow-900/60 bg-yellow-50/50 dark:bg-yellow-950/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                    <h4 className="font-bold text-sm text-yellow-900 dark:text-yellow-200">
                      Tier 3: Yellow Workflow Stagnation
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-yellow-200 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 uppercase">
                    &lt; 24 Hour SLA
                  </span>
                </div>
                <p className="text-xs text-yellow-800 dark:text-yellow-300 mb-3">
                  Material requisition or sub-contractor interim payment certificates pending signature &gt; 48 hours.
                </p>
                <ul className="text-xs text-yellow-700 dark:text-yellow-300 space-y-1 list-disc pl-4 font-mono">
                  <li>Escalate pending voucher to Division Head and Chief Engineer.</li>
                  <li>Trigger automated SMS/Email reminder to signatory officer.</li>
                  <li>Verify Commercial Code Art. 72 compliance verification.</li>
                </ul>
              </div>

              {/* Level 4: Blue Advisory / General */}
              <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    <h4 className="font-bold text-sm text-blue-900 dark:text-blue-200">
                      Tier 4: Blue Operational Advisory
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-200 uppercase">
                    Standard Weekly
                  </span>
                </div>
                <p className="text-xs text-blue-800 dark:text-blue-300 mb-3">
                  Routine preventive maintenance due, employee onboarding notices, or scheduled site inspection visits.
                </p>
                <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-disc pl-4 font-mono">
                  <li>Log planned maintenance in Equipment Master schedule.</li>
                  <li>Archive statutory proof in Centralized Document Vault.</li>
                  <li>Distribute weekly HSE toolbox talk topics to site foremen.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
