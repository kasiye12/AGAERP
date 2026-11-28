"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  Building,
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  FileCheck,
  Truck,
  FileText,
  Search,
  Filter,
  Download,
  Printer,
  ChevronRight,
  TrendingDown,
  Calendar,
  MapPin,
  ExternalLink,
  Eye,
  X,
  Scale,
  Receipt,
  QrCode,
  Tag,
  Boxes,
  FileSpreadsheet,
  Warehouse,
  ClipboardList,
  Check,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF019SIVExcelXml,
  downloadStyledExcelFile,
  OF019SIVReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF019SIV {
  id: string;
  voucherNo: string;
  date: string;
  dateEth: string;
  storeId: string;
  storeName: string;
  storeLocation: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  projectLocation: string;
  materialId: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  issuedById: string | null;
  issuedByName: string;
  status: string;
  remarks: string;
  deliveryNoteNo: string | null;
  inspectionStatus: string;
  inspectedBy: string;
}

interface OF019ClientViewProps {
  company: {
    name: string;
    nameAmharic: string;
    address: string;
    tin: string;
    vat: string;
    phone: string;
    email: string;
    website: string;
  };
  initialData: SerializedOF019SIV[];
  stores: Array<{ id: string; name: string; location: string | null }>;
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  selectedVoucherId: string | null;
}

export function OF019ClientView({
  company,
  initialData,
  stores,
  projects,
  selectedVoucherId,
}: OF019ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"registry" | "projects" | "reconciliation" | "certificate">(
    selectedVoucherId ? "certificate" : "registry"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [activeVoucherId, setActiveVoucherId] = useState<string | null>(
    selectedVoucherId || (initialData.length > 0 ? initialData[0].id : null)
  );
  const [inspectVoucher, setInspectVoucher] = useState<SerializedOF019SIV | null>(null);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return initialData.filter((tx) => {
      if (selectedStore !== "ALL" && tx.storeId !== selectedStore) return false;
      if (selectedProject !== "ALL" && tx.projectId !== selectedProject) return false;
      if (selectedCategory !== "ALL" && tx.category !== selectedCategory) return false;

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesVoucher = tx.voucherNo.toLowerCase().includes(query);
        const matchesMaterial = tx.materialName.toLowerCase().includes(query);
        const matchesCode = tx.materialCode.toLowerCase().includes(query);
        const matchesProject = tx.projectName.toLowerCase().includes(query);
        const matchesStore = tx.storeName.toLowerCase().includes(query);
        const matchesRemarks = tx.remarks.toLowerCase().includes(query);
        const matchesIssuer = tx.issuedByName.toLowerCase().includes(query);

        if (!matchesVoucher && !matchesMaterial && !matchesCode && !matchesProject && !matchesStore && !matchesRemarks && !matchesIssuer) {
          return false;
        }
      }

      return true;
    });
  }, [initialData, selectedStore, selectedProject, selectedCategory, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalVouchers = filteredData.length;
    const totalApproved = filteredData.filter((tx) => tx.status === "APPROVED").length;
    const totalQuantity = filteredData.reduce((sum, tx) => sum + tx.quantity, 0);
    const totalValue = filteredData.reduce((sum, tx) => sum + tx.totalPrice, 0);
    const distinctStores = new Set(filteredData.map((tx) => tx.storeId)).size;
    const distinctProjects = new Set(filteredData.map((tx) => tx.projectId).filter(Boolean)).size;

    return {
      totalVouchers,
      totalApproved,
      totalQuantity,
      totalValue,
      distinctStores,
      distinctProjects,
    };
  }, [filteredData]);

  // Active Certificate Object
  const activeVoucher = useMemo(() => {
    if (!activeVoucherId) return filteredData[0] || initialData[0] || null;
    return initialData.find((tx) => tx.id === activeVoucherId) || initialData[0] || null;
  }, [activeVoucherId, initialData, filteredData]);

  // Project Consumption Aggregation for Tab 2
  const projectConsumptions = useMemo(() => {
    const groups: Record<
      string,
      {
        projectId: string;
        projectName: string;
        projectCode: string;
        location: string;
        voucherCount: number;
        totalUnits: number;
        totalValuation: number;
        categories: Record<string, number>;
      }
    > = {};

    filteredData.forEach((tx) => {
      const pId = tx.projectId || "general";
      if (!groups[pId]) {
        groups[pId] = {
          projectId: pId,
          projectName: tx.projectName,
          projectCode: tx.projectCode,
          location: tx.projectLocation,
          voucherCount: 0,
          totalUnits: 0,
          totalValuation: 0,
          categories: {},
        };
      }

      groups[pId].voucherCount += 1;
      groups[pId].totalUnits += tx.quantity;
      groups[pId].totalValuation += tx.totalPrice;
      groups[pId].categories[tx.category] = (groups[pId].categories[tx.category] || 0) + tx.quantity;
    });

    return Object.values(groups).sort((a, b) => b.totalValuation - a.totalValuation);
  }, [filteredData]);

  // Store Inventory Velocity & Stock Reconciliation for Tab 3
  const storeReconciliations = useMemo(() => {
    const groups: Record<
      string,
      {
        storeId: string;
        storeName: string;
        storeLocation: string;
        voucherCount: number;
        totalUnitsDispatched: number;
        totalValueDispatched: number;
        topMaterials: Record<string, { name: string; code: string; qty: number; value: number }>;
      }
    > = {};

    filteredData.forEach((tx) => {
      const sId = tx.storeId;
      if (!groups[sId]) {
        groups[sId] = {
          storeId: sId,
          storeName: tx.storeName,
          storeLocation: tx.storeLocation,
          voucherCount: 0,
          totalUnitsDispatched: 0,
          totalValueDispatched: 0,
          topMaterials: {},
        };
      }

      groups[sId].voucherCount += 1;
      groups[sId].totalUnitsDispatched += tx.quantity;
      groups[sId].totalValueDispatched += tx.totalPrice;

      if (!groups[sId].topMaterials[tx.materialId]) {
        groups[sId].topMaterials[tx.materialId] = {
          name: tx.materialName,
          code: tx.materialCode,
          qty: 0,
          value: 0,
        };
      }
      groups[sId].topMaterials[tx.materialId].qty += tx.quantity;
      groups[sId].topMaterials[tx.materialId].value += tx.totalPrice;
    });

    return Object.values(groups).sort((a, b) => b.totalValueDispatched - a.totalValueDispatched);
  }, [filteredData]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const records = filteredData.map((tx) => ({
      voucherNo: tx.voucherNo,
      date: tx.date,
      dateEth: tx.dateEth,
      storeName: tx.storeName,
      storeLocation: tx.storeLocation,
      projectCode: tx.projectCode,
      projectName: tx.projectName,
      materialCode: tx.materialCode,
      materialName: tx.materialName,
      category: tx.category,
      uom: tx.uom,
      quantity: tx.quantity,
      unitPrice: tx.unitPrice,
      totalPrice: tx.totalPrice,
      issuedByName: tx.issuedByName,
      status: tx.status,
      remarks: tx.remarks,
    }));

    const reportData: OF019SIVReportData = {
      companyName: company.name,
      reportTitle: "STORE ISSUE VOUCHER & MATERIAL DISPATCH DOSSIER",
      formRef: "OF/AGA/MAT/019",
      modelCode: "MODEL 19 (SIV)",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "Current Operating Fiscal Period",
      filterStore:
        selectedStore === "ALL"
          ? "All Stores"
          : stores.find((s) => s.id === selectedStore)?.name || selectedStore,
      filterProject:
        selectedProject === "ALL"
          ? "All Projects"
          : projects.find((p) => p.id === selectedProject)?.name || selectedProject,
      filterCategory: selectedCategory === "ALL" ? "All Categories" : selectedCategory,
      totalVouchers: metrics.totalVouchers,
      totalQuantity: metrics.totalQuantity,
      totalValue: metrics.totalValue,
      distinctStores: metrics.distinctStores,
      distinctProjects: metrics.distinctProjects,
      records,
    };

    const xml = buildOF019SIVExcelXml(reportData);
    const dateStr = new Date().toISOString().split("T")[0];
    downloadStyledExcelFile(xml, `AGA_OF019_MODEL19_SIV_${dateStr}.xls`);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner Navigation & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs print:hidden">
        <div>
          <Link
            href="/materials/inventory"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Warehouse Inventory Control
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
              Form Ref: OF/AGA/MAT/019 &bull; Standard Model: MODEL 19 (SIV)
            </span>
            <span className="px-2 py-0.5 rounded-full text-2xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
              FDRE PPA / MoF Store Directives
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-1 tracking-tight">
            Store Issue Voucher &amp; Material Dispatch Dossier
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
            የዕቃ ወጪ ማዘዣና የክምችት ሥርጭት ሰነድ &bull; Official Store Issue Voucher (Model 19),
            warehouse bin custody reconciliation, commodity dispatch tracking, and 5-tier statutory store governance matrix.
          </p>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:bg-emerald-100 transition-colors shadow-2xs"
            title="Download formatted Excel XML report with formula totals & styling"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Export Styled Excel (.xls)
          </button>
          <button
            onClick={() => {
              setActiveTab("certificate");
              setTimeout(() => window.print(), 200);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            Print Active Model 19
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              SIV Dispatches
            </span>
            <span className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.totalVouchers}
            </span>
            <span className="text-xs text-gray-500">Model 19 Vouchers</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>
              <b className="text-emerald-600 dark:text-emerald-400">{metrics.totalApproved}</b> Approved
            </span>
            <span>
              <b className="text-rose-600 dark:text-rose-400">
                {metrics.totalVouchers - metrics.totalApproved}
              </b>{" "}
              In Processing
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Units Dispatched
            </span>
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.totalQuantity.toLocaleString()}
            </span>
            <span className="text-xs text-gray-500">Units Issued</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Rebar, Cement, Fuel &amp; Spares</span>
            <span className="text-blue-600 font-semibold">Stock Reconciled</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Dispatched Material Valuation
            </span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {formatETB(metrics.totalValue)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Cost of Materials Consumed</span>
            <span className="text-emerald-600">GL Inventory Credit</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Logistics Network
            </span>
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Warehouse className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.distinctStores} Stores
            </span>
            <span className="text-xs text-gray-500">&bull; {metrics.distinctProjects} Sites</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Central &amp; Regional Warehouses</span>
            <span className="text-purple-600 font-semibold">100% Tracked</span>
          </div>
        </div>
      </div>

      {/* Interactive Tabs Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-slate-800 pb-2 print:hidden">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("registry")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "registry"
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 1: SIV Master Dispatch Registry ({filteredData.length})
          </button>
          <button
            onClick={() => setActiveTab("projects")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "projects"
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 2: Project Consumption &amp; Commodity Schedules
          </button>
          <button
            onClick={() => setActiveTab("reconciliation")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "reconciliation"
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 3: Warehouse Bin Balance &amp; Stock Reconciliation
          </button>
          <button
            onClick={() => setActiveTab("certificate")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "certificate"
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 4: Official Dual-Language Model 19 Certificate
          </button>
        </div>

        {/* Certificate Voucher Selector */}
        {activeTab === "certificate" && (
          <div className="flex items-center gap-2">
            <span className="text-2xs font-bold uppercase text-gray-500">Select SIV:</span>
            <select
              value={activeVoucher?.id || ""}
              onChange={(e) => setActiveVoucherId(e.target.value)}
              className="text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
            >
              {filteredData.map((tx) => (
                <option key={tx.id} value={tx.id}>
                  {tx.voucherNo} — {tx.materialName} ({formatETB(tx.totalPrice)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Multi-Dimensional Filter Bar (Shown on Tabs 1, 2, 3) */}
      {activeTab !== "certificate" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-3 print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Search Input */}
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search SIV #, material, code, project, store, remarks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {/* Store Filter */}
            <div>
              <select
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              >
                <option value="ALL">All Warehouse Stores</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Project Filter */}
            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              >
                <option value="ALL">All Project Sites</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              >
                <option value="ALL">All Categories</option>
                <option value="CEMENT_AGGREGATES">Cement &amp; Aggregates</option>
                <option value="REBAR_METALS">Rebar &amp; Structural Steel</option>
                <option value="FUEL_LUBRICANTS">Fuel &amp; Lubricants</option>
                <option value="HEAVY_PLANT">Heavy Equipment Spares</option>
                <option value="ELECTRO_MECHANICAL">Electro-Mechanical</option>
                <option value="GENERAL_SUPPLIES">General Consumables</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: SIV MASTER DISPATCH REGISTRY */}
      {activeTab === "registry" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">SIV Voucher &amp; Date</th>
                  <th className="py-3 px-4">Warehouse &amp; Project Site</th>
                  <th className="py-3 px-4">Material Code &amp; Description</th>
                  <th className="py-3 px-4 text-center">UOM</th>
                  <th className="py-3 px-4 text-right">Dispatched Qty</th>
                  <th className="py-3 px-4 text-right">Unit Cost (ETB)</th>
                  <th className="py-3 px-4 text-right">Total Valuation</th>
                  <th className="py-3 px-4">Store Keeper</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-gray-400">
                      No Model 19 store issue records found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-black text-rose-600 dark:text-rose-400">
                          {tx.voucherNo}
                        </div>
                        <div className="text-2xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          {tx.date} &bull; {tx.dateEth}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">{tx.storeName}</div>
                        <div className="text-2xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Building2 className="w-3 h-3 text-blue-500" />
                          {tx.projectName} ({tx.projectCode})
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {tx.materialName}
                        </div>
                        <div className="text-2xs text-gray-500 font-mono">
                          {tx.materialCode} &bull; {tx.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-700 dark:text-slate-300">
                        {tx.uom}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {tx.quantity.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-gray-700 dark:text-slate-300">
                        {formatETB(tx.unitPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {formatETB(tx.totalPrice)}
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-slate-300">
                        {tx.issuedByName}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-2xs font-black uppercase tracking-wider ${
                            tx.status === "APPROVED"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setInspectVoucher(tx)}
                            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Inspect complete voucher lineage & stock impact"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setActiveVoucherId(tx.id);
                              setActiveTab("certificate");
                            }}
                            className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Open Model 19 Print Certificate"
                          >
                            <FileText className="w-4 h-4" />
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
      )}

      {/* TAB 2: PROJECT CONSUMPTION & COMMODITY SCHEDULES */}
      {activeTab === "projects" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                Project Construction Site Consumption &amp; Commodity Schedules
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                Auditing warehouse inventory disbursements allocated to individual project work packages.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-gray-500">
              {projectConsumptions.length} Active Sites
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Project Name &amp; Code</th>
                  <th className="py-3 px-4">Site Location</th>
                  <th className="py-3 px-4 text-center">SIV Count</th>
                  <th className="py-3 px-4 text-right">Total Units Dispatched</th>
                  <th className="py-3 px-4 text-right">Cumulative Valuation</th>
                  <th className="py-3 px-4">Top Commodity Streams</th>
                  <th className="py-3 px-4 text-right">Share of Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {projectConsumptions.map((p) => {
                  const share = metrics.totalValue > 0 ? (p.totalValuation / metrics.totalValue) * 100 : 0;
                  return (
                    <tr
                      key={p.projectId}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">{p.projectName}</div>
                        <div className="text-2xs text-gray-500 font-mono">{p.projectCode}</div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {p.location || "Addis Ababa"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">
                        {p.voucherCount} Dispatches
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        {p.totalUnits.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {formatETB(p.totalValuation)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(p.categories).map(([cat, qty]) => (
                            <span
                              key={cat}
                              className="px-2 py-0.5 rounded-md text-3xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300"
                            >
                              {cat}: {qty.toLocaleString()}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                        {share.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: WAREHOUSE BIN BALANCE & STOCK RECONCILIATION */}
      {activeTab === "reconciliation" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                Warehouse Bin Balance &amp; Inventory Custody Reconciliation
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                Store-level custody auditing of material issues and stock movements.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl text-2xs font-bold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
              PPA Standard Model 19 Warehouse Log
            </span>
          </div>

          <div className="p-6 space-y-6">
            {storeReconciliations.map((s) => (
              <div
                key={s.storeId}
                className="bg-gray-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-gray-200 dark:border-slate-700 space-y-4"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-gray-200 dark:border-slate-700 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      <Warehouse className="w-5 h-5" />
                    </span>
                    <div>
                      <h4 className="text-sm font-black text-gray-900 dark:text-white">
                        {s.storeName}
                      </h4>
                      <p className="text-2xs text-gray-500">{s.storeLocation}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono">
                    <div>
                      <span className="text-gray-500">Dispatches: </span>
                      <b className="text-gray-900 dark:text-white">{s.voucherCount} SIVs</b>
                    </div>
                    <div>
                      <span className="text-gray-500">Total Units: </span>
                      <b className="text-gray-900 dark:text-white">
                        {s.totalUnitsDispatched.toLocaleString()}
                      </b>
                    </div>
                    <div>
                      <span className="text-gray-500">Valuation: </span>
                      <b className="text-emerald-600 dark:text-emerald-400">
                        {formatETB(s.totalValueDispatched)}
                      </b>
                    </div>
                  </div>
                </div>

                {/* Top Material Lines in this store */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-2xs">
                    <thead className="text-gray-500 uppercase border-b border-gray-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2 px-3">Item Code</th>
                        <th className="py-2 px-3">Material Description</th>
                        <th className="py-2 px-3 text-right">Dispatched Qty</th>
                        <th className="py-2 px-3 text-right">Total Valuation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-slate-700 font-mono">
                      {Object.values(s.topMaterials).map((m) => (
                        <tr key={m.code}>
                          <td className="py-2 px-3 text-blue-600 dark:text-blue-400 font-bold">
                            {m.code}
                          </td>
                          <td className="py-2 px-3 font-sans font-semibold text-gray-900 dark:text-white">
                            {m.name}
                          </td>
                          <td className="py-2 px-3 text-right font-bold">
                            {m.qty.toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                            {formatETB(m.value)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: OFFICIAL DUAL-LANGUAGE MODEL 19 CERTIFICATE */}
      {activeTab === "certificate" && activeVoucher && (
        <div className="space-y-4">
          {/* Action Bar (Print Only Hidden) */}
          <div className="flex items-center justify-between bg-rose-50 dark:bg-rose-950/30 p-4 rounded-2xl border border-rose-200 dark:border-rose-800 print:hidden">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-rose-600 text-white shadow-xs">
                <FileCheck className="w-5 h-5" />
              </span>
              <div>
                <h4 className="text-xs font-black text-rose-900 dark:text-rose-300">
                  Model 19 Official Store Issue Voucher (ሞዴል 19 የዕቃ ወጪ ሰነድ)
                </h4>
                <p className="text-2xs text-rose-700 dark:text-rose-400">
                  Dual-language legal store issue voucher conforming to FDRE Ministry of Finance &amp; PPA directives.
                </p>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Official Model 19
            </button>
          </div>

          {/* Printable Document Sheet */}
          <div className="bg-white text-slate-900 p-8 sm:p-12 rounded-2xl border border-gray-200 shadow-md print:border-none print:shadow-none print:p-0 max-w-4xl mx-auto space-y-6">
            {/* Header Block: Logo & Corporate Header */}
            <div className="border-b-2 border-slate-900 pb-4">
              <div className="flex justify-between items-start gap-4">
                <div className="flex items-center gap-4">
                  <CompanyLogo className="h-16 w-auto object-contain" />
                  <div>
                    <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                      {company.name}
                    </h2>
                    <p className="text-xs text-slate-600 font-semibold">
                      {company.nameAmharic} &bull; General Contractor Category-1
                    </p>
                    <p className="text-2xs text-slate-500 mt-0.5">
                      {company.address} &bull; Tel: {company.phone} &bull; Email: {company.email}
                    </p>
                    <p className="text-2xs text-slate-500 font-mono">
                      TIN: {company.tin} &bull; VAT: {company.vat}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="inline-block px-3 py-1 bg-slate-900 text-white font-mono font-black text-xs rounded-md uppercase tracking-wider">
                    FORM OF/AGA/MAT/019
                  </div>
                  <div className="text-2xs font-bold text-slate-600 mt-1 uppercase">
                    STANDARD MODEL: MODEL 19 (SIV)
                  </div>
                  <div className="text-2xs text-slate-500">
                    FDRE Ministry of Finance &bull; PPA Store Standards
                  </div>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center mt-6">
                <h1 className="text-lg sm:text-xl font-black uppercase tracking-wider text-slate-900">
                  OFFICIAL STORE ISSUE VOUCHER (SIV)
                </h1>
                <p className="text-xs font-bold text-slate-700 mt-0.5">
                  የዕቃ ወጪ ማዘዣ ደረሰኝ (ሞዴል 19)
                </p>
              </div>
            </div>

            {/* Document Metadata Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              {/* Left Column: Dispathing Warehouse */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  I. Issuing Warehouse Store &bull; ዕቃው የወጣበት መጋዘን
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Store Name:</span>
                  <span className="font-bold text-slate-900">{activeVoucher.storeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Store Location:</span>
                  <span className="text-slate-800">{activeVoucher.storeLocation}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Voucher No (የሰነድ ቁጥር):</span>
                  <span className="font-mono font-black text-rose-800">{activeVoucher.voucherNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Date (G.C.):</span>
                  <span className="font-semibold text-slate-900">{activeVoucher.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">ቀን (ዓ.ም):</span>
                  <span className="font-semibold text-slate-900">{activeVoucher.dateEth}</span>
                </div>
              </div>

              {/* Right Column: Destination Project */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  II. Receiving Project &bull; የተረካቢው ፕሮጀክት ዝርዝር
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Project Name:</span>
                  <span className="font-bold text-slate-900">{activeVoucher.projectName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Project Code:</span>
                  <span className="font-mono text-slate-800">{activeVoucher.projectCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Site Location:</span>
                  <span className="text-slate-800">{activeVoucher.projectLocation}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Issued By (Store Keeper):</span>
                  <span className="font-semibold text-slate-900">{activeVoucher.issuedByName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Waybill / Note:</span>
                  <span className="font-mono text-slate-700">
                    {activeVoucher.deliveryNoteNo || "Direct Site Dispatch"}
                  </span>
                </div>
              </div>
            </div>

            {/* Schedule of Issued Materials */}
            <div>
              <div className="text-2xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                III. Schedule of Dispatched Materials &bull; የወጡ ዕቃዎች ዝርዝር
              </div>
              <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-2xs uppercase">
                    <th className="p-2 border-r border-slate-300 w-8 text-center">Item</th>
                    <th className="p-2 border-r border-slate-300 w-24">Item Code</th>
                    <th className="p-2 border-r border-slate-300">Material Description</th>
                    <th className="p-2 border-r border-slate-300 w-16 text-center">UOM</th>
                    <th className="p-2 border-r border-slate-300 w-24 text-right">Quantity</th>
                    <th className="p-2 border-r border-slate-300 w-28 text-right">Unit Price (ETB)</th>
                    <th className="p-2 w-32 text-right">Total Price (ETB)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2.5 border-r border-slate-200 text-center font-mono">1</td>
                    <td className="p-2.5 border-r border-slate-200 font-mono text-slate-700">
                      {activeVoucher.materialCode}
                    </td>
                    <td className="p-2.5 border-r border-slate-200">
                      <div className="font-bold text-slate-900">{activeVoucher.materialName}</div>
                      <div className="text-2xs text-slate-500">{activeVoucher.category}</div>
                    </td>
                    <td className="p-2.5 border-r border-slate-200 text-center font-mono">
                      {activeVoucher.uom}
                    </td>
                    <td className="p-2.5 border-r border-slate-200 text-right font-mono font-bold text-slate-900">
                      {activeVoucher.quantity.toLocaleString()}
                    </td>
                    <td className="p-2.5 border-r border-slate-200 text-right font-mono">
                      {formatETB(activeVoucher.unitPrice)}
                    </td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                      {formatETB(activeVoucher.totalPrice)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Financial Summary & Words */}
            <div className="flex justify-end">
              <div className="w-80 space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Total Units Issued:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {activeVoucher.quantity.toLocaleString()} {activeVoucher.uom}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 bg-slate-50 px-2 rounded-md border border-slate-300">
                  <span className="font-black text-slate-950">
                    Total Dispatched Valuation (ጠቅላላ ዋጋ):
                  </span>
                  <span className="font-mono font-black text-emerald-900">
                    {formatETB(activeVoucher.totalPrice)}
                  </span>
                </div>
              </div>
            </div>

            {/* Amount In Words (English & Amharic) */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
              <div>
                <span className="font-bold text-slate-800">Valuation in Words: </span>
                <span className="italic text-slate-700">
                  {formatBirrInWordsEn(activeVoucher.totalPrice)}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-800">ዋጋው በቃላት: </span>
                <span className="italic text-slate-700">
                  {formatBirrInWordsAm(activeVoucher.totalPrice)}
                </span>
              </div>
            </div>

            {/* Purpose & Remarks Notice */}
            <div className="text-2xs text-slate-600 space-y-1 border-t border-slate-300 pt-3 leading-relaxed">
              <div className="font-bold text-slate-800 uppercase">
                IV. Purpose of Issue &amp; Custody Directives (የዕቃው ወጪ ዓላማና መመሪያ):
              </div>
              <p>
                {activeVoucher.remarks ||
                  "Materials issued are strictly dedicated for site construction operations and structural installations. Misappropriation or unauthorized inter-site transfer without formal STV documentation is strictly prohibited under FDRE Property Administration regulations."}
              </p>
            </div>

            {/* 5-Tier Statutory Warehouse Approval Matrix */}
            <div className="border-t-2 border-slate-900 pt-4">
              <div className="text-center font-bold text-2xs uppercase tracking-wider text-slate-700 mb-3">
                V. Statutory 5-Tier Store Authorization Matrix &bull; የኃላፊዎች ማረጋገጫና ፊርማ
              </div>
              <div className="grid grid-cols-5 gap-2 text-center text-2xs">
                {/* Signatory 1 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">1. REQUESTED BY</div>
                    <div className="text-slate-500">Site Engineer / Foreman</div>
                    <div className="text-2xs text-slate-400">የጠየቀው መሃንዲስ</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 2 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">2. ISSUED BY</div>
                    <div className="text-slate-500">Store Keeper</div>
                    <div className="text-2xs text-slate-400">ያወጣው መጋዘን ሹም</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 3 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">3. AUDITED BY</div>
                    <div className="text-slate-500">Material Controller / QS</div>
                    <div className="text-2xs text-slate-400">የመረመረው ቁጥጥር</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 4 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">4. APPROVED BY</div>
                    <div className="text-slate-500">Project Manager</div>
                    <div className="text-2xs text-slate-400">ያጸደቀው ሥራ አስኪያጅ</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 5 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">5. RECEIVED BY</div>
                    <div className="text-slate-500">Driver / Recipient</div>
                    <div className="text-2xs text-slate-400">የተረከበው ተረካቢ</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Control Footer & QR Code */}
            <div className="flex items-center justify-between text-2xs text-slate-400 border-t border-slate-200 pt-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-8 h-8 text-slate-700" />
                <div>
                  <div className="font-mono font-bold text-slate-600">
                    SIV-HASH: {activeVoucher.id.substring(0, 18).toUpperCase()}
                  </div>
                  <div>Verify: ERP Inventory Audit Portal &bull; Form Ref: OF/AGA/MAT/019</div>
                </div>
              </div>
              <div className="text-right">
                <div>Original: Recipient / Duplicate: Accounts / Triplicate: Store Master</div>
                <div className="font-semibold text-slate-500">TNT Construction &amp; Trading ERP</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTION DRAWER */}
      {inspectVoucher && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs print:hidden animate-in fade-in">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full shadow-2xl p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 pb-4">
              <div>
                <span className="text-2xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Model 19 SIV Inspection
                </span>
                <h3 className="text-xl font-black text-gray-900 dark:text-white mt-0.5">
                  Voucher: {inspectVoucher.voucherNo}
                </h3>
              </div>
              <button
                onClick={() => setInspectVoucher(null)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Material Card */}
            <div className="bg-gray-50 dark:bg-slate-800/60 p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="text-2xs text-gray-400 uppercase font-bold">Dispatched Material</div>
              <div className="font-bold text-base text-gray-900 dark:text-white">
                {inspectVoucher.materialName}
              </div>
              <div className="text-gray-500 font-mono">
                Code: <b>{inspectVoucher.materialCode}</b> &bull; Category: {inspectVoucher.category}
              </div>
            </div>

            {/* Valuation Card */}
            <div className="bg-rose-50/50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-900 space-y-2 text-xs">
              <div className="text-2xs text-rose-700 dark:text-rose-400 uppercase font-bold">
                Valuation &amp; Stock Outflow
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Dispatched Quantity:</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {inspectVoucher.quantity.toLocaleString()} {inspectVoucher.uom}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Unit Valuation:</span>
                <span className="font-mono text-gray-900 dark:text-white">
                  {formatETB(inspectVoucher.unitPrice)}
                </span>
              </div>
              <div className="flex justify-between font-black text-emerald-700 dark:text-emerald-400 pt-2 border-t border-rose-200 dark:border-rose-900">
                <span>Total Dispatched Valuation:</span>
                <span className="font-mono text-base">{formatETB(inspectVoucher.totalPrice)}</span>
              </div>
            </div>

            {/* Logistics & Project Destination */}
            <div className="space-y-2 text-xs">
              <h4 className="text-2xs font-black uppercase tracking-wider text-gray-500">
                Warehouse Logistics &amp; Destination
              </h4>
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Issuing Store:</span>
                  <span className="font-bold">{inspectVoucher.storeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Receiving Project:</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {inspectVoucher.projectName} ({inspectVoucher.projectCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Store Keeper:</span>
                  <span>{inspectVoucher.issuedByName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Delivery Waybill:</span>
                  <span className="font-mono">
                    {inspectVoucher.deliveryNoteNo || "Direct Site Dispatch"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">QC Status:</span>
                  <span className="font-semibold text-emerald-600">{inspectVoucher.inspectionStatus}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-4">
              <button
                onClick={() => {
                  setActiveVoucherId(inspectVoucher.id);
                  setActiveTab("certificate");
                  setInspectVoucher(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors text-center"
              >
                Open Official Model 19
              </button>
              <button
                onClick={() => setInspectVoucher(null)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
