"use client";

import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  Plus,
  Search,
  Filter,
  X,
  Calendar,
  Building2,
  Layers,
  Edit2,
  Trash2,
  Download,
  CheckCircle2,
  AlertTriangle,
  HardHat,
  Package,
  Truck,
  FileText,
  Clock,
  ArrowRight,
} from "lucide-react";
import { ActualCostModal } from "./ActualCostModal";
import { deleteActualCost } from "./actions";
import { CostVarianceResult } from "@/lib/engineering";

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

export interface SerializedActualCost {
  id: string;
  projectId: string;
  project: {
    id: string;
    name: string;
    code: string;
  };
  boqItemId?: string | null;
  boqItem?: {
    id: string;
    itemNumber: string;
    description: string;
  } | null;
  costType: "labor" | "material" | "equipment" | "other";
  description: string;
  amount: number;
  costDate: string;
  vendor?: string | null;
  invoiceNumber?: string | null;
  createdAt: string;
}

interface ActualCostsClientViewProps {
  initialCosts: SerializedActualCost[];
  projects: ProjectOption[];
  boqItems: BoqItemOption[];
  totalBudget: number;
  totalActual: number;
  varianceResult: CostVarianceResult;
  initialFilterProjectId?: string;
  initialFilterCostType?: string;
  initialFilterSearch?: string;
  initialFilterDateFrom?: string;
  initialFilterDateTo?: string;
}

export function ActualCostsClientView({
  initialCosts,
  projects,
  boqItems,
  totalBudget: initialTotalBudget,
  totalActual: initialTotalActual,
  varianceResult: initialVariance,
  initialFilterProjectId,
  initialFilterCostType,
  initialFilterSearch,
  initialFilterDateFrom,
  initialFilterDateTo,
}: ActualCostsClientViewProps) {
  // Filters state
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialFilterProjectId || "");
  const [selectedCostType, setSelectedCostType] = useState<string>(initialFilterCostType || "");
  const [searchQuery, setSearchQuery] = useState<string>(initialFilterSearch || "");
  const [dateFrom, setDateFrom] = useState<string>(initialFilterDateFrom || "");
  const [dateTo, setDateTo] = useState<string>(initialFilterDateTo || "");

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<SerializedActualCost | null>(null);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  // Filtered list
  const filteredCosts = useMemo(() => {
    return initialCosts.filter((cost) => {
      if (selectedProjectId && cost.projectId !== selectedProjectId) {
        return false;
      }
      if (selectedCostType && cost.costType !== selectedCostType) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const desc = cost.description.toLowerCase();
        const vendor = (cost.vendor || "").toLowerCase();
        const inv = (cost.invoiceNumber || "").toLowerCase();
        const prjName = cost.project.name.toLowerCase();
        const prjCode = cost.project.code.toLowerCase();
        const boqDesc = (cost.boqItem?.description || "").toLowerCase();
        const boqNum = (cost.boqItem?.itemNumber || "").toLowerCase();

        if (
          !desc.includes(query) &&
          !vendor.includes(query) &&
          !inv.includes(query) &&
          !prjName.includes(query) &&
          !prjCode.includes(query) &&
          !boqDesc.includes(query) &&
          !boqNum.includes(query)
        ) {
          return false;
        }
      }
      if (dateFrom) {
        const costD = cost.costDate.slice(0, 10);
        if (costD < dateFrom) return false;
      }
      if (dateTo) {
        const costD = cost.costDate.slice(0, 10);
        if (costD > dateTo) return false;
      }
      return true;
    });
  }, [initialCosts, selectedProjectId, selectedCostType, searchQuery, dateFrom, dateTo]);

  // Dynamic KPI calculation based on filtered list
  const filteredActualSum = useMemo(() => {
    return filteredCosts.reduce((sum, c) => sum + c.amount, 0);
  }, [filteredCosts]);

  // Breakdown by cost type
  const typeBreakdown = useMemo(() => {
    const summary = {
      labor: 0,
      material: 0,
      equipment: 0,
      other: 0,
    };
    for (const c of filteredCosts) {
      if (c.costType in summary) {
        summary[c.costType] += c.amount;
      } else {
        summary.other += c.amount;
      }
    }
    return summary;
  }, [filteredCosts]);

  // Display metrics
  const activeBudget = selectedProjectId ? initialTotalBudget : initialTotalBudget;
  const activeActual = filteredActualSum;
  const activeVariance = activeBudget - activeActual;
  const activePercentUsed = activeBudget > 0 ? (activeActual / activeBudget) * 100 : 0;

  const handleDelete = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this cost entry? This action cannot be undone.")) {
      return;
    }
    setDeletingId(id);
    startDeleteTransition(async () => {
      const res = await deleteActualCost(id);
      setDeletingId(null);
      if (!res.success) {
        alert(res.error || "Failed to delete record");
      }
    });
  };

  const handleExportCSV = () => {
    if (filteredCosts.length === 0) {
      alert("No data available to export");
      return;
    }

    const headers = ["Date", "Project Code", "Project Name", "Cost Type", "BOQ Item Number", "BOQ Item Description", "Description", "Vendor", "Invoice Number", "Amount (ETB)"];
    const rows = filteredCosts.map((c) => [
      c.costDate.slice(0, 10),
      `"${c.project.code.replace(/"/g, '""')}"`,
      `"${c.project.name.replace(/"/g, '""')}"`,
      c.costType,
      c.boqItem ? `"${c.boqItem.itemNumber.replace(/"/g, '""')}"` : '""',
      c.boqItem ? `"${c.boqItem.description.replace(/"/g, '""')}"` : '""',
      `"${c.description.replace(/"/g, '""')}"`,
      c.vendor ? `"${c.vendor.replace(/"/g, '""')}"` : '""',
      c.invoiceNumber ? `"${c.invoiceNumber.replace(/"/g, '""')}"` : '""',
      c.amount.toFixed(2),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `actual-costs-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hasActiveFilters = Boolean(
    selectedProjectId || selectedCostType || searchQuery || dateFrom || dateTo
  );

  const resetFilters = () => {
    setSelectedProjectId("");
    setSelectedCostType("");
    setSearchQuery("");
    setDateFrom("");
    setDateTo("");
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "labor":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <HardHat className="w-3.5 h-3.5" /> Labor
          </span>
        );
      case "material":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Package className="w-3.5 h-3.5" /> Material
          </span>
        );
      case "equipment":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300">
            <Truck className="w-3.5 h-3.5" /> Equipment
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
            <FileText className="w-3.5 h-3.5" /> Other
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                Actual Cost Tracking
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                  ACT-01
                </span>
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                የተጨባጭ ወጪዎች መዝገብ • Monitor and audit site expenditures, payroll wages, material invoices & equipment hire
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/actual-costs/variance"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-accent text-sm font-medium transition-colors shadow-sm"
          >
            <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Budget vs Actual Variance</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-60" />
          </Link>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-accent text-sm font-medium transition-colors shadow-sm"
            title="Export filtered records to CSV"
          >
            <Download className="w-4 h-4 text-muted-foreground" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => {
              setEditingCost(null);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record Cost</span>
          </button>
        </div>
      </div>

      {/* KPI Cards (matching index.blade.php with modern styling) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Planned Budget */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Planned Budget
            </span>
            <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              ETB {activeBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <span>Engineering estimate & BOQ contract sum</span>
            </div>
          </div>
        </div>

        {/* Total Actual Spent */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Actual Spent
            </span>
            <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              ETB {activeActual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <span>{filteredCosts.length} recorded site transaction{filteredCosts.length === 1 ? "" : "s"}</span>
            </div>
          </div>
        </div>

        {/* Variance */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Variance (Savings/Loss)
            </span>
            <div
              className={`p-2 rounded-lg ${
                activeVariance >= 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              {activeVariance >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
            </div>
          </div>
          <div className="mt-3">
            <div
              className={`text-2xl font-black ${
                activeVariance >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {activeVariance >= 0 ? "+" : ""}
              ETB {activeVariance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {activeVariance >= 0 ? "Under budget (Cost savings)" : "Over budget (Budget overrun)"}
            </div>
          </div>
        </div>

        {/* Budget Usage */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Budget Usage
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                activePercentUsed > 100
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                  : activePercentUsed > 80
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
              }`}
            >
              {activePercentUsed.toFixed(1)}%
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              {activePercentUsed.toFixed(1)}%
            </div>
            {/* Progress bar */}
            <div className="w-full bg-muted rounded-full h-2 mt-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  activePercentUsed > 100
                    ? "bg-rose-500"
                    : activePercentUsed > 80
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${Math.min(activePercentUsed, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Resource Breakdown Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-card border border-border rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
              <HardHat className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-medium text-muted-foreground">Labor Spent</div>
              <div className="text-sm font-bold text-foreground">
                ETB {typeBreakdown.labor.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {activeActual > 0 ? `${((typeBreakdown.labor / activeActual) * 100).toFixed(0)}%` : "0%"}
          </span>
        </div>

        <div className="p-3 bg-card border border-border rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-medium text-muted-foreground">Material Spent</div>
              <div className="text-sm font-bold text-foreground">
                ETB {typeBreakdown.material.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {activeActual > 0 ? `${((typeBreakdown.material / activeActual) * 100).toFixed(0)}%` : "0%"}
          </span>
        </div>

        <div className="p-3 bg-card border border-border rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-medium text-muted-foreground">Equipment Spent</div>
              <div className="text-sm font-bold text-foreground">
                ETB {typeBreakdown.equipment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {activeActual > 0 ? `${((typeBreakdown.equipment / activeActual) * 100).toFixed(0)}%` : "0%"}
          </span>
        </div>

        <div className="p-3 bg-card border border-border rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-medium text-muted-foreground">Other / Overheads</div>
              <div className="text-sm font-bold text-foreground">
                ETB {typeBreakdown.other.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {activeActual > 0 ? `${((typeBreakdown.other / activeActual) * 100).toFixed(0)}%` : "0%"}
          </span>
        </div>
      </div>

      {/* Filter Bar (matching index.blade.php filter card) */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Filter className="w-3.5 h-3.5" /> Filter Expenditures
          </div>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-xs font-medium text-destructive hover:underline flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Clear All Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {/* Project */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Project
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full text-xs rounded-lg border border-input bg-background px-2.5 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name.length > 25 ? `${p.name.slice(0, 25)}...` : p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Type */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Cost Type
            </label>
            <select
              value={selectedCostType}
              onChange={(e) => setSelectedCostType(e.target.value)}
              className="w-full text-xs rounded-lg border border-input bg-background px-2.5 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">All Types</option>
              <option value="labor">👷 Labor</option>
              <option value="material">🧱 Material</option>
              <option value="equipment">🚜 Equipment</option>
              <option value="other">📋 Other</option>
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Description, vendor, invoice..."
                className="w-full text-xs rounded-lg border border-input bg-background pl-8 pr-2.5 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Date From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full text-xs rounded-lg border border-input bg-background px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
            </input>
          </div>

          {/* Date To */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Date To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full text-xs rounded-lg border border-input bg-background px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
            </input>
          </div>
        </div>
      </div>

      {/* Actual Costs Register Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="text-sm font-bold text-foreground flex items-center gap-2">
            <span>Expenditure Journal</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted font-normal text-muted-foreground">
              {filteredCosts.length} item{filteredCosts.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="text-xs text-muted-foreground">
            All amounts reported in Ethiopian Birr (ETB)
          </div>
        </div>

        {filteredCosts.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3 text-muted-foreground">
              <DollarSign className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground">No actual cost records found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              {hasActiveFilters
                ? "No expenditures match your active filter criteria. Try adjusting or clearing your filters."
                : "No site expenditures have been recorded yet. Click below to add the first cost record."}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {hasActiveFilters ? (
                <button
                  onClick={resetFilters}
                  className="px-3.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-accent transition-colors"
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  onClick={() => {
                    setEditingCost(null);
                    setIsAddModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm"
                >
                  Record First Cost
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 font-semibold text-muted-foreground">
                  <th className="py-3 px-4 w-[110px]">Date</th>
                  <th className="py-3 px-4 w-[180px]">Project</th>
                  <th className="py-3 px-4 w-[120px]">Cost Type</th>
                  <th className="py-3 px-4 min-w-[200px]">Description</th>
                  <th className="py-3 px-4 w-[200px]">Linked BOQ Item</th>
                  <th className="py-3 px-4 w-[150px]">Vendor / Supplier</th>
                  <th className="py-3 px-4 w-[120px]">Invoice #</th>
                  <th className="py-3 px-4 text-right w-[140px]">Amount (ETB)</th>
                  <th className="py-3 px-4 text-center w-[100px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCosts.map((cost) => (
                  <tr
                    key={cost.id}
                    className="hover:bg-muted/30 transition-colors group"
                  >
                    {/* Date */}
                    <td className="py-3 px-4 font-mono text-muted-foreground whitespace-nowrap">
                      {new Date(cost.costDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </td>

                    {/* Project */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground line-clamp-1" title={cost.project.name}>
                        {cost.project.name}
                      </div>
                      <span className="text-[10px] font-mono font-medium text-primary bg-primary/5 px-1.5 py-0.5 rounded border border-primary/10">
                        {cost.project.code}
                      </span>
                    </td>

                    {/* Cost Type */}
                    <td className="py-3 px-4">
                      {getTypeBadge(cost.costType)}
                    </td>

                    {/* Description */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-foreground line-clamp-2" title={cost.description}>
                        {cost.description}
                      </div>
                    </td>

                    {/* BOQ Item */}
                    <td className="py-3 px-4">
                      {cost.boqItem ? (
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-mono font-bold bg-muted px-1.5 py-0.5 rounded text-foreground">
                            Item {cost.boqItem.itemNumber}
                          </span>
                          <div className="text-[11px] text-muted-foreground line-clamp-1" title={cost.boqItem.description}>
                            {cost.boqItem.description}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] italic text-muted-foreground">
                          General Site Overhead
                        </span>
                      )}
                    </td>

                    {/* Vendor */}
                    <td className="py-3 px-4 text-muted-foreground">
                      {cost.vendor ? (
                        <span className="line-clamp-1" title={cost.vendor}>
                          {cost.vendor}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>

                    {/* Invoice */}
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      {cost.invoiceNumber ? (
                        <span className="bg-muted px-1.5 py-0.5 rounded text-[11px] text-foreground">
                          {cost.invoiceNumber}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-sm text-foreground whitespace-nowrap">
                      {cost.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setEditingCost(cost);
                            setIsAddModalOpen(true);
                          }}
                          className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          title="Edit Cost Entry"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(cost.id)}
                          disabled={isDeleting && deletingId === cost.id}
                          className="p-1.5 rounded hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-900/40 dark:hover:text-rose-400 text-muted-foreground transition-colors"
                          title="Delete Cost Entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/60 font-bold text-foreground">
                  <td colSpan={7} className="py-3 px-4 text-right uppercase tracking-wider text-xs">
                    Filtered Total:
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-sm whitespace-nowrap text-primary">
                    ETB {filteredActualSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Actual Cost Modal */}
      <ActualCostModal
        projects={projects}
        boqItems={boqItems}
        initialCost={editingCost}
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingCost(null);
        }}
        defaultProjectId={selectedProjectId || undefined}
      />
    </div>
  );
}
