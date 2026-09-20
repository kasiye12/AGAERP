"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Package,
  Search,
  Filter,
  ArrowRightLeft,
  Upload,
  Download,
  Building2,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  Layers,
  MapPin,
  Scale,
  Calendar,
  Warehouse,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
import {
  ReceiveGoodsModal,
  IssueMaterialModal,
  TransferMaterialModal,
  ReturnMaterialModal,
} from "./InventoryModals";

interface MaterialItemData {
  id: string;
  code: string;
  name: string;
  category: string;
  uom: string;
  unitCost: number | any;
  inventory: {
    id: string;
    quantityOnHand: number | any;
    reorderLevel: number | any;
    store: {
      id: string;
      name: string;
      location: string | null;
    };
  }[];
}

interface StoreData {
  id: string;
  name: string;
  location: string | null;
}

interface ProjectData {
  id: string;
  code: string;
  name: string;
}

interface TransactionData {
  id: string;
  voucherType: string;
  voucherNo: string;
  date: Date | string;
  quantity: number | any;
  unitPrice: number | any;
  remarks: string | null;
  status: string;
  material: {
    name: string;
    code: string;
    uom: string;
  };
  store: {
    name: string;
  } | null;
  project: {
    code: string;
    name: string;
  } | null;
}

export function InventoryClientView({
  materials,
  stores,
  projects,
  transactions,
  totalStockValuation,
  lowStockCount,
}: {
  materials: MaterialItemData[];
  stores: StoreData[];
  projects: ProjectData[];
  transactions: TransactionData[];
  totalStockValuation: number;
  lowStockCount: number;
}) {
  const [activeTab, setActiveTab] = useState<"stock" | "vouchers" | "stores">("stock");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedStore, setSelectedStore] = useState("ALL");
  const [expandedMaterial, setExpandedMaterial] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedMaterial((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredMaterials = materials.filter((m) => {
    const matchesCategory =
      selectedCategory === "ALL" || m.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      m.code.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.inventory.some((inv) =>
        inv.store.name.toLowerCase().includes(q)
      );

    const matchesStore =
      selectedStore === "ALL" ||
      m.inventory.some((inv) => inv.store.id === selectedStore);

    return matchesCategory && matchesSearch && matchesStore;
  });

  const getVoucherBadge = (type: string) => {
    switch (type) {
      case "GRN":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "SIV":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      case "ISTV":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "SRV":
        return "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/materials"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-1.5 inline-block"
          >
            &larr; Back to Materials Management
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Warehouse Inventory Control (MM-GR & MM-IM)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              IAS 2 Compliant
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Perpetual store inventory valuation, stock receiving (GRN), store issues (SIV), inter-store transfers (ISTV), and site returns (SRV).
          </p>
        </div>
      </div>

      {/* 4 Quick Action Voucher Modals Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <ReceiveGoodsModal stores={stores} materials={materials} />
        <IssueMaterialModal stores={stores} materials={materials} projects={projects} />
        <TransferMaterialModal stores={stores} materials={materials} />
        <ReturnMaterialModal stores={stores} materials={materials} projects={projects} />
      </div>

      {/* 4 Executive Warehouse KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Stock Valuation
            </span>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {totalStockValuation.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Weighted Cost Valuation
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Managed Material SKUs
            </span>
            <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {materials.length}{" "}
            <span className="text-xs font-normal text-gray-500">Catalog SKUs</span>
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <Layers className="w-3.5 h-3.5" /> Civil, Consumables, Spares
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Low Stock Reorder Alerts
            </span>
            <span
              className={`p-2 rounded-lg ${
                lowStockCount > 0
                  ? "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
                  : "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`mt-2 text-xl font-bold font-mono ${
              lowStockCount > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {lowStockCount}{" "}
            <span className="text-xs font-normal text-gray-500">Below Safety Buffer</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 flex items-center gap-1 font-medium">
            <TrendingDown className="w-3.5 h-3.5" /> Safety Reorder Triggered
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Active Storage Depots
            </span>
            <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <Warehouse className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
            {stores.length}{" "}
            <span className="text-xs font-normal text-gray-500">Warehouse Sites</span>
          </div>
          <div className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <MapPin className="w-3.5 h-3.5" /> Central Depot & Site Stores
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("stock")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "stock"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Package className="w-4 h-4" />
          Physical Stock & Valuation Register
        </button>

        <button
          onClick={() => setActiveTab("vouchers")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "vouchers"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          Voucher Audit Register ({transactions.length})
        </button>

        <button
          onClick={() => setActiveTab("stores")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "stores"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Warehouse className="w-4 h-4" />
          Storage Depots & Yard Facilities ({stores.length})
        </button>
      </div>

      {/* TAB 1: PHYSICAL STOCK & VALUATION REGISTER */}
      {activeTab === "stock" && (
        <div className="space-y-4">
          {/* Search & Filter Controls */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search SKU code, material name, or store..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 w-72"
                />
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                {["ALL", "Construction", "Consumable", "Tools"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {cat === "ALL" ? "All Categories" : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Store Location Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">Store:</span>
              <select
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Stores</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Stock Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">SKU Code & Material</th>
                    <th className="py-3 px-4 text-left font-semibold">Category</th>
                    <th className="py-3 px-4 text-right font-semibold">Standard Unit Cost</th>
                    <th className="py-3 px-4 text-right font-semibold">Total Stock (All Stores)</th>
                    <th className="py-3 px-4 text-right font-semibold">Total Inventory Value</th>
                    <th className="py-3 px-4 text-center font-semibold">Reorder Health</th>
                    <th className="py-3 px-4 text-right font-semibold">Depot Breakdown</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredMaterials.map((mat) => {
                    const totalQty = mat.inventory.reduce(
                      (acc, inv) => acc + Number(inv.quantityOnHand),
                      0
                    );
                    const unitCost = Number(mat.unitCost || 0);
                    const totalVal = totalQty * unitCost;
                    const isLow = totalQty <= 20;
                    const isExpanded = !!expandedMaterial[mat.id];

                    return (
                      <React.Fragment key={mat.id}>
                        <tr className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                                {mat.code}
                              </span>
                              <div>
                                <span className="font-bold text-gray-900 dark:text-white block">
                                  {mat.name}
                                </span>
                                <span className="text-[10px] text-gray-400">
                                  UOM: {mat.uom}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 dark:bg-slate-800">
                              {mat.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-medium text-gray-700 dark:text-gray-300">
                            {unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {totalQty.toLocaleString()} {mat.uom}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {totalVal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                isLow
                                  ? "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                              }`}
                            >
                              {isLow ? "Low Stock Alert" : "Normal Stock"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => toggleExpand(mat.id)}
                              className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              {mat.inventory.length} Stores{" "}
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {/* Store Sub-breakdown */}
                        {isExpanded && (
                          <tr className="bg-gray-50/70 dark:bg-slate-950/70 border-b border-gray-200 dark:border-slate-800">
                            <td colSpan={7} className="py-3 px-8">
                              <div className="space-y-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
                                  Store Distribution for {mat.code}:
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                  {mat.inventory.map((inv) => (
                                    <div
                                      key={inv.id}
                                      className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 text-xs flex justify-between items-center"
                                    >
                                      <div>
                                        <span className="font-semibold text-gray-800 dark:text-gray-200 block truncate">
                                          {inv.store.name}
                                        </span>
                                        <span className="text-[10px] text-gray-400">
                                          {inv.store.location || "Yard"}
                                        </span>
                                      </div>
                                      <span className="font-mono font-bold text-gray-900 dark:text-white">
                                        {Number(inv.quantityOnHand).toLocaleString()} {mat.uom}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VOUCHER AUDIT REGISTER (GRN, SIV, ISTV, SRV) */}
      {activeTab === "vouchers" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950 flex justify-between items-center">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Perpetual Store Voucher Audit Trail
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Immutable ledger of all warehouse movements
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                <tr>
                  <th className="py-3 px-4 text-left font-semibold">Voucher Type & No.</th>
                  <th className="py-3 px-4 text-left font-semibold">Date</th>
                  <th className="py-3 px-4 text-left font-semibold">Material Item</th>
                  <th className="py-3 px-4 text-right font-semibold">Quantity</th>
                  <th className="py-3 px-4 text-left font-semibold">Store / Site Yard</th>
                  <th className="py-3 px-4 text-left font-semibold">Project Destination</th>
                  <th className="py-3 px-4 text-left font-semibold">Narration / Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors">
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border ${getVoucherBadge(
                          tx.voucherType
                        )}`}
                      >
                        {tx.voucherType} • {tx.voucherNo}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400 font-mono">
                      {new Date(tx.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-gray-900 dark:text-white block">
                        {tx.material.name}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {tx.material.code}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      <span
                        className={
                          tx.voucherType === "SIV"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }
                      >
                        {tx.voucherType === "SIV" ? "-" : "+"}
                        {Number(tx.quantity).toLocaleString()} {tx.material.uom}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                      {tx.store ? tx.store.name : "Main Depot"}
                    </td>
                    <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                      {tx.project ? `${tx.project.code} - ${tx.project.name}` : "Warehouse Stock"}
                    </td>
                    <td className="py-3 px-4 text-gray-500 dark:text-gray-400 max-w-xs truncate">
                      {tx.remarks || "-"}
                    </td>
                  </tr>
                ))}

                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400 text-xs">
                      No inventory vouchers logged yet. Use the action buttons above to record a GRN, SIV, ISTV, or SRV.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STORAGE DEPOTS & YARD FACILITIES */}
      {activeTab === "stores" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {stores.map((s) => {
            const storeInventories = materials.flatMap((m) =>
              m.inventory
                .filter((inv) => inv.store.id === s.id)
                .map((inv) => ({
                  material: m,
                  quantity: Number(inv.quantityOnHand),
                  val: Number(inv.quantityOnHand) * Number(m.unitCost || 0),
                }))
            );

            const storeTotalValue = storeInventories.reduce(
              (sum, i) => sum + i.val,
              0
            );

            return (
              <div
                key={s.id}
                className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        <Warehouse className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">
                          {s.name}
                        </h3>
                        <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          <span>{s.location || "Regional Depot"}</span>
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Active Depot
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4 p-3 bg-gray-50 dark:bg-slate-850 rounded-xl text-xs">
                    <div>
                      <span className="text-gray-400 block uppercase text-[10px]">Stocked SKUs</span>
                      <span className="font-mono font-bold text-gray-900 dark:text-white">
                        {storeInventories.length} Items Stocked
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block uppercase text-[10px]">Store Valuation</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {storeTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </span>
                    </div>
                  </div>

                  {/* Top 3 stocked items in this depot */}
                  <div className="mt-4 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      Primary Material Reserves:
                    </span>
                    {storeInventories.slice(0, 3).map((item) => (
                      <div
                        key={item.material.id}
                        className="flex justify-between items-center text-xs py-1 border-b border-gray-100 dark:border-slate-800 last:border-none"
                      >
                        <span className="text-gray-700 dark:text-gray-300 truncate max-w-[200px]">
                          {item.material.name}
                        </span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {item.quantity.toLocaleString()} {item.material.uom}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Statutory Regulatory Framework Standards Footer */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
          <Scale className="w-4 h-4 text-blue-600" />
          <span>Warehouse Store Administration & Inventory Governance Standards</span>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
          TNT Construction & Trading warehouse operations adhere to the <strong>Public Property Disposal and Store Administration Directive No. 43/2010 (PPPA)</strong>, 
          enforcing the mandatory issuance of <strong>Goods Receiving Notes (GRN)</strong> for supplier deliveries, <strong>Store Issue Vouchers (SIV)</strong> for site disbursements, 
          <strong>Inter-Store Transfer Vouchers (ISTV)</strong> for depot haulage, and <strong>Store Return Vouchers (SRV)</strong> for site surplus reconciliation. 
          Stock valuation strictly complies with <strong>IAS 2 (Inventories)</strong> under perpetual weighted-average cost formulas.
        </p>
      </div>
    </div>
  );
}
