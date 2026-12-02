"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Package,
  Search,
  Filter,
  Warehouse,
  Layers,
  Building2,
  Coins,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  TrendingDown,
  ShieldCheck,
  FileCheck,
  Plus,
  Scale,
  ArrowRightLeft,
  ExternalLink,
} from "lucide-react";
import {
  AddMaterialModal,
  EditMaterialModal,
  ViewMaterialModal,
  DeleteMaterialButton,
  ManageCategoriesModal,
  MaterialCategoryOption,
  MaterialData,
  StoreOption,
} from "./MaterialModals";

interface Props {
  materials: MaterialData[];
  stores: StoreOption[];
  materialCategories?: MaterialCategoryOption[];
  embedded?: boolean;
}

export function MaterialsCatalogClient({
  materials,
  stores,
  materialCategories = [],
  embedded = false,
}: Props) {
  const [activeTab, setActiveTab] = useState<"catalog" | "standards">("catalog");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stockStatusFilter, setStockStatusFilter] = useState("ALL");
  const [uomFilter, setUomFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [categoryList, setCategoryList] = useState<MaterialCategoryOption[]>(materialCategories);

  const handleCategoryCreated = (newCat: MaterialCategoryOption) => {
    setCategoryList((prev) => {
      if (prev.some((c) => c.name.toLowerCase() === newCat.name.toLowerCase())) {
        return prev;
      }
      return [...prev, newCat].sort((a, b) => a.name.localeCompare(b.name));
    });
  };

  // Executive KPI Calculations
  const totalSKUs = materials.length;

  const totalValuation = useMemo(() => {
    return materials.reduce((total, mat) => {
      const unitCost = Number(mat.unitCost || 0);
      const totalQty = (mat.inventory || []).reduce(
        (sum, inv) => sum + Number(inv.quantityOnHand || 0),
        0
      );
      return total + (totalQty > 0 ? totalQty * unitCost : 0);
    }, 0);
  }, [materials]);

  const constructionCommodities = useMemo(() => {
    return materials.filter(
      (m) =>
        m.category === "Construction" ||
        m.code.includes("CEM") ||
        m.code.includes("REB") ||
        m.code.includes("AGG") ||
        m.code.includes("BIT")
    ).length;
  }, [materials]);

  const lowStockCount = useMemo(() => {
    return materials.filter((mat) => {
      const totalQty = (mat.inventory || []).reduce(
        (sum, inv) => sum + Number(inv.quantityOnHand || 0),
        0
      );
      const minReorder = (mat.inventory || []).reduce(
        (max, inv) => Math.max(max, Number(inv.reorderLevel || 0)),
        0
      );
      return totalQty <= minReorder;
    }).length;
  }, [materials]);

  const categories = Array.from(
    new Set([...categoryList.map((c) => c.name), ...materials.map((m) => m.category)])
  ).sort((a, b) => a.localeCompare(b));
  const uoms = Array.from(new Set(materials.map((m) => m.uom))).sort();

  // Filtered Materials with all filter dimensions + multi-token text search
  const filteredMaterials = useMemo(() => {
    return materials.filter((mat) => {
      const queryTokens = searchTerm.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const combinedText = `${mat.code} ${mat.name} ${mat.category} ${mat.uom}`.toLowerCase();
      const matchesSearch =
        queryTokens.length === 0 ||
        queryTokens.every((token) => combinedText.includes(token));

      const matchesCat =
        categoryFilter === "ALL" || mat.category === categoryFilter;

      const matchesUom =
        uomFilter === "ALL" || mat.uom === uomFilter;

      const totalQty = (mat.inventory || []).reduce(
        (sum, inv) => sum + Number(inv.quantityOnHand || 0),
        0
      );
      const minReorder = (mat.inventory || []).reduce(
        (max, inv) => Math.max(max, Number(inv.reorderLevel || 0)),
        0
      );

      let matchesStock = true;
      if (stockStatusFilter === "IN_STOCK") {
        matchesStock = totalQty > minReorder;
      } else if (stockStatusFilter === "LOW_STOCK") {
        matchesStock = totalQty > 0 && totalQty <= minReorder;
      } else if (stockStatusFilter === "OUT_OF_STOCK") {
        matchesStock = totalQty <= 0;
      }

      return matchesSearch && matchesCat && matchesUom && matchesStock;
    });
  }, [materials, searchTerm, categoryFilter, uomFilter, stockStatusFilter]);

  const categoryColor = (category: string) => {
    switch (category) {
      case "Construction":
        return "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300";
      case "Consumable":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300";
      case "Tools":
        return "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-300";
      case "Safety/PPE":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300";
      default:
        return "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300";
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Cataloged SKUs
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {totalSKUs}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Active Items
            </span>
          </div>
          <p className="mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
            Across {categories.length} commodity categories
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Physical Stock Valuation
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {totalValuation.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}{" "}
              <span className="text-sm font-normal text-slate-500">ETB</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            At weighted average / standard cost
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Heavy Commodities
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {constructionCommodities}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Civil Works SKUs
            </span>
          </div>
          <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
            Cement, Rebar, Bitumen & Aggregates
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Reorder Alerts
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {lowStockCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Below Safe Buffer
            </span>
          </div>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
            Trigger replenishment PR
          </p>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search code, name, UoM..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Stock Filter */}
          <select
            value={stockStatusFilter}
            onChange={(e) => setStockStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Stock Levels</option>
            <option value="IN_STOCK">Adequate Stock</option>
            <option value="LOW_STOCK">Low Stock (At / Below Buffer)</option>
            <option value="OUT_OF_STOCK">Depleted / Zero Stock</option>
          </select>

          {/* Unit of Measure Filter */}
          <select
            value={uomFilter}
            onChange={(e) => setUomFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Units (UoM)</option>
            {uoms.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          {(searchTerm || categoryFilter !== "ALL" || stockStatusFilter !== "ALL" || uomFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearchTerm("");
                setCategoryFilter("ALL");
                setStockStatusFilter("ALL");
                setUomFilter("ALL");
              }}
              className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 font-medium"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          {!embedded && (
            <Link
              href="/materials/inventory"
              className="inline-flex items-center px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-semibold hover:bg-emerald-100 transition-colors"
            >
              <Warehouse className="w-3.5 h-3.5 mr-1.5" />
              Warehouse Ledger
            </Link>
          )}
          <Link
            href="/materials/requests"
            className="inline-flex items-center px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-semibold hover:bg-indigo-100 transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" />
            Site Requisitions
          </Link>
          <ManageCategoriesModal
            categories={categoryList}
            onChanged={(next) => setCategoryList(next)}
          />
          <AddMaterialModal
            stores={stores}
            categories={categoryList}
            onCategoryCreated={handleCategoryCreated}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm">
        <button
          onClick={() => setActiveTab("catalog")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "catalog"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Package className="w-4 h-4" />
          Material Master Register (MMS)
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {filteredMaterials.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("standards")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "standards"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          ESA & ERA Quality Standards Matrix
        </button>
      </div>

      {/* TAB 1: MASTER CATALOG */}
      {activeTab === "catalog" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredMaterials.length} of {materials.length} material SKUs
            </span>
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setViewMode("grid")}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Cards Grid
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Table View
              </button>
            </div>
          </div>

          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMaterials.length === 0 ? (
                <div className="col-span-full p-12 text-center text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <Package className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                  <p className="font-medium text-sm">No material items match search filters.</p>
                </div>
              ) : (
                filteredMaterials.map((item) => {
                  const totalOnHand = (item.inventory || []).reduce(
                    (sum, inv) => sum + Number(inv.quantityOnHand || 0),
                    0
                  );
                  const minReorder = (item.inventory || []).reduce(
                    (max, inv) => Math.max(max, Number(inv.reorderLevel || 0)),
                    0
                  );
                  const unitCost = Number(item.unitCost || 0);
                  const itemValuation = totalOnHand > 0 ? totalOnHand * unitCost : 0;

                  return (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-slate-900 shadow-sm hover:shadow-md rounded-xl p-5 border border-slate-200 dark:border-slate-800 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                              {item.code}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 line-clamp-2">
                              {item.name}
                            </h3>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md tracking-wider shrink-0 ${categoryColor(
                              item.category
                            )}`}
                          >
                            {item.category}
                          </span>
                        </div>

                        {/* Valuation & Cost Row */}
                        <div className="grid grid-cols-2 gap-2 my-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs">
                          <div>
                            <span className="text-slate-400 block">Unit Cost:</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {unitCost.toLocaleString()} ETB / {item.uom}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Total Value:</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                              {itemValuation.toLocaleString(undefined, {
                                maximumFractionDigits: 0,
                              })}{" "}
                              ETB
                            </span>
                          </div>
                        </div>

                        {/* Physical Stock Across Warehouses */}
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                            <span>Available Stock:</span>
                            <span className="font-bold text-slate-900 dark:text-white font-mono">
                              {totalOnHand.toLocaleString()} {item.uom}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                            {(item.inventory || []).map((inv) => (
                              <span
                                key={inv.id}
                                className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono"
                                title={inv.store.name}
                              >
                                {inv.store.name.split(" ")[0]}: {Number(inv.quantityOnHand)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 mt-4 text-xs">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            totalOnHand <= 0
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                              : totalOnHand <= minReorder
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          }`}
                        >
                          {totalOnHand <= 0
                            ? "OUT OF STOCK"
                            : totalOnHand <= minReorder
                            ? "LOW BUFFER"
                            : "ADEQUATE"}
                        </span>

                        <div className="flex items-center gap-1">
                          <ViewMaterialModal material={item} />
                          <EditMaterialModal
                            material={item}
                            categories={categoryList}
                            onCategoryCreated={handleCategoryCreated}
                          />
                          <DeleteMaterialButton
                            id={item.id}
                            name={item.name}
                            code={item.code}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Item Code</th>
                    <th className="py-3 px-4">Description / Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">UoM</th>
                    <th className="py-3 px-4 text-right">Unit Cost</th>
                    <th className="py-3 px-4 text-right">Physical Stock</th>
                    <th className="py-3 px-4 text-right">Stock Valuation</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredMaterials.map((item) => {
                    const totalOnHand = (item.inventory || []).reduce(
                      (sum, inv) => sum + Number(inv.quantityOnHand || 0),
                      0
                    );
                    const minReorder = (item.inventory || []).reduce(
                      (max, inv) => Math.max(max, Number(inv.reorderLevel || 0)),
                      0
                    );
                    const unitCost = Number(item.unitCost || 0);
                    const itemValuation = totalOnHand > 0 ? totalOnHand * unitCost : 0;

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                          {item.code}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {item.name}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${categoryColor(
                              item.category
                            )}`}
                          >
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                          {item.uom}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-800 dark:text-slate-200">
                          {unitCost.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {totalOnHand.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {itemValuation.toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          })}{" "}
                          ETB
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              totalOnHand <= 0
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                : totalOnHand <= minReorder
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            }`}
                          >
                            {totalOnHand <= 0
                              ? "DEPLETED"
                              : totalOnHand <= minReorder
                              ? "LOW"
                              : "OK"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <ViewMaterialModal material={item} />
                            <EditMaterialModal
                              material={item}
                              categories={categoryList}
                              onCategoryCreated={handleCategoryCreated}
                            />
                            <DeleteMaterialButton
                              id={item.id}
                              name={item.name}
                              code={item.code}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STANDARDS & TESTING MATRIX */}
      {activeTab === "standards" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-indigo-600 dark:text-indigo-400">
              <ShieldCheck className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ethiopian Standards Agency (ESA) Commodities
              </h3>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Hydraulic Cements: ES EN 197-1 (OPC 42.5N &amp; PPC 32.5R)
                </h4>
                <p>
                  Requires certified factory test certificates for chemical composition (loss on ignition &le; 5.0%, insoluble residue &le; 5.0%) and physical strength (2-day &ge; 10 MPa, 28-day &ge; 42.5 MPa). Batch samples verified every 500 quintals.
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Reinforcing Steel Bars: ES 28 / ASTM A615 (Grade 60)
                </h4>
                <p>
                  Minimum yield strength 420 MPa, tensile strength 620 MPa, with elongation exceeding 14% for 12mm to 32mm diameters. Mill certificates and cold bend tests required prior to structural cage fabrication.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
              <FileCheck className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                ERA Standard Specifications Division 3000 &amp; 4000
              </h3>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Crushed Aggregates: Division 3200 (Road Base &amp; Surfacing)
                </h4>
                <p>
                  Los Angeles Abrasion loss &lt; 30%, Flakiness Index &lt; 25%, aggregate crushing value &lt; 22%. River sand fine aggregate must have sand equivalent &gt; 75% with organic impurities absent.
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Bituminous Binder: AASHTO M20 (60/70 Penetration Grade)
                </h4>
                <p>
                  Penetration at 25°C within 60 to 70 tenths of a mm, softening point 48 to 56°C, ductility &gt; 100 cm. Bulk bitumen storage tanks at Kality must maintain heating circulation between 140 to 165°C.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
