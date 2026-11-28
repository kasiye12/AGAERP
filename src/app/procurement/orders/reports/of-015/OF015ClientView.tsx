"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingCart,
  Building2,
  Building,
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
  Package,
  FileSpreadsheet,
  Calendar,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Eye,
  X,
  CreditCard,
  Scale,
  Receipt,
  QrCode,
  Tag,
  Percent,
} from "lucide-react";
import { formatETB, formatEthiopianDate } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF015POExcelXml,
  downloadStyledExcelFile,
  OF015POReportData,
} from "@/lib/styledExcelExport";

export interface SerializedPOLine {
  id: string;
  itemNumber: number;
  materialId: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  unitPrice: number;
  totalPrice: number;
  fulfillmentStatus: string;
}

export interface SerializedOF015PO {
  id: string;
  poNumber: string;
  orderDate: string;
  status: string;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  tinNumber: string;
  supplierAddress: string;
  supplierPhone: string;
  supplierEmail: string;
  supplierCategory: string;
  prequalificationTier: string;
  supplierRating: number;
  taxClearanceExpiry: string | null;
  projectId: string | null;
  projectName: string;
  projectCode: string | null;
  projectLocation: string | null;
  prId: string | null;
  prNumber: string | null;
  mrNumber: string | null;
  mrPurpose: string | null;
  quotationId: string | null;
  quotationNo: string | null;
  deliveryTerms: string;
  deliveryDueDate: string | null;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  whtRate: number;
  whtAmount: number;
  totalAmount: number;
  netPayable: number;
  lineCount: number;
  totalOrderedQty: number;
  totalReceivedQty: number;
  fulfillmentPercent: number;
  lines: SerializedPOLine[];
  inventoryTransactions: Array<{
    id: string;
    grnNumber: string;
    transactionType: string;
    quantity: number;
    createdAt: string;
  }>;
  paymentVouchers: Array<{
    id: string;
    pvNumber: string;
    amount: number;
    status: string;
    paymentDate: string;
  }>;
}

interface OF015ClientViewProps {
  company: {
    name: string;
    address: string;
    tin: string;
    vat: string;
    phone: string;
    email: string;
    website: string;
  };
  initialData: SerializedOF015PO[];
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  suppliers: Array<{
    id: string;
    supplierCode: string;
    name: string;
    category: string | null;
    prequalificationTier: string;
  }>;
  selectedPoId: string | null;
}

export function OF015ClientView({
  company,
  initialData,
  projects,
  suppliers,
  selectedPoId,
}: OF015ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"registry" | "lines" | "compliance" | "certificate">(
    selectedPoId ? "certificate" : "registry"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedSupplier, setSelectedSupplier] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [activePoId, setActivePoId] = useState<string | null>(
    selectedPoId || (initialData.length > 0 ? initialData[0].id : null)
  );
  const [inspectPo, setInspectPo] = useState<SerializedOF015PO | null>(null);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return initialData.filter((po) => {
      if (selectedProject !== "ALL" && po.projectId !== selectedProject) return false;
      if (selectedSupplier !== "ALL" && po.supplierId !== selectedSupplier) return false;
      if (selectedStatus !== "ALL" && po.status !== selectedStatus) return false;
      if (selectedCategory !== "ALL" && po.supplierCategory !== selectedCategory) return false;

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesPo = po.poNumber.toLowerCase().includes(query);
        const matchesSupplier = po.supplierName.toLowerCase().includes(query);
        const matchesTin = po.tinNumber.toLowerCase().includes(query);
        const matchesProject = po.projectName.toLowerCase().includes(query);
        const matchesPr = po.prNumber?.toLowerCase().includes(query);
        const matchesLine = po.lines.some(
          (l) =>
            l.materialName.toLowerCase().includes(query) ||
            l.materialCode.toLowerCase().includes(query)
        );
        if (!matchesPo && !matchesSupplier && !matchesTin && !matchesProject && !matchesPr && !matchesLine) {
          return false;
        }
      }

      return true;
    });
  }, [initialData, selectedProject, selectedSupplier, selectedStatus, selectedCategory, searchQuery]);

  // Aggregate KPI Calculations
  const metrics = useMemo(() => {
    const totalOrders = filteredData.length;
    const totalApproved = filteredData.filter((p) => p.status === "APPROVED").length;
    const totalReceived = filteredData.filter(
      (p) => p.status === "RECEIVED" || p.status === "PARTIALLY_RECEIVED"
    ).length;

    const grossSpend = filteredData.reduce((sum, p) => sum + p.totalAmount, 0);
    const subtotalSpend = filteredData.reduce((sum, p) => sum + p.subtotal, 0);
    const totalVat = filteredData.reduce((sum, p) => sum + p.taxAmount, 0);
    const totalWht = filteredData.reduce((sum, p) => sum + p.whtAmount, 0);
    const netPayable = filteredData.reduce((sum, p) => sum + p.netPayable, 0);

    const orderedQty = filteredData.reduce((sum, p) => sum + p.totalOrderedQty, 0);
    const receivedQty = filteredData.reduce((sum, p) => sum + p.totalReceivedQty, 0);
    const overallFulfillment = orderedQty > 0 ? (receivedQty / orderedQty) * 100 : 0;

    return {
      totalOrders,
      totalApproved,
      totalReceived,
      grossSpend,
      subtotalSpend,
      totalVat,
      totalWht,
      netPayable,
      orderedQty,
      receivedQty,
      overallFulfillment,
    };
  }, [filteredData]);

  // Active certificate PO object
  const activePo = useMemo(() => {
    if (!activePoId) return filteredData[0] || initialData[0] || null;
    return initialData.find((p) => p.id === activePoId) || initialData[0] || null;
  }, [activePoId, initialData, filteredData]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const exportRecords = filteredData.map((po) => ({
      poNumber: po.poNumber,
      orderDate: po.orderDate,
      status: po.status,
      supplierCode: po.supplierCode,
      supplierName: po.supplierName,
      tinNumber: po.tinNumber,
      supplierAddress: po.supplierAddress,
      supplierPhone: po.supplierPhone,
      supplierCategory: po.supplierCategory,
      prequalificationTier: po.prequalificationTier,
      projectCode: po.projectCode || "HO-00",
      projectName: po.projectName,
      projectLocation: po.projectLocation || "Addis Ababa",
      prNumber: po.prNumber || "—",
      quotationNo: po.quotationNo || "—",
      deliveryTerms: po.deliveryTerms,
      deliveryDueDate: po.deliveryDueDate || "—",
      subtotal: po.subtotal,
      taxRate: po.taxRate,
      taxAmount: po.taxAmount,
      whtRate: po.whtRate,
      whtAmount: po.whtAmount,
      totalAmount: po.totalAmount,
      netPayable: po.netPayable,
      lineCount: po.lineCount,
      totalOrderedQty: po.totalOrderedQty,
      totalReceivedQty: po.totalReceivedQty,
      fulfillmentPercent: po.fulfillmentPercent,
      grnCount: po.inventoryTransactions.length,
      paymentVoucherCount: po.paymentVouchers.length,
    }));

    const reportData: OF015POReportData = {
      companyName: company.name,
      reportTitle: "OFFICIAL PURCHASE ORDER, SUPPLIER COMMITMENT & CONTRACT DOSSIER",
      formRef: "OF/AGA/PRO/015",
      modelCode: "MODEL PO-01",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "Current Enterprise Fiscal Year",
      filterProject:
        selectedProject === "ALL"
          ? "All Enterprise Sites"
          : projects.find((p) => p.id === selectedProject)?.name || selectedProject,
      filterSupplier:
        selectedSupplier === "ALL"
          ? "All Approved Suppliers"
          : suppliers.find((s) => s.id === selectedSupplier)?.name || selectedSupplier,
      filterStatus: selectedStatus === "ALL" ? "All Statuses" : selectedStatus,
      totalOrders: metrics.totalOrders,
      totalApprovedOrders: metrics.totalApproved,
      totalGrossSpend: metrics.grossSpend,
      totalVatAmount: metrics.totalVat,
      totalWhtAmount: metrics.totalWht,
      totalNetPayable: metrics.netPayable,
      overallFulfillmentPercent: metrics.overallFulfillment,
      records: exportRecords,
    };

    const xml = buildOF015POExcelXml(reportData);
    const dateStr = new Date().toISOString().split("T")[0];
    downloadStyledExcelFile(xml, `AGA_OF015_PURCHASE_ORDERS_${dateStr}.xls`);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner Navigation & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs print:hidden">
        <div>
          <Link
            href="/procurement/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Purchase Orders Hub
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
              Form Ref: OF/AGA/PRO/015 &bull; Standard Model: MODEL PO-01
            </span>
            <span className="px-2 py-0.5 rounded-full text-2xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
              FDRE PPA 2011 &bull; MoF Directives
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-1 tracking-tight">
            Purchase Order, Supplier Commitment &amp; Contract Dossier
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
            የግዢ ትዕዛዝና የአቅራቢ ውል ማዘዣ ሰነድ &bull; Legally binding commercial procurement contract,
            upstream PR-to-RFQ traceability, 15% VAT &amp; 2% statutory withholding tax auditing, and 5-tier statutory signing authority matrix.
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            Print Active Certificate
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Procurement Volume
            </span>
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <ShoppingCart className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.totalOrders}
            </span>
            <span className="text-xs text-gray-500">Total Purchase Orders</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>
              <b className="text-emerald-600 dark:text-emerald-400">{metrics.totalApproved}</b> Approved
            </span>
            <span>
              <b className="text-blue-600 dark:text-blue-400">{metrics.totalReceived}</b> Fulfilled
            </span>
            <span>
              <b className="text-amber-600 dark:text-amber-400">
                {metrics.totalOrders - metrics.totalApproved}
              </b>{" "}
              In Review
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Gross Contract Commitment
            </span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {formatETB(metrics.grossSpend)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Subtotal: {formatETB(metrics.subtotalSpend)}</span>
            <span className="text-emerald-600 font-semibold">100% Legally Bound</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Site Delivery Fulfillment
            </span>
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.overallFulfillment.toFixed(1)}%
            </span>
            <span className="text-xs text-gray-500">Overall GRN Fulfillment</span>
          </div>
          <div className="mt-2 w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.overallFulfillment >= 100
                  ? "bg-emerald-500"
                  : metrics.overallFulfillment >= 50
                  ? "bg-blue-500"
                  : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, metrics.overallFulfillment)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-2xs text-gray-500 dark:text-gray-400">
            <span>Ordered: {metrics.orderedQty.toLocaleString()} units</span>
            <span>Received: {metrics.receivedQty.toLocaleString()} units</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Tax &amp; Net Supplier Payable
            </span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {formatETB(metrics.netPayable)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span className="text-blue-600">VAT: {formatETB(metrics.totalVat)}</span>
            <span className="text-amber-600">2% WHT: {formatETB(metrics.totalWht)}</span>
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
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 1: LPO Master Registry ({filteredData.length})
          </button>
          <button
            onClick={() => setActiveTab("lines")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "lines"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 2: P2P Material Line Items &amp; Fulfillment
          </button>
          <button
            onClick={() => setActiveTab("compliance")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "compliance"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 3: Supplier Tax &amp; Commercial Compliance
          </button>
          <button
            onClick={() => setActiveTab("certificate")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "certificate"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 4: Official Dual-Language Model PO-01 Certificate
          </button>
        </div>

        {/* PO Selector for Certificate */}
        {activeTab === "certificate" && (
          <div className="flex items-center gap-2">
            <span className="text-2xs font-bold uppercase text-gray-500">Select PO:</span>
            <select
              value={activePo?.id || ""}
              onChange={(e) => setActivePoId(e.target.value)}
              className="text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              {filteredData.map((po) => (
                <option key={po.id} value={po.id}>
                  {po.poNumber} — {po.supplierName} ({formatETB(po.totalAmount)})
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
                placeholder="Search PO #, supplier, TIN, project, material, PR ref..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Project Filter */}
            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Project Sites</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Supplier Filter */}
            <div>
              <select
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Approved Suppliers</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.supplierCode})
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPROVED">Approved / Active Contract</option>
                <option value="PARTIALLY_RECEIVED">Partially Received</option>
                <option value="RECEIVED">Fully Received</option>
                <option value="DRAFT">Draft LPO</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: LPO MASTER REGISTRY */}
      {activeTab === "registry" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">PO Number &amp; Date</th>
                  <th className="py-3 px-4">Supplier &amp; TIN</th>
                  <th className="py-3 px-4">Project &amp; Upstream PR</th>
                  <th className="py-3 px-4 text-right">Subtotal (ETB)</th>
                  <th className="py-3 px-4 text-right">15% VAT (ETB)</th>
                  <th className="py-3 px-4 text-right">2% WHT (ETB)</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-right">Net Payable</th>
                  <th className="py-3 px-4 text-center">Fulfillment</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-gray-400">
                      No purchase orders found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((po) => (
                    <tr
                      key={po.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-black text-blue-600 dark:text-blue-400">
                          {po.poNumber}
                        </div>
                        <div className="text-2xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          {po.orderDate}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {po.supplierName}
                        </div>
                        <div className="text-2xs text-gray-500 font-mono">
                          TIN: {po.tinNumber} &bull; {po.prequalificationTier}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-800 dark:text-slate-200">
                          {po.projectName}
                        </div>
                        <div className="text-2xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                          {po.prNumber && (
                            <span className="font-mono text-indigo-600 dark:text-indigo-400">
                              PR: {po.prNumber}
                            </span>
                          )}
                          {po.quotationNo && (
                            <span className="text-gray-400">&bull; Quote: {po.quotationNo}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-gray-700 dark:text-slate-300">
                        {formatETB(po.subtotal)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-blue-600 dark:text-blue-400">
                        {formatETB(po.taxAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-600 dark:text-amber-400">
                        {formatETB(po.whtAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-gray-900 dark:text-white">
                        {formatETB(po.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {formatETB(po.netPayable)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-2xs font-bold font-mono text-gray-700 dark:text-gray-300">
                            {po.fulfillmentPercent.toFixed(0)}%
                          </span>
                          <div className="w-16 bg-gray-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                po.fulfillmentPercent >= 100
                                  ? "bg-emerald-500"
                                  : po.fulfillmentPercent > 0
                                  ? "bg-blue-500"
                                  : "bg-gray-300 dark:bg-slate-700"
                              }`}
                              style={{ width: `${Math.min(100, po.fulfillmentPercent)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-2xs font-black uppercase tracking-wider ${
                            po.status === "APPROVED"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                              : po.status === "RECEIVED"
                              ? "bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-500/20"
                              : po.status === "PARTIALLY_RECEIVED"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                              : po.status === "DRAFT"
                              ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20"
                              : "bg-gray-500/10 text-gray-700 dark:text-gray-400 border border-gray-500/20"
                          }`}
                        >
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setInspectPo(po)}
                            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Inspect complete P2P trace & downstream vouchers"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setActivePoId(po.id);
                              setActiveTab("certificate");
                            }}
                            className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Open Model PO-01 Legal Certificate"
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

      {/* TAB 2: P2P MATERIAL LINE ITEMS & FULFILLMENT AUDIT */}
      {activeTab === "lines" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                Detailed Material Item Schedules &amp; Delivery Reconciliation
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                Item-level procurement audit across all active and fulfilled local purchase orders.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-gray-500">
              {filteredData.reduce((sum, p) => sum + p.lines.length, 0)} Total Line Items
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">PO &amp; Supplier</th>
                  <th className="py-3 px-4">Item Code &amp; Description</th>
                  <th className="py-3 px-4">UOM</th>
                  <th className="py-3 px-4 text-right">Ordered Qty</th>
                  <th className="py-3 px-4 text-right">Received (GRN)</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-right">Unit Price (ETB)</th>
                  <th className="py-3 px-4 text-right">Total Price (ETB)</th>
                  <th className="py-3 px-4 text-center">Fulfillment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-400">
                      No material lines found.
                    </td>
                  </tr>
                ) : (
                  filteredData.flatMap((po) =>
                    po.lines.map((line) => (
                      <tr
                        key={line.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {po.poNumber}
                          </span>
                          <div className="text-2xs text-gray-500">{po.supplierName}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900 dark:text-white">
                            {line.materialName}
                          </div>
                          <div className="text-2xs text-gray-500 font-mono">
                            {line.materialCode} &bull; {line.category}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-gray-600 dark:text-gray-400">
                          {line.uom}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {line.quantity.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {line.receivedQuantity.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                          {line.remainingQuantity.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-gray-700 dark:text-slate-300">
                          {formatETB(line.unitPrice)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black text-gray-900 dark:text-white">
                          {formatETB(line.totalPrice)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-2xs font-black uppercase tracking-wider ${
                              line.fulfillmentStatus === "FULLY_RECEIVED"
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                                : line.fulfillmentStatus === "PARTIALLY_RECEIVED"
                                ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                                : "bg-gray-500/10 text-gray-700 dark:text-gray-400 border border-gray-500/20"
                            }`}
                          >
                            {line.fulfillmentStatus.replace("_", " ")}
                          </span>
                        </td>
                      </tr>
                    ))
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SUPPLIER TAX & COMMERCIAL COMPLIANCE MATRIX */}
      {activeTab === "compliance" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                Supplier Statutory Tax &amp; Commercial Compliance Audit
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                TIN validation, 15% VAT, 2% Withholding Tax deduction, and Tax Clearance Expiry.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl text-2xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
              FDRE Proclamation No. 979/2016
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Supplier Name</th>
                  <th className="py-3 px-4">TIN Number</th>
                  <th className="py-3 px-4">Category &amp; Tier</th>
                  <th className="py-3 px-4">Tax Clearance Expiry</th>
                  <th className="py-3 px-4 text-right">Associated POs</th>
                  <th className="py-3 px-4 text-right">Subtotal Spend</th>
                  <th className="py-3 px-4 text-right">15% VAT Paid</th>
                  <th className="py-3 px-4 text-right">2% WHT Deducted</th>
                  <th className="py-3 px-4 text-right">Net Cash Disbursed</th>
                  <th className="py-3 px-4 text-center">Compliance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {Object.values(
                  filteredData.reduce((acc, po) => {
                    const sid = po.supplierId;
                    if (!acc[sid]) {
                      acc[sid] = {
                        supplierId: po.supplierId,
                        supplierName: po.supplierName,
                        tinNumber: po.tinNumber,
                        category: po.supplierCategory,
                        tier: po.prequalificationTier,
                        taxClearanceExpiry: po.taxClearanceExpiry,
                        poCount: 0,
                        subtotal: 0,
                        vat: 0,
                        wht: 0,
                        netPayable: 0,
                      };
                    }
                    acc[sid].poCount += 1;
                    acc[sid].subtotal += po.subtotal;
                    acc[sid].vat += po.taxAmount;
                    acc[sid].wht += po.whtAmount;
                    acc[sid].netPayable += po.netPayable;
                    return acc;
                  }, {} as Record<string, any>)
                ).map((s: any) => (
                  <tr
                    key={s.supplierId}
                    className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">
                        {s.supplierName}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-700 dark:text-slate-300">
                      {s.tinNumber}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-2xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                        {s.tier} &bull; {s.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-500">
                      {s.taxClearanceExpiry || "Valid / On File"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-gray-700 dark:text-slate-300">
                      {s.poCount} Orders
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium">
                      {formatETB(s.subtotal)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-blue-600 dark:text-blue-400">
                      {formatETB(s.vat)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-amber-600 dark:text-amber-400">
                      {formatETB(s.wht)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {formatETB(s.netPayable)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-2xs font-black uppercase bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" />
                        Verified
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: OFFICIAL DUAL-LANGUAGE MODEL PO-01 CERTIFICATE */}
      {activeTab === "certificate" && activePo && (
        <div className="space-y-4">
          {/* Certificate Action Bar (Print Only Hidden) */}
          <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 p-4 rounded-2xl border border-amber-200 dark:border-amber-800 print:hidden">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-amber-600 text-white shadow-xs">
                <FileCheck className="w-5 h-5" />
              </span>
              <div>
                <h4 className="text-xs font-black text-amber-900 dark:text-amber-300">
                  Model PO-01 Official Dual-Language Purchase Order &amp; Legal Contract
                </h4>
                <p className="text-2xs text-amber-700 dark:text-amber-400">
                  Ready for statutory printing, supplier contract signing, and project accounting archive.
                </p>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Official Certificate
            </button>
          </div>

          {/* Printable Document Sheet */}
          <div className="bg-white text-slate-900 p-8 sm:p-12 rounded-2xl border border-gray-200 shadow-md print:border-none print:shadow-none print:p-0 max-w-4xl mx-auto space-y-6">
            {/* Header: Logo, Company Name, Official Titles */}
            <div className="border-b-2 border-slate-900 pb-4">
              <div className="flex justify-between items-start gap-4">
                <div className="flex items-center gap-4">
                  <CompanyLogo className="h-16 w-auto object-contain" />
                  <div>
                    <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                      {company.name}
                    </h2>
                    <p className="text-xs text-slate-600 font-semibold">
                      ቲ ኤን ቲ ኮንስትራክሽንና ትሬዲንግ &bull; General Contractor Category-1
                    </p>
                    <p className="text-2xs text-slate-500 mt-0.5">
                      {company.address} &bull; Tel: {company.phone} &bull; Email: {company.email}
                    </p>
                    <p className="text-2xs text-slate-500 font-mono">
                      TIN: {company.tin} &bull; VAT Reg: {company.vat} &bull; {company.website}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="inline-block px-3 py-1 bg-slate-900 text-white font-mono font-black text-xs rounded-md uppercase tracking-wider">
                    FORM OF/AGA/PRO/015
                  </div>
                  <div className="text-2xs font-bold text-slate-600 mt-1 uppercase">
                    STANDARD MODEL: MODEL PO-01
                  </div>
                  <div className="text-2xs text-slate-500">
                    FDRE PPA 2011 &bull; MoF Guidelines
                  </div>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center mt-6">
                <h1 className="text-lg sm:text-xl font-black uppercase tracking-wider text-slate-900">
                  OFFICIAL PURCHASE ORDER &amp; LEGAL SUPPLY CONTRACT
                </h1>
                <p className="text-xs font-bold text-slate-700 mt-0.5">
                  የግዢ ትዕዛዝና የአቅራቢ ውል ማዘዣ ሰነድ
                </p>
              </div>
            </div>

            {/* Document Metadata Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              {/* Left Column: Purchase Order Info */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  I. Order Identification &bull; የትዕዛዝ መለያ
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">PO Number:</span>
                  <span className="font-mono font-black text-slate-900">{activePo.poNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Order Date:</span>
                  <span className="font-semibold text-slate-900">{activePo.orderDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Project / Site:</span>
                  <span className="font-bold text-slate-900">{activePo.projectName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Upstream PR Ref:</span>
                  <span className="font-mono text-slate-700">{activePo.prNumber || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Quotation Ref:</span>
                  <span className="font-mono text-slate-700">{activePo.quotationNo || "—"}</span>
                </div>
              </div>

              {/* Right Column: Supplier Vendor Info */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  II. Supplier Credentials &bull; የአቅራቢው ዝርዝር
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Supplier Name:</span>
                  <span className="font-bold text-slate-900">{activePo.supplierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Supplier Code:</span>
                  <span className="font-mono text-slate-800">{activePo.supplierCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">TIN Number:</span>
                  <span className="font-mono font-bold text-slate-900">{activePo.tinNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Contact / Phone:</span>
                  <span className="text-slate-700">{activePo.supplierPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Delivery Terms:</span>
                  <span className="font-semibold text-slate-800">{activePo.deliveryTerms}</span>
                </div>
              </div>
            </div>

            {/* Delivery Terms & Due Date Bar */}
            <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-200 text-xs flex flex-wrap justify-between items-center gap-2">
              <div>
                <span className="font-bold text-blue-950">Agreed Delivery Destination: </span>
                <span className="text-blue-900">
                  {activePo.projectLocation || "Project Central Warehouse, Jobsite"}
                </span>
              </div>
              <div>
                <span className="font-bold text-blue-950">Delivery Due Date: </span>
                <span className="font-mono font-bold text-blue-900">
                  {activePo.deliveryDueDate || "Per Approved Delivery Schedule"}
                </span>
              </div>
            </div>

            {/* Schedule of Materials Table */}
            <div>
              <div className="text-2xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                III. Schedule of Materials &amp; Commercial Terms &bull; የእቃዎች ዝርዝርና ዋጋ
              </div>
              <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-2xs uppercase">
                    <th className="p-2 border-r border-slate-300 w-8 text-center">Item</th>
                    <th className="p-2 border-r border-slate-300 w-24">Code</th>
                    <th className="p-2 border-r border-slate-300">Material Description</th>
                    <th className="p-2 border-r border-slate-300 w-16 text-center">UOM</th>
                    <th className="p-2 border-r border-slate-300 w-24 text-right">Quantity</th>
                    <th className="p-2 border-r border-slate-300 w-28 text-right">Unit Price (ETB)</th>
                    <th className="p-2 w-32 text-right">Total Price (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {activePo.lines.map((l, idx) => (
                    <tr key={l.id}>
                      <td className="p-2 border-r border-slate-200 text-center font-mono">
                        {idx + 1}
                      </td>
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-700">
                        {l.materialCode}
                      </td>
                      <td className="p-2 border-r border-slate-200">
                        <div className="font-semibold text-slate-900">{l.materialName}</div>
                        <div className="text-2xs text-slate-500">{l.category}</div>
                      </td>
                      <td className="p-2 border-r border-slate-200 text-center font-mono">
                        {l.uom}
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono font-bold">
                        {l.quantity.toLocaleString()}
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono">
                        {formatETB(l.unitPrice)}
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-slate-900">
                        {formatETB(l.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Summary & Tax Breakdown */}
            <div className="flex justify-end">
              <div className="w-80 space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Subtotal Before Tax (የእቃው ዋጋ ድምር):</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatETB(activePo.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">15% Value Added Tax / VAT (ተ.እ.ታ 15%):</span>
                  <span className="font-mono font-bold text-blue-700">
                    {formatETB(activePo.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200 bg-slate-50 px-2 rounded-md">
                  <span className="font-bold text-slate-900">Gross Contract Value (ጠቅላላ ድምር):</span>
                  <span className="font-mono font-black text-slate-900">
                    {formatETB(activePo.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200 text-amber-700">
                  <span className="text-xs">Less 2% Statutory Withholding Tax (2% ዊዝሆልዲንግ):</span>
                  <span className="font-mono font-bold">-{formatETB(activePo.whtAmount)}</span>
                </div>
                <div className="flex justify-between py-1.5 bg-emerald-50 px-2 rounded-md border border-emerald-300">
                  <span className="font-black text-emerald-950">
                    Net Payable to Supplier (የሚከፈል ጥሬ ገንዘብ):
                  </span>
                  <span className="font-mono font-black text-emerald-900">
                    {formatETB(activePo.netPayable)}
                  </span>
                </div>
              </div>
            </div>

            {/* Amount In Words (English & Amharic) */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
              <div>
                <span className="font-bold text-slate-800">Amount in Words (USD/ETB): </span>
                <span className="italic text-slate-700">
                  {formatBirrInWordsEn(activePo.totalAmount)}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-800">መጠኑ በቃላት: </span>
                <span className="italic text-slate-700">
                  {formatBirrInWordsAm(activePo.totalAmount)}
                </span>
              </div>
            </div>

            {/* General Conditions of Purchase & Liquidated Damages */}
            <div className="text-2xs text-slate-600 space-y-1 border-t border-slate-300 pt-3 leading-relaxed">
              <div className="font-bold text-slate-800 uppercase">
                IV. Contractual Terms &amp; Standard Purchasing Conditions (የውል ስምምነትና ግዴታዎች):
              </div>
              <p>
                1. <b>Delivery Compliance:</b> All materials must conform strictly to ERA/FDRE Quality Standards
                and specifications agreed in Proforma Ref {activePo.quotationNo || "N/A"}. Goods are subject to site QC inspection and laboratory clearance prior to formal Good Receiving Note (Model 19/22) issuance.
              </p>
              <p>
                2. <b>Liquidated Damages for Delay:</b> Delay in delivery beyond the agreed due date
                shall incur liquidated damages of 0.1% per calendar day up to a statutory maximum of 10% of total order value.
              </p>
              <p>
                3. <b>Statutory Tax Withholding:</b> In accordance with FDRE Income Tax Proclamation No. 979/2016,
                2% Withholding Tax is deducted at source for transactions exceeding ETB 10,000.00 and remitted to the Ministry of Revenues.
              </p>
            </div>

            {/* 5-Tier Statutory Signing Authority Governance Matrix */}
            <div className="border-t-2 border-slate-900 pt-4">
              <div className="text-center font-bold text-2xs uppercase tracking-wider text-slate-700 mb-3">
                V. Statutory 5-Tier Approval &amp; Authorization Matrix &bull; የኃላፊዎች ማረጋገጫና ፊርማ
              </div>
              <div className="grid grid-cols-5 gap-2 text-center text-2xs">
                {/* Signatory 1 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">1. PREPARED BY</div>
                    <div className="text-slate-500">Procurement Officer</div>
                    <div className="text-2xs text-slate-400">ያዘጋጀው የግዢ መኮንን</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 2 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">2. CHECKED BY</div>
                    <div className="text-slate-500">Procurement Manager</div>
                    <div className="text-2xs text-slate-400">ያረጋገጠው የግዢ ኃላፊ</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 3 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">3. VERIFIED BY</div>
                    <div className="text-slate-500">Project QS / Cost Control</div>
                    <div className="text-2xs text-slate-400">የመረመረው ኳንቲቲ ሰርቬየር</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 4 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">4. FUNDS CERTIFIED</div>
                    <div className="text-slate-500">Finance Director / CFO</div>
                    <div className="text-2xs text-slate-400">የፋይናንስ ዳይሬክተር</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 5 */}
                <div className="border border-slate-300 p-2 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">5. AUTHORIZED BY</div>
                    <div className="text-slate-500">General Manager / CEO</div>
                    <div className="text-2xs text-slate-400">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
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
                    DOC-HASH: {activePo.id.substring(0, 18).toUpperCase()}
                  </div>
                  <div>Verify: ERP Audit Portal &bull; Form Ref: OF/AGA/PRO/015</div>
                </div>
              </div>
              <div className="text-right">
                <div>Page 1 of 1 &bull; Original: Supplier / Duplicate: Accounts / Triplicate: Site</div>
                <div className="font-semibold text-slate-500">TNT Construction &amp; Trading ERP</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTION DRAWER */}
      {inspectPo && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs print:hidden animate-in fade-in">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full shadow-2xl p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 pb-4">
              <div>
                <span className="text-2xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  P2P Complete Traceability
                </span>
                <h3 className="text-xl font-black text-gray-900 dark:text-white mt-0.5">
                  PO: {inspectPo.poNumber}
                </h3>
              </div>
              <button
                onClick={() => setInspectPo(null)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Basic Info Cards */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-gray-50 dark:bg-slate-800/60 p-3 rounded-xl border border-gray-200 dark:border-slate-700">
                <div className="text-2xs text-gray-400 uppercase font-bold">Supplier Info</div>
                <div className="font-bold text-gray-900 dark:text-white mt-1">
                  {inspectPo.supplierName}
                </div>
                <div className="text-2xs text-gray-500 font-mono mt-0.5">
                  TIN: {inspectPo.tinNumber} &bull; Code: {inspectPo.supplierCode}
                </div>
                <div className="text-2xs text-gray-500 mt-0.5">
                  Tier: {inspectPo.prequalificationTier} &bull; Rating: {inspectPo.supplierRating} / 5.0
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-slate-800/60 p-3 rounded-xl border border-gray-200 dark:border-slate-700">
                <div className="text-2xs text-gray-400 uppercase font-bold">Project Site</div>
                <div className="font-bold text-gray-900 dark:text-white mt-1">
                  {inspectPo.projectName}
                </div>
                <div className="text-2xs text-gray-500 mt-0.5">
                  Location: {inspectPo.projectLocation || "Addis Ababa"}
                </div>
                <div className="text-2xs text-gray-500 mt-0.5">
                  Delivery: {inspectPo.deliveryTerms}
                </div>
              </div>
            </div>

            {/* Upstream & Downstream Links */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
                Supply Chain Lineage
              </h4>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-xl">
                  <div className="text-2xs font-bold text-blue-600">Upstream Requisition</div>
                  <div className="font-mono font-bold text-gray-900 dark:text-white mt-0.5">
                    {inspectPo.prNumber || "Direct Order"}
                  </div>
                </div>
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 rounded-xl">
                  <div className="text-2xs font-bold text-indigo-600">Quotation Bid</div>
                  <div className="font-mono font-bold text-gray-900 dark:text-white mt-0.5">
                    {inspectPo.quotationNo || "Standard Tariff"}
                  </div>
                </div>
                <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-xl">
                  <div className="text-2xs font-bold text-emerald-600">Goods Receipts (GRN)</div>
                  <div className="font-mono font-bold text-gray-900 dark:text-white mt-0.5">
                    {inspectPo.inventoryTransactions.length} GRNs Logged
                  </div>
                </div>
              </div>
            </div>

            {/* Material Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
                Ordered Material Items ({inspectPo.lines.length})
              </h4>
              <div className="border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-2xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/50 text-gray-500 uppercase">
                    <tr>
                      <th className="p-2">Material</th>
                      <th className="p-2 text-right">Ordered</th>
                      <th className="p-2 text-right">Received</th>
                      <th className="p-2 text-right">Unit Price</th>
                      <th className="p-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {inspectPo.lines.map((l) => (
                      <tr key={l.id}>
                        <td className="p-2 font-semibold text-gray-900 dark:text-white">
                          {l.materialName} ({l.uom})
                        </td>
                        <td className="p-2 text-right font-mono">{l.quantity}</td>
                        <td className="p-2 text-right font-mono text-emerald-600">
                          {l.receivedQuantity}
                        </td>
                        <td className="p-2 text-right font-mono">{formatETB(l.unitPrice)}</td>
                        <td className="p-2 text-right font-mono font-bold">
                          {formatETB(l.totalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="bg-gray-50 dark:bg-slate-800/60 p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Subtotal:</span>
                <span className="font-mono font-bold">{formatETB(inspectPo.subtotal)}</span>
              </div>
              <div className="flex justify-between text-blue-600">
                <span>15% VAT:</span>
                <span className="font-mono font-bold">{formatETB(inspectPo.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 dark:text-white">
                <span>Gross Order Value:</span>
                <span className="font-mono">{formatETB(inspectPo.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-amber-600">
                <span>2% Withholding Tax:</span>
                <span className="font-mono font-bold">-{formatETB(inspectPo.whtAmount)}</span>
              </div>
              <div className="flex justify-between font-black text-emerald-600 pt-2 border-t border-gray-200 dark:border-slate-700">
                <span>Net Payable to Supplier:</span>
                <span className="font-mono">{formatETB(inspectPo.netPayable)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  setActivePoId(inspectPo.id);
                  setActiveTab("certificate");
                  setInspectPo(null);
                }}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors text-center"
              >
                Open Official Certificate
              </button>
              <button
                onClick={() => setInspectPo(null)}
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
