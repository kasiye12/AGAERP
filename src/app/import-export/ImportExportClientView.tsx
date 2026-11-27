"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Globe,
  Ship,
  CheckCircle2,
  Clock,
  MapPin,
  Anchor,
  FileCheck,
  DollarSign,
  Activity,
  AlertTriangle,
  Building,
  ArrowRight,
  ShieldCheck,
  Container,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  LayoutGrid,
  Table as TableIcon,
  Check,
  Calendar,
  Layers,
  ArrowUpRight,
  Train,
  Truck,
  Building2,
  Award,
  Scale,
} from "lucide-react";
import {
  OpenLCModal,
  NewShipmentModal,
  UpdateShipmentModal,
  UpdateLCModal,
  ViewLCModal,
  DeleteLCButton,
  ViewShipmentModal,
  DeleteShipmentButton,
} from "./ImportExportModals";
import { RecordExchangeRateModal, SettleLCModal } from "./ExchangeRateModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedShipment {
  id: string;
  trackingNumber: string;
  origin: string;
  destination: string;
  eta: string | null;
  status: string;
  lcId: string | null;
  lcNumber?: string;
  lcBank?: string;
}

export interface SerializedLC {
  id: string;
  lcNumber: string;
  bankName: string;
  amount: number;
  currency: string;
  exchangeRate?: number;
  marginPercentage?: number;
  marginAmountEtb?: number;
  settlementRate?: number | null;
  realizedForexDeltaEtb?: number | null;
  supplierName?: string | null;
  nbePermitNo?: string | null;
  customsDeclarationNo?: string | null;
  portOfLoading?: string | null;
  incoterms?: string | null;
  issueDate: string;
  expiryDate: string;
  status: string;
  shipments: SerializedShipment[];
}

export interface SerializedExchangeRate {
  id: string;
  currency: string;
  bankSource: string;
  buyingRate: number;
  sellingRate: number;
  midRate: number;
  rateDate: string;
  rateDateEth: string;
  notes?: string | null;
}

interface ImportExportClientViewProps {
  lcs: SerializedLC[];
  standaloneShipments: SerializedShipment[];
  exchangeRates?: SerializedExchangeRate[];
}

export function ImportExportClientView({
  lcs,
  standaloneShipments,
  exchangeRates = [],
}: ImportExportClientViewProps) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    "lcs" | "shipments" | "corridor" | "statutory" | "forex"
  >("lcs");

  const [settleLcTarget, setSettleLcTarget] = useState<SerializedLC | null>(null);

  // View mode
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");
  const [lcStatusFilter, setLcStatusFilter] = useState("ALL");
  const [shipmentStatusFilter, setShipmentStatusFilter] = useState("ALL");
  const [bankFilter, setBankFilter] = useState("ALL");

  // Options for modals
  const lcOptions = useMemo(
    () =>
      lcs.map((lc) => ({
        id: lc.id,
        lcNumber: lc.lcNumber,
        bankName: lc.bankName,
        currency: lc.currency,
        amount: lc.amount,
      })),
    [lcs]
  );

  // Consolidated shipments list
  const allShipments = useMemo(() => {
    const list: SerializedShipment[] = [];
    lcs.forEach((lc) => {
      lc.shipments.forEach((s) => {
        list.push({
          ...s,
          lcNumber: lc.lcNumber,
          lcBank: lc.bankName,
        });
      });
    });
    standaloneShipments.forEach((s) => {
      list.push(s);
    });
    return list;
  }, [lcs, standaloneShipments]);

  // Unique banks
  const uniqueBanks = useMemo(() => {
    const set = new Set<string>();
    lcs.forEach((l) => set.add(l.bankName));
    return Array.from(set).sort();
  }, [lcs]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalUSD = lcs
      .filter((l) => l.currency === "USD")
      .reduce((acc, l) => acc + l.amount, 0);

    const totalEUR = lcs
      .filter((l) => l.currency === "EUR")
      .reduce((acc, l) => acc + l.amount, 0);

    const openLCCount = lcs.filter((l) => l.status === "OPEN").length;
    const inTransitCount = allShipments.filter(
      (s) => s.status === "IN_TRANSIT"
    ).length;
    const customsCount = allShipments.filter(
      (s) => s.status === "CUSTOMS"
    ).length;
    const deliveredCount = allShipments.filter(
      (s) => s.status === "DELIVERED"
    ).length;

    return {
      totalUSD,
      totalEUR,
      openLCCount,
      totalLCs: lcs.length,
      totalShipments: allShipments.length,
      inTransitCount,
      customsCount,
      deliveredCount,
    };
  }, [lcs, allShipments]);

  // Filtered LCs
  const filteredLCs = useMemo(() => {
    return lcs.filter((lc) => {
      if (currencyFilter !== "ALL" && lc.currency !== currencyFilter) return false;
      if (lcStatusFilter !== "ALL" && lc.status !== lcStatusFilter) return false;
      if (bankFilter !== "ALL" && lc.bankName !== bankFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inNum = lc.lcNumber.toLowerCase().includes(q);
        const inBank = lc.bankName.toLowerCase().includes(q);
        const inShipment = lc.shipments.some((s) =>
          s.trackingNumber.toLowerCase().includes(q)
        );
        return inNum || inBank || inShipment;
      }
      return true;
    });
  }, [lcs, currencyFilter, lcStatusFilter, bankFilter, searchTerm]);

  // Filtered Shipments
  const filteredShipments = useMemo(() => {
    return allShipments.filter((s) => {
      if (shipmentStatusFilter !== "ALL" && s.status !== shipmentStatusFilter)
        return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inTrack = s.trackingNumber.toLowerCase().includes(q);
        const inOrigin = s.origin.toLowerCase().includes(q);
        const inDest = s.destination.toLowerCase().includes(q);
        const inLC = s.lcNumber ? s.lcNumber.toLowerCase().includes(q) : false;
        return inTrack || inOrigin || inDest || inLC;
      }
      return true;
    });
  }, [allShipments, shipmentStatusFilter, searchTerm]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Record Type",
      "LC Number",
      "Issuing Bank",
      "Currency",
      "Amount",
      "Issue Date",
      "Expiry Date",
      "LC Status",
      "Tracking Number",
      "Origin Port",
      "Destination Port",
      "Shipment Status",
      "ETA",
    ];

    const rows: string[][] = [];

    // LCs
    lcs.forEach((lc) => {
      if (lc.shipments.length === 0) {
        rows.push([
          "LetterOfCredit",
          lc.lcNumber,
          `"${lc.bankName.replace(/"/g, '""')}"`,
          lc.currency,
          String(lc.amount),
          lc.issueDate.split("T")[0],
          lc.expiryDate.split("T")[0],
          lc.status,
          "",
          "",
          "",
          "",
          "",
        ]);
      } else {
        lc.shipments.forEach((s) => {
          rows.push([
            "Consignment",
            lc.lcNumber,
            `"${lc.bankName.replace(/"/g, '""')}"`,
            lc.currency,
            String(lc.amount),
            lc.issueDate.split("T")[0],
            lc.expiryDate.split("T")[0],
            lc.status,
            s.trackingNumber,
            `"${s.origin.replace(/"/g, '""')}"`,
            `"${s.destination.replace(/"/g, '""')}"`,
            s.status,
            s.eta ? s.eta.split("T")[0] : "",
          ]);
        });
      }
    });

    // Standalone shipments
    standaloneShipments.forEach((s) => {
      rows.push([
        "Consignment",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        s.trackingNumber,
        `"${s.origin.replace(/"/g, '""')}"`,
        `"${s.destination.replace(/"/g, '""')}"`,
        s.status,
        s.eta ? s.eta.split("T")[0] : "",
      ]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute(
      "download",
      `AGA_IMPORT_EXPORT_LC_SHIPMENTS_${dateStr}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Globe className="w-6 h-6" />
            </span>
            Foreign Procurement, Letters of Credit (LC) & Customs Hub (SCM-IE)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enterprise Operations • NBE Directive FXD/83/2023 Foreign Exchange Allocation & Djibouti-Modjo Freight Corridor
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/import-export/reports/of-001"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-xs transition-colors"
            title="Open official OF/AGA/IEM/001 International Trade & Customs Clearance Dossier"
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Official OF-001 Dossier</span>
          </Link>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Export LC/Shipments CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500" />
            Print Registry
          </button>
          <NewShipmentModal lcs={lcOptions} />
          <OpenLCModal />
          <RecordExchangeRateModal />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Letters of Credit */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Letters of Credit (LC)
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              ${(metrics.totalUSD / 1_000_000).toFixed(2)}M{" "}
              <span className="text-xs font-normal text-gray-500">USD</span>
            </h3>
            <p className="text-xs text-blue-600 dark:text-blue-400 font-mono mt-1">
              + €{(metrics.totalEUR / 1_000_000).toFixed(2)}M EUR ({metrics.openLCCount} Open)
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Shipments In Transit */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Maritime & Overland Transit
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {metrics.inTransitCount} Consignments
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              En route via Doraleh / Djibouti Port
            </p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-xl">
            <Ship className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Customs & Port Clearance */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Customs & Inspection
            </p>
            <h3 className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">
              {metrics.customsCount} Consignments
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Modjo Dry Port ASYCUDA++ clearing
            </p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-900/30 text-purple-600 rounded-xl">
            <Container className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Delivered to Site */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Delivered & Received
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {metrics.deliveredCount} Consignments
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Stocked at central / project yards
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-slate-800 gap-4 pb-2">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("lcs")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "lcs"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              Letters of Credit ({lcs.length})
            </button>
            <button
              onClick={() => setActiveTab("shipments")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "shipments"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Ship className="w-3.5 h-3.5" />
              Freight Consignments ({allShipments.length})
            </button>
            <button
              onClick={() => setActiveTab("corridor")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "corridor"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Train className="w-3.5 h-3.5" />
              Djibouti-Modjo Corridor Pipeline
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
              NBE & Customs Directives
            </button>
            <button
              onClick={() => setActiveTab("forex")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "forex"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              NBE FX Rates &amp; Multi-Currency ({exchangeRates.length})
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        {(activeTab === "lcs" || activeTab === "shipments") && (
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder={
                  activeTab === "lcs"
                    ? "Search LC number, issuing bank, or linked shipments..."
                    : "Search tracking number, origin port, destination dry port..."
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeTab === "lcs" ? (
                <>
                  {/* Currency Filter */}
                  <select
                    value={currencyFilter}
                    onChange={(e) => setCurrencyFilter(e.target.value)}
                    className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">All Currencies</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>

                  {/* Bank Filter */}
                  <select
                    value={bankFilter}
                    onChange={(e) => setBankFilter(e.target.value)}
                    className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">All Issuing Banks</option>
                    {uniqueBanks.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>

                  {/* LC Status Filter */}
                  <select
                    value={lcStatusFilter}
                    onChange={(e) => setLcStatusFilter(e.target.value)}
                    className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">All LC Statuses</option>
                    <option value="OPEN">Open / Active</option>
                    <option value="NEGOTIATED">Negotiated</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </>
              ) : (
                <>
                  {/* Shipment Status Filter */}
                  <select
                    value={shipmentStatusFilter}
                    onChange={(e) => setShipmentStatusFilter(e.target.value)}
                    className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">All Consignment Stages</option>
                    <option value="PREPARATION">Preparation</option>
                    <option value="IN_TRANSIT">In Transit (Sea/Road)</option>
                    <option value="CUSTOMS">Customs Clearance</option>
                    <option value="DELIVERED">Delivered to Site</option>
                  </select>
                </>
              )}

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
      {/* TAB 1: LETTERS OF CREDIT (LC) MASTER REGISTRY */}
      {/* ========================================================= */}
      {activeTab === "lcs" && (
        <div className="space-y-6">
          {filteredLCs.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <DollarSign className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No Letters of Credit Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No active letters of credit matched your search criteria. Open a new LC using the button above.
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">LC Number</th>
                      <th className="py-3 px-4">Issuing Commercial Bank</th>
                      <th className="py-3 px-4 text-right">Commitment Value</th>
                      <th className="py-3 px-4">Issue Date</th>
                      <th className="py-3 px-4">Expiry Date</th>
                      <th className="py-3 px-4">Consignments</th>
                      <th className="py-3 px-4">LC Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                    {filteredLCs.map((lc) => {
                      const isExpired =
                        new Date(lc.expiryDate) < new Date() &&
                        lc.status !== "CLOSED";

                      return (
                        <tr
                          key={lc.id}
                          className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                            {lc.lcNumber}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-900 dark:text-white">
                            <span className="flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-gray-400" />
                              {lc.bankName}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                            {lc.currency === "USD" ? "$" : "€"}{" "}
                            {lc.amount.toLocaleString()} {lc.currency}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                            {formatDeterministicDate(lc.issueDate)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                            <span
                              className={
                                isExpired
                                  ? "text-rose-600 dark:text-rose-400 font-bold"
                                  : ""
                              }
                            >
                              {formatDeterministicDate(lc.expiryDate)}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-700">
                              {lc.shipments.length} shipments
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                lc.status === "OPEN"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                  : lc.status === "NEGOTIATED"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                                  : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                              }`}
                            >
                              {lc.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {lc.status === "OPEN" && (
                                <button
                                  onClick={() => setSettleLcTarget(lc)}
                                  className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors cursor-pointer"
                                  title="Settle LC & Calculate Realized Forex Delta"
                                >
                                  <Scale className="w-4 h-4" />
                                </button>
                              )}
                              <ViewLCModal lc={lc} />
                              <UpdateLCModal lcId={lc.id} lcNumber={lc.lcNumber} currentStatus={lc.status} />
                              <DeleteLCButton lcId={lc.id} lcNumber={lc.lcNumber} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredLCs.map((lc) => (
                <div
                  key={lc.id}
                  className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          {lc.bankName}
                        </span>
                        <h4 className="text-base font-black text-gray-900 dark:text-white font-mono mt-0.5">
                          {lc.lcNumber}
                        </h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          lc.status === "OPEN"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                            : lc.status === "NEGOTIATED"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                        }`}
                      >
                        {lc.status}
                      </span>
                    </div>

                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 block font-medium">
                        Commitment Ceiling:
                      </span>
                      <span className="text-xl font-black font-mono text-gray-900 dark:text-white">
                        {lc.currency === "USD" ? "$" : "€"}{" "}
                        {lc.amount.toLocaleString()}{" "}
                        <span className="text-xs font-semibold text-gray-500">
                          {lc.currency}
                        </span>
                      </span>
                    </div>

                    <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                      <div className="flex justify-between">
                        <span>Issued:</span>
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                          {formatDeterministicDate(lc.issueDate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Expiry:</span>
                        <span className="font-mono text-gray-800 dark:text-gray-200 font-semibold">
                          {formatDeterministicDate(lc.expiryDate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Linked Shipments:</span>
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                          {lc.shipments.length} consignments
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-1.5">
                    {lc.status === "OPEN" && (
                      <button
                        onClick={() => setSettleLcTarget(lc)}
                        className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors cursor-pointer"
                        title="Settle LC & Calculate Realized Forex Delta"
                      >
                        <Scale className="w-4 h-4" />
                      </button>
                    )}
                    <ViewLCModal lc={lc} />
                    <UpdateLCModal lcId={lc.id} lcNumber={lc.lcNumber} currentStatus={lc.status} />
                    <DeleteLCButton lcId={lc.id} lcNumber={lc.lcNumber} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: INTERNATIONAL FREIGHT & SHIPMENT TRACKER */}
      {/* ========================================================= */}
      {activeTab === "shipments" && (
        <div className="space-y-6">
          {filteredShipments.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <Ship className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No Consignments Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No freight consignments matched your search filters.
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Tracking B/L #</th>
                      <th className="py-3 px-4">Origin Port</th>
                      <th className="py-3 px-4">Destination Terminal</th>
                      <th className="py-3 px-4">Estimated Arrival (ETA)</th>
                      <th className="py-3 px-4">Linked LC #</th>
                      <th className="py-3 px-4">Consignment Stage</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                    {filteredShipments.map((shipment) => (
                      <tr
                        key={shipment.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                          {shipment.trackingNumber}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-gray-700 dark:text-gray-300">
                          <span className="flex items-center gap-1.5">
                            <Anchor className="w-3.5 h-3.5 text-blue-500" />
                            {shipment.origin}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-gray-700 dark:text-gray-300">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-purple-500" />
                            {shipment.destination}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                          {shipment.eta
                            ? formatDeterministicDate(shipment.eta)
                            : "—"}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {shipment.lcNumber ? (
                            <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">
                              {shipment.lcNumber}
                            </span>
                          ) : (
                            <span className="text-gray-400 italic">Direct Sourcing</span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              shipment.status === "DELIVERED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : shipment.status === "CUSTOMS"
                                ? "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300"
                                : shipment.status === "IN_TRANSIT"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                            }`}
                          >
                            {shipment.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <ViewShipmentModal shipment={shipment} />
                            <UpdateShipmentModal shipmentId={shipment.id} trackingNumber={shipment.trackingNumber} currentStatus={shipment.status} currentEta={shipment.eta} />
                            <DeleteShipmentButton shipmentId={shipment.id} trackingNumber={shipment.trackingNumber} />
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
              {filteredShipments.map((shipment) => (
                <div
                  key={shipment.id}
                  className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          Bill of Lading (B/L)
                        </span>
                        <h4 className="text-base font-black text-gray-900 dark:text-white font-mono mt-0.5">
                          {shipment.trackingNumber}
                        </h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          shipment.status === "DELIVERED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                            : shipment.status === "CUSTOMS"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300"
                            : shipment.status === "IN_TRANSIT"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                        }`}
                      >
                        {shipment.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Origin Port:</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {shipment.origin}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Destination:</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {shipment.destination}
                        </span>
                      </div>
                      {shipment.lcNumber && (
                        <div className="flex items-center justify-between pt-1 border-t border-gray-200/60 dark:border-slate-700/60">
                          <span className="text-gray-500">Letter of Credit:</span>
                          <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                            {shipment.lcNumber}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>Estimated Arrival:</span>
                      <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                        {shipment.eta
                          ? formatDeterministicDate(shipment.eta)
                          : "TBD"}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-1.5">
                    <ViewShipmentModal shipment={shipment} />
                    <UpdateShipmentModal shipmentId={shipment.id} trackingNumber={shipment.trackingNumber} currentStatus={shipment.status} currentEta={shipment.eta} />
                    <DeleteShipmentButton shipmentId={shipment.id} trackingNumber={shipment.trackingNumber} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: DJIBOUTI-MODJO CORRIDOR LOGISTICS PIPELINE */}
      {/* ========================================================= */}
      {activeTab === "corridor" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                <Train className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Djibouti-Modjo Strategic Freight & Customs Transit Corridor
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Multimodal maritime, heavy electric railway, and dry port bonded clearance pipeline
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 dark:text-white">
                    Stage 1: Sea Freight
                  </span>
                  <Anchor className="w-4 h-4 text-blue-600" />
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  International container vessels arrive at Port of Doraleh (Djibouti). Bill of Lading (B/L) endorsed and transmitted to Commercial Bank of Ethiopia for document clearance.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 dark:text-white">
                    Stage 2: Multimodal Transit
                  </span>
                  <Train className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Consignments transferred to Ethiopian Shipping and Logistics Services Enterprise (ESLSE) bonded trains on the Ethio-Djibouti Railway to Modjo Dry Port.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 dark:text-white">
                    Stage 3: Customs Clearance
                  </span>
                  <Container className="w-4 h-4 text-purple-600" />
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Physical inspection, customs duty tariff assessment, and ASYCUDA++ customs declaration verification by Ethiopian Customs Commission officials at Modjo.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 dark:text-white">
                    Stage 4: Project Site Delivery
                  </span>
                  <Truck className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Low-bed trailers dispatch equipment and heavy materials directly to project batch plants and central construction yards with GPS trip telemetry.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: STATUTORY & NBE FOREIGN EXCHANGE DIRECTIVES */}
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
                  National Bank of Ethiopia (NBE) & Ethiopian Customs Regulatory Matrix
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Statutory foreign exchange allocation, capital equipment duty exemptions, and import compliance rules
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600 dark:text-gray-400">
              <div className="space-y-2 border-l-2 border-blue-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  NBE Directive FXD/83/2023: Foreign Exchange Priority
                </h4>
                <p>
                  The Main Contractor qualifies under Category 1 Infrastructure for foreign currency allocation for capital construction equipment (asphalt pavers, hydraulic cranes) and specialized inputs (prestressing steel, bitumen).
                </p>
                <p className="text-gray-500">
                  Letters of Credit must be backed by authenticated pro-forma invoices and approved import permits from the Ministry of Innovation and Technology.
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-purple-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  Customs Proclamation No. 859/2014 & Duty Exemption
                </h4>
                <p>
                  Capital goods and machinery imported for public infrastructure contracts are eligible for second-schedule duty exemptions granted by the Ethiopian Investment Commission (EIC).
                </p>
                <p className="text-gray-500">
                  Bill of Lading and Commercial Invoice must explicitly cite the Project Code, Project Sponsor, and MoFED exemption reference letter.
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-emerald-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  Incoterms 2020 & ESLSE Multimodal Monopolies
                </h4>
                <p>
                  Under Ethiopian maritime regulations, government and infrastructure project imports must utilize Ethiopian Shipping and Logistics Services Enterprise (ESLSE) multimodal bills of lading from origin port through to Modjo Dry Port.
                </p>
                <p className="text-gray-500">
                  FOB terms apply at loading port with freight collect, or CFR Djibouti with ESLSE vessel carriage endorsement.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: NBE FX RATES & MULTI-CURRENCY FOREX LEDGER */}
      {/* ========================================================= */}
      {activeTab === "forex" && (
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold tracking-tight">
                  National Bank of Ethiopia (NBE) Daily Exchange Rates &amp; Multi-Currency Ledger
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                Foreign exchange liberalization directives FXD/01/2024 &amp; FXD/02/2024 • IFRS IAS 21 Foreign Currency Valuation
              </p>
            </div>
            <RecordExchangeRateModal />
          </div>

          {/* Active Foreign Currency Exchange Rate Board */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {exchangeRates.map((r) => (
              <div
                key={r.id}
                className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-black dark:text-white flex items-center gap-1.5">
                    <span className="text-base">
                      {r.currency === "USD" ? "🇺🇸" : r.currency === "EUR" ? "🇪🇺" : r.currency === "GBP" ? "🇬🇧" : r.currency === "CNY" ? "🇨🇳" : "🇦🇪"}
                    </span>
                    {r.currency} / ETB
                  </span>
                  <span className="text-[10px] text-gray-500 font-mono">
                    {r.rateDateEth}
                  </span>
                </div>

                <div className="pt-1">
                  <span className="text-[10px] text-gray-500 block uppercase font-semibold">
                    Market Mid Rate:
                  </span>
                  <div className="text-xl font-black text-blue-700 dark:text-blue-400 font-mono">
                    {r.midRate.toFixed(4)}
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100 dark:border-slate-800 grid grid-cols-2 text-[10px] font-mono text-gray-600 dark:text-gray-400">
                  <div>
                    <span className="text-gray-400 block text-[9px]">Buying:</span>
                    <span className="font-bold">{r.buyingRate.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[9px]">Selling:</span>
                    <span className="font-bold">{r.sellingRate.toFixed(2)}</span>
                  </div>
                </div>

                <div className="text-[9px] text-gray-500 truncate" title={r.bankSource}>
                  Source: {r.bankSource}
                </div>
              </div>
            ))}
          </div>

          {/* Multi-Currency Letters of Credit & Forex Variance Ledger */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs space-y-0">
            <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50/50 dark:bg-slate-800/40">
              <span className="font-bold text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-2">
                <Scale className="w-4 h-4 text-blue-600" />
                Foreign Currency Commitments &amp; Realized Forex Variance Ledger
              </span>
              <span className="text-xs text-gray-500 font-medium">
                {lcs.length} Total Letters of Credit
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 font-semibold text-[10px] uppercase text-gray-500 border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">LC Number</th>
                    <th className="p-3">Bank &amp; Exporter</th>
                    <th className="p-3 text-right">LC Amount (FCY)</th>
                    <th className="p-3 text-right">Opening FX Rate</th>
                    <th className="p-3 text-right">Initial Commitment (ETB)</th>
                    <th className="p-3 text-right">Bank Margin Deposited (ETB)</th>
                    <th className="p-3 text-right">Forex Variance (IAS 21)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {lcs.map((lc) => {
                    const openRate = Number(lc.exchangeRate || 135.5);
                    const initEtb = lc.amount * openRate;
                    const marginEtb = Number(lc.marginAmountEtb || initEtb * 0.3);
                    const isSettled = lc.status === "SETTLED";

                    return (
                      <tr key={lc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                          {lc.lcNumber}
                          {lc.nbePermitNo && (
                            <div className="text-[9px] text-gray-500 font-sans">
                              NBE Permit: {lc.nbePermitNo}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-black dark:text-white">{lc.bankName}</div>
                          <div className="text-[11px] text-gray-500">{lc.supplierName || "International Equipment Supplier"}</div>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-black dark:text-white">
                          {lc.currency} {lc.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono font-medium text-gray-600 dark:text-gray-400">
                          {openRate.toFixed(2)} ETB
                        </td>
                        <td className="p-3 text-right font-mono font-semibold">
                          ETB {initEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono text-purple-700 dark:text-purple-400 font-semibold">
                          ETB {marginEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })} ({lc.marginPercentage || 30}%)
                        </td>
                        <td className="p-3 text-right font-mono">
                          {isSettled && lc.realizedForexDeltaEtb != null ? (
                            <span className={lc.realizedForexDeltaEtb >= 0 ? "text-red-700 font-bold" : "text-emerald-700 font-bold"}>
                              {lc.realizedForexDeltaEtb >= 0 ? "+" : ""}{lc.realizedForexDeltaEtb.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                            </span>
                          ) : (
                            <span className="text-gray-400 italic">Floating Market Rate</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              lc.status === "OPEN"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                : lc.status === "SETTLED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                            }`}
                          >
                            {lc.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {lc.status === "OPEN" && (
                              <button
                                onClick={() => setSettleLcTarget(lc)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-semibold transition-all shadow cursor-pointer"
                              >
                                Settle LC
                              </button>
                            )}
                            <ViewLCModal lc={lc} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Settle LC Modal */}
      <SettleLCModal
        isOpen={!!settleLcTarget}
        onClose={() => setSettleLcTarget(null)}
        lc={settleLcTarget}
      />
    </div>
  );
}
