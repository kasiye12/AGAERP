"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Filter,
  Calculator,
  HardHat,
  Package,
  Wrench,
  Building2,
  Eye,
  Edit,
  Trash2,
  TrendingUp,
  Layers,
  ArrowUpDown,
  Download,
  AlertCircle,
  FolderPlus,
} from "lucide-react";
import { deleteBoqItem } from "./actions";
import { CostCategoryModal, CostCategoryItem } from "./CostCategoryModal";

export interface BoqItemRow {
  id: string;
  itemNumber: string;
  description: string;
  unit: string;
  quantity: number;
  unitRate: number;
  revenueAmount: number;
  durationDays: number | null;
  isParent: boolean;
  status: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  costCategoryId: string | null;
  costCategoryName: string | null;
  costCategoryCode: string | null;
  laborTotal: number;
  materialTotal: number;
  equipmentTotal: number;
  budgetTotal: number;
  profitLoss: number;
  profitMargin: number;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export type CostCategoryOption = CostCategoryItem;

interface BoqItemsClientViewProps {
  initialItems: BoqItemRow[];
  projects: ProjectOption[];
  costCategories: CostCategoryOption[];
}

export default function BoqItemsClientView({
  initialItems,
  projects,
  costCategories: initialCostCategories,
}: BoqItemsClientViewProps) {
  const router = useRouter();
  const [items, setItems] = useState<BoqItemRow[]>(initialItems);
  const [categories, setCategories] = useState<CostCategoryItem[]>(initialCostCategories);
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        item.itemNumber.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase()) ||
        item.projectName.toLowerCase().includes(search.toLowerCase());

      const matchProject =
        selectedProject === "all" || item.projectId === selectedProject;

      const matchCategory =
        selectedCategory === "all" || item.costCategoryId === selectedCategory;

      const matchStatus =
        selectedStatus === "all" || item.status === selectedStatus;

      return matchSearch && matchProject && matchCategory && matchStatus;
    });
  }, [items, search, selectedProject, selectedCategory, selectedStatus]);

  // Aggregate stats over filtered items
  const stats = useMemo(() => {
    const totalCount = filteredItems.length;
    const totalRevenue = filteredItems.reduce(
      (sum, item) => sum + item.revenueAmount,
      0
    );
    const totalBudget = filteredItems.reduce(
      (sum, item) => sum + item.budgetTotal,
      0
    );
    const totalProfit = totalRevenue - totalBudget;
    const margin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    return {
      totalCount,
      totalRevenue,
      totalBudget,
      totalProfit,
      margin,
    };
  }, [filteredItems]);

  const handleDelete = async (id: string, description: string) => {
    if (!confirm(`Are you sure you want to delete BOQ Item "${description}"?`)) {
      return;
    }

    setIsDeleting(id);
    const res = await deleteBoqItem(id);
    setIsDeleting(null);

    if (res.success) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } else {
      alert(res.error || "Failed to delete BOQ Item");
    }
  };

  const formatETB = (val: number) =>
    new Intl.NumberFormat("en-ET", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-sm">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                BOQ & Costing Management
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                የዋጋ ዝርዝር እና ወጪ ትንተና &bull; Bill of Quantities, Resource Breakdown & Dynamic Rate Analysis
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs shadow-xs transition-colors"
            title="Manage project cost categories (A - Substructure, B - Superstructure, etc.)"
          >
            <FolderPlus className="w-4 h-4 text-blue-600" />
            <span>Cost Categories</span>
          </button>
          <Link
            href={selectedProject !== "all" ? `/reports/cost-breakdown-30-col?projectId=${selectedProject}` : "/reports/cost-breakdown-30-col"}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 font-semibold text-xs shadow-xs transition-colors"
            title="View 30-Column Engineering Cost Rate Analysis Sheet"
          >
            <Calculator className="w-4 h-4 text-emerald-600" />
            <span>30-Col Cost Breakdown</span>
          </Link>
          <Link
            href={selectedProject !== "all" ? `/boq-items/new?projectId=${selectedProject}` : "/boq-items/new"}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New BOQ Item
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total BOQ Items
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {stats.totalCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Filtered active line items</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Contract Revenue
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600">
              <Calculator className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {formatETB(stats.totalRevenue)}{" "}
            <span className="text-xs font-medium text-slate-500">ETB</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Agreed billable volume</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Planned Budget Cost
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600">
              <HardHat className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {formatETB(stats.totalBudget)}{" "}
            <span className="text-xs font-medium text-slate-500">ETB</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Labor + Material + Equipment</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Projected Gross Margin
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p
            className={`mt-3 text-2xl font-bold font-mono ${
              stats.totalProfit >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {formatETB(stats.totalProfit)}{" "}
            <span className="text-xs font-medium text-slate-500">ETB</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Margin:{" "}
            <span
              className={`font-semibold ${
                stats.margin >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {stats.margin.toFixed(1)}%
            </span>
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Item # or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
            />
          </div>

          <div>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
            >
              <option value="all">All Cost Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* BOQ Items Register Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Item #</th>
                <th className="px-4 py-3.5">Description & Category</th>
                <th className="px-4 py-3.5">Project</th>
                <th className="px-4 py-3.5 text-right">Quantity</th>
                <th className="px-4 py-3.5 text-right">Unit Rate (ETB)</th>
                <th className="px-4 py-3.5 text-right">Revenue (ETB)</th>
                <th className="px-4 py-3.5 text-right">Budget Cost (ETB)</th>
                <th className="px-4 py-3.5 text-right">Projected P/L (ETB)</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-slate-500">
                    <AlertCircle className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                    No BOQ items match your current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {item.itemNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="font-medium text-slate-900 dark:text-white truncate">
                        {item.description}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {item.costCategoryName || "Uncategorized"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                        {item.projectName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {item.projectCode}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {item.quantity.toLocaleString()} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {formatETB(item.unitRate)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-slate-900 dark:text-white">
                      {formatETB(item.revenueAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                      {formatETB(item.budgetTotal)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono text-xs font-semibold ${
                        item.profitLoss >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {formatETB(item.profitLoss)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium uppercase tracking-wider ${
                          item.status === "completed"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : item.status === "in_progress"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {item.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/boq-items/${item.id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/reports/cost-breakdown-30-col?projectId=${item.projectId}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="View in 30-Column Cost Breakdown Report"
                        >
                          <Calculator className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/boq-items/${item.id}/edit`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Edit Item"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(item.id, item.description)}
                          disabled={isDeleting === item.id}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                          title="Delete Item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CostCategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        projects={projects}
        defaultProjectId={selectedProject !== "all" ? selectedProject : undefined}
        onCategoryCreated={(newCat) => {
          setCategories((prev) => [...prev, newCat]);
          router.refresh();
        }}
        onCategoryDeleted={(catId) => {
          setCategories((prev) => prev.filter((c) => c.id !== catId));
          router.refresh();
        }}
      />
    </div>
  );
}
