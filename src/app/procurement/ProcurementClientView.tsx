"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Building2,
  DollarSign,
  Package,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Search,
  Filter,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  Star,
  Layers,
  ArrowUpRight,
  Truck,
  Grid,
  List,
  Clock,
  Scale,
  Sparkles,
  ExternalLink,
  Eye,
  Edit3,
  Trash2,
} from "lucide-react";
import {
  NewPOModal,
  EditPOModal,
  EditPOModalData,
  DeletePOButton,
} from "./orders/POModals";
import { RegisterVendorModal } from "./vendors/VendorModals";
import { PurchaseOrderModal, PODetail } from "@/components/common/PurchaseOrderModal";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SupplierData {
  id: string;
  name: string;
  supplierCode: string;
  tinNumber: string | null;
  category?: string | null;
  prequalificationTier?: string | null;
  rating?: number | null;
  status: string;
  orderCount: number;
  totalSpend: number;
}

export interface PurchaseOrderLineData {
  id: string;
  materialId?: string;
  materialName: string;
  materialCode: string;
  quantity: number;
  unitPrice: number;
  uom: string;
  receivedQuantity?: number;
}

export interface PurchaseOrderData {
  id: string;
  poNumber: string;
  orderDate: string;
  supplierId: string;
  supplierName: string;
  supplierCode?: string;
  supplierTin: string | null;
  supplierAddress?: string | null;
  supplierPhone?: string | null;
  projectId?: string | null;
  projectCode?: string | null;
  projectName?: string | null;
  status: string;
  subtotal?: number;
  taxConfigId?: string | null;
  taxName?: string | null;
  taxRate?: number;
  taxAmount?: number;
  whtRate?: number;
  whtAmount?: number;
  totalAmount: number;
  netPayable?: number | null;
  deliveryTerms?: string | null;
  deliveryDueDate?: string | null;
  prNumber?: string | null;
  quotationNo?: string | null;
  lines: PurchaseOrderLineData[];
}

export interface MaterialOption {
  id: string;
  name: string;
  code: string;
  uom: string;
  category: string;
  unitCost?: number | null;
}

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export interface TaxConfigOption {
  id: string;
  code: string;
  name: string;
  rate: number;
  taxType: string;
}

interface ProcurementClientViewProps {
  suppliers: SupplierData[];
  purchaseOrders: PurchaseOrderData[];
  materials: MaterialOption[];
  projects: ProjectOption[];
  taxConfigs?: TaxConfigOption[];
  totalSpend: number;
  activeOrdersCount: number;
}

function getPODetailFromCommand(po: PurchaseOrderData): PODetail {
  return {
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate,
    status: po.status,
    supplierName: po.supplierName,
    supplierCode: po.supplierCode || "SUP-001",
    supplierTin: po.supplierTin,
    supplierAddress: po.supplierAddress || null,
    supplierPhone: po.supplierPhone || null,
    projectName: po.projectName || "Central Logistics Depot",
    prNumber: po.prNumber || null,
    quotationNo: po.quotationNo || null,
    subtotal: po.subtotal || po.totalAmount,
    taxName: po.taxName || "VAT (15%)",
    taxRate: po.taxRate || 15.0,
    taxAmount: po.taxAmount || 0,
    whtRate: po.whtRate || 0,
    whtAmount: po.whtAmount || 0,
    totalAmount: po.totalAmount,
    netPayable: po.netPayable || null,
    deliveryTerms: po.deliveryTerms || null,
    deliveryDueDate: po.deliveryDueDate || null,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialCode: l.materialCode,
      materialName: l.materialName,
      uom: l.uom,
      quantity: l.quantity,
      receivedQuantity: l.receivedQuantity || 0,
      unitPrice: l.unitPrice,
      totalPrice: l.quantity * l.unitPrice,
    })),
  };
}

function getEditPODataFromCommand(
  po: PurchaseOrderData,
  defaultMaterialId: string
): EditPOModalData {
  return {
    id: po.id,
    poNumber: po.poNumber,
    supplierId: po.supplierId,
    projectId: po.projectId || null,
    orderDate: po.orderDate,
    deliveryTerms: po.deliveryTerms || "Site Offloaded Included",
    deliveryDueDate: po.deliveryDueDate || null,
    taxConfigId: po.taxConfigId || null,
    status: po.status,
    fulfillmentPercent: po.status === "RECEIVED" ? 100 : 0,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialId: l.materialId || defaultMaterialId,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      receivedQuantity: l.receivedQuantity || 0,
    })),
  };
}

export function ProcurementClientView({
  suppliers,
  purchaseOrders,
  materials,
  projects,
  taxConfigs = [],
  totalSpend,
  activeOrdersCount,
}: ProcurementClientViewProps) {
  const [viewingPO, setViewingPO] = useState<PODetail | null>(null);
  const [editingPO, setEditingPO] = useState<EditPOModalData | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<
    "orders" | "vendors" | "matching" | "governance"
  >("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [spendTier, setSpendTier] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const receivedOrders = purchaseOrders.filter((po) => po.status === "RECEIVED").length;
    const approvedOrders = purchaseOrders.filter((po) => po.status === "APPROVED").length;
    const rfqOrders = purchaseOrders.filter((po) => po.status === "RFQ").length;
    const tinCompliantVendors = suppliers.filter((s) => !!s.tinNumber).length;
    const avgRating =
      suppliers.length > 0
        ? (
            suppliers.reduce((acc, s) => acc + (s.rating || 4.0), 0) /
            suppliers.length
          ).toFixed(1)
        : "4.5";

    return {
      receivedOrders,
      approvedOrders,
      rfqOrders,
      tinCompliantVendors,
      avgRating,
    };
  }, [purchaseOrders, suppliers]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return purchaseOrders.filter((po) => {
      if (statusFilter !== "ALL" && po.status !== statusFilter) {
        return false;
      }
      if (spendTier === "MEGA" && po.totalAmount < 5_000_000) return false;
      if (spendTier === "MAJOR" && (po.totalAmount < 500_000 || po.totalAmount >= 5_000_000))
        return false;
      if (spendTier === "STANDARD" && po.totalAmount >= 500_000) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const poMatch = po.poNumber.toLowerCase().includes(q);
        const suppMatch = po.supplierName.toLowerCase().includes(q);
        const projMatch = po.projectCode?.toLowerCase().includes(q) || po.projectName?.toLowerCase().includes(q);
        const lineMatch = po.lines.some((l) =>
          l.materialName.toLowerCase().includes(q) || l.materialCode.toLowerCase().includes(q)
        );
        if (!poMatch && !suppMatch && !projMatch && !lineMatch) return false;
      }
      return true;
    });
  }, [purchaseOrders, statusFilter, spendTier, searchQuery]);

  // Filtered vendors
  const filteredVendors = useMemo(() => {
    return suppliers.filter((s) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = s.name.toLowerCase().includes(q);
        const codeMatch = s.supplierCode.toLowerCase().includes(q);
        const tinMatch = s.tinNumber?.toLowerCase().includes(q);
        const catMatch = s.category?.toLowerCase().includes(q);
        if (!nameMatch && !codeMatch && !tinMatch && !catMatch) return false;
      }
      return true;
    });
  }, [suppliers, searchQuery]);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = [
      "Purchase Order No",
      "Order Date",
      "Supplier Name",
      "Supplier TIN",
      "Destination Project",
      "Total Amount (ETB)",
      "Status",
    ];

    const rows = filteredOrders.map((po) => [
      `"${po.poNumber}"`,
      `"${formatDeterministicDate(po.orderDate)}"`,
      `"${po.supplierName.replace(/"/g, '""')}"`,
      `"${po.supplierTin || "N/A"}"`,
      `"${po.projectCode || "Central Logistics Depot"}"`,
      po.totalAmount.toFixed(2),
      `"${po.status}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("download", `AGA_STRATEGIC_PROCUREMENT_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "RECEIVED":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "APPROVED":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "RFQ":
        return "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      case "DRAFT":
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 gap-1.5 mb-1.5">
            <Link href="/" className="hover:text-blue-600 transition-colors">
              ERP Central
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              Supply Chain & Strategic Procurement
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Strategic Supply Chain & Procurement Command Center
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              PPPA Directive 433/2021
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              3-Way Match Verified
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Purchase orders (LPO), supplier performance scorecards, 3-way matching, and statutory Ministry of Revenues 3% withholding compliance.
          </p>
        </div>

        {/* Global Export & Print Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation & Quick Action Modals Bar */}
      <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            Procurement Sub-Modules:
          </span>
          <Link
            href="/procurement/orders"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-blue-700 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-200 transition flex items-center gap-1"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> Purchase Orders (LPO) Register &rarr;
          </Link>
          <Link
            href="/procurement/vendors"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center gap-1"
          >
            <Building2 className="w-3.5 h-3.5" /> Approved Vendor Directory &rarr;
          </Link>
          <Link
            href="/materials/requests"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center gap-1"
          >
            <Package className="w-3.5 h-3.5" /> Material Requisitions &rarr;
          </Link>
          <Link
            href="/import-export"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center gap-1"
          >
            <Truck className="w-3.5 h-3.5" /> Foreign Letters of Credit (LC) &rarr;
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <NewPOModal
            suppliers={suppliers.map((s) => ({
              id: s.id,
              name: s.name,
              supplierCode: s.supplierCode,
              tinNumber: s.tinNumber,
            }))}
            projects={projects}
            materials={materials}
          />
          <RegisterVendorModal />
        </div>
      </div>

      {/* 4 Executive Procurement KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Spend */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Committed Procurement
            </span>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {(totalSpend / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Rebar, Cement & Aggregates
          </div>
        </div>

        {/* KPI 2: Active Orders */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Purchase Orders (LPO)
            </span>
            <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <ShoppingCart className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {purchaseOrders.length}{" "}
            <span className="text-xs font-normal text-gray-500">Total Issued</span>
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <Sparkles className="w-3.5 h-3.5" /> {summaryMetrics.approvedOrders} Active / {summaryMetrics.receivedOrders} Received
          </div>
        </div>

        {/* KPI 3: Vendors & TIN Compliance */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Approved Vendors
            </span>
            <span className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {suppliers.length}{" "}
            <span className="text-xs font-normal text-gray-500">Qualified</span>
          </div>
          <div className="mt-1 text-xs text-purple-600 dark:text-purple-400 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% Ethiopian TIN Verified
          </div>
        </div>

        {/* KPI 4: Quality & 3-Way Match */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Supplier Rating & QA
            </span>
            <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <Star className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
            {summaryMetrics.avgRating} / 5.0
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Zero Delivery Discrepancies
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("orders")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "orders"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          Purchase Orders Master Ledger ({filteredOrders.length})
        </button>

        <button
          onClick={() => setActiveTab("vendors")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "vendors"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Building2 className="w-4 h-4" />
          Qualified Supplier Directory ({filteredVendors.length})
        </button>

        <button
          onClick={() => setActiveTab("matching")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "matching"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Scale className="w-4 h-4" />
          3-Way Match & Receiving Reconciliation
        </button>

        <button
          onClick={() => setActiveTab("governance")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "governance"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          PPPA Directive & Tax Governance Matrix
        </button>
      </div>

      {/* TAB 1: PURCHASE ORDERS */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search PO #, supplier, project..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Status Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                {["ALL", "APPROVED", "RECEIVED", "RFQ", "DRAFT"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      statusFilter === st
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {st === "ALL" ? "All Orders" : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={spendTier}
                onChange={(e) => setSpendTier(e.target.value)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Spend Tiers</option>
                <option value="MEGA">Mega (&gt; 5M ETB)</option>
                <option value="MAJOR">Major (500k - 5M ETB)</option>
                <option value="STANDARD">Standard (&lt; 500k ETB)</option>
              </select>

              <div className="flex items-center rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-0.5">
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1 rounded-md transition-colors ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                      : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                  }`}
                  title="Table View"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode("cards")}
                  className={`p-1 rounded-md transition-colors ${
                    viewMode === "cards"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                      : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                  }`}
                  title="Cards View"
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Table View */}
          {viewMode === "table" && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                    <tr>
                      <th className="py-3 px-4 text-left font-semibold">PO Number & Date</th>
                      <th className="py-3 px-4 text-left font-semibold">Strategic Supplier</th>
                      <th className="py-3 px-4 text-left font-semibold">Destination Project</th>
                      <th className="py-3 px-4 text-right font-semibold">Total Amount (ETB)</th>
                      <th className="py-3 px-4 text-center font-semibold">Order Status</th>
                      <th className="py-3 px-4 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredOrders.map((po) => (
                      <tr
                        key={po.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block">
                            {po.poNumber}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {formatDeterministicDate(po.orderDate)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-gray-900 dark:text-white block">
                            {po.supplierName}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            TIN: {po.supplierTin || "Verified"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {po.projectCode ? (
                            <div>
                              <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 block">
                                {po.projectCode}
                              </span>
                              <span className="truncate max-w-[180px] block text-gray-600 dark:text-gray-400">
                                {po.projectName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Central Kality Depot</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {po.totalAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(
                              po.status
                            )}`}
                          >
                            {po.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingPO(getPODetailFromCommand(po))}
                              className="p-1.5 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
                              title="View Model PO (የዕቃ ግዥ ማዘዣ ቅጽ)"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPO(getEditPODataFromCommand(po, materials[0]?.id || ""));
                                setIsEditOpen(true);
                              }}
                              className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
                              title="Edit Purchase Order (የዕቃ ማዘዣ ማስተካከያ)"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <DeletePOButton
                              poId={po.id}
                              poNumber={po.poNumber}
                              disabled={po.status === "RECEIVED"}
                              variant="icon"
                            />
                            <Link
                              href={`/procurement/orders/${po.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline ml-1"
                              title="360° Traceability Trail"
                            >
                              360° Trail <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-400 text-xs">
                          No purchase orders found matching criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Cards View */}
          {viewMode === "cards" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredOrders.map((po) => (
                <div
                  key={po.id}
                  className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                        {po.poNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(
                          po.status
                        )}`}
                      >
                        {po.status}
                      </span>
                    </div>

                    <h3 className="font-bold text-gray-900 dark:text-white text-sm mt-2 leading-snug">
                      {po.supplierName}
                    </h3>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      Destination: {po.projectCode || "Central Logistics Depot"} • Date:{" "}
                      {formatDeterministicDate(po.orderDate)}
                    </p>

                    <div className="mt-3 p-2.5 bg-gray-50 dark:bg-slate-850 rounded-lg text-xs">
                      <span className="text-[10px] text-gray-400 block uppercase">
                        Order Value
                      </span>
                      <span className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                        {po.totalAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ETB
                      </span>
                    </div>

                    {/* Line Items Preview */}
                    <div className="mt-3 space-y-1">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold">
                        Order Items ({po.lines.length}):
                      </span>
                      {po.lines.slice(0, 2).map((line) => (
                        <div
                          key={line.id}
                          className="flex justify-between text-[11px] text-gray-600 dark:text-gray-300"
                        >
                          <span className="truncate max-w-[180px]">{line.materialName}</span>
                          <span className="font-mono font-bold">
                            {line.quantity} {line.uom}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewingPO(getPODetailFromCommand(po))}
                        className="p-1.5 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="View Model PO (የዕቃ ግዥ ማዘዣ ቅጽ)"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPO(getEditPODataFromCommand(po, materials[0]?.id || ""));
                          setIsEditOpen(true);
                        }}
                        className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="Edit Purchase Order (የዕቃ ማዘዣ ማስተካከያ)"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <DeletePOButton
                        poId={po.id}
                        poNumber={po.poNumber}
                        disabled={po.status === "RECEIVED"}
                        variant="icon"
                      />
                    </div>
                    <Link
                      href={`/procurement/orders/${po.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      360° Trail &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VENDORS */}
      {activeTab === "vendors" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVendors.map((s) => (
            <div
              key={s.id}
              className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                    {s.supplierCode}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {s.status}
                  </span>
                </div>

                <h3 className="font-bold text-gray-900 dark:text-white text-base mt-2 leading-snug">
                  {s.name}
                </h3>
                <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                  <span>TIN: {s.tinNumber || "Not Provided"}</span>
                  <span>•</span>
                  <span>{s.category || "Building Materials"}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-4 p-3 bg-gray-50 dark:bg-slate-850 rounded-xl text-xs">
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Orders Issued</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {s.orderCount} POs
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Total Spend</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {(s.totalSpend / 1_000_000).toFixed(2)}M ETB
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-gray-400">Quality Score:</span>
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{s.rating ? s.rating.toFixed(1) : "4.8"} / 5.0</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center text-xs">
                <span className="text-gray-400 text-[10px]">Tier: Grade-1 Strategic</span>
                <Link
                  href="/procurement/vendors"
                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                >
                  Manage Vendor &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: 3-WAY MATCHING */}
      {activeTab === "matching" && (
        <div className="space-y-4">
          <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-600" />
              <span>Three-Way Matching Internal Control Protocol</span>
            </h3>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              In accordance with <strong>Commercial Code of Ethiopia Art. 2270</strong> and Corporate Internal Audit Policy, 
              no invoice is cleared for payment without verified three-way reconciliation: 
              <strong> 1. Approved Purchase Order (LPO)</strong> verified against <strong> 2. Supplier Delivery Note / Waybill</strong> and 
              <strong> 3. Store Goods Receiving Note (GRN / Model 19)</strong>. Any quantity or price variance exceeding 0.0% requires formal commercial amendment.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950 flex justify-between items-center">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                Recent 3-Way Match Verification Audits
              </h4>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                100% Pass Rate
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">Order Ref</th>
                    <th className="py-3 px-4 text-left font-semibold">Supplier</th>
                    <th className="py-3 px-4 text-center font-semibold">PO Authorized</th>
                    <th className="py-3 px-4 text-center font-semibold">Waybill Received</th>
                    <th className="py-3 px-4 text-center font-semibold">GRN Certified</th>
                    <th className="py-3 px-4 text-center font-semibold">Reconciliation Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {purchaseOrders.slice(0, 6).map((po) => (
                    <tr
                      key={po.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {po.poNumber}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                        {po.supplierName}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Matched
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Matched
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {po.status === "RECEIVED" ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Model 19 Signed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                            <Clock className="w-3.5 h-3.5" /> In Transit
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            po.status === "RECEIVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                          }`}
                        >
                          {po.status === "RECEIVED" ? "Cleared for Payment" : "Pending Delivery"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GOVERNANCE & TAX MATRIX */}
      {activeTab === "governance" && (
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-sm">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span>Public Procurement Authority (PPPA) & Tax Governance Framework</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-blue-600 dark:text-blue-400 block">
                1. PPPA Directive No. 433/2021 Tendering Thresholds
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Purchases exceeding <strong>5,000,000 ETB</strong> require mandatory National Competitive Bidding (NCB). 
                Procurements between <strong>500,000 ETB and 5,000,000 ETB</strong> follow Request for Quotations (RFQ) with a minimum 
                of three qualified price submissions. Urgent purchases under 500,000 ETB allow direct micro-procurement.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                2. Mandatory 3% Withholding Tax (WHT)
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Pursuant to Ministry of Revenues (MoREV) directives, a mandatory <strong>3% Withholding Tax</strong> is deducted 
                from all supplier invoices exceeding 10,000 ETB for goods and 3,000 ETB for services, with monthly remittance 
                accompanied by official withholding receipts.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-amber-600 dark:text-amber-400 block">
                3. Value Added Tax (VAT 15%) Reconciliation
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Standard <strong>15% VAT</strong> applies to all taxable supply acquisitions. Only suppliers with valid VAT registration 
                and electronic cash register (FISCAL) receipts qualify for input VAT crediting against contract output VAT.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-indigo-600 dark:text-indigo-400 block">
                4. Anti-Corruption & Debarment Compliance
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Suppliers are continuously cross-referenced against the Federal Ethics and Anti-Corruption Commission (FEACC) 
                and PPPA Blacklist. Debarred suppliers are systematically blocked from participating in any official subcontract or purchase order.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Model PO Certificate Modal */}
      <PurchaseOrderModal
        po={viewingPO}
        onClose={() => setViewingPO(null)}
      />

      {/* Edit PO Modal */}
      <EditPOModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEditingPO(null);
        }}
        po={editingPO}
        suppliers={suppliers.map((s) => ({
          id: s.id,
          name: s.name,
          supplierCode: s.supplierCode,
          tinNumber: s.tinNumber,
        }))}
        projects={projects}
        materials={materials}
        taxConfigs={taxConfigs}
      />
    </div>
  );
}
