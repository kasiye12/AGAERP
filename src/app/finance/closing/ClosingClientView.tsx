"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Lock,
  Unlock,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  Package,
  Layers,
  ArrowRightLeft,
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Building2,
  FileText,
  Clock,
  ChevronRight,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import {
  TogglePeriodModal,
  ToggleStoreFreezeModal,
  PhysicalCountModal,
  YearEndCloseModal,
} from "./ClosingModals";

interface PeriodData {
  id: string;
  fiscalYear: string;
  periodNumber: number;
  periodNameEn: string;
  periodNameAm: string;
  startDate: string;
  endDate: string;
  status: "OPEN" | "SOFT_CLOSED" | "HARD_LOCKED";
  isPagume: boolean;
  closedAt: string | null;
  closedBy: string | null;
  reopenedAt: string | null;
  reopenedBy: string | null;
  reopenReason: string | null;
  notes: string | null;
}

interface StoreClosingData {
  id: string;
  name: string;
  location: string | null;
  isFrozenForCount: boolean;
  frozenAt: string | null;
  frozenBy: string | null;
  freezeReason: string | null;
  lastClose?: {
    id: string;
    fiscalYear: string;
    periodName: string;
    status: string;
    bookValueEtb: number;
    countedValueEtb: number;
    discrepancyEtb: number;
    overageItemsCount: number;
    shortageItemsCount: number;
    committeeChair: string | null;
    internalAuditor: string | null;
    siteEngineer: string | null;
    notes: string | null;
  } | null;
}

interface ClosingClientViewProps {
  fiscalYear: string;
  periods: PeriodData[];
  stores: StoreClosingData[];
  isAdmin: boolean;
  currentUser: {
    name: string;
    username: string;
    roleName: string;
  };
  financialSummary: {
    totalRevenue: number;
    totalExpense: number;
    operatingSurplus: number;
    corporateTax: number;
    netProfit: number;
  };
  ethiopianDateStr: string;
}

export function ClosingClientView({
  fiscalYear,
  periods,
  stores,
  isAdmin,
  currentUser,
  financialSummary,
  ethiopianDateStr,
}: ClosingClientViewProps) {
  const [activeTab, setActiveTab] = useState<"periods" | "stores" | "year_end">("periods");
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodData | null>(null);
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);

  const [selectedStore, setSelectedStore] = useState<StoreClosingData | null>(null);
  const [isFreezeModalOpen, setIsFreezeModalOpen] = useState(false);
  const [isCountModalOpen, setIsCountModalOpen] = useState(false);

  const [isYearEndModalOpen, setIsYearEndModalOpen] = useState(false);

  const openPeriodsCount = periods.filter((p) => p.status === "OPEN").length;
  const lockedPeriodsCount = periods.filter((p) => p.status === "HARD_LOCKED").length;
  const frozenStoresCount = stores.filter((s) => s.isFrozenForCount).length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Ethiopian Calendar Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Statutory Fiscal Closing / የሒሳብና ክምችት ዝግት
              </span>
              <span className="text-xs text-slate-400 font-mono">
                EFY {fiscalYear}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <span>Ethiopian Fiscal & Inventory Closing Console</span>
            </h1>
            <p className="text-sm text-slate-300">
              Administrative management of the 13 Ethiopian fiscal periods (*Meskerem to Pagume*), warehouse stocktaking freezes, and year-end P&L closing.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="px-4 py-2 bg-slate-800/80 border border-slate-700/80 rounded-xl text-left">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Today in Ethiopia</div>
              <div className="text-sm font-bold text-amber-400 font-mono">{ethiopianDateStr}</div>
            </div>

            {isAdmin ? (
              <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Admin Authority Active</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/20 border border-amber-500/30 text-amber-300 rounded-xl text-xs font-bold">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Read-Only Viewer</span>
              </div>
            )}
          </div>
        </div>

        {/* Quick KPI Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800">
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="text-xs text-slate-400">Open Fiscal Periods</div>
            <div className="text-xl font-bold text-emerald-400 font-mono mt-0.5">
              {openPeriodsCount} <span className="text-xs font-normal text-slate-400">/ 13</span>
            </div>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="text-xs text-slate-400">Locked Fiscal Periods</div>
            <div className="text-xl font-bold text-rose-400 font-mono mt-0.5">
              {lockedPeriodsCount} <span className="text-xs font-normal text-slate-400">/ 13</span>
            </div>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="text-xs text-slate-400">Frozen Stores for Count</div>
            <div className="text-xl font-bold text-amber-400 font-mono mt-0.5">
              {frozenStoresCount} <span className="text-xs font-normal text-slate-400">/ {stores.length}</span>
            </div>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="text-xs text-slate-400">Estimated Operating Surplus</div>
            <div className="text-lg font-bold text-blue-400 font-mono mt-0.5 truncate">
              ETB {financialSummary.operatingSurplus.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-2">
        <button
          onClick={() => setActiveTab("periods")}
          className={`py-3 px-4 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === "periods"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>1. Ethiopian Fiscal Periods (13 Months)</span>
        </button>

        <button
          onClick={() => setActiveTab("stores")}
          className={`py-3 px-4 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === "stores"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Package className="w-4 h-4" />
          <span>2. Store Inventory Freezing & Physical Count</span>
        </button>

        <button
          onClick={() => setActiveTab("year_end")}
          className={`py-3 px-4 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === "year_end"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>3. Fiscal Year-End Close (Retained Earnings)</span>
        </button>
      </div>

      {/* TAB 1: 13-Month Ethiopian Fiscal Periods */}
      {activeTab === "periods" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Ethiopian Monthly Fiscal Periods Registry ({fiscalYear})
                </h3>
                <p className="text-xs text-slate-500">
                  Manage period opening, soft-closing, and hard-locking. When locked, general ledger and payment entries within the period dates are rejected.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800">
                  OPEN: Active
                </span>
                <span className="text-xs px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-800">
                  SOFT: Adjustments Only
                </span>
                <span className="text-xs px-2.5 py-1 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-semibold border border-rose-200 dark:border-rose-800">
                  LOCKED: Frozen
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 text-xs uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Period #</th>
                    <th className="py-3 px-4">Ethiopian Month</th>
                    <th className="py-3 px-4">Date Range (Gregorian)</th>
                    <th className="py-3 px-4">Period Type</th>
                    <th className="py-3 px-4 text-center">Closing Status</th>
                    <th className="py-3 px-4">Admin Audit Trail</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {periods.map((p) => {
                    const startStr = new Date(p.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" });
                    const endStr = new Date(p.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric" });

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                          {p.periodNumber.toString().padStart(2, "0")}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>{p.periodNameAm}</span>
                            <span className="text-xs text-slate-500 font-normal">({p.periodNameEn})</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                          {startStr} – {endStr}
                        </td>
                        <td className="py-3.5 px-4">
                          {p.isPagume ? (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold border border-purple-200 dark:border-purple-800">
                              Month 13 (Year-End Adj)
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">Standard 30 Days</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {p.status === "OPEN" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                              <Unlock className="w-3 h-3" /> OPEN
                            </span>
                          )}
                          {p.status === "SOFT_CLOSED" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                              <AlertTriangle className="w-3 h-3" /> SOFT-CLOSED
                            </span>
                          )}
                          {p.status === "HARD_LOCKED" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {p.closedBy ? (
                            <div>
                              <div>Closed by: <span className="font-semibold text-slate-700 dark:text-slate-300">{p.closedBy}</span></div>
                              {p.reopenedBy && (
                                <div className="text-[11px] text-amber-600 dark:text-amber-400">
                                  Reopened by {p.reopenedBy}: "{p.reopenReason}"
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No closing recorded</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedPeriod(p);
                              setIsPeriodModalOpen(true);
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg border border-blue-200 dark:border-blue-800 transition"
                          >
                            Manage Status
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Store Inventory Freezing & Physical Stock Count */}
      {activeTab === "stores" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Warehouse Stocktaking & Freezing Control / የዕቃ ክምችት ማገድና ቆጠራ
                </h3>
                <p className="text-xs text-slate-500">
                  Under Ministry of Finance directives, stores must be frozen prior to physical counting to prevent in-and-out discrepancies.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 text-xs uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Warehouse Name</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4 text-center">Store State</th>
                    <th className="py-3 px-4">Latest Count Reconciliation</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {stores.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                        {s.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {s.location || "Central Depot / Head Office"}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {s.isFrozenForCount ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800 animate-pulse">
                            <Lock className="w-3 h-3" /> FROZEN FOR COUNT
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                            <CheckCircle2 className="w-3 h-3" /> ACTIVE (UNLOCKED)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {s.lastClose ? (
                          <div className="space-y-0.5">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {s.lastClose.periodName} ({s.lastClose.fiscalYear}):
                            </div>
                            <div className="text-slate-500 font-mono">
                              Counted: ETB {Number(s.lastClose.countedValueEtb).toLocaleString()} | Discrepancy:{" "}
                              <span
                                className={
                                  Number(s.lastClose.discrepancyEtb) >= 0
                                    ? "text-emerald-600 font-bold"
                                    : "text-rose-600 font-bold"
                                }
                              >
                                ETB {Number(s.lastClose.discrepancyEtb).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No formal count logged</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setSelectedStore(s);
                              setIsFreezeModalOpen(true);
                            }}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition ${
                              s.isFrozenForCount
                                ? "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 hover:bg-emerald-100"
                                : "text-rose-700 bg-rose-50 dark:bg-rose-950/50 border-rose-300 hover:bg-rose-100"
                            }`}
                          >
                            {s.isFrozenForCount ? "Lift Freeze" : "Freeze Store"}
                          </button>

                          <button
                            onClick={() => {
                              setSelectedStore(s);
                              setIsCountModalOpen(true);
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg border border-slate-300 dark:border-slate-700 transition"
                          >
                            Record Count
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Fiscal Year-End Close (Retained Earnings) */}
      {activeTab === "year_end" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-purple-600" />
                  <span>Year-End Financial Close & Retained Earnings Transfer</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Closes nominal Revenue & Expense accounts into Retained Earnings (Account 3000 / የተከማቸ ትርፍ/ኪሳራ) and hard-locks all fiscal periods for {fiscalYear}.
                </p>
              </div>

              <button
                onClick={() => setIsYearEndModalOpen(true)}
                className="px-5 py-2.5 text-sm font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-xl transition shadow-md flex items-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>Execute Year-End Close ({fiscalYear})</span>
              </button>
            </div>

            {/* Financial Summary Preview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">Total Operational Revenue</div>
                <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
                  ETB {financialSummary.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">Contract IPC certificates & sales</div>
              </div>

              <div className="p-4 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-800">
                <div className="text-xs font-semibold text-rose-800 dark:text-rose-400">Total Construction & Direct Costs</div>
                <div className="text-2xl font-bold font-mono text-rose-700 dark:text-rose-300 mt-1">
                  ETB {financialSummary.totalExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">Materials, labor, subcontractors, equipment</div>
              </div>

              <div className="p-4 bg-purple-50 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-800">
                <div className="text-xs font-semibold text-purple-800 dark:text-purple-400">Net Surplus to Retained Earnings</div>
                <div className="text-2xl font-bold font-mono text-purple-700 dark:text-purple-300 mt-1">
                  ETB {financialSummary.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1">
                  Net of 30% MoREV Corporate Tax (ETB {financialSummary.corporateTax.toLocaleString()})
                </div>
              </div>
            </div>

            {/* Statutory Compliance Notes */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
              <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                Statutory Reporting & Tax Deadlines (AABE & MoREV)
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-400">
                <li>
                  <strong>Corporate Income Tax (Schedule 'C'):</strong> Category 'A' taxpayers must submit audited financial statements and pay 30% business income tax within 4 months of fiscal year-end (by <strong>Tikimt 30 / November 9</strong>).
                </li>
                <li>
                  <strong>AABE IFRS Filing:</strong> Financial statements must reflect dual-calendar dating (EFY / GC) with complete disclosures of Construction Work-in-Progress (CWIP) and 5% FIDIC retention liabilities.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <TogglePeriodModal
        period={selectedPeriod}
        isOpen={isPeriodModalOpen}
        onClose={() => {
          setIsPeriodModalOpen(false);
          setSelectedPeriod(null);
        }}
        isAdmin={isAdmin}
      />

      <ToggleStoreFreezeModal
        store={selectedStore}
        isOpen={isFreezeModalOpen}
        onClose={() => {
          setIsFreezeModalOpen(false);
          setSelectedStore(null);
        }}
        isAdmin={isAdmin}
      />

      <PhysicalCountModal
        store={selectedStore}
        isOpen={isCountModalOpen}
        onClose={() => {
          setIsCountModalOpen(false);
          setSelectedStore(null);
        }}
        isAdmin={isAdmin}
      />

      <YearEndCloseModal
        isOpen={isYearEndModalOpen}
        onClose={() => setIsYearEndModalOpen(false)}
        fiscalYear={fiscalYear}
        revenue={financialSummary.totalRevenue}
        expenses={financialSummary.totalExpense}
        isAdmin={isAdmin}
      />
    </div>
  );
}
