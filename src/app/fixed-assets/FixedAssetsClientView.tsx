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
  ArrowRightLeft,
  Wrench,
  Archive,
  Clock,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import {
  RegisterAssetModal,
  ManageLifecycleModal,
  DepreciationScheduleModal,
  ViewFixedAssetModal,
  EditFixedAssetModal,
  DeleteFixedAssetButton,
  TransferAssetModal,
  LogMaintenanceModal,
  AssetDisposalModal,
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
  serialNumber?: string | null;
  modelNumber?: string | null;
  department?: string | null;
}

export interface SerializedAssetTransfer {
  id: string;
  transferNo: string;
  fixedAssetId: string;
  assetCode: string;
  assetName: string;
  fromProject: string | null;
  toProject: string | null;
  fromDepartment: string | null;
  toDepartment: string | null;
  fromLocation: string | null;
  toLocation: string | null;
  fromCustodian: string | null;
  toCustodian: string;
  transferDate: string;
  transferReason: string | null;
  authorizedBy: string;
  handoverNotes: string | null;
  status: string;
}

export interface SerializedAssetMaintenance {
  id: string;
  maintenanceNo: string;
  fixedAssetId: string;
  assetCode: string;
  assetName: string;
  serviceType: string;
  serviceDate: string;
  cost: number;
  provider: string;
  meterReading: string | null;
  nextServiceDue: string | null;
  performedBy: string | null;
  workOrderRef: string | null;
  description: string;
  partsReplaced: string | null;
  status: string;
}

export interface SerializedAssetDisposal {
  id: string;
  disposalNo: string;
  fixedAssetId: string | null;
  itemName: string;
  acquisitionCost: number;
  bookValue: number;
  disposalMethod: string;
  conditionReason: string;
  realizedSalePrice: number | null;
  netDisposalProfitLoss: number | null;
  disposalDate: string;
  buyerName: string | null;
  buyerTin: string | null;
  committeeRecommendation: string;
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
  initialTransfers?: SerializedAssetTransfer[];
  initialMaintenances?: SerializedAssetMaintenance[];
  initialDisposals?: SerializedAssetDisposal[];
  projects?: { id: string; name: string; code: string }[];
}

export default function FixedAssetsClientView({
  initialAssets,
  initialTransfers = [],
  initialMaintenances = [],
  initialDisposals = [],
  projects = [],
}: FixedAssetsClientViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [ownershipFilter, setOwnershipFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [activeTab, setActiveTab] = useState<
    "register" | "transfers" | "maintenance" | "taxradar" | "custody" | "disposal"
  >("register");

  // Compute live straight-line depreciation for each asset
  const processedAssets: ProcessedFixedAsset[] = useMemo(() => {
    return initialAssets.map((asset) => {
      const cost = Number(asset.purchaseValue);
      const salvage = Number(asset.salvageValue || 0);
      const rate = Number(asset.depreciationRate);
      const life = asset.usefulLifeYears || 10;

      const pDate = new Date(asset.purchaseDate);
      const now = new Date();
      const elapsedYears = Math.max(
        0,
        (now.getTime() - pDate.getTime()) / (365.25 * 24 * 3600 * 1000)
      );

      const annualDepreciation = (cost - salvage) * (rate / 100);
      const accumulatedDepreciation = Math.min(
        cost - salvage,
        annualDepreciation * elapsedYears
      );
      const netBookValue = Math.max(salvage, cost - accumulatedDepreciation);

      const depreciableAmount = cost - salvage;
      const depreciatedPercent =
        depreciableAmount > 0
          ? Math.min(100, (accumulatedDepreciation / depreciableAmount) * 100)
          : 0;

      const remainingLife = Math.max(0, life - elapsedYears);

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

  // Filtered Assets
  const filteredAssets = useMemo(() => {
    return processedAssets.filter((asset) => {
      const matchesSearch =
        asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.assetCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (asset.location && asset.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (asset.custodian && asset.custodian.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === "ALL" || asset.status === statusFilter;
      const matchesCategory = categoryFilter === "ALL" || asset.category === categoryFilter;
      const matchesOwnership = ownershipFilter === "ALL" || asset.ownershipType === ownershipFilter;

      return matchesSearch && matchesStatus && matchesCategory && matchesOwnership;
    });
  }, [processedAssets, searchTerm, statusFilter, categoryFilter, ownershipFilter]);

  // Portfolio aggregates
  const totalCost = useMemo(() => processedAssets.reduce((sum, a) => sum + a.cost, 0), [processedAssets]);
  const totalAccumDepr = useMemo(() => processedAssets.reduce((sum, a) => sum + a.accumulatedDepreciation, 0), [processedAssets]);
  const totalNBV = useMemo(() => processedAssets.reduce((sum, a) => sum + a.netBookValue, 0), [processedAssets]);
  const activeCount = useMemo(() => processedAssets.filter((a) => a.status === "IN_USE").length, [processedAssets]);
  const overallDeprRate = totalCost > 0 ? Math.round((totalAccumDepr / totalCost) * 100) : 0;
  const totalMaintenanceCost = useMemo(() => initialMaintenances.reduce((sum, m) => sum + m.cost, 0), [initialMaintenances]);

  // Category Icon Map
  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case "IMMOVABLE":
        return <Building className="w-4 h-4 text-blue-500" />;
      case "MOVABLE":
        return <Truck className="w-4 h-4 text-emerald-500" />;
      case "PLANT":
        return <Factory className="w-4 h-4 text-indigo-500" />;
      case "VEHICLE":
        return <Truck className="w-4 h-4 text-amber-500" />;
      case "IT Equipment":
        return <Cpu className="w-4 h-4 text-purple-500" />;
      case "QA Equipment":
        return <FlaskConical className="w-4 h-4 text-cyan-500" />;
      case "Office Furniture":
        return <Armchair className="w-4 h-4 text-rose-500" />;
      default:
        return <Layers className="w-4 h-4 text-gray-500" />;
    }
  };

  // Status Badge Helper
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "IN_USE":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            IN_USE
          </span>
        );
      case "MAINTENANCE":
      case "UNDER_MAINTENANCE":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            MAINTENANCE
          </span>
        );
      case "IDLE":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
            IDLE / STANDBY
          </span>
        );
      case "RETIRED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
            RETIRED
          </span>
        );
      case "SOLD":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
            SOLD / DISPOSED
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Title and Global Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
              Module 13 &bull; Fixed Assets (FA)
            </span>
            <span className="text-gray-300 dark:text-slate-700">&bull;</span>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              FDRE Income Tax Proclamation No. 979/2016 &bull; IFRS IAS 16
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Building className="w-7 h-7 text-blue-600" />
            Fixed Asset Management &amp; Capital Valuation
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-2xl">
            Capital asset registration, inter-project transfers, routine maintenance history, statutory tax depreciation radar, and asset disposal controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/fixed-assets/reports/of-032"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/20 rounded-xl font-bold text-xs transition shadow-xs"
            title="Form OF/AGA/FIN/032 • Fixed Asset Capital Register & Depreciation Schedule Dossier"
          >
            <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>OF-032 Dossier</span>
          </Link>
          <Link
            href="/fixed-assets/reports/asset-card"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl font-semibold text-xs transition"
          >
            <Printer className="w-4 h-4" />
            Print Asset Cards (FAC-01)
          </Link>
          <TransferAssetModal allAssets={initialAssets} />
          <LogMaintenanceModal allAssets={initialAssets} />
          <AssetDisposalModal allAssets={initialAssets} />
          <RegisterAssetModal />
        </div>
      </div>

      {/* 4 Executive Portfolio KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Historical Capital Cost */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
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
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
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
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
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

        {/* KPI 4: Servicing & Maintenance Expense */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Maintenance Incurred
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-indigo-600 dark:text-indigo-400">
            {(totalMaintenanceCost / 1000).toFixed(0)} <span className="text-sm font-semibold text-gray-500">k ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Logged Service Jobs:</span>
            <span className="font-bold text-gray-900 dark:text-white font-mono">
              {initialMaintenances.length} records
            </span>
          </div>
          <div className="mt-2 text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Fleet &amp; plant workshop logs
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
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Asset Register ({processedAssets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("transfers")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "transfers"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Transfers &amp; Reallocations ({initialTransfers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("maintenance")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "maintenance"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Maintenance History ({initialMaintenances.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("taxradar")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "taxradar"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Ethiopian Tax Proclamation No. 979/2016</span>
          </button>

          <button
            onClick={() => setActiveTab("custody")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "custody"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Custody &amp; Site Allocation</span>
          </button>

          <button
            onClick={() => setActiveTab("disposal")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "disposal"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>Disposals &amp; Condemnation ({initialDisposals.length})</span>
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

      {/* TAB 1: CAPITAL ASSET REGISTER */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search asset code, name, custodian, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
            >
              <option value="ALL">All Categories</option>
              <option value="MOVABLE">Heavy Machinery &amp; Plant</option>
              <option value="IMMOVABLE">Buildings &amp; Immovable</option>
              <option value="PLANT">Industrial Plant</option>
              <option value="VEHICLE">Fleet Vehicles</option>
              <option value="IT Equipment">IT Equipment</option>
              <option value="QA Equipment">QA &amp; Lab Equipment</option>
              <option value="Office Furniture">Office Furniture</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="IN_USE">IN_USE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="IDLE">IDLE</option>
              <option value="RETIRED">RETIRED</option>
              <option value="SOLD">SOLD</option>
            </select>

            <select
              value={ownershipFilter}
              onChange={(e) => setOwnershipFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
            >
              <option value="ALL">All Ownership</option>
              <option value="TNT">Company Owned</option>
              <option value="LEASED">Leased</option>
              <option value="CONTRACT">Contract Specific</option>
            </select>

            {(searchTerm || categoryFilter !== "ALL" || statusFilter !== "ALL" || ownershipFilter !== "ALL") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setCategoryFilter("ALL");
                  setStatusFilter("ALL");
                  setOwnershipFilter("ALL");
                }}
                className="px-3 py-2 rounded-xl text-xs bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 font-medium hover:bg-rose-100 transition"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Table View */}
          {viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Asset Code &amp; Class</th>
                      <th className="py-3 px-4">Asset Name &amp; Description</th>
                      <th className="py-3 px-4 text-right">Historical Cost</th>
                      <th className="py-3 px-4 text-center">MoR Depr Rate</th>
                      <th className="py-3 px-4 text-right">Accumulated Depr</th>
                      <th className="py-3 px-4 text-right">Net Book Value (NBV)</th>
                      <th className="py-3 px-4">Location / Custodian</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredAssets.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-gray-400">
                          No fixed assets match the current filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredAssets.map((asset) => (
                        <tr
                          key={asset.id}
                          className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition group"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              {getCategoryIcon(asset.category)}
                              <div>
                                <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block">
                                  {asset.assetCode}
                                </span>
                                <span className="text-[10px] text-gray-400">
                                  {asset.subCategory || asset.category}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white max-w-[220px] truncate">
                            {asset.name}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {asset.cost.toLocaleString()} <span className="text-[10px] text-gray-400">ETB</span>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900">
                              {asset.rate}% p.a.
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono text-amber-600 dark:text-amber-400">
                            {Math.round(asset.accumulatedDepreciation).toLocaleString()} ETB
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                            {Math.round(asset.netBookValue).toLocaleString()} ETB
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="text-[11px] text-gray-700 dark:text-gray-300 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-orange-500 shrink-0" />
                              <span className="truncate max-w-[120px]">{asset.location || "Addis Ababa"}</span>
                            </div>
                            <div className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                              <UserCheck className="w-3 h-3 text-blue-500 shrink-0" />
                              <span className="truncate max-w-[120px]">{asset.custodian || "Admin"}</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            {getStatusBadge(asset.status)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <ViewFixedAssetModal asset={asset} triggerVariant="icon" />
                              <Link
                                href={`/fixed-assets/reports/asset-card?id=${asset.id}`}
                                target="_blank"
                                title="Print Asset Card (FAC-01)"
                                className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-gray-400 hover:text-blue-600 rounded-lg transition"
                              >
                                <Printer className="w-4 h-4" />
                              </Link>
                              <EditFixedAssetModal asset={asset} />
                              <TransferAssetModal asset={asset} triggerVariant="icon" />
                              <LogMaintenanceModal asset={asset} triggerVariant="icon" />
                              <AssetDisposalModal asset={asset} triggerVariant="icon" />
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
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-200 dark:border-slate-800 shadow-xs space-y-4 hover:border-blue-300 dark:hover:border-blue-700 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                        {getCategoryIcon(asset.category)}
                      </div>
                      <div>
                        <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 block">
                          {asset.assetCode}
                        </span>
                        <h4 className="font-bold text-sm text-gray-900 dark:text-white line-clamp-1">
                          {asset.name}
                        </h4>
                      </div>
                    </div>
                    {getStatusBadge(asset.status)}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Historical Cost</span>
                      <span className="font-mono font-bold text-gray-900 dark:text-white">
                        {asset.cost.toLocaleString()} ETB
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Net Book Value</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {Math.round(asset.netBookValue).toLocaleString()} ETB
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Location</span>
                      <span className="text-gray-700 dark:text-gray-300 truncate block">
                        {asset.location || "Central Depot"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Custodian</span>
                      <span className="text-gray-700 dark:text-gray-300 truncate block">
                        {asset.custodian || "Site Admin"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-1">
                      <TransferAssetModal asset={asset} triggerVariant="icon" />
                      <LogMaintenanceModal asset={asset} triggerVariant="icon" />
                      <AssetDisposalModal asset={asset} triggerVariant="icon" />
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
                    </div>
                    <div className="flex items-center gap-1">
                      <ViewFixedAssetModal asset={asset} triggerVariant="icon" />
                      <Link
                        href={`/fixed-assets/reports/asset-card?id=${asset.id}`}
                        target="_blank"
                        title="Print Asset Card (FAC-01)"
                        className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-gray-400 hover:text-blue-600 rounded-lg transition"
                      >
                        <Printer className="w-4 h-4" />
                      </Link>
                      <EditFixedAssetModal asset={asset} />
                      <DeleteFixedAssetButton
                        assetId={asset.id}
                        assetCode={asset.assetCode}
                        name={asset.name}
                        triggerVariant="icon"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ASSET TRANSFERS & REALLOCATIONS */}
      {activeTab === "transfers" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex justify-between items-center">
            <div>
              <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-indigo-600" />
                Inter-Departmental &amp; Project Site Re-allocations (Model FAT-01)
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Formal transfer log between construction projects, central yards, and site custodians.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/fixed-assets/reports/transfer-form"
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl font-semibold text-xs transition"
              >
                <Printer className="w-4 h-4" />
                Print Transfer Forms (FAT-01)
              </Link>
              <TransferAssetModal allAssets={initialAssets} />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Transfer Ref</th>
                    <th className="py-3 px-4">Capital Asset</th>
                    <th className="py-3 px-4">Origin &rarr; Destination Site</th>
                    <th className="py-3 px-4">Handover &rarr; Receiving Custodian</th>
                    <th className="py-3 px-4">Transfer Date</th>
                    <th className="py-3 px-4">Authorized By</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialTransfers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">
                        No asset transfers logged yet. Use &ldquo;Transfer Asset&rdquo; to initiate a relocation.
                      </td>
                    </tr>
                  ) : (
                    initialTransfers.map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {t.transferNo}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-gray-900 dark:text-white block">{t.assetName}</span>
                          <span className="font-mono text-[10px] text-gray-400">{t.assetCode}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                            <span className="text-gray-400">{t.fromProject || "Origin Yard"}</span>
                            <ArrowRightLeft className="w-3 h-3 text-indigo-500 shrink-0" />
                            <span className="font-bold text-gray-900 dark:text-white">{t.toProject || t.toLocation || "N/A"}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                            <span className="text-gray-400">{t.fromCustodian || "Prior"}</span>
                            <span>&rarr;</span>
                            <span className="font-bold text-gray-900 dark:text-white">{t.toCustodian}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-gray-600 dark:text-gray-300">
                          {formatDeterministicDate(t.transferDate)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-800 dark:text-gray-200">
                          {t.authorizedBy}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            {t.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/fixed-assets/reports/transfer-form?id=${t.id}`}
                            target="_blank"
                            title="Print Handover Form (FAT-01)"
                            className="inline-flex p-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-gray-400 hover:text-indigo-600 rounded-lg transition"
                          >
                            <Printer className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MAINTENANCE & SERVICE HISTORY */}
      {activeTab === "maintenance" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex justify-between items-center">
            <div>
              <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-amber-600" />
                Capital Asset Maintenance &amp; Servicing Log
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Routine periodic servicing, major overhauls, component replacements, calibration certifications, and workshop expenses.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/fixed-assets/reports/maintenance-log"
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl font-semibold text-xs transition"
              >
                <Printer className="w-4 h-4" />
                Print Work Orders (MD-01)
              </Link>
              <LogMaintenanceModal allAssets={initialAssets} />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Job No</th>
                    <th className="py-3 px-4">Capital Asset</th>
                    <th className="py-3 px-4">Service Type</th>
                    <th className="py-3 px-4">Service Date</th>
                    <th className="py-3 px-4">Provider / Workshop</th>
                    <th className="py-3 px-4">Meter Reading</th>
                    <th className="py-3 px-4 text-right">Cost (ETB)</th>
                    <th className="py-3 px-4">Next Due Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialMaintenances.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-gray-400">
                        No maintenance jobs recorded. Use &ldquo;Log Maintenance&rdquo; to add service history.
                      </td>
                    </tr>
                  ) : (
                    initialMaintenances.map((m) => (
                      <tr key={m.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-600 dark:text-amber-400">
                          {m.maintenanceNo}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-gray-900 dark:text-white block">{m.assetName}</span>
                          <span className="font-mono text-[10px] text-gray-400">{m.assetCode}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-gray-200">
                            {m.serviceType.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-gray-600 dark:text-gray-300">
                          {formatDeterministicDate(m.serviceDate)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-800 dark:text-gray-200">
                          {m.provider}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-gray-500">
                          {m.meterReading || "N/A"}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {m.cost.toLocaleString()} ETB
                        </td>
                        <td className="py-3.5 px-4 font-mono text-gray-500">
                          {m.nextServiceDue ? formatDeterministicDate(m.nextServiceDue) : "—"}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                            {m.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/fixed-assets/reports/maintenance-log?id=${m.id}`}
                            target="_blank"
                            title="Print Work Order (MD-01)"
                            className="inline-flex p-1.5 hover:bg-amber-50 dark:hover:bg-amber-950/50 text-gray-400 hover:text-amber-600 rounded-lg transition"
                          >
                            <Printer className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ETHIOPIAN TAX PROCLAMATION NO. 979/2016 RADAR */}
      {activeTab === "taxradar" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-xs">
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
                  Applies to industrial facilities, batching plant sheds, corporate headquarters, and permanent structural improvements under Proc. 979/2016 Art. 25(2).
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
                  Excavators, bulldozers, tipper trucks, concrete batching plants, and IT computer hardware/servers pooled under Article 25(3).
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

      {/* TAB 5: CUSTODIANSHIP & PHYSICAL SITE ALLOCATION LEDGER */}
      {activeTab === "custody" && (
        <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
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

      {/* TAB 6: STATUTORY DISPOSALS & CONDEMNATION (MD-01) */}
      {activeTab === "disposal" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex justify-between items-center">
            <div>
              <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                <Archive className="w-5 h-5 text-rose-600" />
                Capital Asset Condemnation &amp; Disposals (Model MD-01)
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Permanent write-offs, public auction tenders, scrap salvage realization, and FDRE Proclamation No. 979/2016 statutory gain/loss calculations.
              </p>
            </div>
            <AssetDisposalModal allAssets={initialAssets} />
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Disposal No</th>
                    <th className="py-3 px-4">Item Name / Asset</th>
                    <th className="py-3 px-4">Method &amp; Reason</th>
                    <th className="py-3 px-4 text-right">Carrying Book Value</th>
                    <th className="py-3 px-4 text-right">Realized Sale Price</th>
                    <th className="py-3 px-4 text-right">Statutory Gain / Loss</th>
                    <th className="py-3 px-4">Buyer / Winning Bidder</th>
                    <th className="py-3 px-4">Disposal Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialDisposals.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">
                        No statutory disposal records archived. Use &ldquo;Statutory Disposal&rdquo; to condemn retired assets.
                      </td>
                    </tr>
                  ) : (
                    initialDisposals.map((d) => (
                      <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-rose-600 dark:text-rose-400">
                          {d.disposalNo}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">
                          {d.itemName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-gray-800 dark:text-gray-200 block">
                            {d.disposalMethod.replace("_", " ")}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {d.conditionReason.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-gray-600 dark:text-gray-300">
                          {d.bookValue.toLocaleString()} ETB
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {d.realizedSalePrice ? `${d.realizedSalePrice.toLocaleString()} ETB` : "—"}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold">
                          {d.netDisposalProfitLoss !== null ? (
                            <span className={d.netDisposalProfitLoss >= 0 ? "text-emerald-600" : "text-rose-600"}>
                              {d.netDisposalProfitLoss >= 0 ? "+" : ""}{d.netDisposalProfitLoss.toLocaleString()} ETB
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-gray-700 dark:text-gray-300">
                          {d.buyerName || "Scrap Discard"}
                          {d.buyerTin && <span className="block text-[10px] text-gray-400 font-mono">TIN: {d.buyerTin}</span>}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-gray-500">
                          {formatDeterministicDate(d.disposalDate)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
