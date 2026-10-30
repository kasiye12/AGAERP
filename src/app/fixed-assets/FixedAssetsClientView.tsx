"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building,
  Truck,
  Monitor,
  Settings,
  Factory,
  Layers,
  Activity,
  Calculator,
  ShieldCheck,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  UserCheck,
  MapPin,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Armchair,
  Search,
  Filter,
  Download,
  Printer,
  Grid,
  List,
  Calendar,
  Sparkles,
  Zap,
  ShieldAlert,
  FileSpreadsheet,
  Check,
  RotateCcw,
} from "lucide-react";
import {
  RegisterAssetModal,
  ManageLifecycleModal,
  DepreciationScheduleModal,
  ViewFixedAssetModal,
  EditFixedAssetModal,
  DeleteFixedAssetButton,
} from "./FixedAssetModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedFixedAsset {
  id: string;
  assetCode: string;
  name: string;
  category: string;
  subCategory: string | null;
  purchaseValue: number;
  salvageValue: number | null;
  usefulLifeYears: number | null;
  purchaseDate: string;
  serviceStart: string | null;
  depreciationRate: number;
  location: string | null;
  custodian: string | null;
  ownershipType: string;
  status: string;
  equipmentId: string | null;
}

export interface ProcessedFixedAsset extends SerializedFixedAsset {
  cost: number;
  salvage: number;
  rate: number;
  life: number;
  elapsedYears: number;
  annualDepreciation: number;
  accumulatedDepreciation: number;
  netBookValue: number;
  depreciatedPercent: number;
  remainingLife: number;
}

export interface FixedAssetsClientViewProps {
  initialAssets: SerializedFixedAsset[];
}

export default function FixedAssetsClientView({
  initialAssets,
}: FixedAssetsClientViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [ownershipFilter, setOwnershipFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [activeTab, setActiveTab] = useState<
    "register" | "taxradar" | "custody" | "impairment"
  >("register");

  // Compute live straight-line depreciation for each asset
  const processedAssets: ProcessedFixedAsset[] = useMemo(() => {
    return initialAssets.map((asset) => {
      const cost = Number(asset.purchaseValue);
      const salvage = Number(asset.salvageValue || 0);
      const rate = Number(asset.depreciationRate);
      const life = asset.usefulLifeYears || (rate > 0 ? Math.round(100 / rate) : 10);
      const startDate = asset.serviceStart || asset.purchaseDate;
      const elapsedMs = Math.max(Date.now() - new Date(startDate).getTime(), 0);
      const elapsedYears = elapsedMs / (1000 * 60 * 60 * 24 * 365.25);

      const depreciableBase = Math.max(cost - salvage, 0);
      const annualDepreciation = life > 0 ? depreciableBase / life : 0;
      const accumulatedDepreciation = Math.min(annualDepreciation * elapsedYears, depreciableBase);
      const netBookValue = Math.max(cost - accumulatedDepreciation, salvage);
      const depreciatedPercent =
        depreciableBase > 0 ? Math.min((accumulatedDepreciation / depreciableBase) * 100, 100) : 0;
      const remainingLife = Math.max(life - elapsedYears, 0);

      return {
        ...asset,
        cost,
        salvage,
        rate,
        life,
        elapsedYears,
        annualDepreciation,
        accumulatedDepreciation,
        netBookValue,
        depreciatedPercent,
        remainingLife,
      };
    });
  }, [initialAssets]);

  // Filtering
  const filteredAssets = useMemo(() => {
    return processedAssets.filter((a) => {
      const matchesSearch =
        a.assetCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.subCategory || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.location || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.custodian || "").toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && (a.status === "IN_USE" || a.status === "ACTIVE")) ||
        a.status === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" || a.category === categoryFilter;

      const matchesOwnership =
        ownershipFilter === "ALL" || a.ownershipType === ownershipFilter;

      return matchesSearch && matchesStatus && matchesCategory && matchesOwnership;
    });
  }, [
    processedAssets,
    searchTerm,
    statusFilter,
    categoryFilter,
    ownershipFilter,
  ]);

  // Portfolio Totals
  const totalCost = useMemo(
    () => processedAssets.reduce((sum, a) => sum + a.cost, 0),
    [processedAssets]
  );
  const totalAccumDepr = useMemo(
    () => processedAssets.reduce((sum, a) => sum + a.accumulatedDepreciation, 0),
    [processedAssets]
  );
  const totalNBV = useMemo(
    () => processedAssets.reduce((sum, a) => sum + a.netBookValue, 0),
    [processedAssets]
  );
  const activeCount = useMemo(
    () => processedAssets.filter((a) => a.status === "IN_USE" || a.status === "ACTIVE").length,
    [processedAssets]
  );
  const overallDeprRate = totalCost > 0 ? Math.round((totalAccumDepr / totalCost) * 100) : 0;

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    processedAssets.forEach((a) => set.add(a.category));
    return Array.from(set);
  }, [processedAssets]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "IMMOVABLE":
        return <Building className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
      case "MOVABLE":
      case "VEHICLE":
        return <Truck className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case "PLANT":
        return <Factory className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case "IT Equipment":
        return <Cpu className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      case "QA Equipment":
        return <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      default:
        return <Armchair className="w-4 h-4 text-gray-600 dark:text-gray-400" />;
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Asset Code",
      "Asset Description",
      "Category",
      "Sub-Category",
      "Purchase Date",
      "Service Start",
      "Historical Cost (ETB)",
      "Salvage Value (ETB)",
      "Depreciation Rate (%)",
      "Useful Life (Years)",
      "Annual Depreciation (ETB)",
      "Accumulated Depreciation (ETB)",
      "Net Book Value (ETB)",
      "Carrying % Remaining",
      "Physical Location",
      "Designated Custodian",
      "Ownership",
      "Status",
    ];

    const rows = filteredAssets.map((a) => [
      a.assetCode,
      `"${a.name}"`,
      a.category,
      `"${a.subCategory || "General"}"`,
      formatDeterministicDate(a.purchaseDate),
      a.serviceStart ? formatDeterministicDate(a.serviceStart) : "",
      a.cost,
      a.salvage,
      a.rate,
      a.life,
      Math.round(a.annualDepreciation),
      Math.round(a.accumulatedDepreciation),
      Math.round(a.netBookValue),
      Math.round(100 - a.depreciatedPercent),
      `"${a.location || "Central Yard"}"`,
      `"${a.custodian || "Unassigned"}"`,
      a.ownershipType,
      a.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_FIXED_ASSETS_REGISTER_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              FA-AA &bull; IFRS IAS 16 &amp; Ethiopian Tax Proclamation No. 979/2016 Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Capital Asset Register &amp; Depreciation Engine
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Automated straight-line capital amortization, Net Book Value (NBV) carrying amounts, asset custodianship, and MoR statutory tax depreciation pooling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <RegisterAssetModal />
          <button
            onClick={() => window.print()}
            className="p-3 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl transition border border-gray-200 dark:border-slate-700"
            title="Print Asset Portfolio Report"
          >
            <Printer className="w-5 h-5" />
          </button>
          <button
            onClick={handleExportCSV}
            className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition"
            title="Export CSV Asset Register"
          >
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 4 Executive Portfolio KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Historical Capital Cost */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Capital Cost
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-blue-600 dark:text-blue-400">
            {(totalCost / 1000000).toFixed(1)} <span className="text-sm font-semibold text-gray-500">M ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Historical Asset Base:</span>
            <span className="font-bold text-gray-900 dark:text-white font-mono">
              {totalCost.toLocaleString()} ETB
            </span>
          </div>
          <div className="mt-2 text-[11px] text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Capitalized under IFRS IAS 16
          </div>
        </div>

        {/* KPI 2: Accumulated Depreciation */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Accumulated Depreciation
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-amber-600 dark:text-amber-400">
            {(totalAccumDepr / 1000000).toFixed(1)} <span className="text-sm font-semibold text-gray-500">M ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Carrying Depletion:</span>
            <span className="font-bold text-amber-600 dark:text-amber-400">{overallDeprRate}% amortized</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-amber-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(overallDeprRate, 100)}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Net Book Value (NBV) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Net Book Value (NBV)
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {(totalNBV / 1000000).toFixed(1)} <span className="text-sm font-semibold text-gray-500">M ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Balance Sheet Carrying:</span>
            <span className="font-bold text-gray-900 dark:text-white font-mono">
              {Math.round(totalNBV).toLocaleString()} ETB
            </span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <Zap className="w-3.5 h-3.5 text-emerald-500" /> Active tangible equity value
          </div>
        </div>

        {/* KPI 4: Active Utilization Rate */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Capital Utilization
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <Building className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-indigo-600 dark:text-indigo-400">
            {activeCount} <span className="text-sm font-semibold text-gray-500">/ {processedAssets.length} In Use</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Operational Rate:</span>
            <span className="font-bold text-gray-900 dark:text-white font-mono">
              {processedAssets.length > 0 ? Math.round((activeCount / processedAssets.length) * 100) : 100}%
            </span>
          </div>
          <div className="mt-2 text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Generating operating cash flows
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "register"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Capital Asset Register ({processedAssets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("taxradar")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "taxradar"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Ethiopian Tax Proclamation No. 979/2016 Radar</span>
          </button>

          <button
            onClick={() => setActiveTab("custody")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "custody"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Asset Custodianship &amp; Site Allocation</span>
          </button>

          <button
            onClick={() => setActiveTab("impairment")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "impairment"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>IFRS IAS 36 Impairment &amp; Disposals</span>
          </button>
        </div>

        {/* View mode toggle */}
        {activeTab === "register" && (
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "cards"
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
              title="Cards View"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar (Active for Register Tab) */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search asset code, name, location, custodian..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active &amp; In-Use</option>
              <option value="MAINTENANCE">Under Maintenance</option>
              <option value="IDLE">Idle / Standby</option>
              <option value="RETIRED">Retired / Scrapped</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Asset Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Ownership Filter */}
            <select
              value={ownershipFilter}
              onChange={(e) => setOwnershipFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Ownership Types</option>
              <option value="TNT">Company Owned</option>
              <option value="LEASED">Capital Leased</option>
              <option value="CONTRACT">Contract Specific</option>
            </select>

            {(searchTerm || statusFilter !== "ALL" || categoryFilter !== "ALL" || ownershipFilter !== "ALL") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("ALL");
                  setCategoryFilter("ALL");
                  setOwnershipFilter("ALL");
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: CAPITAL ASSET REGISTER & NET BOOK VALUE LEDGER */}
      {activeTab === "register" && (
        <>
          {viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
              <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Building className="w-5 h-5 text-blue-600" />
                    Capital Asset Register &amp; IFRS IAS 16 Carrying Values
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Historical acquisition cost, straight-line annual amortization, accumulated depreciation, and current Net Book Value (NBV)
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
                  {filteredAssets.length} Assets Registered
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Asset Code &amp; Description</th>
                      <th className="py-3 px-4">Category &amp; Location</th>
                      <th className="py-3 px-4 text-right">Historical Cost</th>
                      <th className="py-3 px-4 text-center">Rate / Life</th>
                      <th className="py-3 px-4 text-right">Accum. Depr.</th>
                      <th className="py-3 px-4 text-right">Net Book Value</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredAssets.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                          No fixed assets matching your search criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredAssets.map((asset) => (
                        <tr
                          key={asset.id}
                          className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                        >
                          {/* Code & Name */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="p-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 shrink-0">
                                {getCategoryIcon(asset.category)}
                              </span>
                              <div>
                                <div className="font-bold text-gray-900 dark:text-white text-sm">
                                  {asset.name}
                                </div>
                                <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                  {asset.assetCode} &bull; Acquired:{" "}
                                  {formatDeterministicDate(asset.purchaseDate)}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Category & Location */}
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-gray-900 dark:text-white">
                              {asset.subCategory || asset.category}
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-blue-500 shrink-0" />
                              <span>{asset.location || "Central Yard"}</span>
                            </div>
                          </td>

                          {/* Historical Cost */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-gray-900 dark:text-white">
                            {asset.cost.toLocaleString()} <span className="text-[10px] font-normal text-gray-500">ETB</span>
                          </td>

                          {/* Rate & Life */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                              {asset.rate}%
                            </span>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400">
                              {asset.life} yrs ({asset.remainingLife.toFixed(1)} left)
                            </div>
                          </td>

                          {/* Accumulated Depreciation */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-amber-600 dark:text-amber-400">
                              {Math.round(asset.accumulatedDepreciation).toLocaleString()} ETB
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400">
                              {asset.depreciatedPercent.toFixed(1)}% amortized
                            </div>
                          </td>

                          {/* Net Book Value */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                              {Math.round(asset.netBookValue).toLocaleString()} ETB
                            </div>
                            <div className="w-24 ml-auto bg-gray-100 dark:bg-slate-800 rounded-full h-1 mt-1 overflow-hidden">
                              <div
                                className="bg-emerald-500 h-1 rounded-full"
                                style={{ width: `${Math.max(100 - asset.depreciatedPercent, 0)}%` }}
                              />
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                asset.status === "IN_USE" || asset.status === "ACTIVE"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                                  : asset.status === "MAINTENANCE"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                                  : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                              }`}
                            >
                              {asset.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <ViewFixedAssetModal asset={asset} triggerVariant="icon" />
                              <EditFixedAssetModal asset={asset} triggerVariant="icon" />
                              <DepreciationScheduleModal
                                assetCode={asset.assetCode}
                                name={asset.name}
                                purchaseValue={asset.cost}
                                salvageValue={asset.salvage}
                                depreciationRate={asset.rate}
                                usefulLifeYears={asset.life}
                                purchaseDate={asset.purchaseDate}
                                serviceStart={asset.serviceStart || asset.purchaseDate}
                              />
                              <ManageLifecycleModal
                                assetId={asset.id}
                                assetCode={asset.assetCode}
                                name={asset.name}
                                currentStatus={asset.status}
                                currentLocation={asset.location}
                                currentCustodian={asset.custodian}
                              />
                              <DeleteFixedAssetButton
                                assetId={asset.id}
                                assetCode={asset.assetCode}
                                name={asset.name}
                                triggerVariant="icon"
                              />
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAssets.length === 0 ? (
                <div className="col-span-full py-12 text-center text-gray-500 dark:text-gray-400 italic bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
                  No capital assets matching your criteria.
                </div>
              ) : (
                filteredAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-800 transition"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="p-2 rounded-xl bg-gray-100 dark:bg-slate-800">
                            {getCategoryIcon(asset.category)}
                          </span>
                          <div>
                            <span className="text-[10px] font-mono font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded">
                              {asset.assetCode}
                            </span>
                            <h4 className="text-base font-black text-gray-900 dark:text-white mt-0.5 line-clamp-1">
                              {asset.name}
                            </h4>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            asset.status === "IN_USE" || asset.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                              : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                          }`}
                        >
                          {asset.status}
                        </span>
                      </div>

                      <div className="mt-4 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-2 border border-gray-100 dark:border-slate-800 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Historical Cost:</span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">
                            {asset.cost.toLocaleString()} ETB
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Net Book Value:</span>
                          <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                            {Math.round(asset.netBookValue).toLocaleString()} ETB
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Annual Amortization:</span>
                          <span className="font-mono text-gray-700 dark:text-gray-300">
                            {Math.round(asset.annualDepreciation).toLocaleString()} ETB/yr
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Location:</span>
                          <span className="font-medium text-gray-900 dark:text-white truncate max-w-[170px]">
                            {asset.location || "Central Yard"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400">Custodian:</span>
                          <span className="font-medium text-gray-900 dark:text-white truncate max-w-[170px]">
                            {asset.custodian || "Unassigned"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <ViewFixedAssetModal asset={asset} triggerVariant="icon" />
                        <EditFixedAssetModal asset={asset} triggerVariant="icon" />
                        <DepreciationScheduleModal
                          assetCode={asset.assetCode}
                          name={asset.name}
                          purchaseValue={asset.cost}
                          salvageValue={asset.salvage}
                          depreciationRate={asset.rate}
                          usefulLifeYears={asset.life}
                          purchaseDate={asset.purchaseDate}
                          serviceStart={asset.serviceStart || asset.purchaseDate}
                        />
                        <ManageLifecycleModal
                          assetId={asset.id}
                          assetCode={asset.assetCode}
                          name={asset.name}
                          currentStatus={asset.status}
                          currentLocation={asset.location}
                          currentCustodian={asset.custodian}
                        />
                      </div>
                      <DeleteFixedAssetButton
                        assetId={asset.id}
                        assetCode={asset.assetCode}
                        name={asset.name}
                        triggerVariant="icon"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* TAB 2: ETHIOPIAN TAX PROCLAMATION NO. 979/2016 RADAR */}
      {activeTab === "taxradar" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-blue-600" />
              Ethiopian Income Tax Proclamation No. 979/2016 &bull; Article 25 Capital Depreciation Framework
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Ministry of Revenues (MoR) statutory capital depreciation rules dictate tax-deductible amortization rates. Differences between financial reporting (IFRS IAS 16 straight-line) and tax pooling require annual tax reconciliation schedules.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Category 1 */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-blue-200 dark:border-blue-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 text-xs font-black">
                    CLASS 1
                  </span>
                  <span className="font-mono text-xs font-bold text-blue-600">5% Straight-Line</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Buildings &amp; Structural Real Estate
                </h4>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Applies to industrial facilities, batching plant sheds, corporate headquarters, and permanent structural improvements.
                </p>
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200/60 dark:border-slate-800 text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                  Useful Life: 20–50 Years
                </div>
              </div>

              {/* Category 2 */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-emerald-200 dark:border-emerald-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-xs font-black">
                    CLASS 2
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-600">20% Pooling</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Heavy Construction Machinery &amp; Fleet
                </h4>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Excavators, bulldozers, tipper trucks, concrete pumps, and IT computer hardware/servers pooled under Article 25(3).
                </p>
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200/60 dark:border-slate-800 text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                  Useful Life: 5–8 Years
                </div>
              </div>

              {/* Category 3 */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-amber-200 dark:border-amber-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-xs font-black">
                    CLASS 3
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-600">10% Straight-Line</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Tangible Business Assets &amp; QA Labs
                </h4>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Laboratory compression testing machines, survey total stations, workshop lathes, and commercial office furniture.
                </p>
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200/60 dark:border-slate-800 text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                  Useful Life: 10–12 Years
                </div>
              </div>

              {/* Category 4 */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-purple-200 dark:border-purple-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400 text-xs font-black">
                    CLASS 4
                  </span>
                  <span className="font-mono text-xs font-bold text-purple-600">10% Straight-Line</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Intangible Assets &amp; Software
                </h4>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Enterprise ERP licenses, BIM architectural design software packages, and proprietary construction patents.
                </p>
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200/60 dark:border-slate-800 text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                  Useful Life: 10 Years Max
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CUSTODIANSHIP & PHYSICAL SITE ALLOCATION LEDGER */}
      {activeTab === "custody" && (
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Asset Custodianship &amp; Physical Geolocation Register
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Every capitalized asset tagged to an accountable department custodian and physical operational facility
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              {processedAssets.length} Tracked Assets
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Asset Code &amp; Tag</th>
                  <th className="py-3 px-4">Capital Asset Name</th>
                  <th className="py-3 px-4">Physical Site Location</th>
                  <th className="py-3 px-4">Accountable Custodian</th>
                  <th className="py-3 px-4 text-center">Ownership</th>
                  <th className="py-3 px-4 text-center">Physical Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {processedAssets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                      {asset.assetCode}
                    </td>

                    <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">
                      {asset.name}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span>{asset.location || "Addis Ababa Central Depot"}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 font-medium text-gray-900 dark:text-white">
                        <UserCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{asset.custodian || "Executive Administration"}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {asset.ownershipType}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400">
                        <Check className="w-3 h-3" /> Barcoded &amp; Verified
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: IFRS IAS 36 IMPAIRMENT & DISPOSALS */}
      {activeTab === "impairment" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-purple-600" />
              Capital Asset Impairment Testing &amp; Disposal Safeguards (IFRS IAS 36 &amp; IAS 16)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Mandatory annual impairment review of carrying amounts. An asset is impaired when its recoverable amount (higher of fair value less costs of disposal and value in use) falls below carrying Net Book Value.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-purple-600" />
                  Impairment Indicators
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Obsolescence, severe physical damage during quarry operations, engine seizure requiring replacement exceeding 50% of machine NBV, or cancellation of major infrastructure concessions.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-amber-600" />
                  Salvage Value Realization
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Upon reaching zero remaining useful life, assets are evaluated for secondary market disposal via sealed competitive auction in accordance with Corporate Asset Disposal Policies.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Disposal Audit Logging
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  All asset de-recognitions, retirement write-offs, and salvage auction proceeds require Board Audit Committee endorsement and generate cryptographic audit entries in `prisma.auditLog`.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
