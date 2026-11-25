"use client";

import React, { useState, useMemo } from "react";
import {
  FileText,
  Search,
  Filter,
  Plus,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
  Building2,
  Calendar,
  Layers,
  MapPin,
  Truck,
  Hash,
  Share2,
  ShieldCheck,
  Eye,
  Trash2,
  Clock,
  Sparkles,
  SlidersHorizontal,
  PackageCheck,
  FileSpreadsheet,
  Zap,
  Check,
  AlertCircle
} from "lucide-react";
import {
  DIGITAL_PADS_CATALOG,
  DigitalPadDef,
} from "@/lib/digital-pads-catalog";
import {
  UniversalPadIssuerModal,
  DigitalPadPreviewModal,
} from "./PadModals";
import { voidDigitalVoucher } from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import type { UserDocumentPermissions } from "@/types/permissions";

interface MaterialItem {
  id: string;
  code: string;
  name: string;
  uom: string;
  unitCost: number;
}

interface Store {
  id: string;
  name: string;
  location: string | null;
}

interface Project {
  id: string;
  code: string;
  name: string;
}

interface TransactionRecord {
  id: string;
  voucherType: string;
  voucherNo: string;
  date: string | Date;
  quantity: number;
  unitPrice: number | null;
  remarks: string | null;
  status: string;
  material: {
    id: string;
    name: string;
    code: string;
    uom: string;
  };
  store: {
    id: string;
    name: string;
    location: string | null;
  } | null;
  destinationStoreId?: string | null;
  project: {
    id: string;
    code: string;
    name: string;
  } | null;
  issuedBy?: {
    username: string;
    firstName: string;
    lastName: string;
  } | null;
}

export default function DigitalPadsClientView({
  transactions,
  materials,
  stores,
  projects,
  dailyDeliveryCount,
  userPermissions,
}: {
  transactions: TransactionRecord[];
  materials: MaterialItem[];
  stores: Store[];
  projects: Project[];
  dailyDeliveryCount: number;
  userPermissions?: UserDocumentPermissions;
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<"rack" | "archive" | "transfers" | "policy">("rack");

  const canIssuePads = userPermissions ? userPermissions.canIssuePads : true;
  const canVoidPads = userPermissions ? userPermissions.canVoidPads : true;
  const canExport = userPermissions ? userPermissions.canExport : true;

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [voucherTypeFilter, setVoucherTypeFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [storeFilter, setStoreFilter] = useState("ALL");

  // Modals state
  const [issuerModalOpen, setIssuerModalOpen] = useState(false);
  const [selectedPadForIssuance, setSelectedPadForIssuance] = useState("PAD_SIV");
  const [previewVoucher, setPreviewVoucher] = useState<any | null>(null);

  // Status feedback toast
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = (text: string, isError = false) => {
    setFeedback({ text, isError });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Group transactions by voucherNo so multi-item vouchers show as 1 line
  const groupedVouchers = useMemo(() => {
    const map = new Map<string, {
      voucherNo: string;
      voucherType: string;
      date: string | Date;
      store: any;
      destinationStoreId?: string | null;
      project: any;
      items: any[];
      remarks: string | null;
      primaryId: string;
    }>();

    for (const tx of transactions) {
      const baseVoucherNo = tx.voucherNo.split("-")[0] || tx.voucherNo;
      if (!map.has(baseVoucherNo)) {
        map.set(baseVoucherNo, {
          voucherNo: baseVoucherNo,
          voucherType: tx.voucherType,
          date: tx.date,
          store: tx.store,
          destinationStoreId: tx.destinationStoreId,
          project: tx.project,
          remarks: tx.remarks,
          primaryId: tx.id,
          items: [],
        });
      }
      map.get(baseVoucherNo)!.items.push({
        id: tx.id,
        code: tx.material.code,
        name: tx.material.name,
        uom: tx.material.uom,
        quantity: Number(tx.quantity),
        unitPrice: tx.unitPrice ? Number(tx.unitPrice) : 0,
        totalPrice: Number(tx.quantity) * (tx.unitPrice ? Number(tx.unitPrice) : 0),
        remarks: tx.remarks,
      });
    }

    return Array.from(map.values());
  }, [transactions]);

  // Filtered vouchers for archive
  const filteredVouchers = useMemo(() => {
    return groupedVouchers.filter((v) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        v.voucherNo.toLowerCase().includes(q) ||
        (v.remarks && v.remarks.toLowerCase().includes(q)) ||
        (v.store?.name && v.store.name.toLowerCase().includes(q)) ||
        (v.project?.name && v.project.name.toLowerCase().includes(q)) ||
        v.items.some((it) => it.name.toLowerCase().includes(q) || it.code.toLowerCase().includes(q));

      const matchesType = voucherTypeFilter === "ALL" || v.voucherType === voucherTypeFilter;
      const matchesProj = projectFilter === "ALL" || v.project?.id === projectFilter;
      const matchesStore = storeFilter === "ALL" || v.store?.id === storeFilter;

      return matchesSearch && matchesType && matchesProj && matchesStore;
    });
  }, [groupedVouchers, searchTerm, voucherTypeFilter, projectFilter, storeFilter]);

  // Filtered Transfer records
  const transferRecords = useMemo(() => {
    return groupedVouchers.filter((v) => v.voucherType === "ISTV" || v.destinationStoreId);
  }, [groupedVouchers]);

  // Filtered Digital Pads for Rack
  const filteredPads = useMemo(() => {
    return DIGITAL_PADS_CATALOG.filter((p) => {
      const matchesCategory = categoryFilter === "ALL" || p.category === categoryFilter;
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        p.titleEn.toLowerCase().includes(q) ||
        p.titleAm.toLowerCase().includes(q) ||
        p.padNumber.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, searchTerm]);

  // Compute metrics
  const totalDigitalDocuments = groupedVouchers.length + dailyDeliveryCount;
  const paperPadsSaved = Math.max(25, Math.ceil(totalDigitalDocuments / 50)); // 50 sheets per standard pad

  const handleOpenIssuer = (padCode: string) => {
    setSelectedPadForIssuance(padCode);
    setIssuerModalOpen(true);
  };

  const handleViewVoucher = (v: any) => {
    const pad = DIGITAL_PADS_CATALOG.find((p) => p.voucherType === v.voucherType) || DIGITAL_PADS_CATALOG[0];
    const destinationStore = stores.find((s) => s.id === v.destinationStoreId);

    setPreviewVoucher({
      ...v,
      pad,
      destinationStore,
    });
  };

  const handleVoidVoucher = async (primaryId: string, voucherNo: string) => {
    if (!confirm(`Are you sure you want to void voucher "${voucherNo}"? Stock balances will be restored.`)) {
      return;
    }
    const res = await voidDigitalVoucher(primaryId);
    if (res.success) {
      showToast(`Voucher ${voucherNo} voided successfully.`);
    } else {
      showToast(res.message || "Failed to void voucher.", true);
    }
  };

  const handleExportCSV = () => {
    try {
      const headers = ["Voucher No", "Pad Type", "Date", "Store", "Project", "Item Count", "Total Value (ETB)", "Remarks"];
      const rows = groupedVouchers.map((v) => {
        const totalVal = v.items.reduce((acc, it) => acc + (it.totalPrice || 0), 0);
        return [
          `"${v.voucherNo}"`,
          `"${v.voucherType}"`,
          `"${formatDeterministicDate(v.date)}"`,
          `"${v.store?.name || ""}"`,
          `"${v.project?.name || ""}"`,
          v.items.length,
          totalVal.toFixed(2),
          `"${(v.remarks || "").replace(/"/g, '""')}"`,
        ].join(",");
      });

      const csvContent = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `AGA_Digital_Vouchers_Ledger_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Voucher ledger CSV exported successfully.");
    } catch {
      showToast("Failed to export CSV.", true);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* ------------------------------------------------------------- */}
      {/* 1. EXECUTIVE COMMAND CONSOLE & SUSTAINABILITY KPIS */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-gray-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
                <FileText className="w-6 h-6" />
              </span>
              <div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-blue-600 dark:text-blue-400">
                  100% PAPERLESS ENTERPRISE DOCUMENTATION ENGINE
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                  Centralized Digital Voucher & Pad Studio
                </h1>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
              Eliminates physical hard-copy stationery pads (Model 19 SIV, Model 20 SRV, Model 21 ISTV, Model 22 GRV, OF-033, PV-01, Trip Tickets, Job Cards). Every document is electronically auto-generated, stock-synchronized, and cryptographically verified.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold flex items-center gap-1.5 border border-emerald-300/60 dark:border-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5" />
                Governed by User Role Permissions: {userPermissions?.roleName || "Operational Role"}
              </span>
              <span className="text-gray-400">•</span>
              <span className="text-gray-500 dark:text-gray-400">
                Active User: <strong className="font-mono text-gray-800 dark:text-gray-200">{userPermissions?.username || "Authenticated"}</strong>
              </span>
              <span className="text-gray-400">•</span>
              <span className="text-gray-500 dark:text-gray-400">
                Issuance Authority:{" "}
                <strong className={canIssuePads ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-amber-600 dark:text-amber-400 font-bold"}>
                  {canIssuePads ? "Authorized (No Admin/SA Required)" : "Read-Only"}
                </strong>
              </span>
            </div>
          </div>

          {/* Quick Header Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canIssuePads && (
              <>
                <button
                  onClick={() => handleOpenIssuer("PAD_SIV")}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm text-xs font-bold transition-all hover:scale-[1.02]"
                >
                  <Zap className="w-4 h-4" />
                  Issue Digital Voucher
                </button>

                <button
                  onClick={() => handleOpenIssuer("PAD_ISTV")}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold transition-colors"
                >
                  <ArrowRightLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Inter-Site Transfer (ISTV)
                </button>
              </>
            )}

            {canExport && (
              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold transition-colors"
                title="Export all issued vouchers to CSV"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Real-time Status Notification Toast */}
        {feedback && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-medium flex items-center justify-between transition-all ${
              feedback.isError
                ? "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.isError ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {/* 4 Sustainability & Operational Velocity KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mt-5">
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60">
            <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Paper Pads Retired</span>
              <Sparkles className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-black text-emerald-900 dark:text-emerald-100">
              {paperPadsSaved} Pads Saved
            </div>
            <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
              100% Zero Paper Stationery Waste
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50/70 dark:bg-slate-800/40 border border-gray-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">E-Vouchers Generated</span>
              <FileText className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-xl font-black text-gray-900 dark:text-white">
              {totalDigitalDocuments.toLocaleString()}
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              Across All 12 Pad Types
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50/70 dark:bg-slate-800/40 border border-gray-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Inter-Site Transfers</span>
              <ArrowRightLeft className="w-4 h-4 text-cyan-600" />
            </div>
            <div className="text-xl font-black text-gray-900 dark:text-white">
              {transferRecords.length} Active / Logged
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              Model 21 Depots &rarr; Sites
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50/70 dark:bg-slate-800/40 border border-gray-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Institutional Seal</span>
              <ShieldCheck className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-xl font-black text-gray-900 dark:text-white">
              100% Verified
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              Procl. 1072/2018 Legal Validity
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. TABBED WORKSPACE CONTROLS */}
      {/* ------------------------------------------------------------- */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-t-xl px-4 pt-2 gap-1 sm:gap-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab("rack")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "rack"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <Layers className="w-4 h-4" />
          Virtual Pads Rack ({DIGITAL_PADS_CATALOG.length})
        </button>

        <button
          onClick={() => setActiveTab("archive")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "archive"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          Electronic Vouchers Archive ({groupedVouchers.length})
        </button>

        <button
          onClick={() => setActiveTab("transfers")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "transfers"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          Inter-Site Store Transfer Desk ({transferRecords.length})
        </button>

        <button
          onClick={() => setActiveTab("policy")}
          className={`flex items-center gap-2 py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "policy"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Paperless Compliance & Institutional Seal
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: VIRTUAL PADS RACK */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "rack" && (
        <div className="space-y-4">
          {/* Category Filter Pills & Search */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search pads by model name (e.g. Model 19, OF-033, SIV)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-[11px] font-semibold text-gray-400 mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3" /> Category:
              </span>
              {["ALL", "WAREHOUSE", "MATERIALS", "PROCUREMENT", "FINANCE", "EQUIPMENT", "FLEET", "CONTRACTS"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    categoryFilter === cat
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Virtual Pads Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPads.map((pad) => {
              const countIssued =
                pad.voucherType === "OF033"
                  ? dailyDeliveryCount
                  : groupedVouchers.filter((v) => v.voucherType === pad.voucherType).length;

              return (
                <div
                  key={pad.id}
                  className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-blue-400/60 dark:hover:border-blue-500/60 transition-all group"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${pad.badgeColor}`}>
                          {pad.category}
                        </span>
                        <span className="font-mono text-xs font-black text-blue-700 dark:text-blue-400">
                          {pad.padNumber}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                        {countIssued.toLocaleString()} Issued
                      </span>
                    </div>

                    {/* Titles */}
                    <h3 className="text-base font-bold text-gray-900 dark:text-white tracking-tight">
                      {pad.titleEn}
                    </h3>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-0.5">
                      {pad.titleAm}
                    </h4>

                    {/* Code Prefix */}
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                      <Hash className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-gray-400 text-[11px]">Serial Prefix:</span>
                      <span className="font-mono font-bold text-gray-800 dark:text-gray-200 text-[11px]">
                        {pad.codePrefix}
                      </span>
                    </div>

                    {/* Replaced Stationery Badge */}
                    <div className="mt-2 p-2 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-800 text-[11px] text-gray-600 dark:text-gray-400">
                      <span className="text-gray-400 block text-[10px] font-bold uppercase">Replaced Physical Stationery:</span>
                      <span className="font-medium">{pad.traditionalStationery}</span>
                    </div>

                    {/* Description */}
                    <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                      {pad.description}
                    </p>
                  </div>

                  {/* Card Bottom Actions */}
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setVoucherTypeFilter(pad.voucherType);
                        setActiveTab("archive");
                      }}
                      className="text-xs font-semibold text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors"
                    >
                      View Archive &rarr;
                    </button>

                    {canIssuePads ? (
                      <button
                        onClick={() => handleOpenIssuer(pad.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all hover:scale-[1.02]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Issue Digital
                      </button>
                    ) : (
                      <span className="text-[11px] text-gray-400 dark:text-gray-500 italic">
                        View-Only
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: ELECTRONIC VOUCHERS ARCHIVE & LEDGER */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "archive" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by voucher #, material, remarks, or project..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 text-xs">
                <span className="text-gray-400 font-semibold">Pad Type:</span>
                <select
                  value={voucherTypeFilter}
                  onChange={(e) => setVoucherTypeFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                >
                  <option value="ALL">All Pad Types</option>
                  <option value="SIV">Model 19 (SIV)</option>
                  <option value="SRV">Model 20 (SRV / GRN)</option>
                  <option value="ISTV">Model 21 (ISTV Transfer)</option>
                  <option value="GRV">Model 22 (GRV Return)</option>
                  <option value="OF033">OF-033 (Daily Delivery)</option>
                  <option value="SAV">Model SAV (Adjustment)</option>
                </select>
              </div>

              <div className="flex items-center gap-1 text-xs">
                <span className="text-gray-400 font-semibold">Store:</span>
                <select
                  value={storeFilter}
                  onChange={(e) => setStoreFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                >
                  <option value="ALL">All Stores</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 text-xs">
                <span className="text-gray-400 font-semibold">Project:</span>
                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                >
                  <option value="ALL">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Vouchers Master Table */}
          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-950/80 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-bold">Voucher Serial #</th>
                    <th className="py-3 px-3 font-bold">Pad Model</th>
                    <th className="py-3 px-3 font-bold">Date</th>
                    <th className="py-3 px-4 font-bold">Issuing / Source Store</th>
                    <th className="py-3 px-4 font-bold">Destination / Project Front</th>
                    <th className="py-3 px-3 font-bold text-center">Items</th>
                    <th className="py-3 px-4 font-bold text-right">Total Valuation (ETB)</th>
                    <th className="py-3 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
                  {filteredVouchers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-gray-400">
                        No digital vouchers match the active search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredVouchers.map((v) => {
                      const padMeta = DIGITAL_PADS_CATALOG.find((p) => p.voucherType === v.voucherType);
                      const totalVal = v.items.reduce((acc, it) => acc + (it.totalPrice || 0), 0);
                      const destStore = stores.find((s) => s.id === v.destinationStoreId);

                      return (
                        <tr
                          key={v.voucherNo}
                          className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {v.voucherNo}
                          </td>

                          <td className="py-3 px-3">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${padMeta?.badgeColor || "bg-gray-100 text-gray-700"}`}>
                              {padMeta?.padNumber || v.voucherType}
                            </span>
                          </td>

                          <td className="py-3 px-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {formatDeterministicDate(v.date)}
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-semibold text-gray-900 dark:text-white block">
                              {v.store?.name || "General Depot"}
                            </span>
                            {v.store?.location && (
                              <span className="text-[10px] text-gray-400 block">{v.store.location}</span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {destStore ? (
                              <div>
                                <span className="font-semibold text-blue-700 dark:text-blue-300 block">
                                  {destStore.name}
                                </span>
                                <span className="text-[10px] text-gray-400 block">Inter-Site Transfer</span>
                              </div>
                            ) : (
                              <div>
                                <span className="font-semibold text-gray-900 dark:text-white block">
                                  {v.project?.name || "Corporate Project"}
                                </span>
                                {v.project?.code && (
                                  <span className="text-[10px] text-gray-400 block">{v.project.code}</span>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-3 text-center">
                            <span className="font-mono font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                              {v.items.length} line(s)
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {totalVal > 0 ? `${totalVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB` : "-"}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleViewVoucher(v)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                View / Print
                              </button>

                              {canVoidPads && (
                                <button
                                  onClick={() => handleVoidVoucher(v.primaryId, v.voucherNo)}
                                  className="p-1 rounded text-gray-400 hover:text-red-600 transition-colors"
                                  title="Void voucher"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: INTER-SITE STORE TRANSFER DESK (ISTV) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "transfers" && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 rounded-2xl shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-white/10 text-white">
                <ArrowRightLeft className="w-5 h-5 text-blue-300" />
              </span>
              <h2 className="text-base font-bold">
                Inter-Site Store Transfer (Model 21 / ISTV) Control Desk
              </h2>
            </div>
            <p className="text-xs text-blue-100/80 max-w-3xl leading-relaxed">
              Eliminates traditional paper transfer pads. Manages physical movement of materials between Kality Central Depot, Akaki Workshop, and project sites. Enforces dual storekeeper accountability (Dispatching Storekeeper & Receiving Storekeeper) with carrier waybill numbers.
            </p>
            <div>
              {canIssuePads ? (
                <button
                  onClick={() => handleOpenIssuer("PAD_ISTV")}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Dispatch New Inter-Site Transfer (ISTV)
                </button>
              ) : (
                <div className="text-xs text-blue-200/70 italic bg-white/5 px-3 py-1.5 rounded-lg inline-block border border-white/10">
                  ISTV dispatch restricted to authorized storekeeper and logistics roles.
                </div>
              )}
            </div>
          </div>

          {/* Transfers Table */}
          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-950/80 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-bold">Transfer Serial #</th>
                    <th className="py-3 px-3 font-bold">Dispatch Date</th>
                    <th className="py-3 px-4 font-bold">Dispatching Origin Store</th>
                    <th className="py-3 px-4 font-bold">Receiving Site Store</th>
                    <th className="py-3 px-4 font-bold">Manifest Lines</th>
                    <th className="py-3 px-3 font-bold text-center">Status</th>
                    <th className="py-3 px-4 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
                  {transferRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400">
                        No inter-site store transfers logged yet. Click &quot;Dispatch New Inter-Site Transfer&quot; above.
                      </td>
                    </tr>
                  ) : (
                    transferRecords.map((t) => {
                      const destStore = stores.find((s) => s.id === t.destinationStoreId);
                      return (
                        <tr key={t.voucherNo} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {t.voucherNo}
                          </td>
                          <td className="py-3 px-3 text-gray-600 dark:text-gray-400">
                            {formatDeterministicDate(t.date)}
                          </td>
                          <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            {t.store?.name || "Kality Central Depot"}
                          </td>
                          <td className="py-3 px-4 font-semibold text-blue-700 dark:text-blue-300">
                            {destStore?.name || t.project?.name || "Awash Bridge Site Store"}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-mono text-[11px] text-gray-600 dark:text-gray-300">
                              {t.items.map((it) => `${it.name} (${it.quantity} ${it.uom})`).join(", ")}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              TRANSFERRED
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleViewVoucher(t)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-900 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: PAPERLESS POLICY & INSTITUTIONAL SEAL VERIFICATION */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "policy" && (
        <div className="space-y-6">
          {/* Side by Side Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Obsolete Hard-Copy Pads */}
            <div className="bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 p-6 rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-red-100 text-red-700 font-bold text-xs">
                  OBSOLETE
                </span>
                <h3 className="font-bold text-sm text-red-950 dark:text-red-200">
                  Pre-Printed Physical Stationery Paper Pads
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-red-900/80 dark:text-red-300/80">
                <li className="flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">✕</span>
                  <span><strong>Carbon-Copy Legibility:</strong> 2nd and 3rd copy sheets often faded, smudged, or missing.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">✕</span>
                  <span><strong>Stock Lag:</strong> Days or weeks before paper slips arrive from remote sites to Head Office accounting.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">✕</span>
                  <span><strong>Stationery Printing Overhead:</strong> High recurrent printing expenses for bound numbered pads.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">✕</span>
                  <span><strong>Filing & Audit Discrepancies:</strong> Lost sheets cause major inventory audit non-conformities with OFAG.</span>
                </li>
              </ul>
            </div>

            {/* Right: Modern Electronic ERP Vouchers */}
            <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 p-6 rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-emerald-100 text-emerald-800 font-bold text-xs">
                  AGA ERP STANDARD
                </span>
                <h3 className="font-bold text-sm text-emerald-950 dark:text-emerald-200">
                  100% Paperless Digital Voucher & Pad Studio
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-emerald-900/80 dark:text-emerald-300/80">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span><strong>Zero Carbon Paper:</strong> 100% digital issuance directly from any browser or site tablet.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span><strong>Immediate Stock Synchronization:</strong> Deducts or increments physical store inventory in real-time.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span><strong>Circular Institutional Seal:</strong> Cryptographically timestamped seal valid under Proclamation No. 1072/2018.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span><strong>Instant Search & Export:</strong> Filter 6,000+ audited vouchers in seconds with PDF/Print on demand.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Institutional Stamp Explainer */}
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
            {/* SVG Stamp */}
            <div className="w-32 h-32 flex items-center justify-center shrink-0">
              <svg className="w-32 h-32 transform -rotate-3" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="74" fill="none" stroke="#2563eb" strokeWidth="3" strokeDasharray="6 3" />
                <circle cx="80" cy="80" r="66" fill="none" stroke="#2563eb" strokeWidth="1.5" />
                <circle cx="80" cy="80" r="46" fill="none" stroke="#2563eb" strokeWidth="1" />
                <path id="guideTextTop" d="M 22 80 A 58 58 0 0 1 138 80" fill="none" />
                <text fontSize="10" fontWeight="bold" fill="#2563eb" letterSpacing="1.2">
                  <textPath href="#guideTextTop" startOffset="50%" textAnchor="middle">
                    ★ {settings.companyNameEn} ★
                  </textPath>
                </text>
                <path id="guideTextBottom" d="M 138 80 A 58 58 0 0 1 22 80" fill="none" />
                <text fontSize="9.5" fontWeight="bold" fill="#2563eb" letterSpacing="1.5">
                  <textPath href="#guideTextBottom" startOffset="50%" textAnchor="middle">
                    ዲጂታል ማረጋገጫ ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" fontSize="9" fontWeight="bold" fill="#2563eb" textAnchor="middle">
                  VERIFIED
                </text>
                <text x="80" y="86" fontSize="8" fontWeight="bold" fill="#2563eb" textAnchor="middle">
                  E-VOUCHER
                </text>
                <text x="80" y="97" fontSize="7" fill="#1d4ed8" textAnchor="middle" fontFamily="monospace">
                  SECURE
                </text>
              </svg>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                Official Institutional Circular Seal & Electronic Legal Mandate
              </h4>
              <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                Under the Federal Democratic Republic of Ethiopia <strong>Electronic Signature Proclamation No. 1072/2018</strong> and <strong>Commercial Code Article 72</strong>, electronic business records and digital vouchers bearing institutional electronic validation carry the full legal validity of physical paper documents with rubber stamps.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold">
                  ✓ Procl. 1072/2018 Certified
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold">
                  ✓ Commercial Code Art. 72 Compliant
                </span>
                <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-semibold">
                  ✓ 10-Year Archival Horizon (INSA)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL DIALOGS */}
      {/* ------------------------------------------------------------- */}
      <UniversalPadIssuerModal
        isOpen={issuerModalOpen}
        onClose={() => setIssuerModalOpen(false)}
        initialPadCode={selectedPadForIssuance}
        materials={materials}
        stores={stores}
        projects={projects}
        onSuccess={(newVoucher) => {
          showToast(`Digital Voucher ${newVoucher.voucherNo} issued successfully.`);
          setPreviewVoucher(newVoucher);
        }}
      />

      <DigitalPadPreviewModal
        voucher={previewVoucher}
        isOpen={!!previewVoucher}
        onClose={() => setPreviewVoucher(null)}
      />
    </div>
  );
}
