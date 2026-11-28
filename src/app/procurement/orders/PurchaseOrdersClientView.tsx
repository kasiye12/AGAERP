"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Printer,
  ArrowLeft,
  FileText,
  Building,
  CheckCircle,
  Clock,
  Package,
  DollarSign,
  AlertTriangle,
  BadgeCheck,
  MapPin,
  Layers,
  Search,
  Filter,
  Download,
  ChevronDown,
  LayoutGrid,
  Table as TableIcon,
  Check,
  CheckCircle2,
  Calendar,
  Activity,
  Award,
  ExternalLink,
  ShieldCheck,
  Truck,
  Building2,
  Tag,
  Eye,
  Edit3,
  Trash2,
  FileSpreadsheet,
} from "lucide-react";
import {
  NewPOModal,
  GenerateRFQModal,
  UpdatePOStatusButton,
  DeletePOButton,
  EditPOModal,
  EditPOModalData,
} from "./POModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { PurchaseOrderModal, PODetail } from "@/components/common/PurchaseOrderModal";
import { formatETB } from "@/lib/statutoryTaxes";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";

export interface SerializedPOLine {
  id: string;
  materialId: string;
  materialName: string;
  materialCode: string;
  uom: string;
  quantity: number;
  receivedQuantity?: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SerializedPO {
  id: string;
  poNumber: string;
  orderDate: string;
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
  prId?: string | null;
  prNumber?: string | null;
  quotationId?: string | null;
  quotationNo?: string | null;
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  tinNumber: string | null;
  supplierAddress?: string | null;
  supplierPhone?: string | null;
  projectId: string | null;
  projectName: string;
  projectCode: string | null;
  fulfillmentPercent?: number;
  receivedTotal?: number;
  orderedTotal?: number;
  paymentVoucherCount?: number;
  latestVoucherNo?: string | null;
  lines: SerializedPOLine[];
}

function getPODetail(po: SerializedPO): PODetail {
  return {
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate,
    status: po.status,
    supplierName: po.supplierName,
    supplierCode: po.supplierCode,
    supplierTin: po.tinNumber,
    supplierAddress: po.supplierAddress,
    supplierPhone: po.supplierPhone,
    projectName: po.projectName,
    prNumber: po.prNumber,
    quotationNo: po.quotationNo,
    subtotal: po.subtotal || po.totalAmount,
    taxName: po.taxName,
    taxRate: po.taxRate || 15.0,
    taxAmount: po.taxAmount || 0,
    whtRate: po.whtRate || 0,
    whtAmount: po.whtAmount || 0,
    totalAmount: po.totalAmount,
    netPayable: po.netPayable,
    deliveryTerms: po.deliveryTerms,
    deliveryDueDate: po.deliveryDueDate,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialCode: l.materialCode,
      materialName: l.materialName,
      uom: l.uom,
      quantity: l.quantity,
      receivedQuantity: l.receivedQuantity || 0,
      unitPrice: l.unitPrice,
      totalPrice: l.totalPrice,
    })),
  };
}

function getEditPOData(po: SerializedPO): EditPOModalData {
  return {
    id: po.id,
    poNumber: po.poNumber,
    supplierId: po.supplierId,
    projectId: po.projectId,
    orderDate: po.orderDate,
    deliveryTerms: po.deliveryTerms,
    deliveryDueDate: po.deliveryDueDate,
    taxConfigId: po.taxConfigId,
    status: po.status,
    fulfillmentPercent: po.fulfillmentPercent,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialId: l.materialId,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      receivedQuantity: l.receivedQuantity,
    })),
  };
}

export interface SupplierOption {
  id: string;
  name: string;
  supplierCode: string;
  tinNumber: string | null;
}

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export interface MaterialOption {
  id: string;
  name: string;
  code: string;
  uom: string;
  category: string;
  unitCost?: number | null;
}

interface PurchaseOrdersClientViewProps {
  purchaseOrders: SerializedPO[];
  suppliers: SupplierOption[];
  projects: ProjectOption[];
  materials: MaterialOption[];
  winningQuotations?: any[];
  taxConfigs?: any[];
  preselectedQuotationId?: string | null;
}

export function PurchaseOrdersClientView({
  purchaseOrders,
  suppliers,
  projects,
  materials,
  winningQuotations = [],
  taxConfigs = [],
  preselectedQuotationId,
}: PurchaseOrdersClientViewProps) {
  const [viewingPO, setViewingPO] = useState<PODetail | null>(null);
  const [editingPO, setEditingPO] = useState<EditPOModalData | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    "orders" | "rfq" | "grn" | "statutory"
  >("orders");

  // View mode
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [supplierFilter, setSupplierFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [spendFilter, setSpendFilter] = useState("ALL");

  // Unique suppliers from orders
  const supplierNames = useMemo(() => {
    const set = new Set<string>();
    purchaseOrders.forEach((po) => set.add(po.supplierName));
    return Array.from(set).sort();
  }, [purchaseOrders]);

  // Unique projects from orders
  const projectNames = useMemo(() => {
    const set = new Set<string>();
    purchaseOrders.forEach((po) => set.add(po.projectName));
    return Array.from(set).sort();
  }, [purchaseOrders]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalOrders = purchaseOrders.length;
    const approvedOrders = purchaseOrders.filter(
      (po) => po.status === "APPROVED"
    ).length;
    const rfqOrders = purchaseOrders.filter(
      (po) => po.status === "RFQ"
    ).length;
    const receivedOrders = purchaseOrders.filter(
      (po) => po.status === "RECEIVED"
    ).length;
    const draftOrders = purchaseOrders.filter(
      (po) => po.status === "DRAFT"
    ).length;

    const totalCommittedSpend = purchaseOrders
      .filter((po) => po.status === "APPROVED" || po.status === "RECEIVED")
      .reduce((sum, po) => sum + po.totalAmount, 0);

    return {
      totalOrders,
      approvedOrders,
      rfqOrders,
      receivedOrders,
      draftOrders,
      totalCommittedSpend,
      activeSuppliersCount: suppliers.length,
    };
  }, [purchaseOrders, suppliers]);

  // Filtered Purchase Orders
  const filteredOrders = useMemo(() => {
    return purchaseOrders.filter((po) => {
      if (statusFilter !== "ALL" && po.status !== statusFilter) return false;
      if (supplierFilter !== "ALL" && po.supplierName !== supplierFilter)
        return false;
      if (projectFilter !== "ALL" && po.projectName !== projectFilter)
        return false;

      if (spendFilter === "HIGH_SPEND" && po.totalAmount < 1_000_000)
        return false;
      if (
        spendFilter === "MEDIUM_SPEND" &&
        (po.totalAmount < 100_000 || po.totalAmount >= 1_000_000)
      )
        return false;
      if (spendFilter === "LOW_SPEND" && po.totalAmount >= 100_000)
        return false;

      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inNum = po.poNumber.toLowerCase().includes(q);
        const inSup = po.supplierName.toLowerCase().includes(q);
        const inPrj = po.projectName.toLowerCase().includes(q);
        const inLines = po.lines.some((l) =>
          l.materialName.toLowerCase().includes(q)
        );
        return inNum || inSup || inPrj || inLines;
      }
      return true;
    });
  }, [
    purchaseOrders,
    statusFilter,
    supplierFilter,
    projectFilter,
    spendFilter,
    searchTerm,
  ]);

  // RFQ Orders for Tab 2
  const rfqOrdersList = useMemo(() => {
    return purchaseOrders.filter((po) => po.status === "RFQ");
  }, [purchaseOrders]);

  // Received Orders for Tab 3 (GRN)
  const receivedOrdersList = useMemo(() => {
    return purchaseOrders.filter(
      (po) => po.status === "RECEIVED" || po.status === "APPROVED"
    );
  }, [purchaseOrders]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "PO Number",
      "Supplier Code",
      "Supplier Name",
      "TIN Number",
      "Project Destination",
      "Order Date",
      "Line Items Count",
      "Total Amount (ETB)",
      "Status",
    ];

    const rows = purchaseOrders.map((po) => [
      po.poNumber,
      po.supplierCode,
      `"${po.supplierName.replace(/"/g, '""')}"`,
      po.tinNumber || "",
      `"${po.projectName.replace(/"/g, '""')}"`,
      po.orderDate.split("T")[0],
      String(po.lines.length),
      String(po.totalAmount),
      po.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("download", `AGA_PURCHASE_ORDERS_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <Link
            href="/procurement"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Procurement Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              SCM-PO • Purchase Order & RFQ Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Purchase Orders (LPO), RFQ & Supplier Commitments
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Generate Local Purchase Orders (LPO), evaluate competitive supplier RFQ bids, and track site goods receipts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Export PO CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500" />
            Print Ledger
          </button>
          <Link
            href="/procurement/orders/reports/of-015"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg shadow-xs transition-colors"
            title="Form OF/AGA/PRO/015 • Official Purchase Order, Supplier Commitment & Contract Dossier (MODEL PO-01)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            OF-015 Dossier
          </Link>
          <Link
            href="/procurement/orders/reports/purchase-order"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Official LPO Voucher (OF-003)
          </Link>
          <GenerateRFQModal
            suppliers={suppliers}
            projects={projects}
            materials={materials}
          />
          <NewPOModal
            suppliers={suppliers}
            projects={projects}
            materials={materials}
            winningQuotations={winningQuotations}
            taxConfigs={taxConfigs}
            preselectedQuotationId={preselectedQuotationId}
          />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Committed Spend */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Committed Procurement
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white font-mono">
            {(metrics.totalCommittedSpend / 1_000_000).toFixed(2)}M{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <p className="mt-1 text-xs text-blue-600 dark:text-blue-400 font-mono">
            {metrics.totalCommittedSpend.toLocaleString()} ETB authorized
          </p>
        </div>

        {/* KPI 2: Total Orders Count */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Total Purchase Orders
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
            {metrics.totalOrders}{" "}
            <span className="text-xs font-normal text-gray-500">LPOs</span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {metrics.approvedOrders} Approved • {metrics.rfqOrders} RFQ • {metrics.receivedOrders} Received
          </p>
        </div>

        {/* KPI 3: Received & Stocked */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Received & GRN Verified
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {metrics.receivedOrders}{" "}
            <span className="text-xs font-normal text-gray-500">Consignments</span>
          </div>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            Certified via Store Receipt Voucher (GRN)
          </p>
        </div>

        {/* KPI 4: Active Strategic Suppliers */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Qualified Suppliers
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
            {metrics.activeSuppliersCount}{" "}
            <span className="text-xs font-normal text-gray-500">Vendors</span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            TIN & Tax-clearance validated partners
          </p>
        </div>
      </div>

      {/* Official ISO Document Suite Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-4 rounded-2xl shadow-sm border border-blue-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600/30 border border-blue-400/40 rounded-xl text-blue-300 shrink-0">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-blue-200">
                Official ISO Document Engine • OF/AGA/PRC/003
              </span>
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Commercial Code Art. 2270
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Generate and print legally compliant 3-column bounded Local Purchase Order (LPO) contracts with statutory Ethiopian VAT &amp; 3% withholding deductions.
            </p>
          </div>
        </div>

        <Link
          href="/procurement/orders/reports/purchase-order"
          className="px-4 py-2 bg-white text-slate-900 hover:bg-blue-50 text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 shrink-0"
        >
          <Printer className="w-4 h-4 text-blue-600" />
          <span>Official LPO Voucher (OF-003)</span>
        </Link>
      </div>

      {/* Tabs Navigation */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-slate-800 gap-4 pb-2">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("orders")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "orders"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Purchase Orders ({purchaseOrders.length})
            </button>
            <button
              onClick={() => setActiveTab("rfq")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "rfq"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              RFQ Competitive Quotes ({rfqOrdersList.length})
            </button>
            <button
              onClick={() => setActiveTab("grn")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "grn"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Receiving & 3-Way Match ({receivedOrdersList.length})
            </button>
            <button
              onClick={() => setActiveTab("statutory")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "statutory"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              PPPA & MoREV Sourcing Matrix
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        {activeTab === "orders" && (
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search PO number, supplier, destination project, or line item..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All PO Statuses</option>
                <option value="APPROVED">Approved / Issued</option>
                <option value="RECEIVED">Received & Certified</option>
                <option value="RFQ">RFQ / Under Bidding</option>
                <option value="DRAFT">Draft</option>
              </select>

              {/* Supplier Filter */}
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Suppliers</option>
                {supplierNames.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              {/* Project Filter */}
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Destinations</option>
                {projectNames.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              {/* Spend Range */}
              <select
                value={spendFilter}
                onChange={(e) => setSpendFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Order Sizes</option>
                <option value="HIGH_SPEND">Major Order (&ge; 1M ETB)</option>
                <option value="MEDIUM_SPEND">Medium (100k - 1M ETB)</option>
                <option value="LOW_SPEND">Minor (&lt; 100k ETB)</option>
              </select>

              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200 dark:border-slate-700">
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Table View"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode("cards")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "cards"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Cards View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: PURCHASE ORDERS MASTER REGISTRY */}
      {/* ========================================================= */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <ShoppingCart className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No Purchase Orders Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No orders matched your search criteria. Generate a new purchase order using the button above.
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">PO Number</th>
                      <th className="py-3 px-4">Supplier & TIN</th>
                      <th className="py-3 px-4">Project Destination</th>
                      <th className="py-3 px-4">Order Date</th>
                      <th className="py-3 px-4 text-right">Commitment Value</th>
                      <th className="py-3 px-4">Line Items</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                    {filteredOrders.map((po) => (
                      <tr
                        key={po.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                          <Link
                            href={`/procurement/orders/${po.id}`}
                            className="hover:underline flex items-center gap-1"
                          >
                            {po.poNumber}
                            <ExternalLink className="w-3 h-3 text-gray-400" />
                          </Link>
                          {po.quotationNo && (
                            <span className="block text-[10px] text-purple-600 dark:text-purple-400 font-mono mt-0.5">
                              ↳ Quote: {po.quotationNo}
                            </span>
                          )}
                          {po.prNumber && (
                            <span className="block text-[10px] text-blue-600 dark:text-blue-400 font-mono mt-0.5">
                              ↳ PR: {po.prNumber}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-semibold text-gray-900 dark:text-white block">
                            {po.supplierName}
                          </span>
                          <span className="text-[10px] text-gray-500 font-mono">
                            {po.supplierCode} {po.tinNumber ? `• TIN: ${po.tinNumber}` : ""}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-800 dark:text-gray-200">
                          {po.projectName}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                          {formatDeterministicDate(po.orderDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                          <div>{formatETB(po.totalAmount)}</div>
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal">
                            {po.taxName || `VAT (${po.taxRate || 15}%)`}
                          </div>
                          {po.netPayable ? (
                            <div className="text-[10px] text-gray-500 font-normal">
                              Net: {formatETB(po.netPayable)}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-700">
                            {po.lines.length} lines
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <ApprovalStatusBadge
                            entityType="PO"
                            entityId={po.id}
                            entityTitle={po.poNumber}
                            currentStatus={po.status}
                            amount={po.totalAmount}
                          >
                            <StatusBadge
                              status={
                                po.status === "APPROVED"
                                  ? "Approved"
                                  : po.status === "RECEIVED"
                                  ? "Received"
                                  : po.status === "RFQ"
                                  ? "Pending"
                                  : po.status
                              }
                            />
                          </ApprovalStatusBadge>
                          {po.paymentVoucherCount && po.paymentVoucherCount > 0 ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 font-mono block mt-1">
                              PV-01 Issued
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <UpdatePOStatusButton
                              poId={po.id}
                              currentStatus={po.status}
                              poNumber={po.poNumber}
                              totalAmount={po.totalAmount}
                            />
                            <button
                              type="button"
                              onClick={() => setViewingPO(getPODetail(po))}
                              className="p-1.5 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
                              title="View Model PO (የዕቃ ግዥ ማዘዣ ቅጽ)"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPO(getEditPOData(po));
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
                              disabled={po.status === "RECEIVED" || ((po.fulfillmentPercent ?? 0) > 0)}
                              variant="icon"
                            />
                            <Link
                              href={`/procurement/orders/reports/purchase-order?id=${po.id}`}
                              className="px-2 py-1 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 rounded text-[11px] font-semibold border border-blue-300 dark:border-blue-800 transition flex items-center gap-1"
                              title="Print Official ISO Purchase Order Voucher (OF/AGA/PRC/003)"
                            >
                              Print OF-003 🖨️
                            </Link>
                            <Link
                              href={`/procurement/orders/${po.id}`}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-[11px] font-semibold transition"
                              title="360° P2P Traceability Trail"
                            >
                              360° Trail
                            </Link>
                            {po.fulfillmentPercent && po.fulfillmentPercent > 0 ? (
                              <Link
                                href="/finance/payables"
                                className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 rounded text-[11px] font-semibold border border-emerald-300 dark:border-emerald-800 transition"
                                title="3-Way Match & Pay in Accounts Payable"
                              >
                                3-Way Pay 💳
                              </Link>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredOrders.map((po) => (
                <div
                  key={po.id}
                  className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                          {po.poNumber}
                        </span>
                        <h4 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                          {po.supplierName}
                        </h4>
                        <span className="text-[11px] text-gray-500 font-mono">
                          {po.supplierCode} {po.tinNumber ? `• TIN: ${po.tinNumber}` : ""}
                        </span>
                      </div>
                      <ApprovalStatusBadge
                        entityType="PO"
                        entityId={po.id}
                        entityTitle={po.poNumber}
                        currentStatus={po.status}
                        amount={po.totalAmount}
                      >
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            po.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                              : po.status === "RECEIVED"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                              : po.status === "RFQ"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                              : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                          }`}
                        >
                          {po.status}
                        </span>
                      </ApprovalStatusBadge>
                    </div>

                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Destination:</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {po.projectName}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Total Value:</span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {po.totalAmount.toLocaleString()} ETB
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Order Date:</span>
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                          {formatDeterministicDate(po.orderDate)}
                        </span>
                      </div>
                    </div>

                    {/* Line Items snippet */}
                    {po.lines.length > 0 && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 space-y-0.5">
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          Included Materials:
                        </span>
                        {po.lines.slice(0, 2).map((l) => (
                          <div key={l.id} className="flex justify-between">
                            <span className="truncate max-w-[180px]">
                              • {l.materialName}
                            </span>
                            <span className="font-mono">
                              {l.quantity} {l.uom}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingPO(getPODetail(po))}
                        className="p-1.5 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="View Model PO (የዕቃ ግዥ ማዘዣ ቅጽ)"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPO(getEditPOData(po));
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
                        disabled={po.status === "RECEIVED" || ((po.fulfillmentPercent ?? 0) > 0)}
                        variant="icon"
                      />
                      <Link
                        href={`/procurement/orders/reports/purchase-order?id=${po.id}`}
                        className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 bg-blue-50 dark:bg-blue-950/50 px-2 py-1 rounded border border-blue-200 dark:border-blue-800"
                        title="Print Official ISO Local Purchase Order (OF/AGA/PRC/003)"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        OF-003
                      </Link>
                      <Link
                        href={`/procurement/orders/${po.id}`}
                        className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:underline flex items-center gap-1"
                        title="View 360° P2P Traceability Trail"
                      >
                        360°
                      </Link>
                    </div>
                    <UpdatePOStatusButton
                      poId={po.id}
                      currentStatus={po.status}
                      poNumber={po.poNumber}
                      totalAmount={po.totalAmount}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: RFQ COMPETITIVE SOURCING PIPELINE */}
      {/* ========================================================= */}
      {activeTab === "rfq" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Request for Quotations (RFQ) & Competitive Sourcing Engine
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Manage price quotation solicitations across pre-qualified suppliers under PPPA Directive No. 433/2021
                </p>
              </div>
            </div>

            {rfqOrdersList.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-gray-200 dark:border-slate-800 rounded-xl">
                <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  No active RFQ quotation solicitations pending. Click &ldquo;Generate RFQ&rdquo; above to solicit bids from pre-qualified suppliers.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {rfqOrdersList.map((rfq) => (
                  <div
                    key={rfq.id}
                    className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                          {rfq.poNumber}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white text-xs">
                          {rfq.supplierName}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Project: {rfq.projectName} • Date: {formatDeterministicDate(rfq.orderDate)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <UpdatePOStatusButton
                        poId={rfq.id}
                        currentStatus={rfq.status}
                        poNumber={rfq.poNumber}
                        totalAmount={rfq.totalAmount}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: RECEIVING & 3-WAY MATCH (GRN) */}
      {/* ========================================================= */}
      {activeTab === "grn" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  3-Way Matching: Purchase Order, Delivery Note & Store Receipt Voucher (GRN)
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Verification of physical goods receipts prior to finance disbursement and invoice clearing
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <span className="font-bold text-gray-900 dark:text-white block">
                  1. Purchase Order (LPO)
                </span>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Legally binding agreement defining committed quantities, agreed unit rates, and delivery delivery milestones.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <span className="font-bold text-gray-900 dark:text-white block">
                  2. Supplier Delivery Note / Waybill
                </span>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Supplier truck dispatch documentation verified by the site storekeeper upon weighbridge weighing and offloading.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <span className="font-bold text-gray-900 dark:text-white block">
                  3. Store Receipt Voucher (GRN / Model 19)
                </span>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Internal Ethiopian warehouse receiving voucher certifying item condition, QA laboratory pass certificate, and inventory stocking.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: STATUTORY STANDARDS & PPPA */}
      {/* ========================================================= */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  PPPA Directive No. 433/2021 & Ministry of Revenues (MoREV) Withholding Tax
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Statutory procurement guidelines for commercial competitive sourcing and tax compliance
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-gray-600 dark:text-gray-400">
              <div className="space-y-2 border-l-2 border-blue-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  PPPA Directive No. 433/2021: Sourcing Thresholds
                </h4>
                <p>
                  Direct procurement is permissible only for petty supplies under 50,000 ETB. Orders exceeding 100,000 ETB require at least three competitive pro-forma invoices through RFQ.
                </p>
                <p className="text-gray-500">
                  Major supplies exceeding 2,000,000 ETB must be tendered through National Competitive Bidding (NCB) with formal tender securities (CPO).
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-purple-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  Income Tax Proclamation No. 979/2016: 3% Withholding Tax
                </h4>
                <p>
                  The Main Contractor is legally mandated as a withholding agent to deduct 3% Withholding Tax (WHT) from the gross invoice amount for all supply transactions exceeding 10,000 ETB.
                </p>
                <p className="text-gray-500">
                  If the supplier fails to produce a valid TIN number and renewed trade license, a penalty rate of 30% WHT applies. Deductions must be remitted to MoREV within 30 days.
                </p>
              </div>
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
        suppliers={suppliers}
        projects={projects}
        materials={materials}
        taxConfigs={taxConfigs}
      />
    </div>
  );
}
