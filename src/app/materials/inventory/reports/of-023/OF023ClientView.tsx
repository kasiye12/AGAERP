"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileSpreadsheet,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ClipboardCheck,
  Building2,
  Package,
  Layers,
  Calendar,
  Warehouse,
  TrendingUp,
  TrendingDown,
  Scale,
  ShieldCheck,
  Info,
  Clock,
  Eye,
  X,
  FileText,
  Lock,
  Unlock,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  buildOF023SAVExcelXml,
  downloadStyledExcelFile,
  OF023SAVData,
  OF023SAVReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF023SAV {
  id: string;
  voucherNo: string;
  date: string;
  dateEth: string;
  rawDate: string;
  quantity: number;
  unitPrice: number;
  totalValue: number;
  isSurplus: boolean;
  adjustmentType: string;
  remarks: string;
  status: string;
  inspectionStatus: string;
  inspectedBy: string;
  materialId: string;
  materialCode: string;
  materialName: string;
  materialCategory: string;
  uom: string;
  storeId: string;
  storeName: string;
  storeLocation: string;
  isFrozenForCount: boolean;
  projectId: string | null;
  projectName: string | null;
  projectCode: string | null;
  issuedByName: string;
}

interface StoreItem {
  id: string;
  name: string;
  location: string | null;
  isFrozenForCount: boolean;
  frozenAt: string | null;
  freezeReason: string | null;
}

interface ProjectItem {
  id: string;
  code: string;
  name: string;
  location: string | null;
}

interface MaterialItemOption {
  id: string;
  code: string;
  name: string;
  category: string;
  uom: string;
}

interface CompanySettings {
  companyNameEn: string;
  companyNameAm: string;
  tinNumber: string;
  vatNumber: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  logoUrl?: string | null;
}

interface OF023ClientViewProps {
  initialTransactions: SerializedOF023SAV[];
  stores: StoreItem[];
  projects: ProjectItem[];
  materials: MaterialItemOption[];
  companySettings: CompanySettings;
  selectedId?: string;
}

export function OF023ClientView({
  initialTransactions,
  stores,
  projects,
  materials,
  companySettings,
  selectedId,
}: OF023ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"ledger" | "certificate" | "depots">("ledger");
  const [search, setSearch] = useState("");
  const [storeFilter, setStoreFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [selectedTx, setSelectedTx] = useState<SerializedOF023SAV | null>(() => {
    if (selectedId) {
      return initialTransactions.find((tx) => tx.id === selectedId) || initialTransactions[0] || null;
    }
    return initialTransactions[0] || null;
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return initialTransactions.filter((tx) => {
      if (storeFilter !== "ALL" && tx.storeId !== storeFilter) return false;
      if (categoryFilter !== "ALL" && tx.materialCategory !== categoryFilter) return false;
      if (typeFilter === "SURPLUS" && !tx.isSurplus) return false;
      if (typeFilter === "DEFICIT" && tx.isSurplus) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesVoucher = tx.voucherNo.toLowerCase().includes(q);
        const matchesMaterial =
          tx.materialName.toLowerCase().includes(q) || tx.materialCode.toLowerCase().includes(q);
        const matchesStore = tx.storeName.toLowerCase().includes(q);
        const matchesRemarks = tx.remarks.toLowerCase().includes(q);
        const matchesAuditor = tx.inspectedBy.toLowerCase().includes(q);
        if (!matchesVoucher && !matchesMaterial && !matchesStore && !matchesRemarks && !matchesAuditor) {
          return false;
        }
      }
      return true;
    });
  }, [initialTransactions, storeFilter, categoryFilter, typeFilter, search]);

  // Executive Metrics
  const metrics = useMemo(() => {
    let totalSurplusVal = 0;
    let totalSurplusCount = 0;
    let totalSurplusQty = 0;
    let totalDeficitVal = 0;
    let totalDeficitCount = 0;
    let totalDeficitQty = 0;

    filteredTransactions.forEach((tx) => {
      if (tx.isSurplus) {
        totalSurplusVal += tx.totalValue;
        totalSurplusCount++;
        totalSurplusQty += Math.abs(tx.quantity);
      } else {
        totalDeficitVal += tx.totalValue;
        totalDeficitCount++;
        totalDeficitQty += Math.abs(tx.quantity);
      }
    });

    const netVal = totalSurplusVal - totalDeficitVal;
    const distinctStoresCount = new Set(filteredTransactions.map((tx) => tx.storeId)).size;
    const distinctMaterialsCount = new Set(filteredTransactions.map((tx) => tx.materialId)).size;

    return {
      totalVouchers: filteredTransactions.length,
      totalSurplusVal,
      totalSurplusCount,
      totalSurplusQty,
      totalDeficitVal,
      totalDeficitCount,
      totalDeficitQty,
      netVal,
      distinctStoresCount,
      distinctMaterialsCount,
    };
  }, [filteredTransactions]);

  // Distinct categories for filtering
  const categories = useMemo(() => {
    return Array.from(new Set(initialTransactions.map((t) => t.materialCategory))).filter(Boolean);
  }, [initialTransactions]);

  // Excel XML export
  const handleExportExcel = () => {
    const reportData: OF023SAVReportData = {
      companyName: companySettings.companyNameEn,
      reportTitle: "Store Adjustment Voucher (SAV) Reconciliation Register",
      formRef: "OF/AGA/MAT/023",
      modelCode: "MODEL 23 SAV",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "All Recorded Fiscal Cycles",
      filterStore: storeFilter === "ALL" ? "All Warehouses" : stores.find((s) => s.id === storeFilter)?.name || storeFilter,
      filterType: typeFilter,
      filterProject: "All Projects",
      filterCategory: categoryFilter,
      totalVouchers: metrics.totalVouchers,
      totalSurplusQty: metrics.totalSurplusQty,
      totalSurplusValue: metrics.totalSurplusVal,
      totalDeficitQty: metrics.totalDeficitQty,
      totalDeficitValue: metrics.totalDeficitVal,
      netValueAdjustment: metrics.netVal,
      distinctStores: metrics.distinctStoresCount,
      distinctMaterials: metrics.distinctMaterialsCount,
      records: filteredTransactions.map((tx): OF023SAVData => ({
        voucherNo: tx.voucherNo,
        date: tx.date,
        dateEth: tx.dateEth,
        materialCode: tx.materialCode,
        materialName: tx.materialName,
        category: tx.materialCategory,
        uom: tx.uom,
        storeName: tx.storeName,
        storeLocation: tx.storeLocation,
        projectName: tx.projectName || "General Central Depot",
        quantity: tx.quantity,
        unitPrice: tx.unitPrice,
        totalValue: tx.totalValue,
        adjustmentType: tx.adjustmentType,
        status: tx.status,
        inspectionStatus: tx.inspectionStatus,
        inspectedBy: tx.inspectedBy,
        issuedByName: tx.issuedByName,
        remarks: tx.remarks,
      })),
    };

    const xml = buildOF023SAVExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF-023-SAV-Store-Adjustment-Register-${new Date().toISOString().split("T")[0]}.xls`);
  };

  const handlePrint = () => {
    window.print();
  };

  const openVoucherDetail = (tx: SerializedOF023SAV) => {
    setSelectedTx(tx);
    setDrawerOpen(true);
  };

  const openCertificateView = (tx: SerializedOF023SAV) => {
    setSelectedTx(tx);
    setActiveTab("certificate");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/materials/inventory"
            className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 hover:border-teal-500 transition-colors shadow-xs"
            title="Return to Materials Inventory Hub"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-mono font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 rounded border border-teal-200 dark:border-teal-800">
                OF/AGA/MAT/023
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                MODEL 23 SAV • MoF Directive No. 43/2010
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 mt-0.5">
              <ClipboardCheck className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              Store Adjustment Voucher &amp; Stock Reconciliation Dossier
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የዕቃ ግምጃ ቤት ማስተካከያ ሰነድ (ሞዴል 23) • Physical Count Variance &amp; Discrepancy Write-Off
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Styled Excel (.xls)
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Official Model 23
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 print:hidden">
        <button
          onClick={() => setActiveTab("ledger")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer ${
            activeTab === "ledger"
              ? "border-teal-600 text-teal-600 dark:text-teal-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Reconciliation Ledger &amp; Variance Analysis</span>
          <span className="ml-1 px-1.5 py-0.2 bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 rounded text-[10px] font-mono">
            {filteredTransactions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("certificate")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer ${
            activeTab === "certificate"
              ? "border-teal-600 text-teal-600 dark:text-teal-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Official Model 23 Certificate View</span>
          {selectedTx && (
            <span className="ml-1 px-1.5 py-0.2 bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 rounded text-[10px] font-mono">
              {selectedTx.voucherNo}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("depots")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer ${
            activeTab === "depots"
              ? "border-teal-600 text-teal-600 dark:text-teal-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Warehouse className="w-4 h-4" />
          <span>Depot Inventory Count &amp; Freeze Status</span>
          <span className="ml-1 px-1.5 py-0.2 bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 rounded text-[10px] font-mono">
            {stores.length} Depots
          </span>
        </button>
      </div>

      {/* KPI Cards Row (Visible in Ledger and Depots tabs, hidden in print) */}
      {activeTab !== "certificate" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
          {/* Card 1: Total Adjustment Vouchers */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>SAV Vouchers Logged</span>
              <ClipboardCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {metrics.totalVouchers}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
              <span>Across {metrics.distinctStoresCount} active store depots</span>
            </div>
          </div>

          {/* Card 2: Total Surplus Value */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-950/60 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-medium">
              <span>Physical Audit Surplus (+)</span>
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
              {formatETB(metrics.totalSurplusVal)}
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-500 mt-1">
              {metrics.totalSurplusCount} items &bull; +{metrics.totalSurplusQty.toLocaleString()} units recovered
            </div>
          </div>

          {/* Card 3: Total Deficit / Write-Off */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-950/60 shadow-xs">
            <div className="flex items-center justify-between text-rose-700 dark:text-rose-400 text-xs font-medium">
              <span>Shrinkage / Write-Off (-)</span>
              <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1">
              {formatETB(metrics.totalDeficitVal)}
            </div>
            <div className="text-[11px] text-rose-600 dark:text-rose-500 mt-1">
              {metrics.totalDeficitCount} items &bull; -{metrics.totalDeficitQty.toLocaleString()} units lost/damaged
            </div>
          </div>

          {/* Card 4: Net Variance Impact */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>Net Variance Impact</span>
              <Scale className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div
              className={`text-2xl font-extrabold mt-1 ${
                metrics.netVal >= 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-rose-700 dark:text-rose-400"
              }`}
            >
              {formatETB(metrics.netVal)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {metrics.netVal >= 0 ? "Net favorable book adjustment" : "Net adverse write-off expense"}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: RECONCILIATION LEDGER & VARIANCE ANALYSIS */}
      {activeTab === "ledger" && (
        <div className="space-y-4 print:hidden">
          {/* Search and Filters Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search voucher №, material name, code, warehouse, auditor remarks..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Store Filter */}
              <select
                value={storeFilter}
                onChange={(e) => setStoreFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Warehouses / Depots</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              {/* Type Filter */}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Variance Types</option>
                <option value="SURPLUS">Surplus Only (+)</option>
                <option value="DEFICIT">Shortage / Damage / Write-Off (-)</option>
              </select>

              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Material Classes</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {(search || storeFilter !== "ALL" || typeFilter !== "ALL" || categoryFilter !== "ALL") && (
                <button
                  onClick={() => {
                    setSearch("");
                    setStoreFilter("ALL");
                    setTypeFilter("ALL");
                    setCategoryFilter("ALL");
                  }}
                  className="px-2.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Ledger Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Physical Inventory Discrepancy &amp; Write-Off Ledger</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Audit trail of all physical stock reconciliations, evaporation allowances, and write-off vouchers
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-lg border border-teal-200 dark:border-teal-800">
                {filteredTransactions.length} Adjustment Vouchers
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Voucher №</th>
                    <th className="py-3 px-3.5 text-left">Date (GC / EC)</th>
                    <th className="py-3 px-3.5 text-left">Material Consumable</th>
                    <th className="py-3 px-3.5 text-left">Store Depot</th>
                    <th className="py-3 px-3.5 text-center">Variance Type</th>
                    <th className="py-3 px-3.5 text-right">Variance Qty</th>
                    <th className="py-3 px-3.5 text-right">Unit Cost</th>
                    <th className="py-3 px-3.5 text-right">Adjustment Value</th>
                    <th className="py-3 px-3.5 text-left">Audit Findings &amp; Reason</th>
                    <th className="py-3 px-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400">
                        No Store Adjustment Vouchers (Model 23) match the applied criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-3.5 font-mono font-bold text-teal-600 dark:text-teal-400 whitespace-nowrap">
                          {tx.voucherNo}
                        </td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <div className="text-slate-900 dark:text-slate-100 font-medium">{tx.date}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{tx.dateEth}</div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {tx.materialName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                            <span>{tx.materialCode}</span>
                            <span className="px-1.5 py-0.2 bg-slate-100 dark:bg-slate-800 rounded text-[9px]">
                              {tx.materialCategory}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-slate-800 dark:text-slate-200 font-medium">
                          {tx.storeName}
                        </td>
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              tx.isSurplus
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                                : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                            }`}
                          >
                            {tx.isSurplus ? "SURPLUS (+)" : "SHORTAGE / DEFICIT (-)"}
                          </span>
                        </td>
                        <td
                          className={`py-3 px-3.5 text-right font-mono font-bold text-xs whitespace-nowrap ${
                            tx.isSurplus
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400"
                          }`}
                        >
                          {(tx.isSurplus ? "+" : "") + tx.quantity.toLocaleString()} {tx.uom}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatETB(tx.unitPrice)}
                        </td>
                        <td
                          className={`py-3 px-3.5 text-right font-mono font-bold whitespace-nowrap ${
                            tx.isSurplus
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400"
                          }`}
                        >
                          {(tx.isSurplus ? "+" : "-") + formatETB(tx.totalValue)}
                        </td>
                        <td className="py-3 px-3.5 text-slate-600 dark:text-slate-400 max-w-xs">
                          <p className="line-clamp-2 text-[11px]">{tx.remarks}</p>
                        </td>
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openVoucherDetail(tx)}
                              className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-[10px] font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Inspect Voucher Details"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Details</span>
                            </button>
                            <button
                              onClick={() => openCertificateView(tx)}
                              className="px-2 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="View and Print Official Model 23 Certificate"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Model 23</span>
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
        </div>
      )}

      {/* TAB 2: OFFICIAL MODEL 23 CERTIFICATE VIEW */}
      {activeTab === "certificate" && selectedTx && (
        <div className="space-y-4">
          {/* Certificate Selector & Print Button (Screen only) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs print:hidden">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Select Voucher for Model 23 Certificate:
              </span>
              <select
                value={selectedTx.id}
                onChange={(e) => {
                  const found = initialTransactions.find((t) => t.id === e.target.value);
                  if (found) setSelectedTx(found);
                }}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono font-bold text-teal-600 dark:text-teal-400 focus:outline-none cursor-pointer"
              >
                {initialTransactions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.voucherNo} • {t.materialName} ({t.quantity >= 0 ? "+" : ""}{t.quantity} {t.uom})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("ledger")}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Back to Ledger
              </button>
              <button
                onClick={handlePrint}
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Print Certificate
              </button>
            </div>
          </div>

          {/* PRINTABLE CONTAINER (conforms to ISO and Ministry of Finance standard) */}
          <div className="bg-white text-black p-6 sm:p-10 rounded-xl shadow-lg border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6 max-w-4xl mx-auto">
            {/* ISO 3-Column Corporate Header */}
            <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
              {/* Logo / Company Identity */}
              <div className="p-3 w-full sm:w-48 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
                <div className="w-12 h-12 rounded-xl bg-teal-700 text-white font-extrabold flex items-center justify-center text-lg mb-1 shadow-xs">
                  TNT
                </div>
                <div className="font-extrabold text-[11px] tracking-wider text-black leading-tight">
                  {companySettings.companyNameEn}
                </div>
                <div className="text-[9px] text-slate-600 font-medium">
                  Materials Management &amp; Inventory Dept.
                </div>
              </div>

              {/* Bilingual Corporate Title & Directive Reference */}
              <div className="flex-1 p-3 text-center flex flex-col justify-center">
                <div className="text-base sm:text-lg font-bold font-serif text-black leading-snug">
                  {companySettings.companyNameAm}
                </div>
                <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
                  {companySettings.companyNameEn}
                </div>
                <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-teal-950 mt-1 border-t border-b border-black/30 py-0.5">
                  የዕቃ ግምጃ ቤት ማስተካከያ ሰነድ • STORE ADJUSTMENT VOUCHER (SAV)
                </div>
                <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
                  Ministry of Finance Directive No. 43/2010 (Model 23) &bull; IAS 2 Physical Inventory Reconciliation
                </div>
              </div>

              {/* Document Reference Block */}
              <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
                <div className="p-2">
                  <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
                  <span className="font-mono font-extrabold text-sm text-black">OF/AGA/MAT/023</span>
                </div>
                <div className="p-2 flex justify-between bg-slate-50">
                  <div>
                    <span className="text-[9px] text-slate-600 font-bold uppercase block">Standard Form:</span>
                    <span className="font-bold text-[10px] text-black">MODEL 23 SAV</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-600 font-bold uppercase block">Revision:</span>
                    <span className="font-mono font-bold text-[10px] text-black">02/2026</span>
                  </div>
                </div>
                <div className="p-2">
                  <span className="text-[9px] text-slate-600 font-bold uppercase block">Voucher Serial №:</span>
                  <span className="font-mono font-extrabold text-xs text-teal-900">{selectedTx.voucherNo}</span>
                </div>
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="border border-black grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-black text-xs">
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">ቀን / Date (GC):</span>
                <span className="font-bold text-black">{selectedTx.date}</span>
                <span className="text-[10px] text-slate-600 block mt-0.5 font-mono">EC: {selectedTx.dateEth}</span>
              </div>
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">የዕቃ ግምጃ ቤት / Depot:</span>
                <span className="font-bold text-black">{selectedTx.storeName}</span>
                <span className="text-[10px] text-slate-600 block mt-0.5">{selectedTx.storeLocation}</span>
              </div>
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">የማስተካከያ ዓይነት / Type:</span>
                <span
                  className={`font-bold inline-block px-1.5 py-0.2 rounded text-[10px] mt-0.5 ${
                    selectedTx.isSurplus ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"
                  }`}
                >
                  {selectedTx.isSurplus ? "PHYSICAL SURPLUS (+)" : "SHRINKAGE / DEFICIT (-)"}
                </span>
              </div>
              <div className="p-2.5">
                <span className="text-[10px] text-slate-600 font-bold uppercase block">ቆጣሪ / Physical Counter:</span>
                <span className="font-bold text-black">{selectedTx.issuedByName}</span>
                <span className="text-[10px] text-slate-600 block mt-0.5">Inventory Controller</span>
              </div>
            </div>

            {/* Reconciliation Detail Specification Table */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1 flex items-center justify-between">
                <span>የዕቃ ዝርዝርና የቁጥር ልዩነት • Material Specification &amp; Variance Adjustment</span>
                <span className="text-[10px] text-slate-500 font-normal">
                  Class: {selectedTx.materialCategory}
                </span>
              </div>
              <table className="min-w-full border-2 border-black text-xs">
                <thead className="bg-slate-100 text-black border-b-2 border-black font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-2 text-center border-r border-black w-10">№</th>
                    <th className="p-2 text-left border-r border-black w-28">የዕቃ ኮድ / Item Code</th>
                    <th className="p-2 text-left border-r border-black">የዕቃው ዓይነትና ዝርዝር / Description</th>
                    <th className="p-2 text-center border-r border-black w-16">መለኪያ / UOM</th>
                    <th className="p-2 text-right border-r border-black w-24">የተስተካከለ ብዛት / Qty Adjusted</th>
                    <th className="p-2 text-right border-r border-black w-28">የአንዱ ዋጋ / Unit Cost (ETB)</th>
                    <th className="p-2 text-right w-32">ጠቅላላ ዋጋ / Total Value (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b-2 border-black">
                  <tr>
                    <td className="p-2.5 text-center border-r border-black font-bold">1</td>
                    <td className="p-2.5 font-mono font-bold text-slate-900 border-r border-black">
                      {selectedTx.materialCode}
                    </td>
                    <td className="p-2.5 border-r border-black">
                      <div className="font-bold text-black text-sm">{selectedTx.materialName}</div>
                      <div className="text-[10px] text-slate-600 mt-1">
                        <strong>ምክንያትና ግኝት / Audit Reason:</strong> {selectedTx.remarks}
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        <strong>የቆጠራ ሰነድ / Count Verified By:</strong> {selectedTx.inspectedBy} (Status: {selectedTx.inspectionStatus})
                      </div>
                    </td>
                    <td className="p-2.5 text-center font-bold border-r border-black">
                      {selectedTx.uom}
                    </td>
                    <td
                      className={`p-2.5 text-right font-mono font-extrabold text-sm border-r border-black ${
                        selectedTx.isSurplus ? "text-emerald-800" : "text-rose-800"
                      }`}
                    >
                      {(selectedTx.isSurplus ? "+" : "") + selectedTx.quantity.toLocaleString()}
                    </td>
                    <td className="p-2.5 text-right font-mono border-r border-black">
                      {selectedTx.unitPrice.toFixed(2)}
                    </td>
                    <td
                      className={`p-2.5 text-right font-mono font-extrabold text-sm ${
                        selectedTx.isSurplus ? "text-emerald-800" : "text-rose-800"
                      }`}
                    >
                      {(selectedTx.isSurplus ? "+" : "-") + selectedTx.totalValue.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-50 font-bold text-xs">
                  <tr>
                    <td colSpan={6} className="p-2 text-right border-r border-black uppercase text-[10px]">
                      የማስተካከያው ጠቅላላ ድምር ዋጋ / Total Net Adjustment Value (ETB):
                    </td>
                    <td
                      className={`p-2 text-right font-mono font-extrabold text-sm ${
                        selectedTx.isSurplus ? "text-emerald-800" : "text-rose-800"
                      }`}
                    >
                      ETB {selectedTx.totalValue.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Amount in Birr Words */}
            <div className="border border-black p-3 bg-slate-50 text-xs space-y-1">
              <div>
                <span className="font-bold uppercase text-[10px] text-slate-700 block">
                  ጠቅላላ የገንዘብ መጠን በፊደል / Total Value in Words (Amharic):
                </span>
                <span className="font-serif font-bold text-black">
                  {formatBirrInWordsAm(selectedTx.totalValue)}
                </span>
              </div>
              <div className="pt-1 border-t border-slate-200">
                <span className="font-bold uppercase text-[10px] text-slate-700 block">
                  Total Value in Words (English):
                </span>
                <span className="font-bold text-black italic">
                  {formatBirrInWordsEn(selectedTx.totalValue)}
                </span>
              </div>
            </div>

            {/* 5-Tier Statutory Governance Sign-Off Matrix */}
            <div className="border-2 border-black">
              <div className="bg-slate-100 p-1.5 border-b border-black text-center text-[10px] font-extrabold uppercase tracking-wider text-black">
                የማረጋገጫና የውሳኔ ፊርማዎች • 5-Tier Statutory Governance Approval &amp; Authorization Matrix
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-black text-xs">
                {/* Tier 1 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">1. ቆጠራውን ያካሄደው</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Physical Counter</span>
                    <span className="text-[9px] text-slate-600 block">{selectedTx.issuedByName}</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 2 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">2. ያረጋገጠው ኮሚቴ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Audit Committee Chair</span>
                    <span className="text-[9px] text-slate-600 block">{selectedTx.inspectedBy}</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 3 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">3. የግምጃ ቤት ኃላፊ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Warehouse Head</span>
                    <span className="text-[9px] text-slate-600 block">Materials Manager</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 4 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">4. የፋይናንስ ማረጋገጫ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Chief Accountant</span>
                    <span className="text-[9px] text-slate-600 block">Finance Division</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 5 */}
                <div className="p-2.5 flex flex-col justify-between h-36 bg-slate-50">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">5. ያጸደቀው ኃላፊ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Managing Director</span>
                    <span className="text-[9px] text-slate-600 block">Final Write-Off Auth</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>
              </div>
            </div>

            {/* Document Verification & Security Footer */}
            <div className="pt-4 border-t border-black/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-[9px] text-slate-600">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 border border-black flex items-center justify-center font-mono font-bold text-[8px] bg-slate-100">
                  QR
                </div>
                <div>
                  <div className="font-bold text-black">
                    Official Document Verification Hash: {selectedTx.id.slice(0, 18).toUpperCase()}
                  </div>
                  <div>Verify online via TNT ERP • /verify?doc={selectedTx.voucherNo}</div>
                </div>
              </div>
              <div className="text-center sm:text-right">
                <div>Standard Ethiopian Warehouse Voucher Model 23 (የዕቃ ማስተካከያ)</div>
                <div className="font-mono">OF/AGA/MAT/023 &bull; Rev 02 &bull; Page 1 of 1</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DEPOT INVENTORY COUNT & FREEZE STATUS */}
      {activeTab === "depots" && (
        <div className="space-y-4 print:hidden">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Warehouse className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Store Depots &amp; Stock Count Audit Readiness</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current freeze status for physical stock inventory count per Ethiopian fiscal requirements
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-lg border border-teal-200 dark:border-teal-800">
              {stores.length} Depots Registered
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stores.map((store) => {
              const storeVouchers = initialTransactions.filter((tx) => tx.storeId === store.id);
              const storeSurplusVal = storeVouchers
                .filter((tx) => tx.isSurplus)
                .reduce((s, tx) => s + tx.totalValue, 0);
              const storeDeficitVal = storeVouchers
                .filter((tx) => !tx.isSurplus)
                .reduce((s, tx) => s + tx.totalValue, 0);

              return (
                <div
                  key={store.id}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>{store.name}</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{store.location}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-flex items-center gap-1 ${
                        store.isFrozenForCount
                          ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                      }`}
                    >
                      {store.isFrozenForCount ? (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>FROZEN FOR AUDIT</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3 h-3" />
                          <span>OPERATIONAL</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="p-2 rounded bg-slate-50 dark:bg-slate-950">
                      <span className="text-[10px] text-slate-400 block">SAV Vouchers:</span>
                      <span className="font-bold text-slate-900 dark:text-white font-mono">
                        {storeVouchers.length} Logged
                      </span>
                    </div>
                    <div className="p-2 rounded bg-slate-50 dark:bg-slate-950">
                      <span className="text-[10px] text-slate-400 block">Net Variance:</span>
                      <span
                        className={`font-bold font-mono ${
                          storeSurplusVal >= storeDeficitVal
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatETB(storeSurplusVal - storeDeficitVal)}
                      </span>
                    </div>
                  </div>

                  {store.isFrozenForCount && (
                    <div className="p-2.5 rounded bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
                      <div className="font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Audit Freeze Notice</span>
                      </div>
                      <p>{store.freezeReason || "Annual physical inventory verification in progress."}</p>
                      {store.frozenAt && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400">
                          Frozen on: {store.frozenAt}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setStoreFilter(store.id);
                        setActiveTab("ledger");
                      }}
                      className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Filter Ledger for this Depot &rarr;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* INSPECTION SIDE DRAWER */}
      {drawerOpen && selectedTx && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end print:hidden">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
              <div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  OF/AGA/MAT/023 • MODEL 23
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                  {selectedTx.voucherNo}
                </h3>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
              {/* Status and Type Badge */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Adjustment Type</span>
                  <span
                    className={`font-bold text-sm ${
                      selectedTx.isSurplus ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {selectedTx.isSurplus ? "PHYSICAL AUDIT SURPLUS (+)" : "SHRINKAGE / DEFICIT (-)"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Status</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-[10px]">
                    {selectedTx.status}
                  </span>
                </div>
              </div>

              {/* Material Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-teal-600" />
                  <span>Material Consumable Specification</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Material Name:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedTx.materialName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Item Code:</span>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{selectedTx.materialCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Category Class:</span>
                    <span>{selectedTx.materialCategory}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Unit of Measure:</span>
                    <span className="font-bold">{selectedTx.uom}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Unit Cost (ETB):</span>
                    <span className="font-mono font-bold">{formatETB(selectedTx.unitPrice)}</span>
                  </div>
                </div>
              </div>

              {/* Variance Quantities & Financial Impact */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-teal-600" />
                  <span>Variance &amp; Financial Valuation</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Adjusted Quantity:</span>
                    <span
                      className={`font-mono font-extrabold text-sm ${
                        selectedTx.isSurplus ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {(selectedTx.isSurplus ? "+" : "") + selectedTx.quantity.toLocaleString()} {selectedTx.uom}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500">Total Financial Adjustment:</span>
                    <span
                      className={`font-mono font-extrabold text-sm ${
                        selectedTx.isSurplus ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {(selectedTx.isSurplus ? "+" : "-") + formatETB(selectedTx.totalValue)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Audit Findings & Reason */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-teal-600" />
                  <span>Physical Count Findings &amp; Reason</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300">
                  <p className="leading-relaxed">{selectedTx.remarks}</p>
                  <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between text-[11px] text-slate-500">
                    <span>Audit Committee: {selectedTx.inspectedBy}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">PASSED</span>
                  </div>
                </div>
              </div>

              {/* Depot and Custodian */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Warehouse className="w-3.5 h-3.5 text-teal-600" />
                  <span>Warehouse Custody &amp; Location</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="font-bold text-slate-900 dark:text-white">{selectedTx.storeName}</div>
                  <div className="text-slate-500">{selectedTx.storeLocation}</div>
                  <div className="text-[11px] text-slate-500 pt-1">
                    Storekeeper / Custodian: <strong>{selectedTx.issuedByName}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center gap-2">
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  setActiveTab("certificate");
                }}
                className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer text-center"
              >
                View Model 23 Certificate
              </button>
              <button
                onClick={() => setDrawerOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
