"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  ArrowRightLeft,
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
  ArrowRight,
  Navigation,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF021STVExcelXml,
  downloadStyledExcelFile,
  OF021STVReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF021STV {
  id: string;
  voucherNo: string;
  date: string;
  dateEth: string;
  sourceStoreId: string;
  sourceStoreName: string;
  sourceStoreLocation: string;
  destinationStoreId: string;
  destinationStoreName: string;
  destinationStoreLocation: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  projectLocation: string;
  materialId: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantityDispatched: number;
  quantityReceived: number;
  unitPrice: number;
  totalPrice: number;
  carrierPlate: string;
  driverName: string;
  waybillNo: string;
  gatePassNo: string;
  inspectionStatus: string;
  inspectedBy: string;
  issuedById: string | null;
  issuedByName: string;
  status: string;
  remarks: string;
}

interface OF021ClientViewProps {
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
  initialData: SerializedOF021STV[];
  stores: Array<{ id: string; name: string; location: string | null }>;
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  selectedVoucherId: string | null;
}

export function OF021ClientView({
  company,
  initialData,
  stores,
  projects,
  selectedVoucherId,
}: OF021ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"registry" | "routes" | "reconciliation" | "certificate">(
    selectedVoucherId ? "certificate" : "registry"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSourceStore, setSelectedSourceStore] = useState("ALL");
  const [selectedDestStore, setSelectedDestStore] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedQCStatus, setSelectedQCStatus] = useState("ALL");
  const [activeVoucherId, setActiveVoucherId] = useState<string | null>(
    selectedVoucherId || (initialData.length > 0 ? initialData[0].id : null)
  );
  const [inspectVoucher, setInspectVoucher] = useState<SerializedOF021STV | null>(null);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return initialData.filter((tx) => {
      if (selectedSourceStore !== "ALL" && tx.sourceStoreId !== selectedSourceStore) return false;
      if (selectedDestStore !== "ALL" && tx.destinationStoreId !== selectedDestStore) return false;
      if (selectedProject !== "ALL" && tx.projectId !== selectedProject) return false;
      if (selectedCategory !== "ALL" && tx.category !== selectedCategory) return false;
      if (selectedQCStatus !== "ALL" && tx.inspectionStatus !== selectedQCStatus) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const match =
          tx.voucherNo.toLowerCase().includes(query) ||
          tx.materialCode.toLowerCase().includes(query) ||
          tx.materialName.toLowerCase().includes(query) ||
          tx.sourceStoreName.toLowerCase().includes(query) ||
          tx.destinationStoreName.toLowerCase().includes(query) ||
          tx.projectName.toLowerCase().includes(query) ||
          tx.carrierPlate.toLowerCase().includes(query) ||
          tx.driverName.toLowerCase().includes(query) ||
          tx.waybillNo.toLowerCase().includes(query) ||
          tx.gatePassNo.toLowerCase().includes(query) ||
          tx.inspectedBy.toLowerCase().includes(query);
        if (!match) return false;
      }
      return true;
    });
  }, [
    initialData,
    selectedSourceStore,
    selectedDestStore,
    selectedProject,
    selectedCategory,
    selectedQCStatus,
    searchQuery,
  ]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    initialData.forEach((tx) => {
      if (tx.category) set.add(tx.category);
    });
    return Array.from(set).sort();
  }, [initialData]);

  // Executive KPIs
  const kpis = useMemo(() => {
    const totalVouchers = filteredData.length;
    const totalDispatchedQty = filteredData.reduce((acc, tx) => acc + tx.quantityDispatched, 0);
    const totalReceivedQty = filteredData.reduce((acc, tx) => acc + tx.quantityReceived, 0);
    const totalValue = filteredData.reduce((acc, tx) => acc + tx.totalPrice, 0);

    const sourceStoresSet = new Set(filteredData.map((tx) => tx.sourceStoreId));
    const destStoresSet = new Set(filteredData.map((tx) => tx.destinationStoreId));

    const passedCount = filteredData.filter((tx) => tx.inspectionStatus === "PASSED").length;
    const conditionalCount = filteredData.filter(
      (tx) => tx.inspectionStatus === "CONDITIONALLY_ACCEPTED"
    ).length;
    const rejectedCount = filteredData.filter((tx) => tx.inspectionStatus === "REJECTED").length;

    return {
      totalVouchers,
      totalDispatchedQty,
      totalReceivedQty,
      totalValue,
      distinctSources: sourceStoresSet.size,
      distinctDests: destStoresSet.size,
      passedCount,
      conditionalCount,
      rejectedCount,
    };
  }, [filteredData]);

  // Active Voucher for Certificate
  const activeVoucher = useMemo(() => {
    if (!activeVoucherId) return filteredData[0] || initialData[0] || null;
    return (
      initialData.find((tx) => tx.id === activeVoucherId) ||
      filteredData[0] ||
      initialData[0] ||
      null
    );
  }, [activeVoucherId, filteredData, initialData]);

  // Grouped Routes Flow
  const routesSummary = useMemo(() => {
    const routeMap = new Map<
      string,
      {
        source: string;
        destination: string;
        count: number;
        totalQty: number;
        totalValue: number;
        materials: Set<string>;
        trucks: Set<string>;
      }
    >();

    filteredData.forEach((tx) => {
      const key = `${tx.sourceStoreName}__TO__${tx.destinationStoreName}`;
      const existing = routeMap.get(key) || {
        source: tx.sourceStoreName,
        destination: tx.destinationStoreName,
        count: 0,
        totalQty: 0,
        totalValue: 0,
        materials: new Set<string>(),
        trucks: new Set<string>(),
      };
      existing.count += 1;
      existing.totalQty += tx.quantityDispatched;
      existing.totalValue += tx.totalPrice;
      existing.materials.add(tx.materialName);
      if (tx.carrierPlate) existing.trucks.add(tx.carrierPlate);
      routeMap.set(key, existing);
    });

    return Array.from(routeMap.values()).sort((a, b) => b.totalValue - a.totalValue);
  }, [filteredData]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const sourceStoreName =
      selectedSourceStore === "ALL"
        ? "All Origin Stores"
        : stores.find((s) => s.id === selectedSourceStore)?.name || selectedSourceStore;
    const destStoreName =
      selectedDestStore === "ALL"
        ? "All Target Stores"
        : stores.find((s) => s.id === selectedDestStore)?.name || selectedDestStore;
    const projectName =
      selectedProject === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProject)?.name || selectedProject;

    const reportData: OF021STVReportData = {
      companyName: company.name,
      reportTitle: "Inter-Store Transfer Voucher & Logistics Register",
      formRef: "OF/AGA/MAT/021",
      modelCode: "MODEL 21 (ISTV / STV)",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "Fiscal Year 2026/2018 E.C.",
      filterSourceStore: sourceStoreName,
      filterDestinationStore: destStoreName,
      filterProject: projectName,
      filterCategory: selectedCategory === "ALL" ? "All Categories" : selectedCategory,
      totalVouchers: kpis.totalVouchers,
      totalDispatchedQty: kpis.totalDispatchedQty,
      totalReceivedQty: kpis.totalReceivedQty,
      totalValue: kpis.totalValue,
      distinctSourceStores: kpis.distinctSources,
      distinctDestStores: kpis.distinctDests,
      records: filteredData.map((tx) => ({
        voucherNo: tx.voucherNo,
        date: tx.date,
        dateEth: tx.dateEth,
        sourceStoreName: tx.sourceStoreName,
        sourceStoreLocation: tx.sourceStoreLocation,
        destinationStoreName: tx.destinationStoreName,
        destinationStoreLocation: tx.destinationStoreLocation,
        projectName: tx.projectName,
        projectCode: tx.projectCode,
        materialCode: tx.materialCode,
        materialName: tx.materialName,
        category: tx.category,
        uom: tx.uom,
        quantityDispatched: tx.quantityDispatched,
        quantityReceived: tx.quantityReceived,
        unitPrice: tx.unitPrice,
        totalPrice: tx.totalPrice,
        carrierPlate: tx.carrierPlate,
        driverName: tx.driverName,
        waybillNo: tx.waybillNo,
        inspectionStatus: tx.inspectionStatus,
        inspectedBy: tx.inspectedBy,
        issuedByName: tx.issuedByName,
        status: tx.status,
        remarks: tx.remarks,
      })),
    };

    const xml = buildOF021STVExcelXml(reportData);
    downloadStyledExcelFile(
      xml,
      `OF-021_Model_21_InterStore_Transfer_Register_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 print:p-0 print:bg-white print:text-black">
      {/* Top Header & Navigation */}
      <div className="max-w-7xl mx-auto mb-6 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Link
              href="/materials/inventory"
              className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              title="Return to Inventory Hub"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                  OF/AGA/MAT/021
                </span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  FDRE PPA / MOF MODEL 21
                </span>
                <span className="text-xs font-mono text-slate-500">የዕቃ ማስተላለፊያ ደረሰኝ</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                <ArrowRightLeft className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                Inter-Store Transfer Voucher & Logistics Dossier
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Multi-Warehouse Logistics Dispatch, Custody Transfer & Joint Storekeeper Acceptance
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
              title="Export styled Excel workbook conforming to FDRE Model 21 specification"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Styled Excel</span>
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 text-white dark:bg-slate-700 dark:hover:bg-slate-600 hover:bg-slate-900 transition shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Dossier</span>
            </button>
          </div>
        </div>

        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Transfer Vouchers</span>
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {kpis.totalVouchers}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>100% Certified ISTV Vouchers</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Dispatched Quantity</span>
              <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Boxes className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {kpis.totalDispatchedQty.toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <Truck className="w-3.5 h-3.5" />
              <span>Units Transferred in Good Order</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Transferred Book Value</span>
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatETB(kpis.totalValue)}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <Scale className="w-3.5 h-3.5" />
              <span>Inventory Capital Transferred</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Logistics Network</span>
              <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <Warehouse className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
              {kpis.distinctSources} Origin &rarr; {kpis.distinctDests} Target
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <Navigation className="w-3.5 h-3.5" />
              <span>Depot-to-Site & Site-to-Site Routes</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Multi-Filter Controls */}
        <div className="mt-6 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                onClick={() => setActiveTab("registry")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "registry"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Transfer Registry ({filteredData.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("routes")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "routes"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>Transfer Routes & Flow ({routesSummary.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("reconciliation")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "reconciliation"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Store Balance & Custody Audit</span>
              </button>
              <button
                onClick={() => setActiveTab("certificate")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "certificate"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Official Model 21 Certificate</span>
              </button>
            </div>

            {activeTab === "certificate" && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Select Voucher:</span>
                <select
                  value={activeVoucher?.id || ""}
                  onChange={(e) => setActiveVoucherId(e.target.value)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {initialData.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.voucherNo} • {v.materialName} ({v.quantityDispatched} {v.uom})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Search & Dynamic Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search voucher, material, truck, driver, plate..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div>
              <select
                value={selectedSourceStore}
                onChange={(e) => setSelectedSourceStore(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">Origin Store: All</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedDestStore}
                onChange={(e) => setSelectedDestStore(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">Target Store: All</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">Project: All</option>
                {projects.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.code} - {pr.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedQCStatus}
                onChange={(e) => setSelectedQCStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">QC Condition: All</option>
                <option value="PASSED">PASSED (Good)</option>
                <option value="CONDITIONALLY_ACCEPTED">CONDITIONAL</option>
                <option value="REJECTED">REJECTED</option>
              </select>
              {(selectedSourceStore !== "ALL" ||
                selectedDestStore !== "ALL" ||
                selectedProject !== "ALL" ||
                selectedQCStatus !== "ALL" ||
                searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedSourceStore("ALL");
                    setSelectedDestStore("ALL");
                    setSelectedProject("ALL");
                    setSelectedCategory("ALL");
                    setSelectedQCStatus("ALL");
                    setSearchQuery("");
                  }}
                  className="p-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Reset filters"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="max-w-7xl mx-auto">
        {/* TAB 1: Transfer Registry */}
        {activeTab === "registry" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Inter-Store Material Dispatch & Receipt Ledger
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Showing {filteredData.length} authenticated Model 21 transfer transactions
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                  <Warehouse className="w-3 h-3" />
                  Dual Warehouse Custody
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 w-10 text-center">#</th>
                    <th className="py-3 px-3">Voucher No</th>
                    <th className="py-3 px-3">Date (G.C / E.C)</th>
                    <th className="py-3 px-3">Origin Store</th>
                    <th className="py-3 px-3">Destination Store</th>
                    <th className="py-3 px-3">Receiving Project</th>
                    <th className="py-3 px-3">Material & Category</th>
                    <th className="py-3 px-3 text-right">Dispatched Qty</th>
                    <th className="py-3 px-3 text-right">Unit Price</th>
                    <th className="py-3 px-3 text-right">Total Value (ETB)</th>
                    <th className="py-3 px-3">Transport / Plate</th>
                    <th className="py-3 px-3 text-center">QC Status</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-8 text-center text-slate-400">
                        No inter-store transfer transactions matching current filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((tx, idx) => (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 text-center text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => {
                              setActiveVoucherId(tx.id);
                              setActiveTab("certificate");
                            }}
                            className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                          >
                            <span>{tx.voucherNo}</span>
                          </button>
                          <span className="text-[10px] text-slate-400 font-mono block">
                            {tx.waybillNo}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {tx.date}
                          </div>
                          <div className="text-[10px] text-slate-500">{tx.dateEth}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {tx.sourceStoreName}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" />
                            {tx.sourceStoreLocation}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {tx.destinationStoreName}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" />
                            {tx.destinationStoreLocation}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {tx.projectName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {tx.projectCode}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {tx.materialName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {tx.materialCode} • {tx.category}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white">
                          {tx.quantityDispatched.toLocaleString()} {tx.uom}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {formatETB(tx.unitPrice)}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {formatETB(tx.totalPrice)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1">
                            <Truck className="w-3 h-3 text-slate-400" />
                            <span>{tx.carrierPlate}</span>
                          </div>
                          <div className="text-[10px] text-slate-400">{tx.driverName}</div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              tx.inspectionStatus === "PASSED"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : tx.inspectionStatus === "CONDITIONALLY_ACCEPTED"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            }`}
                          >
                            {tx.inspectionStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectVoucher(tx)}
                              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                              title="Inspect Voucher Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setActiveVoucherId(tx.id);
                                setActiveTab("certificate");
                              }}
                              className="p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                              title="View Model 21 Certificate"
                            >
                              <FileCheck className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredData.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                      <td colSpan={7} className="py-3 px-3 text-right uppercase text-slate-600 dark:text-slate-300">
                        Total Ledger Summary:
                      </td>
                      <td className="py-3 px-3 text-right text-slate-900 dark:text-white">
                        {kpis.totalDispatchedQty.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-center text-slate-400">—</td>
                      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400">
                        {formatETB(kpis.totalValue)}
                      </td>
                      <td colSpan={3} className="py-3 px-3 text-center text-xs text-slate-500">
                        {kpis.totalVouchers} Authenticated Transfers
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Transfer Routes & Logistics Flow */}
        {activeTab === "routes" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {routesSummary.map((route, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
                      <span className="uppercase tracking-wider">Route #{idx + 1}</span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 font-bold">
                        {route.count} Dispatches
                      </span>
                    </div>

                    <div className="space-y-3 my-3">
                      <div className="flex items-start gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-1 shrink-0" />
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 uppercase">
                            Origin Store
                          </div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {route.source}
                          </div>
                        </div>
                      </div>

                      <div className="pl-1 border-l-2 border-dashed border-slate-300 dark:border-slate-700 ml-1 py-1">
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 my-0.5" />
                      </div>

                      <div className="flex items-start gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 uppercase">
                            Target Store
                          </div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {route.destination}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Transferred Volume:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {route.totalQty.toLocaleString()} units
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Total Transferred Value:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {formatETB(route.totalValue)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Fleet Active on Route:</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {Array.from(route.trucks).join(", ") || "TNT Dedicated Fleet"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-1">Materials Moved:</span>
                    <div className="flex flex-wrap gap-1">
                      {Array.from(route.materials).map((mat, mIdx) => (
                        <span
                          key={mIdx}
                          className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                        >
                          {mat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Store Reconciliation & Custody Audit */}
        {activeTab === "reconciliation" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Scale className="w-4 h-4 text-blue-600" />
                  Dual-Store Ledger Debit/Credit Reconciliation
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Under FDRE Ministry of Finance store procedures, each Model 21 ISTV performs a
                  simultaneous Credit to the Issuing Warehouse Bin Card and Debit to the Receiving
                  Warehouse Bin Card.
                </p>

                <div className="space-y-3">
                  {stores.map((s) => {
                    const originating = filteredData.filter((tx) => tx.sourceStoreId === s.id);
                    const receiving = filteredData.filter((tx) => tx.destinationStoreId === s.id);

                    const outValue = originating.reduce((acc, tx) => acc + tx.totalPrice, 0);
                    const inValue = receiving.reduce((acc, tx) => acc + tx.totalPrice, 0);
                    const netTransfer = inValue - outValue;

                    return (
                      <div
                        key={s.id}
                        className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <span className="font-bold text-xs text-slate-900 dark:text-white">
                              {s.name}
                            </span>
                            <span className="text-[10px] text-slate-400 block">{s.location}</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-bold ${
                              netTransfer >= 0
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            Net: {formatETB(netTransfer)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase">
                              Outbound Transfer (Credit)
                            </span>
                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                              - {formatETB(outValue)} ({originating.length} vouchers)
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase">
                              Inbound Transfer (Debit)
                            </span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              + {formatETB(inValue)} ({receiving.length} vouchers)
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quality & Condition Inspection Breakdown */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Receiving Store Quality & Damage Acceptance Status
                </h3>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                    <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                      {kpis.passedCount}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 uppercase mt-0.5">
                      PASSED (Good)
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">100% Intact Packaging</div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                    <div className="text-lg font-bold text-amber-700 dark:text-amber-300">
                      {kpis.conditionalCount}
                    </div>
                    <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-200 uppercase mt-0.5">
                      CONDITIONAL
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Minor Transit Scuffs</div>
                  </div>
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                    <div className="text-lg font-bold text-rose-700 dark:text-rose-300">
                      {kpis.rejectedCount}
                    </div>
                    <div className="text-[11px] font-semibold text-rose-800 dark:text-rose-200 uppercase mt-0.5">
                      REJECTED
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Claim Carrier Insurance</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Statutory Compliance Sidebar */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-blue-600" />
                  Statutory Store Governance
                </h3>
                <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      FDRE MoF Model 21
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Public Property Administration Directive No. 43/2010 mandates Model 21 for
                      all inter-store asset movements across government and private contractors.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Gate Pass Integration
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      No material may leave any company depot without corresponding approved ISTV,
                      Carrier Waybill, and Security Gate Pass stamp.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Damage & Shortage Liability
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Any discrepancies between Dispatched and Received quantities are immediately
                      charged against carrier waybill liability.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Official Model 21 Certificate */}
        {activeTab === "certificate" && activeVoucher && (
          <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg print:shadow-none print:border-none print:p-0">
            {/* Certificate Printable Canvas */}
            <div className="border-2 border-slate-800 dark:border-slate-300 p-6 rounded-lg relative bg-white text-slate-900">
              {/* Document Header */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-800 gap-4">
                <div className="w-20">
                  <CompanyLogo className="w-16 h-16 object-contain" />
                </div>
                <div className="text-center flex-1">
                  <div className="text-base font-extrabold uppercase tracking-wide text-slate-900">
                    {company.name}
                  </div>
                  <div className="text-sm font-bold text-slate-800">{company.nameAmharic}</div>
                  <div className="text-xs font-semibold text-slate-700 mt-0.5">
                    {company.address} • Tel: {company.phone} • TIN: {company.tin} • VAT:{" "}
                    {company.vat}
                  </div>
                  <div className="mt-2 inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded">
                    INTER-STORE TRANSFER VOUCHER (ISTV) • የዕቃ ማስተላለፊያ ደረሰኝ
                  </div>
                  <div className="text-[11px] font-bold text-blue-900 mt-1">
                    FDRE MINISTRY OF FINANCE / PPA STANDARD MODEL 21 (ሞዴል 21)
                  </div>
                </div>
                <div className="w-24 text-right">
                  <div className="p-2 border border-slate-300 rounded inline-block bg-slate-50">
                    <QrCode className="w-16 h-16 text-slate-800" />
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 block text-center mt-1">
                    VERIFIED ISTV
                  </span>
                </div>
              </div>

              {/* Certificate Metadata Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-4 text-xs border-b border-slate-300">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Voucher No / የሰነድ ቁጥር:
                  </span>
                  <span className="font-mono font-bold text-sm text-blue-900">
                    {activeVoucher.voucherNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Dispatch Date / የቀን:
                  </span>
                  <span className="font-semibold text-slate-900">
                    {activeVoucher.date} ({activeVoucher.dateEth})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Waybill / Gate Pass:
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {activeVoucher.waybillNo} / {activeVoucher.gatePassNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Form Standard Reference:
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    OF/AGA/MAT/021 (MOD-21)
                  </span>
                </div>
              </div>

              {/* Origin Store & Destination Store Ribbon */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4 p-3.5 bg-slate-50 rounded-lg border border-slate-300 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-blue-950 uppercase text-[11px] mb-1">
                    <Warehouse className="w-3.5 h-3.5 text-blue-700" />
                    <span>Issuing Store (Origin) / የላከው መጋዘን:</span>
                  </div>
                  <div className="font-bold text-slate-900">{activeVoucher.sourceStoreName}</div>
                  <div className="text-[11px] text-slate-600">
                    Location: {activeVoucher.sourceStoreLocation}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Storekeeper: <strong>{activeVoucher.issuedByName}</strong>
                  </div>
                </div>

                <div className="border-t md:border-t-0 md:border-l border-slate-300 pt-2 md:pt-0 md:pl-4">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-950 uppercase text-[11px] mb-1">
                    <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Receiving Store & Project (Destination) / ተረካቢ መጋዘን:</span>
                  </div>
                  <div className="font-bold text-slate-900">
                    {activeVoucher.destinationStoreName}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Target Project: <strong>{activeVoucher.projectName}</strong> (
                    {activeVoucher.projectCode})
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Location: {activeVoucher.projectLocation}
                  </div>
                </div>
              </div>

              {/* Material Items Table */}
              <div className="my-4">
                <table className="w-full text-left border-collapse text-xs border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold uppercase text-[10px]">
                      <th className="p-2 border-r border-slate-300 text-center w-10">ተ.ቁ<br />#</th>
                      <th className="p-2 border-r border-slate-300">የዕቃው ኮድ<br />Item Code</th>
                      <th className="p-2 border-r border-slate-300">የዕቃው አይነትና ዝርዝር<br />Material Description & Specification</th>
                      <th className="p-2 border-r border-slate-300 text-center">መለኪያ<br />UOM</th>
                      <th className="p-2 border-r border-slate-300 text-right">የተላከው<br />Dispatched</th>
                      <th className="p-2 border-r border-slate-300 text-right">የተረከበው<br />Received</th>
                      <th className="p-2 border-r border-slate-300 text-right">ያንዱ ዋጋ<br />Unit Cost</th>
                      <th className="p-2 text-right">ጠቅላላ ዋጋ (ETB)<br />Total Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2.5 border-r border-slate-300 text-center font-mono">1</td>
                      <td className="p-2.5 border-r border-slate-300 font-mono font-bold text-slate-800">
                        {activeVoucher.materialCode}
                      </td>
                      <td className="p-2.5 border-r border-slate-300">
                        <div className="font-bold text-slate-900">{activeVoucher.materialName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          Category: {activeVoucher.category} • Inspection Status:{" "}
                          <span className="font-bold text-emerald-700">
                            {activeVoucher.inspectionStatus}
                          </span>
                        </div>
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-center font-mono">
                        {activeVoucher.uom}
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-bold">
                        {activeVoucher.quantityDispatched.toFixed(2)}
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-bold text-emerald-700">
                        {activeVoucher.quantityReceived.toFixed(2)}
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-mono">
                        {activeVoucher.unitPrice.toFixed(2)}
                      </td>
                      <td className="p-2.5 text-right font-bold text-slate-900">
                        {activeVoucher.totalPrice.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t-2 border-slate-400 font-bold">
                      <td colSpan={4} className="p-2.5 text-right border-r border-slate-300 uppercase">
                        ድምር ዋጋ / Total Transferred Amount:
                      </td>
                      <td className="p-2.5 text-right border-r border-slate-300">
                        {activeVoucher.quantityDispatched.toFixed(2)}
                      </td>
                      <td className="p-2.5 text-right border-r border-slate-300 text-emerald-700">
                        {activeVoucher.quantityReceived.toFixed(2)}
                      </td>
                      <td className="p-2.5 text-center border-r border-slate-300">—</td>
                      <td className="p-2.5 text-right font-bold text-emerald-800 text-sm">
                        {formatETB(activeVoucher.totalPrice)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Amount in Words (Bilingual) */}
              <div className="my-3 p-3 bg-slate-50 rounded border border-slate-300 text-xs space-y-1">
                <div>
                  <span className="font-bold text-slate-700">መጠኑ በፊደል: </span>
                  <span className="font-semibold text-slate-900">
                    {formatBirrInWordsAm(activeVoucher.totalPrice)}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Amount in Words: </span>
                  <span className="font-semibold text-slate-900 italic">
                    {formatBirrInWordsEn(activeVoucher.totalPrice)}
                  </span>
                </div>
              </div>

              {/* Transport Carrier & Logistics Information */}
              <div className="my-3 p-3 bg-slate-50 rounded border border-slate-300 text-xs grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Vehicle Plate No / የሰሌዳ ቁጥር:
                  </span>
                  <span className="font-bold text-slate-900 font-mono flex items-center gap-1.5 mt-0.5">
                    <Truck className="w-3.5 h-3.5 text-slate-600" />
                    {activeVoucher.carrierPlate}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Driver / Transporter / አጓጓዥ ሹፌር:
                  </span>
                  <span className="font-bold text-slate-900 mt-0.5 block">
                    {activeVoucher.driverName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    QC Inspection Verdict:
                  </span>
                  <span className="font-bold text-emerald-700 mt-0.5 block">
                    {activeVoucher.inspectionStatus} by {activeVoucher.inspectedBy}
                  </span>
                </div>
              </div>

              {/* 5-Tier Statutory Governance & Approval Matrix */}
              <div className="mt-6 pt-4 border-t-2 border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-center text-slate-800 mb-3">
                  FDRE PPA / MOF MODEL 21 • 5-TIER STATUTORY INTER-STORE TRANSFER & CUSTODY MATRIX
                </div>
                <div className="grid grid-cols-5 gap-2 text-[10px]">
                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">1. DISPATCHED BY</div>
                      <div className="text-slate-500 text-[9px]">የላከው መጋዘን ሹም</div>
                      <div className="font-semibold text-slate-900 mt-1">
                        {activeVoucher.issuedByName}
                      </div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: {activeVoucher.date}
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">2. TRANSPORTED BY</div>
                      <div className="text-slate-500 text-[9px]">አጓጓዥ ሹፌር</div>
                      <div className="font-semibold text-slate-900 mt-1">
                        {activeVoucher.driverName}
                      </div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Plate: {activeVoucher.carrierPlate}
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">3. RECEIVED BY</div>
                      <div className="text-slate-500 text-[9px]">የተረከበው መጋዘን ሹም</div>
                      <div className="font-semibold text-slate-900 mt-1">Site Storekeeper</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">4. AUDITED BY</div>
                      <div className="text-slate-500 text-[9px]">የቁሳቁስ ቁጥጥር/አካውንታንት</div>
                      <div className="font-semibold text-slate-900 mt-1">Material Controller</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">5. APPROVED BY</div>
                      <div className="text-slate-500 text-[9px]">የስምሪት ዳይሬክተር/ሥራ አስኪያጅ</div>
                      <div className="font-semibold text-slate-900 mt-1">Logistics Director</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>
                </div>
              </div>

              {/* Certificate Footer Note */}
              <div className="mt-4 pt-2 text-[9px] text-slate-500 text-center border-t border-slate-200">
                Official Document Control: Form OF/AGA/MAT/021 • Model 21 (ISTV) • TNT Construction
                &amp; Trading ERP Logistics &amp; Warehouse Subsystem. Generated in compliance with
                FDRE Public Procurement &amp; Property Administration Agency Regulations.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Flyout Inspection Drawer */}
      {inspectVoucher && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-6 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      OF/AGA/MAT/021
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {inspectVoucher.voucherNo}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                    Inter-Store Transfer Audit Inspection
                  </h3>
                </div>
                <button
                  onClick={() => setInspectVoucher(null)}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 space-y-4 text-xs">
                {/* Route Header */}
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Origin Warehouse:
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.sourceStoreName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Target Warehouse:
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.destinationStoreName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Receiving Project:
                    </span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {inspectVoucher.projectName} ({inspectVoucher.projectCode})
                    </span>
                  </div>
                </div>

                {/* Material Specification */}
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">
                    Material &amp; Value Specification
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Material Description:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.materialName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Item Code:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {inspectVoucher.materialCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Category & UOM:</span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {inspectVoucher.category} ({inspectVoucher.uom})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Dispatched Quantity:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.quantityDispatched} {inspectVoucher.uom}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Unit Price:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {formatETB(inspectVoucher.unitPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-1.5 font-bold">
                    <span className="text-slate-900 dark:text-white">Total Value:</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {formatETB(inspectVoucher.totalPrice)}
                    </span>
                  </div>
                </div>

                {/* Logistics & Carrier */}
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">
                    Logistics &amp; Transport Carrier
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Vehicle Plate:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.carrierPlate}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Driver:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {inspectVoucher.driverName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Waybill / Gate Pass:</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">
                      {inspectVoucher.waybillNo} / {inspectVoucher.gatePassNo}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Inspection & QC:</span>
                    <span className="font-bold text-emerald-600">
                      {inspectVoucher.inspectionStatus} by {inspectVoucher.inspectedBy}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Dispatched By:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {inspectVoucher.issuedByName}
                    </span>
                  </div>
                </div>

                {/* Remarks */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Transfer Remarks & Purpose
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 italic">
                    &ldquo;{inspectVoucher.remarks}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                onClick={() => setInspectVoucher(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close Drawer
              </button>
              <button
                onClick={() => {
                  setActiveVoucherId(inspectVoucher.id);
                  setActiveTab("certificate");
                  setInspectVoucher(null);
                }}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
              >
                Open Model 21 Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
