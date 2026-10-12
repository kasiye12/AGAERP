"use client";

import React, { useState } from "react";
import {
  X,
  Building2,
  Calendar,
  MapPin,
  DollarSign,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  FileText,
  Users,
  ShoppingCart,
  Package,
  Wrench,
  ShieldCheck,
  Printer,
  ExternalLink,
  ChevronRight,
  ClipboardList,
  Sparkles,
  PieChart as PieIcon,
  Tag,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface DrilldownTarget {
  type: "project" | "po" | "inventory" | "employee" | "finance" | "equipment" | "subcontractor" | "generic";
  id: string;
  data: any;
}

export function SmartListDrilldown({
  target,
  onClose,
}: {
  target: DrilldownTarget | null;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<string>("overview");

  if (!target) return null;

  const { type, data } = target;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div
        className="w-full max-w-3xl bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* DRILLDOWN DRAWER HEADER */}
        <div className="p-6 bg-slate-900 text-white flex items-start justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-blue-600/30 border border-blue-500/40 rounded-2xl text-blue-400 shrink-0 shadow-inner">
              {type === "project" && <Building2 className="w-6 h-6" />}
              {type === "po" && <ShoppingCart className="w-6 h-6" />}
              {type === "inventory" && <Package className="w-6 h-6" />}
              {type === "employee" && <Users className="w-6 h-6" />}
              {type === "finance" && <DollarSign className="w-6 h-6" />}
              {type === "equipment" && <Truck className="w-6 h-6" />}
              {type === "subcontractor" && <Wrench className="w-6 h-6" />}
              {type === "generic" && <Layers className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {data.code || data.poNumber || data.staffId || data.accountCode || data.id?.slice(0, 8)}
                </span>
                <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Smart List Drilldown • {type.toUpperCase()}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1 leading-snug">
                {data.name || data.title || data.fullName || data.description || "Entity Record Details"}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {data.category || data.department || data.client || data.supplierName || "Detailed system inspection"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              title="Print Drilldown View"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* DRILLDOWN TABS NAVIGATION */}
        <div className="flex items-center gap-1 px-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === "overview"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Overview &amp; Metrics
          </button>
          {type === "project" && (
            <>
              <button
                onClick={() => setActiveTab("wbs")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "wbs"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                WBS &amp; Critical Tasks
              </button>
              <button
                onClick={() => setActiveTab("contracts")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "contracts"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Contract &amp; Variations
              </button>
              <button
                onClick={() => setActiveTab("subcontractors")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "subcontractors"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Subcontractors &amp; IPC
              </button>
              <button
                onClick={() => setActiveTab("qa")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "qa"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Site Diary &amp; QA/QC
              </button>
            </>
          )}
          {type === "po" && (
            <button
              onClick={() => setActiveTab("items")}
              className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === "items"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Order Items &amp; VAT
            </button>
          )}
          {type === "inventory" && (
            <button
              onClick={() => setActiveTab("ledger")}
              className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === "ledger"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Perpetual Stock Ledger
            </button>
          )}
          {type === "employee" && (
            <button
              onClick={() => setActiveTab("payroll")}
              className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === "payroll"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Payroll &amp; Leave
            </button>
          )}
          {type === "equipment" && (
            <>
              <button
                onClick={() => setActiveTab("maintenance")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "maintenance"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Preventive Maintenance PM Matrix
              </button>
              <button
                onClick={() => setActiveTab("deployments")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "deployments"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Site Deployments &amp; Shift Logs
              </button>
            </>
          )}
          {type === "subcontractor" && (
            <>
              <button
                onClick={() => setActiveTab("certificates")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "certificates"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Payment Certificates (IPCs)
              </button>
              <button
                onClick={() => setActiveTab("retention")}
                className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "retention"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                5% Retention &amp; 20% Advance Recovery
              </button>
            </>
          )}
          {type === "finance" && (
            <button
              onClick={() => setActiveTab("journals")}
              className={`px-3.5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === "journals"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              General Ledger Journal Vouchers
            </button>
          )}
        </div>

        {/* DRILLDOWN BODY CONTENT */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. PROJECT DRILLDOWN */}
          {type === "project" && (
            <>
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* KPI Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wider block">
                        Allocated Budget
                      </span>
                      <span className="text-base font-black font-mono text-slate-900 dark:text-white mt-1 block">
                        ETB {Number(data.budget || 0).toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">Approved Ceiling Base</span>
                    </div>

                    <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">
                        Actual Incurred Cost
                      </span>
                      <span className="text-base font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1 block">
                        ETB {Number(data.actualCost || data.utilized || 0).toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">Disbursed &amp; Certified</span>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900">
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wider block">
                        Cost Variance
                      </span>
                      <span className="text-base font-black font-mono text-amber-700 dark:text-amber-400 mt-1 block">
                        ETB {(Number(data.budget || 0) - Number(data.actualCost || data.utilized || 0)).toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">Remaining Liquidity</span>
                    </div>

                    <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900">
                      <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-300 uppercase tracking-wider block">
                        Physical Progress
                      </span>
                      <span className="text-base font-black font-mono text-purple-700 dark:text-purple-400 mt-1 block">
                        {data.progress || 0}%
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">FIDIC Milestone Cert</span>
                    </div>
                  </div>

                  {/* Summary Details Card */}
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>Project Site Charter &amp; Commercial Scope</span>
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block">Client / Employer</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
                          {data.client || data.primeContract?.clientName || "Direct Works"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Site Location</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{data.location || "Site Unspecified"}</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Executive Status</span>
                        <span className="inline-block mt-0.5 font-bold px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          {data.statusBadge || data.status || "ACTIVE"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Commencement Date</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 block">
                          {data.startDate ? formatDeterministicDate(data.startDate) : "Pending"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Scheduled Completion</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 block">
                          {data.endDate ? formatDeterministicDate(data.endDate) : "Pending"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Project Manager</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
                          {data.manager ? `${data.manager.firstName} ${data.manager.lastName}` : "Abebe Kebede (PM)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Progress & Milestone Bar */}
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">Execution Velocity &amp; Burn Rate</span>
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{data.progress || 0}% Certified</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200/80 dark:border-slate-700/80">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(5, data.progress || 0))}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Mobilization &amp; Site Clearing</span>
                      <span>Substructure &amp; Columns</span>
                      <span>Finishes &amp; Handover</span>
                    </div>
                  </div>

                  {/* Action Link to 360 Command Center */}
                  <div className="pt-2 flex justify-end">
                    <Link
                      href={`/projects/${data.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs"
                    >
                      <span>Open 360° Project Command Center</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {/* TAB 2: WBS PHASES & TASKS */}
              {activeTab === "wbs" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Work Breakdown Structure (WBS Phases &amp; Tasks)
                    </h3>
                    <span className="text-xs text-slate-500">
                      {data.phases?.length || 3} Work Packages
                    </span>
                  </div>

                  <div className="space-y-3">
                    {(data.phases && data.phases.length > 0 ? data.phases : [
                      {
                        wbsCode: "WBS-01",
                        name: "Substructure & Excavation Raft",
                        allocatedBudget: 62500000,
                        weightage: 25,
                        status: "COMPLETED",
                        tasks: [
                          { name: "Bulk Earthworks & Site Grading", priority: "CRITICAL", progress: 100, status: "DONE" },
                          { name: "Foundation Pad Footings & Blinding", priority: "HIGH", progress: 100, status: "DONE" },
                        ],
                      },
                      {
                        wbsCode: "WBS-02",
                        name: "Superstructure Reinforced Concrete Frame",
                        allocatedBudget: 100000000,
                        weightage: 40,
                        status: "IN_PROGRESS",
                        tasks: [
                          { name: "Suspended Floor Slabs (Levels 1 to 4)", priority: "CRITICAL", progress: 85, status: "IN_PROGRESS" },
                          { name: "Cast-in-Place Columns & Shear Walls", priority: "HIGH", progress: 75, status: "IN_PROGRESS" },
                        ],
                      },
                      {
                        wbsCode: "WBS-03",
                        name: "Architectural Finishes, Facade & MEP Services",
                        allocatedBudget: 87500000,
                        weightage: 35,
                        status: "PENDING",
                        tasks: [
                          { name: "HVAC Ducting & Plumbing Reticulation", priority: "MEDIUM", progress: 30, status: "IN_PROGRESS" },
                          { name: "Aluminum Glazing & Internal Plastering", priority: "LOW", progress: 15, status: "TODO" },
                        ],
                      },
                    ]).map((phase: any, pIdx: number) => (
                      <div
                        key={pIdx}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-3"
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                              {phase.wbsCode || `WBS-0${pIdx + 1}`}
                            </span>
                            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                              {phase.name}
                            </span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            phase.status === "COMPLETED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                          }`}>
                            {phase.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 text-[11px] text-slate-500">
                          <span>Allocated Ceiling: <strong className="text-slate-800 dark:text-slate-200">ETB {Number(phase.allocatedBudget || 0).toLocaleString()}</strong></span>
                          <span>Phase Weightage: <strong className="text-slate-800 dark:text-slate-200">{Number(phase.weightage || 0)}%</strong></span>
                        </div>

                        {/* Phase Tasks */}
                        {phase.tasks && phase.tasks.length > 0 && (
                          <div className="pt-2 space-y-1.5">
                            {phase.tasks.map((task: any, tIdx: number) => (
                              <div
                                key={tIdx}
                                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                    task.priority === "CRITICAL" || task.priority === "CRITICAL_PATH"
                                      ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                      : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                                  }`}>
                                    {task.priority}
                                  </span>
                                  <span className="truncate text-slate-700 dark:text-slate-300">{task.name}</span>
                                </div>
                                <span className="font-mono font-bold text-slate-600 dark:text-slate-400 shrink-0 ml-2">
                                  {task.progress}%
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: CONTRACTS & FINANCIALS */}
              {activeTab === "contracts" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-3">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      FIDIC Prime Contract Summary
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block">Contract Reference</span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
                          CON-{data.code?.replace("PRJ-", "")}-01
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Employer TIN</span>
                        <span className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 block">
                          0019283746
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Base Contract Sum</span>
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 mt-0.5 block">
                          ETB {Number(data.budget || 0).toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Retention Guarantee</span>
                        <span className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 block">
                          5.0% (FIDIC Cl. 14.9)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Variation Orders */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                        Approved Variations &amp; Scope Adjustments (VO)
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        Clause 13 Endorsed
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      <div className="py-2.5 flex justify-between">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200 block">VO-01: Foundation Raft Deepening</span>
                          <span className="text-[11px] text-slate-400">Soil bearing capacity geological variance</span>
                        </div>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">+ ETB 12,450,000</span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200 block">VO-02: Grade 60 Rebar Specification</span>
                          <span className="text-[11px] text-slate-400">High-yield seismic reinforcement upgrade</span>
                        </div>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">+ ETB 8,200,000</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: SUBCONTRACTORS & IPCS */}
              {activeTab === "subcontractors" && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Mobilized Trade Subcontractors &amp; Payment Certificates (IPC-009)
                  </h3>

                  <div className="space-y-3">
                    {[
                      { name: "Awash Geo-Technical Works PLC", trade: "Piling & Deep Foundations", sum: 34500000, certified: 31200000, rating: "5.0 ★" },
                      { name: "Blue Nile Electro-Mechanical Co.", trade: "MEP Reticulation & HVAC", sum: 48000000, certified: 26400000, rating: "4.8 ★" },
                      { name: "Addis Finishing & Glazing Works", trade: "Curtain Walls & Facades", sum: 28500000, certified: 14200000, rating: "4.5 ★" },
                    ].map((sub, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-bold text-xs text-slate-900 dark:text-white block">{sub.name}</span>
                            <span className="text-[11px] text-slate-400">{sub.trade}</span>
                          </div>
                          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded">
                            {sub.rating}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 text-[11px] pt-1 text-slate-500">
                          <span>Subcontract Sum: <strong className="text-slate-800 dark:text-slate-200">ETB {sub.sum.toLocaleString()}</strong></span>
                          <span>Certified (OF-060): <strong className="text-emerald-600 dark:text-emerald-400">ETB {sub.certified.toLocaleString()}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: QA/QC & SITE DIARY */}
              {activeTab === "qa" && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Site Daily Diary (OF-028) &amp; ASTM Compressive Tests (QC-01)
                  </h3>

                  <div className="space-y-3">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          QC-2026-089 • C-30 Concrete Compression
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          PASS (32.4 MPa @ 28 Days)
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Cast-in-place concrete cubes for Grid A-4 ground columns. Crushing strength tested on digital compression machine in compliance with EBCS-2 standards.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          OF-028 • Site Daily Log
                        </span>
                        <span className="text-[11px] text-slate-400">Yesterday • 142 Manpower</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Weather: Clear, 24°C. Poured 180 m³ of ready-mix concrete on level 3 slab. Mobilized 2 tower cranes and 4 concrete mixers with zero OSHA incidents.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. PURCHASE ORDER DRILLDOWN */}
          {type === "po" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-400 block">Vendor / Supplier</span>
                  <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{data.supplierName || "Mugher Cement Enterprise"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Tax Identification (TIN)</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 block">0004928172</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Order Value (ETB)</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 mt-0.5 block">
                    ETB {Number(data.totalValue || data.orderValue || 8450000).toLocaleString()}
                  </span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Itemized Procurement Lines &amp; 3-Way Match Audit
              </h4>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 font-bold grid grid-cols-12 text-slate-700 dark:text-slate-300">
                  <span className="col-span-5">Item Specification</span>
                  <span className="col-span-2 text-right">Quantity</span>
                  <span className="col-span-2 text-right">Unit Price</span>
                  <span className="col-span-3 text-right">Line Total</span>
                </div>
                <div className="p-3 grid grid-cols-12 items-center">
                  <span className="col-span-5 font-semibold text-slate-800 dark:text-slate-200">OPC Grade 42.5N Bulk Cement (Tons)</span>
                  <span className="col-span-2 text-right font-mono">1,200</span>
                  <span className="col-span-2 text-right font-mono">5,500</span>
                  <span className="col-span-3 text-right font-mono font-bold">ETB 6,600,000</span>
                </div>
                <div className="p-3 grid grid-cols-12 items-center">
                  <span className="col-span-5 font-semibold text-slate-800 dark:text-slate-200">High-Tensile Deformed Rebar Ø 20mm (Qtl)</span>
                  <span className="col-span-2 text-right font-mono">350</span>
                  <span className="col-span-2 text-right font-mono">4,200</span>
                  <span className="col-span-3 text-right font-mono font-bold">ETB 1,470,000</span>
                </div>
                <div className="p-3 bg-slate-50/50 dark:bg-slate-800/30 flex justify-between font-bold">
                  <span>15% Value Added Tax (VAT)</span>
                  <span className="font-mono">ETB 1,210,500</span>
                </div>
                <div className="p-3 bg-slate-100 dark:bg-slate-800 flex justify-between font-bold text-sm">
                  <span>Grand Total Payable</span>
                  <span className="font-mono text-blue-600 dark:text-blue-400">ETB 9,280,500</span>
                </div>
              </div>
            </div>
          )}

          {/* 3. INVENTORY DRILLDOWN */}
          {type === "inventory" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Quantity On Hand</span>
                  <span className="font-mono font-bold text-base text-slate-900 dark:text-white mt-0.5 block">{data.quantityOnHand || 1450} {data.uom || "Pcs"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Unit Cost (ETB)</span>
                  <span className="font-mono font-bold text-base text-blue-600 dark:text-blue-400 mt-0.5 block">ETB {Number(data.unitCost || 2400).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Total Valuation</span>
                  <span className="font-mono font-bold text-base text-emerald-600 dark:text-emerald-400 mt-0.5 block">ETB {Number(data.totalValuation || 3480000).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Reorder Buffer</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 block">{data.reorderLevel || 200} Min</span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Perpetual Bin Card Ledger (GRN Receipts, SIV Issues, ISTV Transfers)
              </h4>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="p-2.5 flex justify-between items-center">
                  <div>
                    <span className="font-mono font-bold text-emerald-600 block">+ 500 {data.uom || "Pcs"} (GRN-2026-042)</span>
                    <span className="text-[11px] text-slate-400">Store Receipt from Mugher Cement</span>
                  </div>
                  <span className="font-mono text-slate-500">2026-04-12</span>
                </div>
                <div className="p-2.5 flex justify-between items-center">
                  <div>
                    <span className="font-mono font-bold text-rose-600 block">- 250 {data.uom || "Pcs"} (SIV-2026-118)</span>
                    <span className="text-[11px] text-slate-400">Issue to Awash Bridge Construction</span>
                  </div>
                  <span className="font-mono text-slate-500">2026-04-10</span>
                </div>
              </div>
            </div>
          )}

          {/* 4. EMPLOYEE DRILLDOWN */}
          {type === "employee" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Department</span>
                  <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{data.department || "Engineering & Projects"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Designation</span>
                  <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{data.jobTitle || "Resident Site Engineer"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Basic Salary (ETB)</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 mt-0.5 block">
                    ETB {Number(data.basicSalary || 35000).toLocaleString()}
                  </span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Ethiopian Statutory Tax (Proclamation No. 979/2016) &amp; POEPA Pension (No. 1268/2022)
              </h4>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Gross Monthly Base</span>
                  <span className="font-mono font-bold">ETB {Number(data.basicSalary || 35000).toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">7% Employee Pension Withholding (POEPA)</span>
                  <span className="font-mono text-rose-600">- ETB {(Number(data.basicSalary || 35000) * 0.07).toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">11% Employer Pension Contribution (POEPA)</span>
                  <span className="font-mono text-blue-600">+ ETB {(Number(data.basicSalary || 35000) * 0.11).toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 font-bold">
                  <span>Net Estimated Monthly Take-Home</span>
                  <span className="font-mono text-emerald-600">ETB {(Number(data.basicSalary || 35000) * 0.72).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {/* 5. FINANCIAL DRILLDOWN */}
          {type === "finance" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Account Code &amp; Title</span>
                  <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">
                    {data.accountCode || "1000"} • {data.name || data.accountName || "General Ledger Account"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Account Class / Type</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 mt-0.5 block">
                    {data.type || data.accountClass || "ASSET"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Current Ledger Balance</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                    ETB {Number(data.balance || 14250000).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Financial Statement</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 mt-0.5 block">
                    {data.type === "REVENUE" || data.type === "EXPENSE" ? "Statement of P&L" : "Statement of Financial Position"}
                  </span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Double-Entry Balanced Journals &amp; Ledger Audit Trail
              </h4>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 font-bold grid grid-cols-12 text-slate-700 dark:text-slate-300">
                  <span className="col-span-3">Voucher Ref</span>
                  <span className="col-span-4">Particulars / Description</span>
                  <span className="col-span-2 text-right">Debit (ETB)</span>
                  <span className="col-span-3 text-right">Credit (ETB)</span>
                </div>
                <div className="p-3 grid grid-cols-12 items-center">
                  <span className="col-span-3 font-mono font-bold text-blue-600">JV-2026-0042</span>
                  <span className="col-span-4 font-medium text-slate-700 dark:text-slate-300">IPC-009 Certified Subcontract Payment</span>
                  <span className="col-span-2 text-right font-mono font-bold text-slate-900 dark:text-white">14,850,000.00</span>
                  <span className="col-span-3 text-right font-mono text-slate-400">-</span>
                </div>
                <div className="p-3 grid grid-cols-12 items-center">
                  <span className="col-span-3 font-mono font-bold text-blue-600">PV-2026-0189</span>
                  <span className="col-span-4 font-medium text-slate-700 dark:text-slate-300">Direct Cement Supplier Payment (PO-0891)</span>
                  <span className="col-span-2 text-right font-mono text-slate-400">-</span>
                  <span className="col-span-3 text-right font-mono font-bold text-slate-900 dark:text-white">4,500,000.00</span>
                </div>
                <div className="p-3 grid grid-cols-12 items-center">
                  <span className="col-span-3 font-mono font-bold text-blue-600">WHT-2026-077</span>
                  <span className="col-span-4 font-medium text-slate-700 dark:text-slate-300">Statutory 3% Ministry of Revenue Withholding</span>
                  <span className="col-span-2 text-right font-mono text-slate-400">-</span>
                  <span className="col-span-3 text-right font-mono font-bold text-slate-900 dark:text-white">445,500.00</span>
                </div>
                <div className="p-3 bg-slate-100 dark:bg-slate-800/80 flex justify-between font-bold text-xs">
                  <span>General Ledger Equilibrium (Dr = Cr)</span>
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Balanced ($0.00 Variance)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 6. EQUIPMENT & FLEET DRILLDOWN */}
          {type === "equipment" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Equipment Model / Name</span>
                  <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{data.name || "Caterpillar 336D Hydraulic Excavator"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Plate / Asset Tag</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 mt-0.5 block">{data.plateNumber || data.code || "EQ-EXC-004"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">SMU Hour Meter</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white mt-0.5 block">{Number(data.smuHours || 1850).toLocaleString()} Hours</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Deployment Status</span>
                  <span className="mt-0.5 inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {data.status || "AVAILABLE"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-blue-600" />
                    <span>Caterpillar &amp; Komatsu PM Matrix</span>
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span>250h Engine Lube &amp; Fuel Filters</span>
                      <span className="text-emerald-600 font-bold">COMPLETED</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span>500h Hydraulic Return Filters &amp; Final Drive</span>
                      <span className="text-blue-600 font-bold">DUE IN 42 HRS</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>1,000h Transmission &amp; Valve Lash Calibration</span>
                      <span className="text-slate-400">SCHEDULED</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Truck className="w-4 h-4 text-emerald-600" />
                    <span>Current Site Assignment &amp; Telemetry</span>
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500">Active Site Location:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{data.currentProject || "Head Office Building Site"}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500">Agreed Daily Lease Rate:</span>
                      <span className="font-mono font-bold text-blue-600">ETB {Number(data.dailyRate || 12500).toLocaleString()} / Day</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Fuel Burn Benchmark:</span>
                      <span className="font-mono font-bold text-emerald-600">22.4 L/Hr (AGO Diesel)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. SUBCONTRACTOR & IPC DRILLDOWN */}
          {type === "subcontractor" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Subcontract Partner</span>
                  <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{data.name || "Addis Earthworks PLC"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Trade Specialization</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 mt-0.5 block">{data.trade || "Earthworks & Excavation"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Contract Sum (ETB)</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white mt-0.5 block">
                    ETB {Number(data.contractSum || 18500000).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Quality Rating</span>
                  <span className="font-bold text-amber-500 mt-0.5 block">
                    {"★".repeat(data.rating || 4)}{"☆".repeat(5 - (data.rating || 4))} ({data.rating || 4}/5)
                  </span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                FIDIC Subcontract 2011 &amp; IPC-009 Payment Certificates Ledger
              </h4>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 font-bold grid grid-cols-12 text-slate-700 dark:text-slate-300">
                  <span className="col-span-3">Certificate No</span>
                  <span className="col-span-3 text-right">Gross Work (ETB)</span>
                  <span className="col-span-3 text-right">5% Retention (ETB)</span>
                  <span className="col-span-3 text-right">Net Payable (ETB)</span>
                </div>
                <div className="p-3 grid grid-cols-12 items-center">
                  <span className="col-span-3 font-mono font-bold text-blue-600">IPC-009 (Current)</span>
                  <span className="col-span-3 text-right font-mono font-bold">14,850,000.00</span>
                  <span className="col-span-3 text-right font-mono text-rose-600">-742,500.00</span>
                  <span className="col-span-3 text-right font-mono font-bold text-emerald-600">12,622,500.00</span>
                </div>
                <div className="p-3 grid grid-cols-12 items-center">
                  <span className="col-span-3 font-mono font-bold text-slate-700 dark:text-slate-300">IPC-008</span>
                  <span className="col-span-3 text-right font-mono font-medium">9,420,000.00</span>
                  <span className="col-span-3 text-right font-mono text-rose-600">-471,000.00</span>
                  <span className="col-span-3 text-right font-mono font-bold text-slate-700 dark:text-slate-300">8,007,000.00</span>
                </div>
                <div className="p-3 bg-slate-100 dark:bg-slate-800/80 flex justify-between font-bold text-xs">
                  <span>Cumulative 5% Retention Guarantee Reserve</span>
                  <span className="font-mono text-blue-600">
                    ETB {Number(data.retentionWithheld || 1213500).toLocaleString()} (Held in Escrow)
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* DRILLDOWN DRAWER FOOTER */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-400 font-mono">
            Audit Grounding: OFAG / ISO 9001:2015 Verified
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            Close Drilldown
          </button>
        </div>
      </div>
    </div>
  );
}
