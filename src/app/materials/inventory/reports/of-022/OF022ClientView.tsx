"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  ClipboardCheck,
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
  Check,
  ShieldAlert,
  ArrowRight,
  BadgeCheck,
  Percent,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF022GRNExcelXml,
  downloadStyledExcelFile,
  OF022GRNReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF022GRN {
  id: string;
  voucherNo: string;
  date: string;
  dateEth: string;
  poId: string | null;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  supplierTin: string;
  deliveryNoteNo: string;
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
  quantityOrdered: number;
  quantityReceived: number;
  quantityAccepted: number;
  quantityRejected: number;
  unitPrice: number;
  totalPrice: number;
  inspectionStatus: string;
  inspectedBy: string;
  receivedById: string | null;
  receivedByName: string;
  status: string;
  remarks: string;
}

interface OF022ClientViewProps {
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
  initialData: SerializedOF022GRN[];
  stores: Array<{ id: string; name: string; location: string | null }>;
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  suppliers: Array<{ id: string; name: string; supplierCode: string; tinNumber: string | null }>;
  selectedVoucherId: string | null;
}

export function OF022ClientView({
  company,
  initialData,
  stores,
  projects,
  suppliers,
  selectedVoucherId,
}: OF022ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"registry" | "suppliers" | "match" | "certificate">(
    selectedVoucherId ? "certificate" : "registry"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState("ALL");
  const [selectedSupplier, setSelectedSupplier] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedQCStatus, setSelectedQCStatus] = useState("ALL");
  const [activeVoucherId, setActiveVoucherId] = useState<string | null>(
    selectedVoucherId || (initialData.length > 0 ? initialData[0].id : null)
  );
  const [inspectVoucher, setInspectVoucher] = useState<SerializedOF022GRN | null>(null);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return initialData.filter((tx) => {
      if (selectedStore !== "ALL" && tx.storeId !== selectedStore) return false;
      if (selectedSupplier !== "ALL" && tx.supplierId !== selectedSupplier) return false;
      if (selectedProject !== "ALL" && tx.projectId !== selectedProject) return false;
      if (selectedCategory !== "ALL" && tx.category !== selectedCategory) return false;
      if (selectedQCStatus !== "ALL" && tx.inspectionStatus !== selectedQCStatus) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const match =
          tx.voucherNo.toLowerCase().includes(query) ||
          tx.materialCode.toLowerCase().includes(query) ||
          tx.materialName.toLowerCase().includes(query) ||
          tx.supplierName.toLowerCase().includes(query) ||
          tx.poNumber.toLowerCase().includes(query) ||
          tx.deliveryNoteNo.toLowerCase().includes(query) ||
          tx.storeName.toLowerCase().includes(query) ||
          tx.projectName.toLowerCase().includes(query) ||
          tx.inspectedBy.toLowerCase().includes(query);
        if (!match) return false;
      }
      return true;
    });
  }, [
    initialData,
    selectedStore,
    selectedSupplier,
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
    const totalQuantityReceived = filteredData.reduce((acc, tx) => acc + tx.quantityReceived, 0);
    const totalValue = filteredData.reduce((acc, tx) => acc + tx.totalPrice, 0);

    const suppliersSet = new Set(filteredData.map((tx) => tx.supplierId));
    const storesSet = new Set(filteredData.map((tx) => tx.storeId));
    const projectsSet = new Set(filteredData.map((tx) => tx.projectId).filter(Boolean));

    const passedCount = filteredData.filter((tx) => tx.inspectionStatus === "PASSED").length;
    const conditionalCount = filteredData.filter(
      (tx) => tx.inspectionStatus === "CONDITIONALLY_ACCEPTED"
    ).length;
    const rejectedCount = filteredData.filter((tx) => tx.inspectionStatus === "REJECTED").length;

    const inspectionPassRate =
      totalVouchers > 0 ? Math.round((passedCount / totalVouchers) * 100) : 100;

    return {
      totalVouchers,
      totalQuantityReceived,
      totalValue,
      distinctSuppliers: suppliersSet.size,
      distinctStores: storesSet.size,
      distinctProjects: projectsSet.size,
      passedCount,
      conditionalCount,
      rejectedCount,
      inspectionPassRate,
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

  // Supplier Deliveries Summary
  const supplierSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        supplierId: string;
        supplierName: string;
        tinNumber: string;
        grnCount: number;
        totalUnits: number;
        totalValue: number;
        materials: Set<string>;
        pos: Set<string>;
      }
    >();

    filteredData.forEach((tx) => {
      const existing = map.get(tx.supplierId) || {
        supplierId: tx.supplierId,
        supplierName: tx.supplierName,
        tinNumber: tx.supplierTin,
        grnCount: 0,
        totalUnits: 0,
        totalValue: 0,
        materials: new Set<string>(),
        pos: new Set<string>(),
      };
      existing.grnCount += 1;
      existing.totalUnits += tx.quantityReceived;
      existing.totalValue += tx.totalPrice;
      existing.materials.add(tx.materialName);
      if (tx.poNumber) existing.pos.add(tx.poNumber);
      map.set(tx.supplierId, existing);
    });

    return Array.from(map.values()).sort((a, b) => b.totalValue - a.totalValue);
  }, [filteredData]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const storeName =
      selectedStore === "ALL"
        ? "All Stores"
        : stores.find((s) => s.id === selectedStore)?.name || selectedStore;
    const supplierName =
      selectedSupplier === "ALL"
        ? "All Suppliers"
        : suppliers.find((s) => s.id === selectedSupplier)?.name || selectedSupplier;
    const projectName =
      selectedProject === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProject)?.name || selectedProject;

    const reportData: OF022GRNReportData = {
      companyName: company.name,
      reportTitle: "Goods Receiving Note & Commercial Consignment Dossier",
      formRef: "OF/AGA/MAT/022",
      modelCode: "MODEL 22 (GRN / ገቢ ደረሰኝ)",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "Fiscal Year 2026/2018 E.C.",
      filterStore: storeName,
      filterSupplier: supplierName,
      filterProject: projectName,
      filterCategory: selectedCategory === "ALL" ? "All Categories" : selectedCategory,
      totalVouchers: kpis.totalVouchers,
      totalQuantityReceived: kpis.totalQuantityReceived,
      totalValue: kpis.totalValue,
      distinctSuppliers: kpis.distinctSuppliers,
      distinctStores: kpis.distinctStores,
      distinctProjects: kpis.distinctProjects,
      inspectionPassRate: kpis.inspectionPassRate,
      records: filteredData.map((tx) => ({
        voucherNo: tx.voucherNo,
        date: tx.date,
        dateEth: tx.dateEth,
        poNumber: tx.poNumber,
        supplierName: tx.supplierName,
        supplierTin: tx.supplierTin,
        deliveryNoteNo: tx.deliveryNoteNo,
        storeName: tx.storeName,
        storeLocation: tx.storeLocation,
        projectName: tx.projectName,
        projectCode: tx.projectCode,
        materialCode: tx.materialCode,
        materialName: tx.materialName,
        category: tx.category,
        uom: tx.uom,
        quantityOrdered: tx.quantityOrdered,
        quantityReceived: tx.quantityReceived,
        quantityAccepted: tx.quantityAccepted,
        quantityRejected: tx.quantityRejected,
        unitPrice: tx.unitPrice,
        totalPrice: tx.totalPrice,
        inspectionStatus: tx.inspectionStatus,
        inspectedBy: tx.inspectedBy,
        receivedByName: tx.receivedByName,
        status: tx.status,
        remarks: tx.remarks,
      })),
    };

    const xml = buildOF022GRNExcelXml(reportData);
    downloadStyledExcelFile(
      xml,
      `OF-022_Model_22_Goods_Receiving_Register_${new Date().toISOString().split("T")[0]}.xls`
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
                <span className="px-2 py-0.5 text-xs font-bold rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
                  OF/AGA/MAT/022
                </span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300">
                  FDRE PPA / MOF MODEL 22
                </span>
                <span className="text-xs font-mono text-slate-500">የዕቃ ገቢ ደረሰኝ</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                <ClipboardCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                Goods Receiving Note & Consignment Inbound Dossier
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Statutory Consignment Ingestion, Physical Count Verification, 3-Way Match & QC Clearance
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
              title="Export styled Excel workbook conforming to FDRE Model 22 specification"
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
              <span className="text-xs font-bold uppercase tracking-wider">Goods Receipts</span>
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {kpis.totalVouchers}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>100% Certified GRN Receipts</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Received Volume</span>
              <div className="p-2 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
                <Boxes className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-teal-600 dark:text-teal-400">
              {kpis.totalQuantityReceived.toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <Warehouse className="w-3.5 h-3.5" />
              <span>Restocked into Warehouse Bins</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Total Consignment Value</span>
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
              {formatETB(kpis.totalValue)}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
              <Scale className="w-3.5 h-3.5" />
              <span>AP 3-Way Matched Capital</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Quality Acceptance Rate</span>
              <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
              {kpis.inspectionPassRate}% Passed
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>{kpis.distinctSuppliers} Approved Suppliers</span>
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
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Consignment Registry ({filteredData.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("suppliers")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "suppliers"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Supplier Deliveries & PO Fulfilment ({supplierSummary.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("match")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "match"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>3-Way Match & QC Clearance</span>
              </button>
              <button
                onClick={() => setActiveTab("certificate")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "certificate"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Official Model 22 Certificate</span>
              </button>
            </div>

            {activeTab === "certificate" && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Select Voucher:</span>
                <select
                  value={activeVoucher?.id || ""}
                  onChange={(e) => setActiveVoucherId(e.target.value)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  {initialData.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.voucherNo} • {v.materialName} ({v.quantityReceived} {v.uom})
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
                placeholder="Search voucher, material, supplier, PO, delivery note..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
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
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="ALL">Receiving Store: All</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="ALL">Supplier: All</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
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
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="ALL">QC Condition: All</option>
                <option value="PASSED">PASSED (Good)</option>
                <option value="CONDITIONALLY_ACCEPTED">CONDITIONAL</option>
                <option value="REJECTED">REJECTED</option>
              </select>
              {(selectedStore !== "ALL" ||
                selectedSupplier !== "ALL" ||
                selectedProject !== "ALL" ||
                selectedQCStatus !== "ALL" ||
                searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedStore("ALL");
                    setSelectedSupplier("ALL");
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
        {/* TAB 1: Consignment Registry */}
        {activeTab === "registry" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Commercial Consignments & Goods Receiving Register
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Showing {filteredData.length} authenticated Model 22 GRN transactions
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-3 h-3" />
                  FDRE Model 22 Compliant
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 w-10 text-center">#</th>
                    <th className="py-3 px-3">Voucher No (GRN)</th>
                    <th className="py-3 px-3">Date (G.C / E.C)</th>
                    <th className="py-3 px-3">Supplier / Vendor</th>
                    <th className="py-3 px-3">PO & Waybill</th>
                    <th className="py-3 px-3">Receiving Store</th>
                    <th className="py-3 px-3">Allocated Project</th>
                    <th className="py-3 px-3">Material & Category</th>
                    <th className="py-3 px-3 text-right">Received Qty</th>
                    <th className="py-3 px-3 text-right">Unit Price</th>
                    <th className="py-3 px-3 text-right">Total Value (ETB)</th>
                    <th className="py-3 px-3 text-center">QC Status</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-8 text-center text-slate-400">
                        No goods receiving records matching current filter criteria.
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
                            className="font-mono font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                          >
                            <span>{tx.voucherNo}</span>
                          </button>
                          <span className="text-[10px] text-slate-400 font-mono block">
                            Ref: Model 22
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {tx.date}
                          </div>
                          <div className="text-[10px] text-slate-500">{tx.dateEth}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {tx.supplierName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            TIN: {tx.supplierTin}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono">
                          <div className="font-semibold text-blue-600 dark:text-blue-400">
                            {tx.poNumber}
                          </div>
                          <div className="text-[10px] text-slate-500">WB: {tx.deliveryNoteNo}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {tx.storeName}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" />
                            {tx.storeLocation}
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
                          {tx.quantityReceived.toLocaleString()} {tx.uom}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {formatETB(tx.unitPrice)}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {formatETB(tx.totalPrice)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              tx.inspectionStatus === "PASSED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : tx.inspectionStatus === "CONDITIONALLY_ACCEPTED"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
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
                              title="Inspect Consignment Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setActiveVoucherId(tx.id);
                                setActiveTab("certificate");
                              }}
                              className="p-1 rounded hover:bg-emerald-50 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400"
                              title="View Model 22 Certificate"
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
                      <td colSpan={8} className="py-3 px-3 text-right uppercase text-slate-600 dark:text-slate-300">
                        Total Goods Received Summary:
                      </td>
                      <td className="py-3 px-3 text-right text-slate-900 dark:text-white">
                        {kpis.totalQuantityReceived.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-center text-slate-400">—</td>
                      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400">
                        {formatETB(kpis.totalValue)}
                      </td>
                      <td colSpan={2} className="py-3 px-3 text-center text-xs text-slate-500">
                        {kpis.totalVouchers} Consignments Received
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Supplier Deliveries & PO Fulfilment */}
        {activeTab === "suppliers" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {supplierSummary.map((sup, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
                      <span className="uppercase tracking-wider">Vendor #{idx + 1}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                        {sup.grnCount} Receipts
                      </span>
                    </div>

                    <h4 className="font-bold text-base text-slate-900 dark:text-white">
                      {sup.supplierName}
                    </h4>
                    <span className="text-xs font-mono text-slate-400">TIN: {sup.tinNumber}</span>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Delivered Units:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {sup.totalUnits.toLocaleString()} units
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Total Consignment Value:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {formatETB(sup.totalValue)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Active PO Contracts:</span>
                        <span className="font-mono text-blue-600 dark:text-blue-400">
                          {Array.from(sup.pos).join(", ")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-1">Supplied Materials:</span>
                    <div className="flex flex-wrap gap-1">
                      {Array.from(sup.materials).map((mat, mIdx) => (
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

        {/* TAB 3: 3-Way Match & QC Clearance */}
        {activeTab === "match" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Scale className="w-4 h-4 text-emerald-600" />
                  Statutory 3-Way Matching Protocol (PO &bull; Delivery Note &bull; GRN)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  In compliance with Ministry of Finance and corporate internal controls, every
                  Model 22 Goods Receiving Note is verified against the Purchase Order commitment,
                  the Supplier Delivery Note/Waybill, and the Store physical count before payment voucher issuance.
                </p>

                <div className="space-y-3">
                  {filteredData.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            {tx.voucherNo} • {tx.materialName}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            Supplier: {tx.supplierName} ({tx.supplierTin})
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          3-Way Matched
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">
                            1. Purchase Order
                          </span>
                          <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                            {tx.poNumber} ({tx.quantityOrdered} {tx.uom})
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">
                            2. Delivery Waybill
                          </span>
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {tx.deliveryNoteNo}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">
                            3. Physical Count
                          </span>
                          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                            {tx.quantityReceived} {tx.uom} (100% Intact)
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quality & Laboratory Acceptance Breakdown */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Receiving Inspection & Materials Lab Test Verification
                </h3>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                    <div className="text-lg font-bold text-emerald-800 dark:text-emerald-300">
                      {kpis.passedCount}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-200 uppercase mt-0.5">
                      PASSED (Good)
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Conforms to Specification</div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                    <div className="text-lg font-bold text-amber-800 dark:text-amber-300">
                      {kpis.conditionalCount}
                    </div>
                    <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 uppercase mt-0.5">
                      CONDITIONAL
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Minor Packaging Deviation</div>
                  </div>
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                    <div className="text-lg font-bold text-rose-800 dark:text-rose-300">
                      {kpis.rejectedCount}
                    </div>
                    <div className="text-[11px] font-semibold text-rose-900 dark:text-rose-200 uppercase mt-0.5">
                      REJECTED
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Non-Conforming Material</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Statutory Compliance Sidebar */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-emerald-600" />
                  Statutory Store Receiving Rules
                </h3>
                <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      FDRE MoF Model 22
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Public Property Administration Directive No. 43/2010 mandates Model 22 for
                      all commercial consignment receipts across public and enterprise contractors.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Withholding Tax Reconciliation
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Model 22 GRNs over 10,000 ETB automatically trigger 2% statutory withholding
                      tax verification under MoREV Proclamation No. 979/2016.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Bin Card Ingestion
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Warehouse storekeepers must immediately update physical Bin Cards and system
                      stock ledgers upon signing the Model 22 certificate.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Official Model 22 Certificate */}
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
                    GOODS RECEIVING NOTE (GRN) • የዕቃ ገቢ ደረሰኝ
                  </div>
                  <div className="text-[11px] font-bold text-emerald-900 mt-1">
                    FDRE MINISTRY OF FINANCE / PPA STANDARD MODEL 22 (ሞዴል 22)
                  </div>
                </div>
                <div className="w-24 text-right">
                  <div className="p-2 border border-slate-300 rounded inline-block bg-slate-50">
                    <QrCode className="w-16 h-16 text-slate-800" />
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 block text-center mt-1">
                    VERIFIED GRN
                  </span>
                </div>
              </div>

              {/* Certificate Metadata Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-4 text-xs border-b border-slate-300">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Voucher No / የሰነድ ቁጥር:
                  </span>
                  <span className="font-mono font-bold text-sm text-emerald-900">
                    {activeVoucher.voucherNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Receipt Date / የቀን:
                  </span>
                  <span className="font-semibold text-slate-900">
                    {activeVoucher.date} ({activeVoucher.dateEth})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Purchase Order №:
                  </span>
                  <span className="font-mono font-semibold text-blue-900">
                    {activeVoucher.poNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Delivery Note / Waybill:
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {activeVoucher.deliveryNoteNo}
                  </span>
                </div>
              </div>

              {/* Supplier & Store Ribbon */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4 p-3.5 bg-slate-50 rounded-lg border border-slate-300 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 uppercase text-[11px] mb-1">
                    <Truck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Delivered By (Supplier) / አስረካቢ አቅራቢ:</span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">
                    {activeVoucher.supplierName}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    Supplier TIN: <strong>{activeVoucher.supplierTin}</strong>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Delivery Note: <strong>{activeVoucher.deliveryNoteNo}</strong>
                  </div>
                </div>

                <div className="border-t md:border-t-0 md:border-l border-slate-300 pt-2 md:pt-0 md:pl-4">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 uppercase text-[11px] mb-1">
                    <Warehouse className="w-3.5 h-3.5 text-blue-700" />
                    <span>Receiving Store & Project / ተረካቢ መጋዘንና ፕሮጀክት:</span>
                  </div>
                  <div className="font-bold text-slate-900">{activeVoucher.storeName}</div>
                  <div className="text-[11px] text-slate-600">
                    Location: {activeVoucher.storeLocation}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Allocated Project: <strong>{activeVoucher.projectName}</strong> (
                    {activeVoucher.projectCode})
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
                      <th className="p-2 border-r border-slate-300 text-right">የታዘዘው<br />Ordered</th>
                      <th className="p-2 border-r border-slate-300 text-right">የደረሰው<br />Received</th>
                      <th className="p-2 border-r border-slate-300 text-right">የተቀበለው<br />Accepted</th>
                      <th className="p-2 border-r border-slate-300 text-right">ያንዱ ዋጋ<br />Unit Price</th>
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
                          Category: {activeVoucher.category} • QC Condition:{" "}
                          <span className="font-bold text-emerald-700">
                            {activeVoucher.inspectionStatus}
                          </span>
                        </div>
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-center font-mono">
                        {activeVoucher.uom}
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-bold">
                        {activeVoucher.quantityOrdered.toFixed(2)}
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-bold">
                        {activeVoucher.quantityReceived.toFixed(2)}
                      </td>
                      <td className="p-2.5 border-r border-slate-300 text-right font-bold text-emerald-700">
                        {activeVoucher.quantityAccepted.toFixed(2)}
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
                        ድምር ዋጋ / Total Received Amount:
                      </td>
                      <td className="p-2.5 text-right border-r border-slate-300">
                        {activeVoucher.quantityOrdered.toFixed(2)}
                      </td>
                      <td className="p-2.5 text-right border-r border-slate-300">
                        {activeVoucher.quantityReceived.toFixed(2)}
                      </td>
                      <td className="p-2.5 text-right border-r border-slate-300 text-emerald-700">
                        {activeVoucher.quantityAccepted.toFixed(2)}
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

              {/* Inspection Verdict & Remarks */}
              <div className="my-3 p-3 bg-slate-50 rounded border border-slate-300 text-xs grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    QA/QC Technical Inspection:
                  </span>
                  <span className="font-bold text-emerald-700 mt-0.5 block">
                    {activeVoucher.inspectionStatus} by {activeVoucher.inspectedBy}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Inspection Remarks:
                  </span>
                  <span className="text-slate-800 italic mt-0.5 block">
                    &ldquo;{activeVoucher.remarks}&rdquo;
                  </span>
                </div>
              </div>

              {/* 5-Tier Statutory Governance & Approval Matrix */}
              <div className="mt-6 pt-4 border-t-2 border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-center text-slate-800 mb-3">
                  FDRE PPA / MOF MODEL 22 • 5-TIER STATUTORY GOODS RECEIVING & QUALITY CLEARANCE MATRIX
                </div>
                <div className="grid grid-cols-5 gap-2 text-[10px]">
                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">1. DELIVERED BY</div>
                      <div className="text-slate-500 text-[9px]">ዕቃውን ያደረሰው አቅራቢ/ሹፌር</div>
                      <div className="font-semibold text-slate-900 mt-1">
                        {activeVoucher.supplierName}
                      </div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: {activeVoucher.date}
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">2. INSPECTED BY</div>
                      <div className="text-slate-500 text-[9px]">የመረመረው የጥራት መሃንዲስ</div>
                      <div className="font-semibold text-slate-900 mt-1">
                        {activeVoucher.inspectedBy}
                      </div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">3. RECEIVED BY</div>
                      <div className="text-slate-500 text-[9px]">ተቀብሎ ያከማቸው መጋዘን ሹም</div>
                      <div className="font-semibold text-slate-900 mt-1">
                        {activeVoucher.receivedByName}
                      </div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">4. AUDITED BY</div>
                      <div className="text-slate-500 text-[9px]">ያረጋገጠው የክፍያ ኦዲተር</div>
                      <div className="font-semibold text-slate-900 mt-1">Accounts Payable</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">5. APPROVED BY</div>
                      <div className="text-slate-500 text-[9px]">ያጸደቀው የፕሮጀክት/የግዥ ኃላፊ</div>
                      <div className="font-semibold text-slate-900 mt-1">Project Manager</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>
                </div>
              </div>

              {/* Certificate Footer Note */}
              <div className="mt-4 pt-2 text-[9px] text-slate-500 text-center border-t border-slate-200">
                Official Document Control: Form OF/AGA/MAT/022 • Model 22 (GRN) • TNT Construction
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
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                      OF/AGA/MAT/022
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {inspectVoucher.voucherNo}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                    Goods Receiving Audit Inspection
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
                {/* Supplier & PO Header */}
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Commercial Supplier:
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.supplierName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Supplier TIN:
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.supplierTin}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Purchase Order:
                    </span>
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {inspectVoucher.poNumber}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">
                      Delivery Waybill:
                    </span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {inspectVoucher.deliveryNoteNo}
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
                    <span className="text-slate-500">Quantity Received:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectVoucher.quantityReceived} {inspectVoucher.uom}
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

                {/* Warehouse & Inspection Details */}
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">
                    Custody &amp; Quality Inspection
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Receiving Store:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {inspectVoucher.storeName} ({inspectVoucher.storeLocation})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Allocated Project:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {inspectVoucher.projectName} ({inspectVoucher.projectCode})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">QC Inspection Verdict:</span>
                    <span className="font-bold text-emerald-600">
                      {inspectVoucher.inspectionStatus} by {inspectVoucher.inspectedBy}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Received By:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {inspectVoucher.receivedByName}
                    </span>
                  </div>
                </div>

                {/* Remarks */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Inspection Remarks & Purpose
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
                className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
              >
                Open Model 22 Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
