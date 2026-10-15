"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  TrendingDown,
  TrendingUp,
  DollarSign,
  ArrowLeft,
  Building2,
  Layers,
  AlertTriangle,
  CheckCircle2,
  HardHat,
  Package,
  Truck,
  Plus,
  FileSpreadsheet,
  Printer,
  ChevronDown,
  ChevronRight,
  Info,
} from "lucide-react";
import { CostVarianceResult } from "@/lib/engineering";
import { ActualCostModal } from "../ActualCostModal";

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface BoqItemOption {
  id: string;
  itemNumber: string;
  description: string;
  projectId: string;
}

interface ProcessedBoqItem {
  id: string;
  itemNumber: string;
  description: string;
  unit: string;
  quantity: number;
  unitRate: number;
  budget: number;
  actual: number;
  variance: number;
  percentageUsed: number;
  status: "OVER_BUDGET" | "NEAR_LIMIT" | "WITHIN_BUDGET" | "NO_COSTS";
  statusBadge: string;
  actualBreakdown: {
    labor: number;
    material: number;
    equipment: number;
    other: number;
  };
  actualCostsCount: number;
  categoryName: string;
  categoryId: string;
  projectId: string;
  projectName: string;
  projectCode: string;
}

interface CategoryGroup {
  id: string;
  name: string;
  items: ProcessedBoqItem[];
  totalBudget: number;
  totalActual: number;
  variance: number;
  percentageUsed: number;
}

interface OverheadCost {
  id: string;
  costType: string;
  description: string;
  amount: number;
  costDate: string;
  vendor?: string | null;
  invoiceNumber?: string | null;
}

interface ActualCostVarianceClientViewProps {
  projects: ProjectOption[];
  selectedProjectId: string;
  selectedProject: ProjectOption | null;
  categories: CategoryGroup[];
  overheads: OverheadCost[];
  totalBudget: number;
  totalActual: number;
  totalItemActual: number;
  totalOverheadActual: number;
  grandVariance: CostVarianceResult;
  boqItemOptions: BoqItemOption[];
}

export function ActualCostVarianceClientView({
  projects,
  selectedProjectId,
  selectedProject,
  categories,
  overheads,
  totalBudget,
  totalActual,
  totalItemActual,
  totalOverheadActual,
  grandVariance,
  boqItemOptions,
}: ActualCostVarianceClientViewProps) {
  const router = useRouter();

  // Modal quick-entry state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [prefilledBoqItemId, setPrefilledBoqItemId] = useState<string | undefined>(undefined);

  // Over budget items calculation
  const allItems = categories.flatMap((c) => c.items);
  const overBudgetItems = allItems.filter((i) => i.status === "OVER_BUDGET");
  const nearLimitItems = allItems.filter((i) => i.status === "NEAR_LIMIT");

  const handleProjectChange = (newProjectId: string) => {
    if (newProjectId) {
      router.push(`/actual-costs/variance?projectId=${newProjectId}`);
    } else {
      router.push(`/actual-costs/variance`);
    }
  };

  const handleQuickAddCost = (boqItemId?: string) => {
    setPrefilledBoqItemId(boqItemId);
    setIsModalOpen(true);
  };

  const getStatusBadge = (item: ProcessedBoqItem) => {
    switch (item.status) {
      case "OVER_BUDGET":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <AlertTriangle className="w-3.5 h-3.5" />
            Over Budget ({Math.round(item.percentageUsed)}%)
          </span>
        );
      case "NEAR_LIMIT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Info className="w-3.5 h-3.5" />
            {Math.round(item.percentageUsed)}% Used
          </span>
        );
      case "WITHIN_BUDGET":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {Math.round(item.percentageUsed)}% Used
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
            No Costs
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-3">
            <Link
              href="/actual-costs"
              className="p-2 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Back to Actual Costs Journal"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  Budget vs Actual Variance Report
                </h1>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                  VAR-01
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
                <span>የበጀትና ወጪ ልዩነት ትንተና</span>
                {selectedProject && (
                  <>
                    <span>•</span>
                    <span className="font-semibold text-foreground">
                      {selectedProject.code} - {selectedProject.name}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Project Selector & Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            <select
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="text-xs font-semibold rounded-lg border border-input bg-card px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card hover:bg-accent text-xs font-medium transition-colors shadow-sm"
            title="Print or export as PDF"
          >
            <Printer className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Print Report</span>
          </button>

          <button
            onClick={() => handleQuickAddCost()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Cost</span>
          </button>
        </div>
      </div>

      {/* Alert Banner for Over-Budget Line Items */}
      {overBudgetItems.length > 0 && (
        <div className="p-4 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 text-rose-900 dark:text-rose-200 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <span className="font-bold text-sm block">
              Budget Warning: {overBudgetItems.length} line item{overBudgetItems.length === 1 ? "" : "s"} exceeded planned allocation
            </span>
            <p className="opacity-90">
              The following BOQ items have exceeded their budgeted limits:{" "}
              {overBudgetItems.map((i) => `Item ${i.itemNumber} (${i.description.slice(0, 30)})`).join(", ")}. Review direct site expenditures to avoid further cost overruns.
            </p>
          </div>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Budget */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Total Budget
            </span>
            <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              ETB {totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Planned resource cost / contract valuation
            </div>
          </div>
        </div>

        {/* Total Actual */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Total Actual Spent
            </span>
            <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              ETB {totalActual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-muted-foreground mt-1 flex items-center justify-between">
              <span>Items: ETB {totalItemActual.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              {totalOverheadActual > 0 && (
                <span>Overhead: ETB {totalOverheadActual.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              )}
            </div>
          </div>
        </div>

        {/* Net Variance */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Net Cost Variance
            </span>
            <div
              className={`p-2 rounded-lg ${
                grandVariance.variance >= 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              {grandVariance.variance >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
            </div>
          </div>
          <div className="mt-3">
            <div
              className={`text-2xl font-black ${
                grandVariance.variance >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {grandVariance.variance >= 0 ? "+" : ""}
              ETB {grandVariance.variance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {grandVariance.variance >= 0 ? "Under Budget (Savings)" : "Over Budget (Overrun)"}
            </div>
          </div>
        </div>

        {/* Overall Usage % */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Project Burn Rate
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                grandVariance.percentageUsed > 100
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                  : grandVariance.percentageUsed > 80
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
              }`}
            >
              {grandVariance.percentageUsed.toFixed(1)}%
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              {grandVariance.percentageUsed.toFixed(1)}%
            </div>
            <div className="w-full bg-muted rounded-full h-2 mt-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  grandVariance.percentageUsed > 100
                    ? "bg-rose-500"
                    : grandVariance.percentageUsed > 80
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${Math.min(grandVariance.percentageUsed, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Category-Grouped Variance Tables (matching variance.blade.php) */}
      {categories.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3 text-muted-foreground">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">No BOQ items found for this project</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            Please add BOQ line items and cost categories under the BOQ & Costing module to view detailed variance tracking.
          </p>
          <div className="mt-4">
            <Link
              href="/boq-items"
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Go to BOQ & Costing
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((category) => (
            <div
              key={category.id}
              className="bg-card border border-border rounded-xl overflow-hidden shadow-sm"
            >
              {/* Category Header */}
              <div className="px-5 py-3.5 border-b border-border bg-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                  <h3 className="text-base font-bold text-foreground">
                    {category.name}
                  </h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                    {category.items.length} item{category.items.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground mr-1">Budget:</span>
                    <span className="font-mono font-semibold text-foreground">
                      ETB {category.totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground mr-1">Actual:</span>
                    <span className="font-mono font-semibold text-foreground">
                      ETB {category.totalActual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground mr-1">Variance:</span>
                    <span
                      className={`font-mono font-bold ${
                        category.variance >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {category.variance >= 0 ? "+" : ""}
                      ETB {category.variance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/20 font-semibold text-muted-foreground">
                      <th className="py-3 px-4 w-[80px]">Item #</th>
                      <th className="py-3 px-4 min-w-[220px]">Description</th>
                      <th className="py-3 px-4 text-right w-[100px]">Qty & Unit</th>
                      <th className="py-3 px-4 text-right w-[130px]">Budget (ETB)</th>
                      <th className="py-3 px-4 text-right w-[130px]">Actual (ETB)</th>
                      <th className="py-3 px-4 text-right w-[140px]">Variance (ETB)</th>
                      <th className="py-3 px-4 w-[160px]">Status</th>
                      <th className="py-3 px-4 text-center w-[90px]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {category.items.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-muted/30 transition-colors group"
                      >
                        {/* Item Number */}
                        <td className="py-3 px-4 font-mono font-bold text-foreground">
                          {item.itemNumber}
                        </td>

                        {/* Description */}
                        <td className="py-3 px-4">
                          <div className="font-medium text-foreground line-clamp-2" title={item.description}>
                            {item.description}
                          </div>
                          {/* Mini breakdown chips */}
                          {item.actual > 0 && (
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground font-mono">
                              {item.actualBreakdown.labor > 0 && (
                                <span className="text-blue-600 dark:text-blue-400">
                                  Lab: {item.actualBreakdown.labor.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                </span>
                              )}
                              {item.actualBreakdown.material > 0 && (
                                <span className="text-amber-600 dark:text-amber-400">
                                  Mat: {item.actualBreakdown.material.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                </span>
                              )}
                              {item.actualBreakdown.equipment > 0 && (
                                <span className="text-orange-600 dark:text-orange-400">
                                  Eqp: {item.actualBreakdown.equipment.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Qty & Unit */}
                        <td className="py-3 px-4 text-right font-mono text-muted-foreground">
                          {item.quantity.toLocaleString()} {item.unit}
                        </td>

                        {/* Budget */}
                        <td className="py-3 px-4 text-right font-mono font-medium text-foreground">
                          {item.budget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>

                        {/* Actual */}
                        <td className="py-3 px-4 text-right font-mono font-bold text-foreground">
                          {item.actual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>

                        {/* Variance */}
                        <td
                          className={`py-3 px-4 text-right font-mono font-bold ${
                            item.variance >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {item.variance >= 0 ? "+" : ""}
                          {item.variance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4">
                          {getStatusBadge(item)}
                        </td>

                        {/* Action */}
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleQuickAddCost(item.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border bg-card hover:bg-primary hover:text-primary-foreground text-xs font-medium transition-colors shadow-xs"
                            title="Record expenditure for this BOQ item"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Cost</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border bg-muted/30 font-bold text-foreground">
                      <td colSpan={3} className="py-2.5 px-4 text-right uppercase text-[11px] text-muted-foreground">
                        {category.name} Subtotal:
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs">
                        ETB {category.totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs">
                        ETB {category.totalActual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono text-xs ${
                          category.variance >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {category.variance >= 0 ? "+" : ""}
                        ETB {category.variance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td colSpan={2} className="py-2.5 px-4">
                        <span className="text-[11px] text-muted-foreground font-mono">
                          Usage: {category.percentageUsed.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Overheads Section (Unassigned Actual Costs) */}
      {overheads.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-border bg-muted/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-foreground">
                General Project Overheads & Indirect Costs
              </h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                {overheads.length} transaction{overheads.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="font-mono font-bold text-xs text-foreground">
              Total Overhead: ETB {totalOverheadActual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/20 font-semibold text-muted-foreground">
                  <th className="py-2.5 px-4 w-[110px]">Date</th>
                  <th className="py-2.5 px-4 w-[120px]">Type</th>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4 w-[150px]">Vendor</th>
                  <th className="py-2.5 px-4 w-[120px]">Invoice #</th>
                  <th className="py-2.5 px-4 text-right w-[140px]">Amount (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {overheads.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/20">
                    <td className="py-2.5 px-4 font-mono text-muted-foreground">
                      {new Date(c.costDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="py-2.5 px-4 font-semibold capitalize text-foreground">
                      {c.costType}
                    </td>
                    <td className="py-2.5 px-4 text-foreground font-medium">
                      {c.description}
                    </td>
                    <td className="py-2.5 px-4 text-muted-foreground">
                      {c.vendor || "—"}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-muted-foreground">
                      {c.invoiceNumber || "—"}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-foreground">
                      {c.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Actual Cost Modal */}
      <ActualCostModal
        projects={projects}
        boqItems={boqItemOptions}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPrefilledBoqItemId(undefined);
        }}
        defaultProjectId={selectedProjectId}
        defaultBoqItemId={prefilledBoqItemId}
      />
    </div>
  );
}
