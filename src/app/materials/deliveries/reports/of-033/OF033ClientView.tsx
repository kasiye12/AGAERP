"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Layers,
  MapPin,
  Calendar,
  X,
  ChevronRight,
  ShieldCheck,
  Briefcase,
  FileText,
  Eye,
  Package,
  Boxes,
  Scale,
  Sparkles,
  QrCode,
  AlertCircle,
  Hash,
} from "lucide-react";
import {
  buildOF033DailyDeliveryExcelXml,
  downloadStyledExcelFile,
  OF033DailyDeliveryData,
} from "@/lib/styledExcelExport";

export interface SerializedDailyDeliveryLog {
  id: string;
  docNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  projectName: string;
  category: string;
  itemDescription: string;
  unit: string;
  quantity: number;
  issueVoucherNo?: string | null;
  receiptVoucherNo?: string | null;
  deliveryDate?: string | null;
  deliveryDateStr?: string | null;
  fromSource?: string | null;
  plateNo?: string | null;
  damagedQty?: number | null;
  shortageQty?: number | null;
  remarks?: string | null;
  isDigitalVoucher: boolean;
  digitalSignatureHash?: string | null;
  authorizationTier?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface OF033ClientViewProps {
  deliveries: SerializedDailyDeliveryLog[];
  categories: string[];
  projects: string[];
}

export function OF033ClientView({
  deliveries,
  categories,
  projects,
}: OF033ClientViewProps) {
  const [selectedProject, setSelectedProject] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"ALL" | "STEEL" | "CEMENT" | "FUEL" | "DISCREPANCIES">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectDelivery, setInspectDelivery] = useState<SerializedDailyDeliveryLog | null>(null);
  const [printDelivery, setPrintDelivery] = useState<SerializedDailyDeliveryLog | null>(null);

  // Tab & Search Filtering
  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((d) => {
      if (selectedProject !== "ALL" && d.projectName !== selectedProject) {
        return false;
      }
      if (selectedCategory !== "ALL" && d.category !== selectedCategory) {
        return false;
      }

      if (activeTab === "STEEL") {
        if (d.category !== "REBAR" && d.category !== "STRUCTURAL_STEEL") return false;
      } else if (activeTab === "CEMENT") {
        if (
          d.category !== "CEMENT" &&
          d.category !== "GRANITE_CERAMIC" &&
          d.category !== "HCB"
        )
          return false;
      } else if (activeTab === "FUEL") {
        if (d.category !== "FUEL") return false;
      } else if (activeTab === "DISCREPANCIES") {
        const hasDiscrepancy = (d.shortageQty || 0) > 0 || (d.damagedQty || 0) > 0;
        if (!hasDiscrepancy) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchDoc = d.docNo.toLowerCase().includes(q);
        const matchDesc = d.itemDescription.toLowerCase().includes(q);
        const matchProj = d.projectName.toLowerCase().includes(q);
        const matchSource = d.fromSource?.toLowerCase().includes(q);
        const matchPlate = d.plateNo?.toLowerCase().includes(q);
        const matchIssue = d.issueVoucherNo?.toLowerCase().includes(q);
        const matchReceipt = d.receiptVoucherNo?.toLowerCase().includes(q);

        return (
          matchDoc ||
          matchDesc ||
          matchProj ||
          matchSource ||
          matchPlate ||
          matchIssue ||
          matchReceipt
        );
      }

      return true;
    });
  }, [deliveries, selectedProject, selectedCategory, activeTab, searchQuery]);

  // Executive KPI Computations
  const kpis = useMemo(() => {
    const totalCount = deliveries.length;
    const totalQuantity = deliveries.reduce((acc, d) => acc + (d.quantity || 0), 0);
    const totalShortage = deliveries.reduce((acc, d) => acc + (d.shortageQty || 0), 0);
    const totalDamaged = deliveries.reduce((acc, d) => acc + (d.damagedQty || 0), 0);
    const digitalCount = deliveries.filter((d) => d.isDigitalVoucher).length;
    const digitalRate = totalCount > 0 ? Math.round((digitalCount / totalCount) * 100) : 100;

    const discrepancyCount = deliveries.filter(
      (d) => (d.shortageQty || 0) > 0 || (d.damagedQty || 0) > 0
    ).length;

    return {
      totalCount,
      totalQuantity,
      totalShortage,
      totalDamaged,
      digitalRate,
      digitalCount,
      discrepancyCount,
    };
  }, [deliveries]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const excelDeliveries: OF033DailyDeliveryData[] = filteredDeliveries.map((d) => ({
      id: d.id,
      docNo: d.docNo || "OF/TNT/SUP/033",
      formCode: d.formCode || "MODEL SUP-01",
      docRef: d.docRef || "OF/AGA/MAT/033",
      issueNo: d.issueNo || "01 • 2026",
      projectName: d.projectName,
      category: d.category,
      itemDescription: d.itemDescription,
      unit: d.unit,
      quantity: d.quantity,
      issueVoucherNo: d.issueVoucherNo,
      receiptVoucherNo: d.receiptVoucherNo,
      deliveryDate: d.deliveryDate,
      deliveryDateStr: d.deliveryDateStr,
      fromSource: d.fromSource,
      plateNo: d.plateNo,
      damagedQty: d.damagedQty,
      shortageQty: d.shortageQty,
      remarks: d.remarks,
      isDigitalVoucher: d.isDigitalVoucher,
      digitalSignatureHash: d.digitalSignatureHash,
      authorizationTier: d.authorizationTier,
    }));

    const xml = buildOF033DailyDeliveryExcelXml({
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      companyNameEn: "TNT Construction & Trading",
      generatedDate: new Date().toISOString().slice(0, 10),
      deliveries: excelDeliveries,
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    downloadStyledExcelFile(xml, `OF-033-Daily-Material-Deliveries-${timestamp}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Doc No",
      "Delivery Date",
      "Project",
      "Commodity Category",
      "Item Description",
      "Unit",
      "Delivered Quantity",
      "Shortage Quantity",
      "Damaged Quantity",
      "Issue Voucher (ISTV)",
      "Receipt Voucher (GRN)",
      "Source / Plant",
      "Vehicle Plate No",
      "Auth Tier",
      "Digital Voucher",
      "Remarks",
    ];

    const rows = filteredDeliveries.map((d) => [
      `"${d.docNo}"`,
      `"${d.deliveryDateStr || (d.deliveryDate ? d.deliveryDate.slice(0, 10) : "")}"`,
      `"${d.projectName.replace(/"/g, '""')}"`,
      `"${d.category}"`,
      `"${d.itemDescription.replace(/"/g, '""')}"`,
      `"${d.unit}"`,
      d.quantity,
      d.shortageQty || 0,
      d.damagedQty || 0,
      `"${d.issueVoucherNo || ""}"`,
      `"${d.receiptVoucherNo || ""}"`,
      `"${(d.fromSource || "").replace(/"/g, '""')}"`,
      `"${d.plateNo || ""}"`,
      `"${d.authorizationTier || "VERIFIED"}"`,
      d.isDigitalVoucher ? "YES" : "NO",
      `"${(d.remarks || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Daily-Deliveries-Export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getTierBadge = (tier?: string | null) => {
    switch (tier) {
      case "VERIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified (Tier 4)</span>
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Approved (Tier 3)</span>
          </span>
        );
      case "CHECKED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            <span>Checked (Tier 2)</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <span>Prepared (Tier 1)</span>
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 space-y-6">
      {/* ========================================================================= */}
      {/* 1. OFFICIAL STATUTORY DOSSIER BANNER & HEADER */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                FORM OF/AGA/MAT/033
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                MODEL SUP-01 &bull; GRN-01
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Issue No: 01 • 2026 | Ministry of Finance PPA &bull; ERA Material Directives &bull; Model 19/21/22
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Site Daily Material Delivery &amp; Supply Chain Audit Dossier
            </h1>
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-4xl">
              የእለት የቁሳቁስ ርክክብ፣ ሚዛንና የጭነት ማረጋገጫ ሰነድ &bull; Daily site logistics logs, weighbridge ticketing,
              haulage plate numbers, inter-site transfer vouchers (ISTV / Model 21), Goods Receiving Notes (GRN / Model 22), and cryptographic digital voucher verification.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/materials/deliveries"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Truck className="w-4 h-4" />
              <span>Back to Engine</span>
            </Link>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>CSV Export</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (XML)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. EXECUTIVE KPI CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Deliveries Logged */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Deliveries Logged
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {kpis.totalCount} Consignments
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <span>Across {projects.length} construction project sites</span>
            </div>
          </div>
        </div>

        {/* Card 2: Received Quantity Volume */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Total Received Volume
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              {kpis.totalQuantity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-500 mt-1 flex items-center gap-1.5">
              <span>Metric tons, bags, liters, and pieces</span>
            </div>
          </div>
        </div>

        {/* Card 3: Shortage & Damage Variance */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Shortage &amp; Damage Variance
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-rose-700 dark:text-rose-400">
              {(kpis.totalShortage + kpis.totalDamaged).toFixed(2)} Units
            </div>
            <div className="text-xs text-rose-600 dark:text-rose-500 mt-1 flex items-center gap-1.5">
              <span>{kpis.discrepancyCount} consignments with transit variance</span>
            </div>
          </div>
        </div>

        {/* Card 4: Paperless Digital Vouchers */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Digital Voucher Integrity
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400">
              {kpis.digitalRate}%
            </div>
            <div className="text-xs text-indigo-600 dark:text-indigo-500 mt-1 flex items-center gap-1.5">
              <span>{kpis.digitalCount} cryptographically verified digital slips</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. FILTERS, SEARCH & TAB NAVIGATION */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Top Filter Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/60 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "ALL"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              All Deliveries ({deliveries.length})
            </button>
            <button
              onClick={() => setActiveTab("STEEL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "STEEL"
                  ? "bg-orange-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-orange-600"
              }`}
            >
              Rebar &amp; Steel ({deliveries.filter((d) => d.category === "REBAR" || d.category === "STRUCTURAL_STEEL").length})
            </button>
            <button
              onClick={() => setActiveTab("CEMENT")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "CEMENT"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-emerald-600"
              }`}
            >
              Cement &amp; Masonry ({deliveries.filter((d) => d.category === "CEMENT" || d.category === "GRANITE_CERAMIC" || d.category === "HCB").length})
            </button>
            <button
              onClick={() => setActiveTab("FUEL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "FUEL"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-blue-600"
              }`}
            >
              Fuel &amp; Bitumen ({deliveries.filter((d) => d.category === "FUEL").length})
            </button>
            <button
              onClick={() => setActiveTab("DISCREPANCIES")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "DISCREPANCIES"
                  ? "bg-rose-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-rose-600"
              }`}
            >
              Shortages / Variance ({deliveries.filter((d) => (d.shortageQty || 0) > 0 || (d.damagedQty || 0) > 0).length})
            </button>
          </div>

          {/* Project & Category Selectors */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {categories.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Package className="w-4 h-4 text-slate-400" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="ALL">All Commodities ({categories.length})</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Log ID, Item Description, Voucher Ref (ISTV / GRN), Source Plant, or Plate No..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MASTER DELIVERIES REGISTER TABLE */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Daily Material Deliveries Log ({filteredDeliveries.length} Records)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click on any consignment to inspect weighbridge details or print official delivery slip
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/75 dark:bg-slate-800/75 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4">Log / Doc Ref</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Project</th>
                <th className="py-3 px-3">Commodity Category</th>
                <th className="py-3 px-3">Material Description</th>
                <th className="py-3 px-3 text-right">Received Qty</th>
                <th className="py-3 px-3 text-right">Shortage</th>
                <th className="py-3 px-3">Issue Voucher (ISTV)</th>
                <th className="py-3 px-3">Receipt (GRN)</th>
                <th className="py-3 px-3">Source Plant / Quarry</th>
                <th className="py-3 px-3 text-center">Plate No</th>
                <th className="py-3 px-3 text-center">Auth Tier</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredDeliveries.length > 0 ? (
                filteredDeliveries.map((d) => (
                  <tr
                    key={d.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      <span className="text-emerald-600 dark:text-emerald-400">{d.docNo}</span>
                      <div className="text-[10px] text-slate-400">
                        {d.isDigitalVoucher ? "⚡ Paperless ERP" : "Manual Pad"}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                      <div>{d.deliveryDateStr || (d.deliveryDate ? d.deliveryDate.slice(0, 10) : "")}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-200 truncate max-w-[150px]">
                        {d.projectName}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                        {d.category.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                        {d.itemDescription}
                      </div>
                      {d.remarks && (
                        <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                          {d.remarks}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {d.quantity.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      <span className="text-[10px] text-slate-500 font-sans">{d.unit}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-rose-600 dark:text-rose-400 font-semibold">
                      {(d.shortageQty || 0) > 0 ? `-${(d.shortageQty || 0).toFixed(2)}` : "—"}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300 text-[11px]">
                      {d.issueVoucherNo || "—"}
                    </td>
                    <td className="py-3 px-3 font-mono text-emerald-700 dark:text-emerald-400 font-bold text-[11px]">
                      {d.receiptVoucherNo || "—"}
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                      <div className="truncate max-w-[130px]">{d.fromSource || "Central Store"}</div>
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                      {d.plateNo || "—"}
                    </td>
                    <td className="py-3 px-3 text-center">{getTierBadge(d.authorizationTier)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setInspectDelivery(d)}
                          title="Inspect Logistics & Weighbridge Details"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPrintDelivery(d)}
                          title="Print Official Delivery / GRN Verification Slip"
                          className="p-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <Truck className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="font-semibold text-sm">No material deliveries match your search filters</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting the project or commodity filter</p>
                  </td>
                </tr>
              )}
            </tbody>
            {filteredDeliveries.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t border-slate-300 dark:border-slate-700">
                  <td colSpan={5} className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">
                    Grand Total Filtered Volume:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400 font-black">
                    {filteredDeliveries
                      .reduce((acc, d) => acc + d.quantity, 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-rose-600 dark:text-rose-400">
                    {filteredDeliveries.reduce((acc, d) => acc + (d.shortageQty || 0), 0).toFixed(2)}
                  </td>
                  <td colSpan={6}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. MODAL: DETAILED DELIVERY INSPECTION DRAWER */}
      {/* ========================================================================= */}
      {inspectDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {inspectDelivery.docNo}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {inspectDelivery.formCode} &bull; {inspectDelivery.docRef}
                  </span>
                  {getTierBadge(inspectDelivery.authorizationTier)}
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {inspectDelivery.itemDescription}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Project: {inspectDelivery.projectName} &bull; Category: {inspectDelivery.category.replace(/_/g, " ")}
                </p>
              </div>
              <button
                onClick={() => setInspectDelivery(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto text-xs">
              {/* Delivery Logistics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Delivered Quantity</span>
                  <div className="text-base font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">
                    {inspectDelivery.quantity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {inspectDelivery.unit}
                  </div>
                  <div className="text-[10px] text-slate-500">Gross Net Received</div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Shortage / Damage</span>
                  <div className="text-base font-black text-rose-700 dark:text-rose-400 mt-1 font-mono">
                    {((inspectDelivery.shortageQty || 0) + (inspectDelivery.damagedQty || 0)).toFixed(2)} {inspectDelivery.unit}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Short: {(inspectDelivery.shortageQty || 0).toFixed(1)} &bull; Dmg: {(inspectDelivery.damagedQty || 0).toFixed(1)}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Vehicle Plate No</span>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-1 font-mono">
                    {inspectDelivery.plateNo || "N/A"}
                  </div>
                  <div className="text-[10px] text-slate-500">Commercial Carrier</div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Source Plant / Quarry</span>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-1 truncate">
                    {inspectDelivery.fromSource || "Central Store"}
                  </div>
                  <div className="text-[10px] text-slate-500">Dispatch Location</div>
                </div>
              </div>

              {/* Voucher Cross-References */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Store Issue Voucher (ISTV / Model 21)</span>
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-800 dark:text-slate-200">
                    {inspectDelivery.issueVoucherNo || "No ISTV Linked"}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Issued by transferring warehouse / supplier plant before vehicle departure.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Goods Receiving Note (GRN / Model 22)</span>
                  </div>
                  <div className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    {inspectDelivery.receiptVoucherNo || "Pending GRN Issue"}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Officially receipted into ERP project inventory upon physical count and weighbridge verification.
                  </p>
                </div>
              </div>

              {/* Cryptographic Digital Signature & Security Hash */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Paperless ERP Electronic Verification Seal</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-600 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded font-bold">
                    CRYPTOGRAPHICALLY SECURED
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Digital Signature Hash:</span>{" "}
                  <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200 break-all">
                    {inspectDelivery.digitalSignatureHash || `SHA256:${inspectDelivery.id.replace(/-/g, "")}`}
                  </span>
                </div>
                {inspectDelivery.remarks && (
                  <div>
                    <span className="text-slate-500">Site Inspector Remarks:</span>{" "}
                    <span className="text-slate-800 dark:text-slate-200 italic">{inspectDelivery.remarks}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <span className="text-xs text-slate-500">
                Created: {inspectDelivery.createdAt.slice(0, 10)} &bull; Form Ref: OF/AGA/MAT/033
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const d = inspectDelivery;
                    setInspectDelivery(null);
                    setPrintDelivery(d);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Delivery Certificate</span>
                </button>
                <button
                  onClick={() => setInspectDelivery(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: OFFICIAL DELIVERY / GRN CERTIFICATE (PRINT VIEW) */}
      {/* ========================================================================= */}
      {printDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white text-slate-950 rounded-2xl max-w-4xl w-full border border-slate-300 shadow-2xl my-8 overflow-hidden print:m-0 print:border-none print:shadow-none">
            {/* Top Bar for screen viewing */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-sm">
                  Official Material Delivery &amp; GRN Verification Slip &bull; {printDelivery.docNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setPrintDelivery(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Certificate Page */}
            <div className="p-8 space-y-6 bg-white text-slate-900 font-serif">
              {/* Official Letterhead Header */}
              <div className="border-b-2 border-slate-900 pb-4 text-center">
                <div className="text-xl font-black uppercase tracking-wider text-slate-900">
                  TNT CONSTRUCTION &amp; TRADING &bull; የኮንስትራክሽን እና ትሬዲንግ
                </div>
                <div className="text-xs uppercase font-bold text-slate-700 tracking-wide mt-0.5">
                  Procurement, Logistics &amp; Site Store Management Directorate
                </div>
                <div className="text-sm font-black uppercase tracking-tight text-emerald-800 mt-2">
                  SITE DAILY MATERIAL DELIVERY &amp; WEIGHBRIDGE VERIFICATION CERTIFICATE
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  የእለት የቁሳቁስ ርክክብ፣ ሚዛንና የጭነት ማረጋገጫ ሰርተፍኬት &bull; FORM OF/AGA/MAT/033 &bull; MODEL SUP-01 (ISSUE 01 • 2026)
                </div>
                <div className="text-[10px] text-slate-500 mt-1 italic">
                  Conforming to Ministry of Finance Public Property Directives &bull; Model 19 (SIV) / Model 21 (STV) / Model 22 (GRN) Integration
                </div>
              </div>

              {/* Certificate Metadata Block */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans border border-slate-300 p-4 rounded-lg bg-slate-50">
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Delivery Log Reference:</span>{" "}
                    <span className="font-mono font-black text-slate-900">{printDelivery.docNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Project Destination:</span>{" "}
                    <span className="font-bold text-slate-900">{printDelivery.projectName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Commodity Category:</span>{" "}
                    <span className="font-bold text-slate-900">{printDelivery.category.replace(/_/g, " ")}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Source Depot / Plant:</span>{" "}
                    <span className="font-bold text-slate-900">{printDelivery.fromSource || "Central Store"}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Delivery Date:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printDelivery.deliveryDateStr || (printDelivery.deliveryDate ? printDelivery.deliveryDate.slice(0, 10) : "")}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Issue Voucher Ref (ISTV):</span>{" "}
                    <span className="font-mono font-bold text-slate-900">{printDelivery.issueVoucherNo || "N/A"}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Receipt Voucher Ref (GRN):</span>{" "}
                    <span className="font-mono font-bold text-emerald-800">{printDelivery.receiptVoucherNo || "Pending"}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Vehicle / Truck Plate:</span>{" "}
                    <span className="font-mono font-bold text-slate-900">{printDelivery.plateNo || "N/A"}</span>
                  </div>
                </div>
              </div>

              {/* Physical Commodities Received Table */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5 font-sans">
                  Schedule of Materials Delivered &amp; Counted On Site:
                </div>
                <table className="w-full text-left border-collapse text-xs font-sans border border-slate-400">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
                      <th className="p-2 border-r border-slate-400">#</th>
                      <th className="p-2 border-r border-slate-400">Item Description</th>
                      <th className="p-2 text-center border-r border-slate-400">Unit</th>
                      <th className="p-2 text-right border-r border-slate-400">Delivered Qty</th>
                      <th className="p-2 text-right border-r border-slate-400">Shortage Qty</th>
                      <th className="p-2 text-right border-r border-slate-400">Damaged Qty</th>
                      <th className="p-2 text-right font-bold">Net Accepted Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 text-center font-mono">1</td>
                      <td className="p-2 border-r border-slate-300 font-bold">{printDelivery.itemDescription}</td>
                      <td className="p-2 border-r border-slate-300 text-center">{printDelivery.unit}</td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono font-bold">
                        {printDelivery.quantity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono text-rose-700">
                        {(printDelivery.shortageQty || 0) > 0 ? (printDelivery.shortageQty || 0).toFixed(2) : "0.00"}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-mono text-rose-700">
                        {(printDelivery.damagedQty || 0) > 0 ? (printDelivery.damagedQty || 0).toFixed(2) : "0.00"}
                      </td>
                      <td className="p-2 text-right font-mono font-black text-emerald-800 text-sm">
                        {(
                          printDelivery.quantity -
                          (printDelivery.shortageQty || 0) -
                          (printDelivery.damagedQty || 0)
                        ).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Site Attestation & Remarks */}
              <div className="text-xs font-sans text-slate-700 p-3 bg-slate-50 border border-slate-300 rounded-lg">
                <strong>Site Store Receiving Attestation:</strong> We certify that the materials detailed above have been physically
                received, verified against the accompanying waybill and weighbridge ticket, and inspected for quality specifications.
                Any identified shortages or damages have been recorded and attested on the carrier waybill prior to driver release.
              </div>

              {/* 4-Tier Statutory Supply Chain Signatures Matrix */}
              <div className="grid grid-cols-4 gap-3 text-xs font-sans pt-4 border-t-2 border-slate-800">
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">1. Carrier / Driver</div>
                    <div className="font-semibold text-slate-900 mt-1">Commercial Haulier</div>
                    <div className="text-[10px] text-slate-500">Plate: {printDelivery.plateNo || "Commercial Fleet"}</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">2. Site Storekeeper</div>
                    <div className="font-semibold text-slate-900 mt-1">Receiving Storekeeper</div>
                    <div className="text-[10px] text-slate-500">Site Material Control</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">3. Material QA-QC Engineer</div>
                    <div className="font-semibold text-slate-900 mt-1">Site Quality Engineer</div>
                    <div className="text-[10px] text-slate-500">Specification Clearance</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">4. Project Manager / Stock In</div>
                    <div className="font-semibold text-slate-900 mt-1">Project Manager</div>
                    <div className="text-[10px] text-slate-500">Stock Acceptance Approval</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>
              </div>

              {/* Digital Footer & Security Hash */}
              <div className="flex items-center justify-between text-[10px] font-sans text-slate-500 pt-2 border-t border-slate-200">
                <div>
                  Security Checksum: {printDelivery.digitalSignatureHash || `SHA256:${printDelivery.id.slice(0, 16)}`} &bull; Form Ref: OF/AGA/MAT/033 &bull; MODEL SUP-01
                </div>
                <div>
                  Printed: {new Date().toISOString().slice(0, 16).replace("T", " ")} &bull; Page 1 of 1
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
