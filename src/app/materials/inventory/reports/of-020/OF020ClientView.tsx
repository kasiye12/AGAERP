"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  RotateCcw,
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
  TrendingUp,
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
  ClipboardCheck,
  Check,
  ShieldAlert,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF020SRVExcelXml,
  downloadStyledExcelFile,
  OF020SRVReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF020SRV {
  id: string;
  voucherNo: string;
  date: string;
  dateEth: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  projectLocation: string;
  storeId: string;
  storeName: string;
  storeLocation: string;
  materialId: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  inspectionStatus: string;
  inspectedBy: string;
  receivedById: string | null;
  receivedByName: string;
  status: string;
  remarks: string;
  deliveryNoteNo: string | null;
}

interface OF020ClientViewProps {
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
  initialData: SerializedOF020SRV[];
  stores: Array<{ id: string; name: string; location: string | null }>;
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  selectedVoucherId: string | null;
}

export function OF020ClientView({
  company,
  initialData,
  stores,
  projects,
  selectedVoucherId,
}: OF020ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"registry" | "projects" | "quality" | "certificate">(
    selectedVoucherId ? "certificate" : "registry"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedCondition, setSelectedCondition] = useState("ALL");
  const [activeVoucherId, setActiveVoucherId] = useState<string | null>(
    selectedVoucherId || (initialData.length > 0 ? initialData[0].id : null)
  );
  const [inspectVoucher, setInspectVoucher] = useState<SerializedOF020SRV | null>(null);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return initialData.filter((tx) => {
      if (selectedStore !== "ALL" && tx.storeId !== selectedStore) return false;
      if (selectedProject !== "ALL" && tx.projectId !== selectedProject) return false;
      if (selectedCategory !== "ALL" && tx.category !== selectedCategory) return false;
      if (selectedCondition !== "ALL" && tx.inspectionStatus !== selectedCondition) return false;

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesVoucher = tx.voucherNo.toLowerCase().includes(query);
        const matchesMaterial = tx.materialName.toLowerCase().includes(query);
        const matchesCode = tx.materialCode.toLowerCase().includes(query);
        const matchesProject = tx.projectName.toLowerCase().includes(query);
        const matchesStore = tx.storeName.toLowerCase().includes(query);
        const matchesRemarks = tx.remarks.toLowerCase().includes(query);
        const matchesReceiver = tx.receivedByName.toLowerCase().includes(query);

        if (!matchesVoucher && !matchesMaterial && !matchesCode && !matchesProject && !matchesStore && !matchesRemarks && !matchesReceiver) {
          return false;
        }
      }

      return true;
    });
  }, [initialData, selectedStore, selectedProject, selectedCategory, selectedCondition, searchQuery]);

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

  // Project Restitution Aggregation for Tab 2
  const projectRestitutions = useMemo(() => {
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

  // Restocking Quality & Salvage Analysis for Tab 3
  const qualityConditions = useMemo(() => {
    const groups: Record<
      string,
      {
        condition: string;
        voucherCount: number;
        totalUnits: number;
        totalValuation: number;
        materials: Record<string, { name: string; code: string; qty: number; value: number }>;
      }
    > = {
      PASSED: {
        condition: "PASSED (Prime / Serviceable)",
        voucherCount: 0,
        totalUnits: 0,
        totalValuation: 0,
        materials: {},
      },
      CONDITIONALLY_ACCEPTED: {
        condition: "CONDITIONALLY ACCEPTED (Refurbishable / Secondary)",
        voucherCount: 0,
        totalUnits: 0,
        totalValuation: 0,
        materials: {},
      },
      REJECTED: {
        condition: "REJECTED (Scrap / Defective / Salvage)",
        voucherCount: 0,
        totalUnits: 0,
        totalValuation: 0,
        materials: {},
      },
    };

    filteredData.forEach((tx) => {
      const cond = tx.inspectionStatus || "PASSED";
      if (!groups[cond]) {
        groups[cond] = {
          condition: cond,
          voucherCount: 0,
          totalUnits: 0,
          totalValuation: 0,
          materials: {},
        };
      }

      groups[cond].voucherCount += 1;
      groups[cond].totalUnits += tx.quantity;
      groups[cond].totalValuation += tx.totalPrice;

      if (!groups[cond].materials[tx.materialId]) {
        groups[cond].materials[tx.materialId] = {
          name: tx.materialName,
          code: tx.materialCode,
          qty: 0,
          value: 0,
        };
      }
      groups[cond].materials[tx.materialId].qty += tx.quantity;
      groups[cond].materials[tx.materialId].value += tx.totalPrice;
    });

    return Object.values(groups).filter((g) => g.voucherCount > 0);
  }, [filteredData]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const records = filteredData.map((tx) => ({
      voucherNo: tx.voucherNo,
      date: tx.date,
      dateEth: tx.dateEth,
      projectCode: tx.projectCode,
      projectName: tx.projectName,
      projectLocation: tx.projectLocation,
      storeName: tx.storeName,
      storeLocation: tx.storeLocation,
      materialCode: tx.materialCode,
      materialName: tx.materialName,
      category: tx.category,
      uom: tx.uom,
      quantity: tx.quantity,
      unitPrice: tx.unitPrice,
      totalPrice: tx.totalPrice,
      inspectionStatus: tx.inspectionStatus,
      inspectedBy: tx.inspectedBy,
      receivedByName: tx.receivedByName,
      status: tx.status,
      remarks: tx.remarks,
    }));

    const reportData: OF020SRVReportData = {
      companyName: company.name,
      reportTitle: "STORE RETURN VOUCHER & RESTOCKING DOSSIER",
      formRef: "OF/AGA/MAT/020",
      modelCode: "MODEL 20 (SRV)",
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

    const xml = buildOF020SRVExcelXml(reportData);
    const dateStr = new Date().toISOString().split("T")[0];
    downloadStyledExcelFile(xml, `AGA_OF020_MODEL20_SRV_${dateStr}.xls`);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20">
              Form Ref: OF/AGA/MAT/020 &bull; Standard Model: MODEL 20 (SRV)
            </span>
            <span className="px-2 py-0.5 rounded-full text-2xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
              FDRE PPA / MoF Restitution Directives
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-1 tracking-tight">
            Store Return Voucher &amp; Restocking Dossier
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
            የዕቃ መመለሻና የክምችት ገቢ ማረጋገጫ ሰነድ &bull; Official Store Return Voucher (Model 20),
            site surplus restitution, QC salvage condition grading, work-in-progress (WIP) cost crediting, and 5-tier statutory return governance matrix.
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            Print Active Model 20
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              SRV Restitutions
            </span>
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <RotateCcw className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.totalVouchers}
            </span>
            <span className="text-xs text-gray-500">Model 20 Returns</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>
              <b className="text-emerald-600 dark:text-emerald-400">{metrics.totalApproved}</b> Restocked
            </span>
            <span>
              <b className="text-purple-600 dark:text-purple-400">
                {metrics.totalVouchers - metrics.totalApproved}
              </b>{" "}
              In Inspection
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Units Restocked
            </span>
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.totalQuantity.toLocaleString()}
            </span>
            <span className="text-xs text-gray-500">Units Restituted</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Surplus, Scaffolding &amp; Tools</span>
            <span className="text-blue-600 font-semibold">100% Checked</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              WIP Restitution Credit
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
            <span>Credited to Project Accounts</span>
            <span className="text-emerald-600">GL Inventory Debit</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Site &amp; Warehouse Reach
            </span>
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Warehouse className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.distinctProjects} Sites
            </span>
            <span className="text-xs text-gray-500">&bull; {metrics.distinctStores} Stores</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Central &amp; Regional Stores</span>
            <span className="text-indigo-600 font-semibold">Asset Safe-Custody</span>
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
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 1: SRV Master Restitution Registry ({filteredData.length})
          </button>
          <button
            onClick={() => setActiveTab("projects")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "projects"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 2: Project Restitution &amp; Cost Credit Schedules
          </button>
          <button
            onClick={() => setActiveTab("quality")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "quality"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 3: Restocking Condition &amp; Salvage Quality Analysis
          </button>
          <button
            onClick={() => setActiveTab("certificate")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "certificate"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 4: Official Dual-Language Model 20 Certificate
          </button>
        </div>

        {/* Certificate Voucher Selector */}
        {activeTab === "certificate" && (
          <div className="flex items-center gap-2">
            <span className="text-2xs font-bold uppercase text-gray-500">Select SRV:</span>
            <select
              value={activeVoucher?.id || ""}
              onChange={(e) => setActiveVoucherId(e.target.value)}
              className="text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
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
                placeholder="Search SRV #, material, code, project, store, remarks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Returning Project Filter */}
            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Returning Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Destination Store Filter */}
            <div>
              <select
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Receiving Stores</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Condition Filter */}
            <div>
              <select
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All QC Conditions</option>
                <option value="PASSED">Passed / Serviceable</option>
                <option value="CONDITIONALLY_ACCEPTED">Conditionally Accepted</option>
                <option value="REJECTED">Rejected / Salvage</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: SRV MASTER RESTITUTION REGISTRY */}
      {activeTab === "registry" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">SRV Voucher &amp; Date</th>
                  <th className="py-3 px-4">Returning Project &amp; Receiving Store</th>
                  <th className="py-3 px-4">Material Code &amp; Description</th>
                  <th className="py-3 px-4 text-center">UOM</th>
                  <th className="py-3 px-4 text-right">Returned Qty</th>
                  <th className="py-3 px-4 text-right">Unit Cost (ETB)</th>
                  <th className="py-3 px-4 text-right">Restitution Valuation</th>
                  <th className="py-3 px-4 text-center">QC Condition</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-gray-400">
                      No Model 20 store return records found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-black text-purple-600 dark:text-purple-400">
                          {tx.voucherNo}
                        </div>
                        <div className="text-2xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          {tx.date} &bull; {tx.dateEth}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-blue-500" />
                          {tx.projectName} ({tx.projectCode})
                        </div>
                        <div className="text-2xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Warehouse className="w-3 h-3 text-purple-500" />
                          {tx.storeName}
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
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-3xs font-black uppercase tracking-wider ${
                            tx.inspectionStatus === "PASSED"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                              : tx.inspectionStatus === "CONDITIONALLY_ACCEPTED"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                              : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                          }`}
                        >
                          {tx.inspectionStatus.replace("_", " ")}
                        </span>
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
                            title="Inspect complete voucher lineage & return condition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setActiveVoucherId(tx.id);
                              setActiveTab("certificate");
                            }}
                            className="p-1.5 text-gray-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Open Model 20 Print Certificate"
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

      {/* TAB 2: PROJECT RESTITUTION & COST CREDIT SCHEDULES */}
      {activeTab === "projects" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                Project Surplus Restitution &amp; WIP Cost Credit Schedules
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                Auditing material returns credited against project work-in-progress cost centers.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-gray-500">
              {projectRestitutions.length} Returning Sites
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Returning Project</th>
                  <th className="py-3 px-4">Jobsite Location</th>
                  <th className="py-3 px-4 text-center">SRV Count</th>
                  <th className="py-3 px-4 text-right">Total Units Restocked</th>
                  <th className="py-3 px-4 text-right">WIP Credit Value (ETB)</th>
                  <th className="py-3 px-4">Top Returned Categories</th>
                  <th className="py-3 px-4 text-right">Share of Restitution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {projectRestitutions.map((p) => {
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
                        {p.location || "Project Site"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">
                        {p.voucherCount} Returns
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
                      <td className="py-3 px-4 text-right font-mono font-bold text-purple-600 dark:text-purple-400">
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

      {/* TAB 3: RESTOCKING CONDITION & SALVAGE QUALITY ANALYSIS */}
      {activeTab === "quality" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                Restocking Condition &amp; Salvage Material Quality Analysis
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                Auditing returned inventory by serviceability condition, grading status, and salvage recovery value.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl text-2xs font-bold bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20">
              QC Grading Standards
            </span>
          </div>

          <div className="p-6 space-y-6">
            {qualityConditions.map((g) => (
              <div
                key={g.condition}
                className="bg-gray-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-gray-200 dark:border-slate-700 space-y-4"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-gray-200 dark:border-slate-700 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                      <ClipboardCheck className="w-5 h-5" />
                    </span>
                    <div>
                      <h4 className="text-sm font-black text-gray-900 dark:text-white">
                        {g.condition}
                      </h4>
                      <p className="text-2xs text-gray-500">Quality Inspection Classification</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono">
                    <div>
                      <span className="text-gray-500">Vouchers: </span>
                      <b className="text-gray-900 dark:text-white">{g.voucherCount} SRVs</b>
                    </div>
                    <div>
                      <span className="text-gray-500">Total Units: </span>
                      <b className="text-gray-900 dark:text-white">{g.totalUnits.toLocaleString()}</b>
                    </div>
                    <div>
                      <span className="text-gray-500">Recovery Value: </span>
                      <b className="text-emerald-600 dark:text-emerald-400">
                        {formatETB(g.totalValuation)}
                      </b>
                    </div>
                  </div>
                </div>

                {/* Materials Breakdown */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-2xs">
                    <thead className="text-gray-500 uppercase border-b border-gray-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2 px-3">Item Code</th>
                        <th className="py-2 px-3">Material Description</th>
                        <th className="py-2 px-3 text-right">Restocked Qty</th>
                        <th className="py-2 px-3 text-right">Valuation (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-slate-700 font-mono">
                      {Object.values(g.materials).map((m) => (
                        <tr key={m.code}>
                          <td className="py-2 px-3 text-purple-600 dark:text-purple-400 font-bold">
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

      {/* TAB 4: OFFICIAL DUAL-LANGUAGE MODEL 20 CERTIFICATE */}
      {activeTab === "certificate" && activeVoucher && (
        <div className="space-y-4">
          {/* Action Bar (Print Only Hidden) */}
          <div className="flex items-center justify-between bg-purple-50 dark:bg-purple-950/30 p-4 rounded-2xl border border-purple-200 dark:border-purple-800 print:hidden">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-purple-600 text-white shadow-xs">
                <FileCheck className="w-5 h-5" />
              </span>
              <div>
                <h4 className="text-xs font-black text-purple-900 dark:text-purple-300">
                  Model 20 Official Store Return Voucher (ሞዴል 20 የዕቃ መመለሻ ሰነድ)
                </h4>
                <p className="text-2xs text-purple-700 dark:text-purple-400">
                  Dual-language legal store return voucher conforming to FDRE Ministry of Finance &amp; PPA directives.
                </p>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Official Model 20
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
                    FORM OF/AGA/MAT/020
                  </div>
                  <div className="text-2xs font-bold text-slate-600 mt-1 uppercase">
                    STANDARD MODEL: MODEL 20 (SRV)
                  </div>
                  <div className="text-2xs text-slate-500">
                    FDRE Ministry of Finance &bull; PPA Store Standards
                  </div>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center mt-6">
                <h1 className="text-lg sm:text-xl font-black uppercase tracking-wider text-slate-900">
                  OFFICIAL STORE RETURN VOUCHER (SRV)
                </h1>
                <p className="text-xs font-bold text-slate-700 mt-0.5">
                  የዕቃ መመለሻ ደረሰኝ (ሞዴል 20)
                </p>
              </div>
            </div>

            {/* Document Metadata Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              {/* Left Column: Returning Project */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  I. Returning Project Site &bull; ዕቃው የተመለሰበት ፕሮጀክት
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
                  <span className="text-slate-600">Voucher No (የሰነድ ቁጥር):</span>
                  <span className="font-mono font-black text-purple-800">{activeVoucher.voucherNo}</span>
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

              {/* Right Column: Receiving Warehouse Store */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  II. Receiving Warehouse Store &bull; ዕቃው የገባበት መጋዘን
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Receiving Store:</span>
                  <span className="font-bold text-slate-900">{activeVoucher.storeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Store Location:</span>
                  <span className="text-slate-800">{activeVoucher.storeLocation}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Received By (Store Keeper):</span>
                  <span className="font-semibold text-slate-900">{activeVoucher.receivedByName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">QC Inspection Status:</span>
                  <span className="font-bold text-emerald-800 font-mono">
                    {activeVoucher.inspectionStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Inspected By:</span>
                  <span className="text-slate-800">{activeVoucher.inspectedBy}</span>
                </div>
              </div>
            </div>

            {/* Schedule of Returned Materials */}
            <div>
              <div className="text-2xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                III. Schedule of Returned Materials &bull; የተመለሱ ዕቃዎች ዝርዝር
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
                    <th className="p-2 border-r border-slate-300 w-32 text-right">Total Price (ETB)</th>
                    <th className="p-2 w-28 text-center">QC Condition</th>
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
                    <td className="p-2.5 border-r border-slate-200 text-right font-mono font-bold text-slate-900">
                      {formatETB(activeVoucher.totalPrice)}
                    </td>
                    <td className="p-2.5 text-center font-mono font-bold text-emerald-800 text-2xs">
                      {activeVoucher.inspectionStatus}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Financial Summary & Words */}
            <div className="flex justify-end">
              <div className="w-80 space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Total Units Returned:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {activeVoucher.quantity.toLocaleString()} {activeVoucher.uom}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 bg-slate-50 px-2 rounded-md border border-slate-300">
                  <span className="font-black text-slate-950">
                    WIP Restitution Valuation (ጠቅላላ ዋጋ):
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

            {/* Reason & QC Remarks Notice */}
            <div className="text-2xs text-slate-600 space-y-1 border-t border-slate-300 pt-3 leading-relaxed">
              <div className="font-bold text-slate-800 uppercase">
                IV. Reason for Return &amp; QC Condition Inspection (የተመላሽ ምክንያትና የጥራት ማረጋገጫ):
              </div>
              <p>
                {activeVoucher.remarks ||
                  "Surplus construction material returned from project site upon completion of structural phase. Materials inspected for physical integrity, graded, and restocked into active warehouse bins with corresponding cost credit to project WIP."}
              </p>
            </div>

            {/* 5-Tier Statutory Warehouse Return Approval Matrix */}
            <div className="border-t-2 border-slate-900 pt-4">
              <div className="text-center font-bold text-2xs uppercase tracking-wider text-slate-700 mb-3">
                V. Statutory 5-Tier Store Restitution Matrix &bull; የኃላፊዎች ማረጋገጫና ፊርማ
              </div>
              <div className="grid grid-cols-5 gap-2 text-center text-2xs">
                {/* Signatory 1 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">1. RETURNED BY</div>
                    <div className="text-slate-500">Site Engineer / Foreman</div>
                    <div className="text-2xs text-slate-400">ዕቃውን የመለሰው</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 2 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">2. INSPECTED BY</div>
                    <div className="text-slate-500">Site QC Inspector</div>
                    <div className="text-2xs text-slate-400">የመረመረው የጥራት ኃላፊ</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 3 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">3. RESTOCKED BY</div>
                    <div className="text-slate-500">Store Keeper</div>
                    <div className="text-2xs text-slate-400">ተቀብሎ ያከማቸው ሹም</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 4 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">4. AUDITED &amp; CREDITED</div>
                    <div className="text-slate-500">Cost QS / Controller</div>
                    <div className="text-2xs text-slate-400">የመረመረው አካውንታንት</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 5 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">5. APPROVED BY</div>
                    <div className="text-slate-500">Project / Warehouse Mgr</div>
                    <div className="text-2xs text-slate-400">ያጸደቀው ሥራ አስኪያጅ</div>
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
                    SRV-HASH: {activeVoucher.id.substring(0, 18).toUpperCase()}
                  </div>
                  <div>Verify: ERP Inventory Audit Portal &bull; Form Ref: OF/AGA/MAT/020</div>
                </div>
              </div>
              <div className="text-right">
                <div>Original: Returning Site / Duplicate: Accounts / Triplicate: Store Master</div>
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
                <span className="text-2xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  Model 20 SRV Inspection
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
              <div className="text-2xs text-gray-400 uppercase font-bold">Restocked Material</div>
              <div className="font-bold text-base text-gray-900 dark:text-white">
                {inspectVoucher.materialName}
              </div>
              <div className="text-gray-500 font-mono">
                Code: <b>{inspectVoucher.materialCode}</b> &bull; Category: {inspectVoucher.category}
              </div>
            </div>

            {/* Valuation Card */}
            <div className="bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200 dark:border-purple-900 space-y-2 text-xs">
              <div className="text-2xs text-purple-700 dark:text-purple-400 uppercase font-bold">
                Restitution Valuation &amp; WIP Credit
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Returned Quantity:</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {inspectVoucher.quantity.toLocaleString()} {inspectVoucher.uom}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Unit Cost Valuation:</span>
                <span className="font-mono text-gray-900 dark:text-white">
                  {formatETB(inspectVoucher.unitPrice)}
                </span>
              </div>
              <div className="flex justify-between font-black text-emerald-700 dark:text-emerald-400 pt-2 border-t border-purple-200 dark:border-purple-900">
                <span>Total WIP Credit Valuation:</span>
                <span className="font-mono text-base">{formatETB(inspectVoucher.totalPrice)}</span>
              </div>
            </div>

            {/* Logistics & Project Destination */}
            <div className="space-y-2 text-xs">
              <h4 className="text-2xs font-black uppercase tracking-wider text-gray-500">
                Restitution Lineage &amp; QC Details
              </h4>
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Returning Project:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {inspectVoucher.projectName} ({inspectVoucher.projectCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Receiving Store:</span>
                  <span className="font-semibold">{inspectVoucher.storeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Store Keeper (Receiver):</span>
                  <span>{inspectVoucher.receivedByName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">QC Condition:</span>
                  <span className="font-semibold text-emerald-600">{inspectVoucher.inspectionStatus}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Inspected By:</span>
                  <span>{inspectVoucher.inspectedBy}</span>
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
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors text-center"
              >
                Open Official Model 20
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
