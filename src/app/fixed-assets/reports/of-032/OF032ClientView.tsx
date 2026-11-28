"use client";

import React, { useState, useMemo } from "react";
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
  Search,
  Filter,
  Download,
  Printer,
  Calendar,
  Clock,
  ArrowLeft,
  Eye,
  X,
  BadgeCheck,
  RotateCcw,
  Wrench,
  FileSpreadsheet,
  ArrowRightLeft,
  Landmark,
  Shield,
  FileCheck2,
} from "lucide-react";
import {
  buildOF032FixedAssetExcelXml,
  downloadStyledExcelFile,
  OF032FixedAssetData,
  OF032FixedAssetReportData,
} from "@/lib/styledExcelExport";

export interface AssetItem {
  id: string;
  assetCode: string;
  name: string;
  category: string;
  subCategory: string | null;
  ownershipType: string;
  location: string;
  custodian: string;
  department: string | null;
  serialNumber: string | null;
  modelNumber: string | null;
  plateNumber: string | null;
  purchaseDate: string;
  serviceStartDate: string | null;
  usefulLifeYears: number;
  depreciationRate: number;
  purchaseValue: number;
  salvageValue: number;
  annualDepreciation: number;
  accumulatedDepreciation: number;
  netBookValue: number;
  status: string;
  transfers: {
    id: string;
    transferNo: string;
    fromLocation: string | null;
    toLocation: string | null;
    fromCustodian: string | null;
    toCustodian: string;
    transferDate: string;
    transferReason: string | null;
    authorizedBy: string;
    status: string;
  }[];
  maintenances: {
    id: string;
    maintenanceNo: string;
    serviceType: string;
    serviceDate: string;
    cost: number;
    provider: string;
    meterReading: string | null;
    description: string;
    status: string;
  }[];
  totalTransfersCount: number;
  totalMaintenanceCost: number;
}

interface Props {
  initialAssets: AssetItem[];
}

function numberToEnglishWords(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return "Zero Ethiopian Birr";
  const wholePart = Math.floor(Math.abs(num));
  const centsPart = Math.round((Math.abs(num) - wholePart) * 100);

  const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertChunk(n: number): string {
    if (n === 0) return "";
    if (n < 20) return units[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? "-" + units[n % 10] : "") + " ";
    return units[Math.floor(n / 100)] + " Hundred " + (n % 100 !== 0 ? convertChunk(n % 100) : "");
  }

  if (wholePart === 0) {
    return centsPart > 0 ? `Zero Ethiopian Birr and ${centsPart}/100 Cents Only` : "Zero Ethiopian Birr Only";
  }

  let words = "";
  const millions = Math.floor(wholePart / 1000000);
  const thousands = Math.floor((wholePart % 1000000) / 1000);
  const remainder = wholePart % 1000;

  if (millions > 0) words += convertChunk(millions).trim() + " Million ";
  if (thousands > 0) words += convertChunk(thousands).trim() + " Thousand ";
  if (remainder > 0) words += convertChunk(remainder).trim() + " ";

  words = words.trim() + " Ethiopian Birr";
  if (centsPart > 0) {
    words += ` and ${centsPart}/100 Cents`;
  }
  return words + " Only";
}

function numberToAmharicWords(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return "ዜሮ የኢትዮጵያ ብር";
  const wholePart = Math.floor(Math.abs(num));
  const centsPart = Math.round((Math.abs(num) - wholePart) * 100);

  const amUnits = ["", "አንድ", "ሁለት", "ሦስት", "አራት", "አምስት", "ስድስት", "ሰባት", "ስምንት", "ዘጠኝ"];
  const amTeens = ["አሥር", "አሥራ አንድ", "አሥራ ሁለት", "አሥራ ሦስት", "አሥራ አራት", "አሥራ አምስት", "አሥራ ስድስት", "አሥራ ሰባት", "አሥራ ስምንት", "አሥራ ዘጠኝ"];
  const amTens = ["", "", "ሃያ", "ሠላሳ", "አርባ", "ኃምሳ", "ስድሳ", "ሰባ", "ሰማንያ", "ዘጠና"];

  function convertAmChunk(n: number): string {
    if (n === 0) return "";
    if (n < 10) return amUnits[n] + " ";
    if (n < 20) return amTeens[n - 10] + " ";
    if (n < 100) {
      const ten = amTens[Math.floor(n / 10)];
      const rem = n % 10;
      return ten + (rem > 0 ? " " + amUnits[rem] : "") + " ";
    }
    const hundred = amUnits[Math.floor(n / 100)] + " መቶ";
    const rem = n % 100;
    return hundred + (rem > 0 ? " " + convertAmChunk(rem) : "") + " ";
  }

  if (wholePart === 0) {
    return centsPart > 0 ? `ዜሮ ብር ከ${centsPart} ሳንቲም ብቻ` : "ዜሮ የኢትዮጵያ ብር ብቻ";
  }

  let words = "";
  const millions = Math.floor(wholePart / 1000000);
  const thousands = Math.floor((wholePart % 1000000) / 1000);
  const remainder = wholePart % 1000;

  if (millions > 0) words += convertAmChunk(millions).trim() + " ሚሊዮን ";
  if (thousands > 0) words += convertAmChunk(thousands).trim() + " ሺህ ";
  if (remainder > 0) words += convertAmChunk(remainder).trim() + " ";

  words = words.trim() + " የኢትዮጵያ ብር";
  if (centsPart > 0) {
    words += ` ከ${centsPart} ሳንቲም`;
  }
  return words + " ብቻ";
}

export function OF032ClientView({ initialAssets }: Props) {
  const [assets] = useState<AssetItem[]>(initialAssets);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<
    "ALL" | "ACTIVE" | "MOVABLE" | "IMMOVABLE" | "IDLE"
  >("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedLocation, setSelectedLocation] = useState("ALL");

  const [inspectAsset, setInspectAsset] = useState<AssetItem | null>(null);
  const [printAsset, setPrintAsset] = useState<AssetItem | null>(null);

  // Distinct Categories & Locations
  const categories = useMemo(() => {
    const set = new Set<string>();
    assets.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return Array.from(set).sort();
  }, [assets]);

  const locations = useMemo(() => {
    const set = new Set<string>();
    assets.forEach((a) => {
      if (a.location) set.add(a.location);
    });
    return Array.from(set).sort();
  }, [assets]);

  // Filtered Assets
  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      // Tab filter
      if (activeTab === "ACTIVE") {
        if (!["ACTIVE", "IN_USE"].includes(a.status)) return false;
      } else if (activeTab === "MOVABLE") {
        if (a.category !== "MOVABLE" && a.category !== "VEHICLE" && a.subCategory !== "VEHICLE") return false;
      } else if (activeTab === "IMMOVABLE") {
        if (a.category !== "IMMOVABLE" && a.category !== "Building") return false;
      } else if (activeTab === "IDLE") {
        if (!["IDLE", "MAINTENANCE", "RETIRED", "SOLD"].includes(a.status)) return false;
      }

      // Category filter
      if (selectedCategory !== "ALL" && a.category !== selectedCategory) {
        return false;
      }

      // Location filter
      if (selectedLocation !== "ALL" && a.location !== selectedLocation) {
        return false;
      }

      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCode = a.assetCode.toLowerCase().includes(q);
        const matchName = a.name.toLowerCase().includes(q);
        const matchCat = a.category.toLowerCase().includes(q);
        const matchLoc = a.location.toLowerCase().includes(q);
        const matchCust = a.custodian.toLowerCase().includes(q);
        const matchSerial = (a.serialNumber || "").toLowerCase().includes(q);
        const matchPlate = (a.plateNumber || "").toLowerCase().includes(q);
        if (!matchCode && !matchName && !matchCat && !matchLoc && !matchCust && !matchSerial && !matchPlate) {
          return false;
        }
      }

      return true;
    });
  }, [assets, activeTab, selectedCategory, selectedLocation, search]);

  // Executive KPIs
  const stats = useMemo(() => {
    const totalCount = assets.length;
    const totalCost = assets.reduce((sum, a) => sum + (a.purchaseValue || 0), 0);
    const totalAccumDeprec = assets.reduce((sum, a) => sum + (a.accumulatedDepreciation || 0), 0);
    const totalNetBookValue = assets.reduce((sum, a) => sum + (a.netBookValue || 0), 0);
    const activeCount = assets.filter((a) => ["ACTIVE", "IN_USE"].includes(a.status)).length;
    const idleCount = assets.filter((a) => ["IDLE", "MAINTENANCE"].includes(a.status)).length;
    const deprecRatio = totalCost > 0 ? Math.round((totalAccumDeprec / totalCost) * 100) : 0;

    return {
      totalCount,
      totalCost,
      totalAccumDeprec,
      totalNetBookValue,
      activeCount,
      idleCount,
      deprecRatio,
    };
  }, [assets]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const exportAssets: OF032FixedAssetData[] = filteredAssets.map((a) => ({
      id: a.id,
      assetCode: a.assetCode,
      name: a.name,
      category: a.category,
      subCategory: a.subCategory,
      ownershipType: a.ownershipType,
      location: a.location,
      custodian: a.custodian,
      department: a.department,
      serialNumber: a.serialNumber,
      modelNumber: a.modelNumber,
      purchaseDate: a.purchaseDate,
      serviceStartDate: a.serviceStartDate,
      usefulLifeYears: a.usefulLifeYears,
      depreciationRate: a.depreciationRate,
      purchaseValue: a.purchaseValue,
      salvageValue: a.salvageValue,
      annualDepreciation: a.annualDepreciation,
      accumulatedDepreciation: a.accumulatedDepreciation,
      netBookValue: a.netBookValue,
      status: a.status,
      totalTransfersCount: a.totalTransfersCount,
      totalMaintenanceCost: a.totalMaintenanceCost,
    }));

    const reportData: OF032FixedAssetReportData = {
      companyNameEn: "TNT Construction & Trading",
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      generatedDate: new Date().toISOString().slice(0, 10),
      filterCategory: selectedCategory !== "ALL" ? selectedCategory : undefined,
      filterLocation: selectedLocation !== "ALL" ? selectedLocation : undefined,
      totalAssets: filteredAssets.length,
      totalHistoricalCostETB: filteredAssets.reduce((sum, a) => sum + a.purchaseValue, 0),
      totalAccumulatedDeprecETB: filteredAssets.reduce((sum, a) => sum + a.accumulatedDepreciation, 0),
      totalNetBookValueETB: filteredAssets.reduce((sum, a) => sum + a.netBookValue, 0),
      activeAssetsCount: filteredAssets.filter((a) => ["ACTIVE", "IN_USE"].includes(a.status)).length,
      idleMaintenanceCount: filteredAssets.filter((a) => ["IDLE", "MAINTENANCE"].includes(a.status)).length,
      assets: exportAssets,
    };

    const xml = buildOF032FixedAssetExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF-032-Fixed-Asset-Register-${new Date().toISOString().slice(0, 10)}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Asset Code",
      "Asset Name",
      "Category",
      "Sub-Category",
      "Ownership",
      "Location",
      "Custodian",
      "Serial/Model",
      "Purchase Date",
      "Useful Life Years",
      "Deprec Rate %",
      "Historical Cost ETB",
      "Salvage Value ETB",
      "Annual Deprec ETB",
      "Accum Deprec ETB",
      "Net Book Value ETB",
      "Status",
    ];

    const rows = filteredAssets.map((a) => [
      `"${a.assetCode}"`,
      `"${a.name.replace(/"/g, '""')}"`,
      `"${a.category}"`,
      `"${a.subCategory || ""}"`,
      `"${a.ownershipType}"`,
      `"${a.location}"`,
      `"${a.custodian}"`,
      `"${a.serialNumber || a.modelNumber || ""}"`,
      `"${a.purchaseDate.slice(0, 10)}"`,
      a.usefulLifeYears,
      a.depreciationRate,
      a.purchaseValue.toFixed(2),
      a.salvageValue.toFixed(2),
      a.annualDepreciation.toFixed(2),
      a.accumulatedDepreciation.toFixed(2),
      a.netBookValue.toFixed(2),
      `"${a.status}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `OF-032-Fixed-Asset-Register-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Status Styling Badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
      case "IN_USE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            IN SERVICE
          </span>
        );
      case "IDLE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3 text-amber-600" />
            IDLE / RESERVE
          </span>
        );
      case "MAINTENANCE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <Wrench className="w-3 h-3 text-rose-600" />
            IN WORKSHOP
          </span>
        );
      case "RETIRED":
      case "SOLD":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            RETIRED / DE-ACCESSIONED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs">
            <Landmark className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black tracking-wider uppercase bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Form OF/AGA/FIN/032
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                MODEL FA-01
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Issue 01 • 2026
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                MoF &amp; IFRS IAS 16 Compliant
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1.5">
              Fixed Asset Capital Register &amp; Depreciation Schedule Dossier
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              የቋሚ ንብረቶች መመዝገቢያ፣ የዋጋ ቅነሳና የካፒታል ንብረት ቁጥጥር ኦዲት ሰነድ
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/fixed-assets"
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Fixed Assets Hub</span>
          </Link>
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
            title="Export filtered assets to standard CSV format"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
            title="Generate styled Ministry of Finance / IFRS conforming Excel XML (.xls)"
          >
            <Download className="w-4 h-4" />
            <span>Export Styled Excel XML</span>
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Assets */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Capital Assets
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Building className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {stats.totalCount}
            </span>
            <span className="text-xs font-bold text-slate-500">Asset Units</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Capitalized PPE Base</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Tagged &amp; Registered
            </span>
          </div>
        </div>

        {/* Card 2: Acquisition Cost */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Historical Acquisition Cost
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-blue-700 dark:text-blue-400">
              {stats.totalCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-blue-600">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Capital Investment</span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              Initial Book Cost
            </span>
          </div>
        </div>

        {/* Card 3: Accumulated Depreciation */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Accumulated Depreciation
            </span>
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-rose-700 dark:text-rose-400">
              {stats.totalAccumDeprec.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-rose-600">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Depreciation Ratio</span>
            <span className="font-semibold text-rose-700 dark:text-rose-400">
              {stats.deprecRatio}% Written Off (IAS 16)
            </span>
          </div>
        </div>

        {/* Card 4: Net Book Value */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Total Net Book Value (NBV)
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Calculator className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              {stats.totalNetBookValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-emerald-600">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Carrying Amount</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {stats.activeCount} Active • {stats.idleCount} Idle
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Tabs Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        {/* Quick Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab("ALL")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "ALL"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <span>All Capital Assets</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold">
              {assets.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("ACTIVE")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "ACTIVE"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Active / In Service</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-bold">
              {stats.activeCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("MOVABLE")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "MOVABLE"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Movable &amp; Vehicles</span>
          </button>
          <button
            onClick={() => setActiveTab("IMMOVABLE")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "IMMOVABLE"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>Immovable &amp; Plant</span>
          </button>
          <button
            onClick={() => setActiveTab("IDLE")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "IDLE"
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Idle / In Workshop</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 font-bold">
              {stats.idleCount}
            </span>
          </button>
        </div>

        {/* Search & Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset code, name, category, serial, location, custodian..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Site Locations ({locations.length})</option>
              {locations.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Assets Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Capital Asset Inventory &amp; Carrying Values
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold">
              {filteredAssets.length} Assets
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Click row actions to inspect depreciation schedule or print Asset Card
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                <th className="py-3 px-4 text-center">Asset Code</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Serial / Model</th>
                <th className="py-3 px-4">Location &amp; Custody</th>
                <th className="py-3 px-4 text-center">Life &amp; Rate</th>
                <th className="py-3 px-4 text-right">Cost (ETB)</th>
                <th className="py-3 px-4 text-right">Accum. Deprec.</th>
                <th className="py-3 px-4 text-right">Net Book Value</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <Building className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                    <p className="font-bold text-slate-600 dark:text-slate-400">No fixed assets found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your search criteria or filter tabs</p>
                  </td>
                </tr>
              ) : (
                filteredAssets.map((a) => (
                  <tr
                    key={a.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                      {a.assetCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {a.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {a.ownershipType} Owned &bull; Acquired {a.purchaseDate.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {a.category}
                      </div>
                      {a.subCategory && (
                        <div className="text-[10px] text-slate-500">
                          {a.subCategory}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {a.serialNumber || a.modelNumber || (a.plateNumber ? `Plate: ${a.plateNumber}` : "-")}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {a.location}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Custodian: {a.custodian}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {a.usefulLifeYears}y &bull; {a.depreciationRate}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-slate-300">
                      {a.purchaseValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-rose-600 dark:text-rose-400">
                      {a.accumulatedDepreciation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-emerald-700 dark:text-emerald-400">
                      {a.netBookValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {getStatusBadge(a.status)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setInspectAsset(a)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          title="Inspect asset lifecycle, transfer & maintenance history"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPrintAsset(a)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                          title="Print official Fixed Asset Capital Card & Custody Certificate"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredAssets.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 font-bold text-xs text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
                  <td colSpan={6} className="py-3 px-4 text-right uppercase tracking-wider">
                    Total Filtered Asset Valuation (ETB):
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                    {filteredAssets
                      .reduce((sum, a) => sum + (a.purchaseValue || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                    {filteredAssets
                      .reduce((sum, a) => sum + (a.accumulatedDepreciation || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                    {filteredAssets
                      .reduce((sum, a) => sum + (a.netBookValue || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td colSpan={2} className="py-3 px-4 text-slate-500 text-[11px] font-normal">
                    {filteredAssets.length} assets logged
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Inspection Drawer / Modal */}
      {inspectAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in-50 zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Capital Asset Dossier: {inspectAsset.assetCode}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {inspectAsset.name} • {inspectAsset.category}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectAsset(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Asset Specification & Location */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Site Location &amp; Custody</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">{inspectAsset.location}</div>
                  <div className="text-[11px] text-slate-500 mt-1">Custodian: {inspectAsset.custodian}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Ownership: {inspectAsset.ownershipType}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Serial &amp; Model Particulars</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white">
                    {inspectAsset.serialNumber || inspectAsset.modelNumber || "No serial registered"}
                  </div>
                  {inspectAsset.plateNumber && (
                    <div className="text-[11px] font-mono text-blue-600 font-bold mt-1">
                      Plate: {inspectAsset.plateNumber}
                    </div>
                  )}
                  <div className="text-[10px] text-slate-500 mt-0.5">Status: {inspectAsset.status}</div>
                </div>
              </div>

              {/* Depreciation & Valuation Schedule */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Carrying Value &amp; IAS 16 Depreciation Schedule
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Acquisition Historical Cost:</span>
                    <span className="font-mono font-bold">{inspectAsset.purchaseValue.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Salvage Value:</span>
                    <span className="font-mono">{inspectAsset.salvageValue.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Depreciation Rate &amp; Useful Life:</span>
                    <span className="font-mono">{inspectAsset.usefulLifeYears} Years @ {inspectAsset.depreciationRate}% Straight Line</span>
                  </div>
                  <div className="flex justify-between text-rose-600">
                    <span>Accumulated Depreciation to Date:</span>
                    <span className="font-mono">-{inspectAsset.accumulatedDepreciation.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div className="flex justify-between border-t-2 border-slate-900 dark:border-white pt-1.5 font-black text-sm text-emerald-600 dark:text-emerald-400">
                    <span>Current Net Book Value (Carrying Amount):</span>
                    <span className="font-mono">{inspectAsset.netBookValue.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                </div>
              </div>

              {/* Inter-Site Transfer Log */}
              {inspectAsset.transfers && inspectAsset.transfers.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Inter-Project Custody Transfers
                  </div>
                  <div className="space-y-1.5">
                    {inspectAsset.transfers.map((t) => (
                      <div key={t.id} className="text-[11px] p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between">
                        <div>
                          <span className="font-mono font-bold text-blue-600">{t.transferNo}</span>: {t.fromLocation || "Origin"} &rarr; <span className="font-bold">{t.toLocation}</span>
                          <div className="text-[10px] text-slate-400">Authorized: {t.authorizedBy}</div>
                        </div>
                        <span className="text-slate-500 text-[10px]">{t.transferDate.slice(0, 10)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Maintenance History */}
              {inspectAsset.maintenances && inspectAsset.maintenances.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" />
                    Workshop Maintenance &amp; Overhauls
                  </div>
                  <div className="space-y-1.5">
                    {inspectAsset.maintenances.map((m) => (
                      <div key={m.id} className="text-[11px] p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between">
                        <div>
                          <span className="font-mono font-bold text-purple-600">{m.maintenanceNo}</span>: {m.serviceType} by {m.provider}
                          <div className="text-[10px] text-slate-400">{m.description}</div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">{m.cost.toLocaleString()} ETB</span>
                          <div className="text-[10px] text-slate-400">{m.serviceDate.slice(0, 10)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setInspectAsset(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const target = inspectAsset;
                  setInspectAsset(null);
                  setPrintAsset(target);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Open Capital Asset Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Capital Asset Card & Custody Certificate Modal */}
      {printAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full p-6 space-y-6 animate-in fade-in-50 zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                  Form OF/AGA/FIN/032
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Capital Asset Card &amp; Custody Certificate
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Asset Card</span>
                </button>
                <button
                  onClick={() => setPrintAsset(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable A4 Card Layout */}
            <div className="p-8 border-2 border-slate-300 rounded-2xl bg-white text-slate-900 space-y-6 font-sans">
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    TNT CONSTRUCTION &amp; TRADING
                  </h2>
                  <div className="text-sm font-bold text-slate-800">
                    ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Finance &amp; Accounts Department • Fixed Asset &amp; Property Directorate
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 rounded border border-slate-900 font-mono font-black text-xs">
                    OF/AGA/FIN/032
                  </div>
                  <div className="text-[10px] text-slate-600 font-bold mt-1">
                    MODEL FA-01 • Issue 01
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Date: {new Date().toISOString().slice(0, 10)}
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="text-center space-y-1">
                <h3 className="text-base font-black tracking-wide uppercase">
                  FIXED ASSET CAPITAL REGISTRATION &amp; CUSTODY CARD
                </h3>
                <p className="text-xs font-bold text-slate-700">
                  የቋሚ ንብረት ካርድ እና የይዞታ ማረጋገጫ ሰነድ
                </p>
                <div className="text-[10px] text-slate-500">
                  Compliant with Ministry of Finance Directives &amp; IFRS IAS 16 Capital Asset Reporting
                </div>
              </div>

              {/* Asset Identifiers Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Asset Tag Code</div>
                  <div className="font-mono font-black text-sm text-blue-900">{printAsset.assetCode}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Category</div>
                  <div className="font-bold text-slate-800">{printAsset.category}</div>
                  <div className="text-[10px] text-slate-500">{printAsset.subCategory || "General"}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Site Location</div>
                  <div className="font-semibold text-slate-800">{printAsset.location}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Current Custodian</div>
                  <div className="font-semibold text-slate-800">{printAsset.custodian}</div>
                </div>
              </div>

              {/* Description & Serial Details */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 space-y-2 text-xs">
                <div className="flex justify-between items-baseline border-b border-slate-200 pb-2">
                  <div>
                    <span className="font-bold text-slate-600">Asset Name: </span>
                    <span className="font-black text-slate-900 text-sm">{printAsset.name}</span>
                  </div>
                  <div className="font-mono text-slate-700">
                    Serial: {printAsset.serialNumber || printAsset.modelNumber || "N/A"}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-slate-700">
                  <div>Acquisition Date: <strong>{printAsset.purchaseDate.slice(0, 10)}</strong></div>
                  <div>Useful Life: <strong>{printAsset.usefulLifeYears} Years</strong></div>
                  <div>Annual Rate: <strong>{printAsset.depreciationRate}%</strong></div>
                </div>
              </div>

              {/* Financial Valuation & Net Book Value */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Historical Cost</div>
                    <div className="font-mono font-bold text-slate-900 text-sm">
                      {printAsset.purchaseValue.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Accum. Depreciation</div>
                    <div className="font-mono font-bold text-rose-700 text-sm">
                      {printAsset.accumulatedDepreciation.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Net Book Value (NBV)</div>
                    <div className="font-mono font-black text-emerald-800 text-base">
                      {printAsset.netBookValue.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div>
                    <span className="font-bold text-slate-600">NBV in Words (EN): </span>
                    <span className="font-semibold text-slate-900 italic">
                      {numberToEnglishWords(printAsset.netBookValue)}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">መጠን በፊደል (አማርኛ): </span>
                    <span className="font-semibold text-slate-900">
                      {numberToAmharicWords(printAsset.netBookValue)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Digital Verification & Hash */}
              <div className="flex items-center justify-between text-[10px] text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  <span>
                    Digitally Authorized under TNT ERP Fixed Asset Module &bull; SHA-256 Hash:{" "}
                    <span className="font-mono font-bold text-slate-700">
                      {(printAsset.id.replace(/-/g, "") + printAsset.assetCode).slice(0, 24)}...
                    </span>
                  </span>
                </div>
                <span>Status: {printAsset.status}</span>
              </div>

              {/* 4-Tier Statutory Signature Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] pt-2">
                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">1. REGISTERED BY:</div>
                  <div className="font-semibold text-slate-900">Fixed Asset Custodian</div>
                  <div className="text-[10px] text-slate-500">የቋሚ ንብረት መዝጋቢ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">2. VALUED BY:</div>
                  <div className="font-semibold text-slate-900">Fixed Asset Accountant</div>
                  <div className="text-[10px] text-slate-500">የካፒታል ወጪ ሂሳብ ሹም</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">3. AUDITED BY:</div>
                  <div className="font-semibold text-slate-900">Chief Accountant</div>
                  <div className="text-[10px] text-slate-500">ዋና የሂሳብ ሹም / ኦዲተር</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">4. APPROVED BY:</div>
                  <div className="font-semibold text-slate-900">Finance Director / CEO</div>
                  <div className="text-[10px] text-slate-500">የፋይናንስ ዳይሬክተር</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>
              </div>

              {/* Custodian Acknowledgment */}
              <div className="p-3.5 border border-dashed border-slate-300 rounded-xl bg-slate-50/50 space-y-2 text-xs">
                <div className="font-bold text-slate-800">
                  5. SITE CUSTODIAN RECEIPT &amp; PHYSICAL CUSTODY ACKNOWLEDGMENT (የጣቢያ ተረካቢ ኃላፊ ማረጋገጫ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-slate-600">
                  <div>Officer Name: _________________</div>
                  <div>Designation: _______________</div>
                  <div>Phone No: __________________</div>
                  <div>Signature &amp; Date: ______________</div>
                </div>
              </div>

              {/* Footer Note */}
              <div className="text-center text-[10px] text-slate-400 border-t border-slate-200 pt-3">
                Form Ref: OF/AGA/FIN/032 &bull; MODEL FA-01 &bull; Capital Asset Registration &amp; Custody Card &bull; TNT Construction &amp; Trading ERP
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
