"use client";

import React from "react";
import {
  X,
  TrendingUp,
  TrendingDown,
  DollarSign,
  HardHat,
  Package,
  Wrench,
  Calendar,
  Layers,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { CostBreakdownLineItem } from "./types";

interface CostBreakdownDrawerProps {
  item: CostBreakdownLineItem | null;
  onClose: () => void;
}

export function CostBreakdownDrawer({ item, onClose }: CostBreakdownDrawerProps) {
  if (!item) return null;

  const totalLabour = item.labour.reduce((sum, l) => sum + (l.amount || 0), 0);
  const totalMaterial = item.material.reduce(
    (sum, m) => sum + (m.amount ?? (m.qty && m.rate ? m.qty * m.rate : 0)),
    0
  );
  const totalEquipment = item.equipment.reduce((sum, e) => sum + (e.amount || 0), 0);
  const calculatedBudget = totalLabour + totalMaterial + totalEquipment;
  const isProfit = item.pl >= 0;

  const labourPct = calculatedBudget > 0 ? (totalLabour / calculatedBudget) * 100 : 0;
  const materialPct = calculatedBudget > 0 ? (totalMaterial / calculatedBudget) * 100 : 0;
  const equipmentPct = calculatedBudget > 0 ? (totalEquipment / calculatedBudget) * 100 : 0;

  const unitCost = item.qty > 0 ? calculatedBudget / item.qty : 0;
  const unitProfit = item.rate - unitCost;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
          {/* DRAWER HEADER */}
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-start justify-between">
            <div className="space-y-1 pr-4">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                  Item {item.itemNo}
                </span>
                {item.category && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    Cat {item.category}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-bold rounded-full ${
                    isProfit
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  {isProfit ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {item.status} ({item.marginPercent >= 0 ? `+${item.marginPercent}%` : `${item.marginPercent}%`})
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {item.description}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* DRAWER CONTENT SCROLLABLE */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* 4 HIGH LEVEL KPI METRICS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40">
                <div className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
                  BOQ Revenue
                </div>
                <div className="text-base font-extrabold text-blue-950 dark:text-blue-100 mt-0.5 font-mono">
                  {item.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[10px] text-blue-600/80 dark:text-blue-400 mt-0.5">
                  {item.qty.toLocaleString()} {item.unit} @ {item.rate.toLocaleString()}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Total Budget
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5 font-mono">
                  {item.totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Est. Production Cost
                </div>
              </div>

              <div
                className={`p-3.5 rounded-xl border ${
                  isProfit
                    ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/60 dark:border-emerald-900/40"
                    : "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/60 dark:border-rose-900/40"
                }`}
              >
                <div
                  className={`text-[11px] font-medium ${
                    isProfit ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"
                  }`}
                >
                  Net Margin (P/L)
                </div>
                <div
                  className={`text-base font-extrabold mt-0.5 font-mono ${
                    isProfit ? "text-emerald-900 dark:text-emerald-200" : "text-rose-900 dark:text-rose-200"
                  }`}
                >
                  {item.pl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div
                  className={`text-[10px] mt-0.5 font-semibold ${
                    isProfit ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {item.marginPercent}% margin
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-900/40">
                <div className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                  Unit Economy
                </div>
                <div className="text-base font-extrabold text-indigo-950 dark:text-indigo-100 mt-0.5 font-mono">
                  {unitCost.toFixed(2)}
                </div>
                <div className="text-[10px] text-indigo-600/80 dark:text-indigo-400 mt-0.5">
                  Cost per {item.unit} (Rate: {item.rate})
                </div>
              </div>
            </div>

            {/* COST BREAKDOWN RATIO BAR */}
            {calculatedBudget > 0 && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Resource Cost Breakdown Distribution</span>
                  <span className="font-mono text-slate-500">100% of ETB {calculatedBudget.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                  <div
                    style={{ width: `${labourPct}%` }}
                    className="bg-sky-500 transition-all duration-500"
                    title={`Labour: ${labourPct.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${materialPct}%` }}
                    className="bg-amber-500 transition-all duration-500"
                    title={`Material: ${materialPct.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${equipmentPct}%` }}
                    className="bg-slate-600 transition-all duration-500"
                    title={`Equipment: ${equipmentPct.toFixed(1)}%`}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1">
                  <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                    <span>Labour ({labourPct.toFixed(1)}%)</span>
                    <span className="font-mono text-slate-500">{totalLabour.toLocaleString()} ETB</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span>Material ({materialPct.toFixed(1)}%)</span>
                    <span className="font-mono text-slate-500">{totalMaterial.toLocaleString()} ETB</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
                    <span>Equipment ({equipmentPct.toFixed(1)}%)</span>
                    <span className="font-mono text-slate-500">{totalEquipment.toLocaleString()} ETB</span>
                  </div>
                </div>
              </div>
            )}

            {/* SCHEDULE & EXECUTION WINDOW */}
            {(item.duration || item.startDate || item.endDate) && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span className="font-semibold">Execution Timeline:</span>
                  <span>{item.duration ? `${item.duration} Calendar Days` : "Unscheduled"}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-slate-600 dark:text-slate-400">
                  <span>Start: <strong className="text-slate-900 dark:text-white">{item.startDate || "-"}</strong></span>
                  <span>→</span>
                  <span>End: <strong className="text-slate-900 dark:text-white">{item.endDate || "-"}</strong></span>
                </div>
              </div>
            )}

            {/* 1. LABOUR BREAKDOWN TABLE */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wider">
                  <HardHat className="w-4 h-4" />
                  <span>Labour Component Breakdown ({item.labour.length} Trades)</span>
                </div>
                <span className="text-xs font-mono font-bold text-sky-900 dark:text-sky-200">
                  Subtotal: {totalLabour.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                </span>
              </div>
              {item.labour.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-sky-200 dark:border-sky-900/60">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200 font-semibold border-b border-sky-200 dark:border-sky-900/60">
                      <tr>
                        <th className="py-2 px-3">Trade / Role</th>
                        <th className="py-2 px-3 text-right">No.</th>
                        <th className="py-2 px-3 text-right">Hours</th>
                        <th className="py-2 px-3 text-right">Wage (ETB)</th>
                        <th className="py-2 px-3 text-right">Amount (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-100 dark:divide-sky-900/40">
                      {item.labour.map((l, idx) => (
                        <tr key={idx} className="hover:bg-sky-50/50 dark:hover:bg-sky-950/20">
                          <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">{l.trade}</td>
                          <td className="py-2 px-3 text-right font-mono">{l.no?.toFixed(1) ?? "-"}</td>
                          <td className="py-2 px-3 text-right font-mono">{l.hours?.toFixed(1) ?? "-"}</td>
                          <td className="py-2 px-3 text-right font-mono">{l.wage?.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? "-"}</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-sky-900 dark:text-sky-200">
                            {l.amount?.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                  No direct labour resources allocated to this BOQ item.
                </div>
              )}
            </div>

            {/* 2. MATERIAL BREAKDOWN TABLE */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                  <Package className="w-4 h-4" />
                  <span>Material Component Breakdown ({item.material.length} Items)</span>
                </div>
                <span className="text-xs font-mono font-bold text-amber-900 dark:text-amber-200">
                  Subtotal: {totalMaterial.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                </span>
              </div>
              {item.material.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-amber-200 dark:border-amber-900/60">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-semibold border-b border-amber-200 dark:border-amber-900/60">
                      <tr>
                        <th className="py-2 px-3">Material Description</th>
                        <th className="py-2 px-3 text-center">Unit</th>
                        <th className="py-2 px-3 text-right">Qty</th>
                        <th className="py-2 px-3 text-right">Rate (ETB)</th>
                        <th className="py-2 px-3 text-right">Amount (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100 dark:divide-amber-900/40">
                      {item.material.map((m, idx) => {
                        const mAmount = m.amount ?? (m.qty && m.rate ? m.qty * m.rate : 0);
                        return (
                          <tr key={idx} className="hover:bg-amber-50/50 dark:hover:bg-amber-950/20">
                            <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">{m.desc}</td>
                            <td className="py-2 px-3 text-center text-slate-500 font-mono">{m.unit ?? "-"}</td>
                            <td className="py-2 px-3 text-right font-mono">{m.qty?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? "-"}</td>
                            <td className="py-2 px-3 text-right font-mono">{m.rate?.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? "-"}</td>
                            <td className="py-2 px-3 text-right font-mono font-semibold text-amber-900 dark:text-amber-200">
                              {mAmount > 0 ? mAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                  No direct material inputs specified for this BOQ item.
                </div>
              )}
            </div>

            {/* 3. EQUIPMENT BREAKDOWN TABLE */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  <Wrench className="w-4 h-4" />
                  <span>Equipment Fleet Breakdown ({item.equipment.length} Units)</span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-slate-200">
                  Subtotal: {totalEquipment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                </span>
              </div>
              {item.equipment.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2 px-3">Equipment Machinery</th>
                        <th className="py-2 px-3 text-right">Days</th>
                        <th className="py-2 px-3 text-right">No.</th>
                        <th className="py-2 px-3 text-right">Hours</th>
                        <th className="py-2 px-3 text-right">Rate (ETB)</th>
                        <th className="py-2 px-3 text-right">Amount (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {item.equipment.map((e, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">{e.desc}</td>
                          <td className="py-2 px-3 text-right font-mono">{e.days?.toFixed(1) ?? "-"}</td>
                          <td className="py-2 px-3 text-right font-mono">{e.no ?? "-"}</td>
                          <td className="py-2 px-3 text-right font-mono">{e.hours?.toFixed(1) ?? "-"}</td>
                          <td className="py-2 px-3 text-right font-mono">{e.rate?.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? "-"}</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                            {e.amount?.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                  No plant machinery or equipment logged for this BOQ item.
                </div>
              )}
            </div>
          </div>

          {/* DRAWER FOOTER */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              TNT Construction & Trading • Engineering Cost Control
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
