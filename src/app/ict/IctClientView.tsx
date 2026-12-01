"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Headphones,
  Laptop,
  Wrench,
  Package,
  Wifi,
  FileText,
  Search,
  Filter,
  Plus,
  Printer,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Shield,
  Layers,
  ArrowRightLeft,
  ChevronRight,
  ExternalLink,
  Cpu,
  Monitor,
  Server,
  HardDrive,
  Camera,
  Share2,
} from "lucide-react";
import {
  ICT_TICKET_CATEGORIES,
  ICT_TICKET_PRIORITIES,
  ICT_TICKET_STATUSES,
  ICT_ASSET_CATEGORIES,
  ICT_ASSET_CONDITIONS,
  ICT_ASSET_STATUSES,
  ICT_MAINTENANCE_TYPES,
  ICT_INVENTORY_CATEGORIES,
  ICT_INSTALLATION_TYPES,
} from "@/lib/ictConstants";
import {
  NewTicketModal,
  ManageTicketModal,
  NewAssetModal,
  NewMaintenanceJobModal,
  CompleteMaintenanceModal,
  ReceiveStockModal,
  IssueStockModal,
  NewInstallationModal,
  CompleteInstallationModal,
  PrintIctReportModal,
} from "./IctModals";
import { useCompanySettings } from "@/components/common/useCompanySettings";

interface IctClientViewProps {
  initialTab?: string;
  companySetting?: any;
  tickets: any[];
  assets: any[];
  maintenanceJobs: any[];
  inventoryItems: any[];
  installations: any[];
  projects: any[];
  employees: any[];
  stockReceipts?: any[];
  stockIssues?: any[];
}

export function IctClientView({
  initialTab = "tickets",
  companySetting,
  tickets = [],
  assets = [],
  maintenanceJobs = [],
  inventoryItems = [],
  installations = [],
  projects = [],
  employees = [],
  stockReceipts = [],
  stockIssues = [],
}: IctClientViewProps) {
  const [activeTab, setActiveTab] = useState(initialTab);

  // Search & Filter States
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("ALL");
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState("ALL");

  const [assetSearch, setAssetSearch] = useState("");
  const [assetCategoryFilter, setAssetCategoryFilter] = useState("ALL");
  const [assetConditionFilter, setAssetConditionFilter] = useState("ALL");

  const [maintenanceSearch, setMaintenanceSearch] = useState("");
  const [maintenanceTypeFilter, setMaintenanceTypeFilter] = useState("ALL");

  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState("ALL");
  const [inventoryViewMode, setInventoryViewMode] = useState<"CATALOG" | "RECEIPTS" | "ISSUES">("CATALOG");

  // Modal States
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);

  const [isNewAssetOpen, setIsNewAssetOpen] = useState(false);

  const [isNewMaintenanceOpen, setIsNewMaintenanceOpen] = useState(false);
  const [selectedJobToComplete, setSelectedJobToComplete] = useState<any | null>(null);

  const [isReceiveStockOpen, setIsReceiveStockOpen] = useState(false);
  const [isIssueStockOpen, setIsIssueStockOpen] = useState(false);

  const [isNewInstallationOpen, setIsNewInstallationOpen] = useState(false);
  const [selectedInstallationToComplete, setSelectedInstallationToComplete] = useState<any | null>(null);

  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);
  const [printReportType, setPrintReportType] = useState("HELPDESK");

  // Enterprise branding names
  const resolvedCompanySetting = useCompanySettings(companySetting || undefined);
  const companyNameEn = resolvedCompanySetting.companyNameEn;
  const companyNameAm = resolvedCompanySetting.companyNameAm;

  // =========================================================================
  // COMPUTED KPI METRICS
  // =========================================================================
  const openTicketsCount = useMemo(
    () => tickets.filter((t) => t.status !== "RESOLVED" && t.status !== "CLOSED").length,
    [tickets]
  );
  const criticalTicketsCount = useMemo(
    () => tickets.filter((t) => t.priority === "CRITICAL" && t.status !== "CLOSED").length,
    [tickets]
  );
  const totalAssetValuation = useMemo(
    () => assets.reduce((sum, a) => sum + Number(a.purchaseCost || 0), 0),
    [assets]
  );
  const assetsUnderRepair = useMemo(
    () => assets.filter((a) => a.condition === "UNDER_MAINTENANCE" || a.status === "UNDER_MAINTENANCE").length,
    [assets]
  );
  const activeMaintenanceCount = useMemo(
    () => maintenanceJobs.filter((j) => j.status === "SCHEDULED" || j.status === "IN_PROGRESS").length,
    [maintenanceJobs]
  );
  const totalStockValuation = useMemo(
    () => inventoryItems.reduce((sum, it) => sum + Number(it.quantityOnHand || 0) * Number(it.unitCost || 0), 0),
    [inventoryItems]
  );
  const lowStockItemsCount = useMemo(
    () => inventoryItems.filter((it) => Number(it.quantityOnHand || 0) <= Number(it.minStockLevel || 0)).length,
    [inventoryItems]
  );

  // =========================================================================
  // FILTERED LISTS
  // =========================================================================
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      const matchSearch =
        ticketSearch === "" ||
        t.ticketNumber?.toLowerCase().includes(ticketSearch.toLowerCase()) ||
        t.title?.toLowerCase().includes(ticketSearch.toLowerCase()) ||
        t.requesterName?.toLowerCase().includes(ticketSearch.toLowerCase()) ||
        t.department?.toLowerCase().includes(ticketSearch.toLowerCase());
      const matchStatus = ticketStatusFilter === "ALL" || t.status === ticketStatusFilter;
      const matchPriority = ticketPriorityFilter === "ALL" || t.priority === ticketPriorityFilter;
      return matchSearch && matchStatus && matchPriority;
    });
  }, [tickets, ticketSearch, ticketStatusFilter, ticketPriorityFilter]);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchSearch =
        assetSearch === "" ||
        a.assetCode?.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.name?.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.brand?.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.model?.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.serialNumber?.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.currentLocation?.toLowerCase().includes(assetSearch.toLowerCase());
      const matchCategory = assetCategoryFilter === "ALL" || a.category === assetCategoryFilter;
      const matchCondition = assetConditionFilter === "ALL" || a.condition === assetConditionFilter;
      return matchSearch && matchCategory && matchCondition;
    });
  }, [assets, assetSearch, assetCategoryFilter, assetConditionFilter]);

  const filteredMaintenanceJobs = useMemo(() => {
    return maintenanceJobs.filter((j) => {
      const matchSearch =
        maintenanceSearch === "" ||
        j.jobNumber?.toLowerCase().includes(maintenanceSearch.toLowerCase()) ||
        j.title?.toLowerCase().includes(maintenanceSearch.toLowerCase()) ||
        j.assignedTechnicianName?.toLowerCase().includes(maintenanceSearch.toLowerCase());
      const matchType = maintenanceTypeFilter === "ALL" || j.type === maintenanceTypeFilter;
      return matchSearch && matchType;
    });
  }, [maintenanceJobs, maintenanceSearch, maintenanceTypeFilter]);

  const filteredInventoryItems = useMemo(() => {
    return inventoryItems.filter((it) => {
      const matchSearch =
        inventorySearch === "" ||
        it.itemCode?.toLowerCase().includes(inventorySearch.toLowerCase()) ||
        it.name?.toLowerCase().includes(inventorySearch.toLowerCase()) ||
        it.compatibleWith?.toLowerCase().includes(inventorySearch.toLowerCase()) ||
        it.storeLocation?.toLowerCase().includes(inventorySearch.toLowerCase());
      const matchCategory = inventoryCategoryFilter === "ALL" || it.category === inventoryCategoryFilter;
      return matchSearch && matchCategory;
    });
  }, [inventoryItems, inventorySearch, inventoryCategoryFilter]);

  // CSV Export utility
  function exportCsv(type: string) {
    let rows: string[][] = [];
    let filename = `AGA-ICT-${type}-${new Date().toISOString().split("T")[0]}.csv`;

    if (type === "tickets") {
      rows.push(["Ticket Number", "Title", "Category", "Priority", "Status", "Requester", "Assigned To", "Date"]);
      tickets.forEach((t) => {
        rows.push([
          t.ticketNumber,
          `"${(t.title || "").replace(/"/g, '""')}"`,
          t.category,
          t.priority,
          t.status,
          t.requesterName || "",
          t.assignedToName || "",
          t.ethiopianDate || new Date(t.createdAt).toLocaleDateString(),
        ]);
      });
    } else if (type === "assets") {
      rows.push(["Asset Code", "Name", "Category", "Brand", "Model", "Serial No", "Condition", "Status", "Location", "Cost ETB"]);
      assets.forEach((a) => {
        rows.push([
          a.assetCode,
          `"${(a.name || "").replace(/"/g, '""')}"`,
          a.category,
          a.brand || "",
          a.model || "",
          a.serialNumber || "",
          a.condition,
          a.status,
          a.currentLocation || "",
          String(a.purchaseCost || 0),
        ]);
      });
    } else if (type === "inventory") {
      rows.push(["Item Code", "Name", "Category", "Quantity On Hand", "Unit", "Min Level", "Unit Cost ETB", "Valuation ETB", "Store Location"]);
      inventoryItems.forEach((it) => {
        const val = Number(it.quantityOnHand || 0) * Number(it.unitCost || 0);
        rows.push([
          it.itemCode,
          `"${(it.name || "").replace(/"/g, '""')}"`,
          it.category,
          String(it.quantityOnHand),
          it.unit,
          String(it.minStockLevel),
          String(it.unitCost),
          String(val),
          it.storeLocation || "",
        ]);
      });
    }

    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* =========================================================================
          HERO & COMMAND HEADER
         ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 border border-slate-800 rounded-2xl shadow-xl text-white">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/20 text-sky-300 border border-sky-400/30">
              AGA ERP • MODULE 34
            </span>
            <span className="text-xs text-slate-400">
              {companyNameEn}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Headphones className="w-7 h-7 text-sky-400" />
            ICT Support, Helpdesk & IT Asset Maintenance
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            የአይሲቲ ድጋፍ፣ ሄልፕዴስክ፣ የኮምፒውተርና ኔትወርክ ዕቃዎች ጥገና እና የመለዋወጫ መጋዘን አስተዳደር
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/ict/reports/of-001"
            className="px-3.5 py-2 text-xs font-bold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 rounded-xl transition-all flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-sky-300" />
            Official Dossier (OF-001)
          </Link>

          <button
            onClick={() => setIsNewTicketOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold bg-sky-500 hover:bg-sky-600 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Submit Ticket
          </button>

          <button
            onClick={() => setIsNewAssetOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5"
          >
            <Laptop className="w-4 h-4" />
            Register Asset
          </button>

          <button
            onClick={() => setIsNewMaintenanceOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5"
          >
            <Wrench className="w-4 h-4" />
            Maintenance Job
          </button>

          <button
            onClick={() => {
              setPrintReportType(
                activeTab === "assets"
                  ? "ASSETS"
                  : activeTab === "maintenance"
                  ? "MAINTENANCE"
                  : activeTab === "inventory"
                  ? "INVENTORY"
                  : "HELPDESK"
              );
              setIsPrintReportOpen(true);
            }}
            className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition-all flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4 text-sky-400" />
            Print Report
          </button>
        </div>
      </div>

      {/* =========================================================================
          KEY TELEMETRY METRIC TILES
         ========================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Open Tickets */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Open Tickets</span>
            <Headphones className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{openTicketsCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            {criticalTicketsCount > 0 ? (
              <span className="text-red-500 font-semibold">{criticalTicketsCount} Critical SLA</span>
            ) : (
              <span className="text-emerald-500 font-medium">All SLA nominal</span>
            )}
          </div>
        </div>

        {/* Registered Assets */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">ICT Assets</span>
            <Laptop className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{assets.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {assets.filter((a) => a.status === "ACTIVE" || a.status === "IN_USE").length} Active
            </span>{" "}
            in field
          </div>
        </div>

        {/* Asset Capital Valuation */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Asset Valuation</span>
            <Server className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-white truncate">
            ETB {totalAssetValuation.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Hardware book value</div>
        </div>

        {/* Active Maintenance */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Maintenance</span>
            <Wrench className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{activeMaintenanceCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            <span className="text-amber-600 font-semibold">{assetsUnderRepair} assets</span> in workshop
          </div>
        </div>

        {/* Consumables & Spares Stock */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Store Inventory</span>
            <Package className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-white truncate">
            ETB {totalStockValuation.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] mt-1">
            {lowStockItemsCount > 0 ? (
              <span className="text-red-500 font-bold">{lowStockItemsCount} low stock alerts</span>
            ) : (
              <span className="text-emerald-500 font-medium">Healthy inventory</span>
            )}
          </div>
        </div>

        {/* Site Infrastructure Projects */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Deployments</span>
            <Wifi className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{installations.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">CCTV & LAN setups</div>
        </div>
      </div>

      {/* =========================================================================
          MODULE NAVIGATION TABS
         ========================================================================= */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
        <div className="flex items-center gap-1 overflow-x-auto py-1">
          <button
            onClick={() => setActiveTab("tickets")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === "tickets"
                ? "bg-sky-600 text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Headphones className="w-4 h-4" />
            Support Tickets
            <span className="ml-1 px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
              {tickets.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("assets")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === "assets"
                ? "bg-sky-600 text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Laptop className="w-4 h-4" />
            IT Asset Register
            <span className="ml-1 px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
              {assets.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("maintenance")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === "maintenance"
                ? "bg-sky-600 text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Wrench className="w-4 h-4" />
            Maintenance & Repairs
            <span className="ml-1 px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
              {maintenanceJobs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("inventory")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === "inventory"
                ? "bg-sky-600 text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Package className="w-4 h-4" />
            Consumables & Spare Parts
            <span className="ml-1 px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
              {inventoryItems.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("installations")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === "installations"
                ? "bg-sky-600 text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Wifi className="w-4 h-4" />
            Site Installations & CCTV
            <span className="ml-1 px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
              {installations.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === "reports"
                ? "bg-sky-600 text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <FileText className="w-4 h-4" />
            Executive Reports
          </button>
        </div>

        {/* CSV Export Button */}
        <div className="hidden sm:block">
          <button
            onClick={() => exportCsv(activeTab)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: HELPDESK & TECHNICAL SUPPORT TICKETS
         ========================================================================= */}
      {activeTab === "tickets" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="Search ticket #, title, requester name, department..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              >
                <option value="ALL">All Statuses</option>
                {ICT_TICKET_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>

              <select
                value={ticketPriorityFilter}
                onChange={(e) => setTicketPriorityFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              >
                <option value="ALL">All Priorities</option>
                {ICT_TICKET_PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tickets Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Ticket ID</th>
                    <th className="px-4 py-3">Problem Subject & Category</th>
                    <th className="px-4 py-3">Requester / Dept</th>
                    <th className="px-4 py-3">Assigned Technician</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                        No support tickets matching current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((ticket) => {
                      const priorityColor =
                        ticket.priority === "CRITICAL"
                          ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400 border-red-200"
                          : ticket.priority === "HIGH"
                          ? "bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-400 border-orange-200"
                          : ticket.priority === "LOW"
                          ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200";

                      const statusColor =
                        ticket.status === "RESOLVED" || ticket.status === "CLOSED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : ticket.status === "IN_PROGRESS"
                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                          : ticket.status === "ASSIGNED"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";

                      return (
                        <tr
                          key={ticket.id}
                          onClick={() => setSelectedTicket(ticket)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3 font-mono font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                            {ticket.ticketNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900 dark:text-white">{ticket.title}</div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span>{ticket.category}</span>
                              {ticket.asset && (
                                <span className="text-indigo-500 font-mono">[{ticket.asset.assetCode}]</span>
                              )}
                              <span>•</span>
                              <span>{ticket.location || "HQ"}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {ticket.requesterName}
                            </div>
                            <div className="text-[10px] text-slate-400">{ticket.department || "Staff"}</div>
                          </td>
                          <td className="px-4 py-3">
                            {ticket.assignedToName ? (
                              <span className="font-medium text-slate-700 dark:text-slate-300">
                                {ticket.assignedToName}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Unassigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${priorityColor}`}>
                              {ticket.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusColor}`}>
                              {ticket.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTicket(ticket);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg"
                            >
                              Manage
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

      {/* =========================================================================
          TAB 2: IT ASSET REGISTER
         ========================================================================= */}
      {activeTab === "assets" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder="Search asset code, name, brand, model, serial no, location..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={assetCategoryFilter}
                onChange={(e) => setAssetCategoryFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              >
                <option value="ALL">All Categories</option>
                {ICT_ASSET_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>

              <select
                value={assetConditionFilter}
                onChange={(e) => setAssetConditionFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              >
                <option value="ALL">All Conditions</option>
                {ICT_ASSET_CONDITIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Assets Grid / Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Asset Code</th>
                    <th className="px-4 py-3">Equipment Name & Specs</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Serial / Network</th>
                    <th className="px-4 py-3">Location & Custodian</th>
                    <th className="px-4 py-3">Condition</th>
                    <th className="px-4 py-3 text-right">Cost (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                        No ICT assets registered matching current search.
                      </td>
                    </tr>
                  ) : (
                    filteredAssets.map((asset) => {
                      const conditionColor =
                        asset.condition === "NEW" || asset.condition === "GOOD"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : asset.condition === "FAIR"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                          : asset.condition === "UNDER_MAINTENANCE"
                          ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                          : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300";

                      return (
                        <tr key={asset.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                            {asset.assetCode}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900 dark:text-white">{asset.name}</div>
                            <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {asset.specs || `${asset.brand || ""} ${asset.model || ""}`}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                            {asset.category}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px]">
                            <div>SN: {asset.serialNumber || "-"}</div>
                            {asset.ipAddress && (
                              <div className="text-sky-600 dark:text-sky-400">IP: {asset.ipAddress}</div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {asset.currentLocation || "Head Office"}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {asset.assignedEmployee
                                ? `${asset.assignedEmployee.firstName} ${asset.assignedEmployee.lastName}`
                                : asset.department || "General Facility"}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${conditionColor}`}>
                              {asset.condition}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                            {Number(asset.purchaseCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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

      {/* =========================================================================
          TAB 3: MAINTENANCE & REPAIRS
         ========================================================================= */}
      {activeTab === "maintenance" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={maintenanceSearch}
                onChange={(e) => setMaintenanceSearch(e.target.value)}
                placeholder="Search job card #, title, technician name..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <select
              value={maintenanceTypeFilter}
              onChange={(e) => setMaintenanceTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
            >
              <option value="ALL">All Maintenance Types</option>
              {ICT_MAINTENANCE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Maintenance Jobs Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Job Card #</th>
                    <th className="px-4 py-3">Maintenance Task</th>
                    <th className="px-4 py-3">Type & Target Asset</th>
                    <th className="px-4 py-3">Assigned Technician</th>
                    <th className="px-4 py-3">Downtime</th>
                    <th className="px-4 py-3 text-right">Total Cost (ETB)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredMaintenanceJobs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                        No maintenance job cards found.
                      </td>
                    </tr>
                  ) : (
                    filteredMaintenanceJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-mono font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                          {job.jobNumber}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900 dark:text-white">{job.title}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{job.description}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-700 dark:text-slate-300 block">{job.type}</span>
                          {job.asset ? (
                            <span className="text-[10px] text-indigo-500 font-mono">[{job.asset.assetCode}]</span>
                          ) : (
                            <span className="text-[10px] text-slate-400">General</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                          {job.assignedTechnicianName || "Unassigned"}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {Number(job.downtimeHours || 0)} hrs
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {Number(job.totalCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              job.status === "COMPLETED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {job.status !== "COMPLETED" && (
                            <button
                              onClick={() => setSelectedJobToComplete(job)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                            >
                              Complete
                            </button>
                          )}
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

      {/* =========================================================================
          TAB 4: CONSUMABLES & SPARE PARTS INVENTORY
         ========================================================================= */}
      {activeTab === "inventory" && (
        <div className="space-y-4">
          {/* Sub-view switcher & Action Bar */}
          <div className="flex flex-col sm:flex-row gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl items-center justify-between">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              <button
                onClick={() => setInventoryViewMode("CATALOG")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  inventoryViewMode === "CATALOG"
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                Stock Catalog & Balances ({inventoryItems.length})
              </button>

              <button
                onClick={() => setInventoryViewMode("RECEIPTS")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  inventoryViewMode === "RECEIPTS"
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                GRN Goods Receipts ({stockReceipts.length})
              </button>

              <button
                onClick={() => setInventoryViewMode("ISSUES")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  inventoryViewMode === "ISSUES"
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                SIV Material Issuances ({stockIssues.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setIsReceiveStockOpen(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Receive (GRN)
              </button>

              <button
                onClick={() => setIsIssueStockOpen(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Issue (SIV)
              </button>
            </div>
          </div>

          {/* Sub-view 1: Catalog */}
          {inventoryViewMode === "CATALOG" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl items-center justify-between">
                <div className="flex-1 w-full relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder="Search material code, description, compatible printer/PC..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <select
                  value={inventoryCategoryFilter}
                  onChange={(e) => setInventoryCategoryFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                >
                  <option value="ALL">All Material Categories</option>
                  {ICT_INVENTORY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Stock Catalog Table */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Item Code</th>
                        <th className="px-4 py-3">Material Description</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">On-Hand Stock</th>
                        <th className="px-4 py-3 text-right">Min Reorder Level</th>
                        <th className="px-4 py-3 text-right">Unit Cost (ETB)</th>
                        <th className="px-4 py-3 text-right">Total Valuation</th>
                        <th className="px-4 py-3">Store Location</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredInventoryItems.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                            No ICT stock items found.
                          </td>
                        </tr>
                      ) : (
                        filteredInventoryItems.map((item) => {
                          const qty = Number(item.quantityOnHand || 0);
                          const minLvl = Number(item.minStockLevel || 0);
                          const isLow = qty <= minLvl;
                          const val = qty * Number(item.unitCost || 0);

                          return (
                            <tr
                              key={item.id}
                              className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                                isLow ? "bg-red-50/40 dark:bg-red-950/20" : ""
                              }`}
                            >
                              <td className="px-4 py-3 font-mono font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                                {item.itemCode}
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                                  {item.name}
                                  {isLow && (
                                    <span className="px-1.5 py-0.2 bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 rounded text-[9px] font-bold">
                                      LOW STOCK
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 line-clamp-1">{item.compatibleWith}</div>
                              </td>
                              <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                                {item.category}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                                {qty} {item.unit}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-slate-500">
                                {minLvl} {item.unit}
                              </td>
                              <td className="px-4 py-3 text-right font-mono">
                                {Number(item.unitCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                                {val.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-400">
                                {item.storeLocation || "Main Store"}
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

          {/* Sub-view 2: GRN Receipts */}
          {inventoryViewMode === "RECEIPTS" && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">GRN Number</th>
                      <th className="px-4 py-3">Received Item</th>
                      <th className="px-4 py-3 text-right">Quantity</th>
                      <th className="px-4 py-3 text-right">Unit Cost</th>
                      <th className="px-4 py-3 text-right">Total Cost (ETB)</th>
                      <th className="px-4 py-3">Supplier & Invoice</th>
                      <th className="px-4 py-3">Received Date</th>
                      <th className="px-4 py-3">Storekeeper</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {stockReceipts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                          No Goods Receiving Notes (GRN) on record.
                        </td>
                      </tr>
                    ) : (
                      stockReceipts.map((grn) => (
                        <tr key={grn.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {grn.grnNumber}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {grn.item?.name || "Catalog Material"}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                            {Number(grn.quantity)} {grn.item?.unit || "PCS"}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {Number(grn.unitCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                            {Number(grn.totalCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800 dark:text-slate-200">{grn.supplierName || "-"}</div>
                            <div className="text-[10px] text-slate-400 font-mono">Inv: {grn.invoiceNumber || "-"}</div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px]">
                            {grn.ethiopianDate || new Date(grn.receivedDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                            {grn.receivedBy || "Storekeeper"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-view 3: SIV Material Issuance */}
          {inventoryViewMode === "ISSUES" && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">SIV Number</th>
                      <th className="px-4 py-3">Issued Material</th>
                      <th className="px-4 py-3 text-right">Quantity</th>
                      <th className="px-4 py-3 text-right">Total Cost (ETB)</th>
                      <th className="px-4 py-3">Issued To</th>
                      <th className="px-4 py-3">Department / Site</th>
                      <th className="px-4 py-3">Purpose / Linked Job</th>
                      <th className="px-4 py-3">Issue Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {stockIssues.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                          No Store Issue Vouchers (SIV) recorded yet.
                        </td>
                      </tr>
                    ) : (
                      stockIssues.map((siv) => (
                        <tr key={siv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-mono font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                            {siv.sivNumber}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {siv.item?.name || "Catalog Material"}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                            {Number(siv.quantity)} {siv.item?.unit || "PCS"}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                            {Number(siv.totalCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                            {siv.issuedTo}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800 dark:text-slate-200">{siv.department || "-"}</div>
                            {siv.project && <div className="text-[10px] text-indigo-500 font-mono">[{siv.project.code}]</div>}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            <div>{siv.purpose || "Usage"}</div>
                            {siv.maintenanceJob && (
                              <div className="text-[10px] text-amber-600 font-mono">Job: {siv.maintenanceJob.jobNumber}</div>
                            )}
                            {siv.ticket && (
                              <div className="text-[10px] text-sky-600 font-mono">Tkt: {siv.ticket.ticketNumber}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px]">
                            {siv.ethiopianDate || new Date(siv.issuedDate).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 5: SITE INSTALLATIONS & CCTV DEPLOYMENTS
         ========================================================================= */}
      {activeTab === "installations" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Project Site ICT Infrastructure & Surveillance Deployments
              </h3>
              <p className="text-xs text-slate-500">
                የፕሮጀክት ሳይቶች የሲሲቲቪ ካሜራ፣ የኔትወርክ ኬብሊንግ እና የዋይፋይ ተከላዎች
              </p>
            </div>
            <button
              onClick={() => setIsNewInstallationOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              New Installation Order
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {installations.map((ins) => (
              <div
                key={ins.id}
                className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    {ins.installationNumber}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      ins.status === "COMPLETED"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                    }`}
                  >
                    {ins.status}
                  </span>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">{ins.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{ins.type} • {ins.location || "Site Camp"}</p>
                </div>

                {ins.materialsSummary && (
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold block text-slate-700 dark:text-slate-300 mb-0.5">Hardware Deployed:</span>
                    {ins.materialsSummary}
                  </div>
                )}

                {ins.scopeOfWork && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {ins.scopeOfWork}
                  </p>
                )}

                {ins.commissioningNotes && (
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded text-xs text-emerald-800 dark:text-emerald-300">
                    <span className="font-semibold block">Commissioning Notes:</span>
                    {ins.commissioningNotes}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                  <span>Lead: {ins.leadTechnician || "ICT Team"}</span>
                  {ins.status !== "COMPLETED" && (
                    <button
                      onClick={() => setSelectedInstallationToComplete(ins)}
                      className="px-2.5 py-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                    >
                      Commission & Sign-off
                    </button>
                  )}
                  {ins.signOffBy && (
                    <span className="text-emerald-600 font-medium">Signed: {ins.signOffBy}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 6: EXECUTIVE REPORTS
         ========================================================================= */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <h3 className="font-semibold text-slate-900 dark:text-white text-base">
              ICT Management & Compliance Reporting Center
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Generate standardized, auditable Ethiopian enterprise reports formatted with 3-way sign-off matrix.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
              {/* Report 1 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <Laptop className="w-6 h-6 text-indigo-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">ICT Asset Register & Valuation</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Complete serialized register of PCs, servers, printers, CCTVs, and valuation.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("ASSETS");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>

              {/* Report 2 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <Headphones className="w-6 h-6 text-sky-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Helpdesk SLA & Tickets Log</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Summary of technical requests, response times, diagnoses, and user confirmations.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("HELPDESK");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>

              {/* Report 3 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <Wrench className="w-6 h-6 text-amber-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Maintenance & Equipment Downtime</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Preventive and corrective work orders, replaced components, and labor costs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("MAINTENANCE");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>

              {/* Report 4 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <Package className="w-6 h-6 text-emerald-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Inventory & Low Stock Alerts</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Toner levels, spare parts on-hand, reorder triggers, and SIV issuance audit.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("INVENTORY");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>

              {/* Report 5 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <ArrowRightLeft className="w-6 h-6 text-blue-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Material Consumption & SIV Log</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Complete store issue audit by department, project site, technician, and purpose.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("CONSUMPTION");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>

              {/* Report 6 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <Cpu className="w-6 h-6 text-purple-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Technician Performance Summary</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Tickets resolved, maintenance work orders completed, and labor value delivered.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("TECHNICIAN");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>

              {/* Report 7 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <AlertTriangle className="w-6 h-6 text-rose-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Equipment Downtime & Reliability</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Systemic downtime hours logged, repair expense totals, and asset reliability tiers.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("DOWNTIME");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>

              {/* Report 8 */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
                <div>
                  <Wifi className="w-6 h-6 text-teal-500 mb-2" />
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Site Infrastructure Status</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    CCTV surveillance, structured cabling, and site Wi-Fi commissioning handover logs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrintReportType("INSTALLATIONS");
                    setIsPrintReportOpen(true);
                  }}
                  className="mt-4 w-full py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg"
                >
                  View & Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODALS INTEGRATION
         ========================================================================= */}
      <NewTicketModal
        isOpen={isNewTicketOpen}
        onClose={() => setIsNewTicketOpen(false)}
        projects={projects}
        assets={assets}
      />

      {selectedTicket && (
        <ManageTicketModal
          isOpen={Boolean(selectedTicket)}
          onClose={() => setSelectedTicket(null)}
          ticket={selectedTicket}
        />
      )}

      <NewAssetModal
        isOpen={isNewAssetOpen}
        onClose={() => setIsNewAssetOpen(false)}
        projects={projects}
        employees={employees}
      />

      <NewMaintenanceJobModal
        isOpen={isNewMaintenanceOpen}
        onClose={() => setIsNewMaintenanceOpen(false)}
        assets={assets}
        projects={projects}
        tickets={tickets}
      />

      {selectedJobToComplete && (
        <CompleteMaintenanceModal
          isOpen={Boolean(selectedJobToComplete)}
          onClose={() => setSelectedJobToComplete(null)}
          job={selectedJobToComplete}
        />
      )}

      <ReceiveStockModal
        isOpen={isReceiveStockOpen}
        onClose={() => setIsReceiveStockOpen(false)}
        items={inventoryItems}
      />

      <IssueStockModal
        isOpen={isIssueStockOpen}
        onClose={() => setIsIssueStockOpen(false)}
        items={inventoryItems}
        projects={projects}
        tickets={tickets}
        maintenanceJobs={maintenanceJobs}
      />

      <NewInstallationModal
        isOpen={isNewInstallationOpen}
        onClose={() => setIsNewInstallationOpen(false)}
        projects={projects}
      />

      {selectedInstallationToComplete && (
        <CompleteInstallationModal
          isOpen={Boolean(selectedInstallationToComplete)}
          onClose={() => setSelectedInstallationToComplete(null)}
          installation={selectedInstallationToComplete}
        />
      )}

      <PrintIctReportModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        reportType={printReportType}
        companyNameEn={companyNameEn}
        companyNameAm={companyNameAm}
        tickets={tickets}
        assets={assets}
        maintenanceJobs={maintenanceJobs}
        inventoryItems={inventoryItems}
        installations={installations}
        stockIssues={stockIssues}
      />
    </div>
  );
}
