"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Headphones,
  Laptop,
  Wrench,
  Package,
  Wifi,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  DollarSign,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF001IctExcelXml,
  downloadStyledExcelFile,
  OF001IctAssetItem,
} from "@/lib/styledExcelExport";

export interface SerializedIctAsset {
  id: string;
  assetCode: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  ipAddress: string;
  macAddress: string;
  specs: string;
  purchaseDate: string | null;
  purchaseCost: number;
  supplierName: string;
  warrantyExpiry: string | null;
  condition: string;
  status: string;
  currentLocation: string;
  department: string;
  projectId: string | null;
  projectCode: string;
  projectName: string;
  assignedTo: string;
  ticketsCount: number;
  maintenanceCost: number;
}

export interface SerializedIctTicket {
  id: string;
  ticketNumber: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  requesterName: string;
  assignedToName: string;
  assetCode: string | null;
  projectName: string;
  location: string;
  diagnosis: string;
  resolutionNotes: string;
  feedbackRating: number | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface SerializedIctMaintenanceJob {
  id: string;
  jobNumber: string;
  type: string;
  title: string;
  status: string;
  priority: string;
  assetCode: string;
  assetName: string;
  projectName: string;
  assignedTechnicianName: string;
  downtimeHours: number;
  laborCost: number;
  partsCost: number;
  totalCost: number;
  findings: string;
  actionsTaken: string;
  scheduledDate: string | null;
  completedDate: string | null;
}

export interface SerializedIctInventoryItem {
  id: string;
  itemCode: string;
  name: string;
  category: string;
  unit: string;
  quantityOnHand: number;
  minStockLevel: number;
  unitCost: number;
  totalValue: number;
  storeLocation: string;
}

export interface SerializedIctInstallation {
  id: string;
  installationNumber: string;
  title: string;
  type: string;
  projectName: string;
  location: string;
  leadTechnician: string;
  status: string;
  scheduledDate: string | null;
  completionDate: string | null;
  signOffBy: string;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

interface OF001IctClientViewProps {
  assets: SerializedIctAsset[];
  tickets: SerializedIctTicket[];
  maintenanceJobs: SerializedIctMaintenanceJob[];
  inventory: SerializedIctInventoryItem[];
  installations: SerializedIctInstallation[];
  projects: ProjectOption[];
}

export function OF001IctClientView({
  assets,
  tickets,
  maintenanceJobs,
  inventory,
  installations,
  projects,
}: OF001IctClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "assets" | "tickets" | "maintenance" | "infrastructure"
  >("assets");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const [inspectAsset, setInspectAsset] = useState<SerializedIctAsset | null>(
    null
  );
  const [printAsset, setPrintAsset] = useState<SerializedIctAsset | null>(null);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchProj =
        selectedProjectId === "ALL" || a.projectId === selectedProjectId;
      const matchCat =
        selectedCategory === "ALL" || a.category === selectedCategory;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        a.assetCode.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.brand.toLowerCase().includes(q) ||
        a.model.toLowerCase().includes(q) ||
        a.serialNumber.toLowerCase().includes(q) ||
        a.ipAddress.toLowerCase().includes(q) ||
        a.assignedTo.toLowerCase().includes(q);
      return matchProj && matchCat && matchSearch;
    });
  }, [assets, selectedProjectId, selectedCategory, searchTerm]);

  const filteredTickets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tickets.filter(
      (t) =>
        !q ||
        t.ticketNumber.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.assignedToName.toLowerCase().includes(q)
    );
  }, [tickets, searchTerm]);

  const filteredJobs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return maintenanceJobs.filter(
      (j) =>
        !q ||
        j.jobNumber.toLowerCase().includes(q) ||
        j.title.toLowerCase().includes(q) ||
        j.assetCode.toLowerCase().includes(q)
    );
  }, [maintenanceJobs, searchTerm]);

  const kpis = useMemo(() => {
    const totalAssetValue = filteredAssets.reduce(
      (sum, a) => sum + a.purchaseCost,
      0
    );
    const openTickets = tickets.filter((t) =>
      ["NEW", "ASSIGNED", "IN_PROGRESS", "PENDING"].includes(t.status)
    ).length;
    const resolvedTickets = tickets.filter((t) =>
      ["RESOLVED", "CLOSED"].includes(t.status)
    ).length;
    const totalMaintenanceCost = maintenanceJobs.reduce(
      (sum, j) => sum + j.totalCost,
      0
    );
    const totalDowntime = maintenanceJobs.reduce(
      (sum, j) => sum + j.downtimeHours,
      0
    );
    const totalInventoryValue = inventory.reduce(
      (sum, it) => sum + it.totalValue,
      0
    );

    return {
      totalAssets: filteredAssets.length,
      totalAssetValue,
      openTickets,
      resolvedTickets,
      totalMaintenanceCost,
      totalDowntime,
      totalInventoryValue,
    };
  }, [filteredAssets, tickets, maintenanceJobs, inventory]);

  const handleExportExcel = () => {
    const items: OF001IctAssetItem[] = filteredAssets.map((a) => ({
      assetCode: a.assetCode,
      name: a.name,
      category: a.category,
      brandModel: `${a.brand} ${a.model}`.trim() || "Standard",
      serialNumber: a.serialNumber,
      ipMac: [a.ipAddress, a.macAddress].filter(Boolean).join(" / ") || "—",
      locationProject: `${a.currentLocation} ([${a.projectCode}] ${a.projectName})`,
      assignedTo: a.assignedTo,
      purchaseDate: a.purchaseDate
        ? formatDeterministicDate(a.purchaseDate)
        : "—",
      purchaseCost: a.purchaseCost,
      condition: a.condition,
      status: a.status,
      ticketsCount: a.ticketsCount,
      maintenanceCost: a.maintenanceCost,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "All Offices & Project Sites"
        : projects.find((p) => p.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF001IctExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "ICT Systems, Network & Helpdesk Support",
        filterProject: selectedProjName,
        totalAssets: kpis.totalAssets,
        totalAssetValue: kpis.totalAssetValue,
        openTickets: kpis.openTickets,
        resolvedTickets: kpis.resolvedTickets,
        totalMaintenanceCost: kpis.totalMaintenanceCost,
        totalInventoryValue: kpis.totalInventoryValue,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-001_ICT_Infrastructure_Dossier_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 border-b border-sky-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/ict"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to ICT Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  FORM OF/AGA/ICT/001 &bull; MODEL ICT-01
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <Laptop className="w-7 h-7 text-sky-400 shrink-0" />
                ICT Infrastructure, Asset Register, Maintenance &amp; Helpdesk Dossier
              </h1>
              <p className="text-xs sm:text-sm text-sky-200/90 font-medium">
                የአይሲቲ ዕቃዎች፣ ጥገና፣ ሄልፕዴስክ እና የሳይት ኔትወርክ መዝገብ &bull; ISO/IEC 20000 IT Service Governance
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-sky-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  ICT Asset Capital Base
                </span>
                <Laptop className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalAssetValue.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB across {kpis.totalAssets} Registered Assets
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Helpdesk SLA Queue
                </span>
                <Headphones className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.openTickets} Open / {kpis.resolvedTickets} Closed
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {tickets.length} Total Support Tickets Logged
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Maintenance &amp; Downtime
                </span>
                <Wrench className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {kpis.totalMaintenanceCost.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; {kpis.totalDowntime.toFixed(1)} hrs Total Downtime
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-indigo-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  ICT Spares &amp; Installations
                </span>
                <Package className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalInventoryValue.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB Store Stock &bull; {installations.length} Site Deployments
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search asset code, serial, IP, ticket #, job #, or custodian..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Asset Categories</option>
              <option value="LAPTOP">Laptops</option>
              <option value="DESKTOP">Desktops</option>
              <option value="SERVER">Servers</option>
              <option value="PRINTER">Printers / Copiers</option>
              <option value="CCTV_CAMERA">CCTV &amp; Security</option>
              <option value="ROUTER">Routers &amp; Switches</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("assets")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "assets"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Laptop className="w-4 h-4" />
            1. Master ICT Asset Register ({filteredAssets.length})
          </button>
          <button
            onClick={() => setActiveTab("tickets")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "tickets"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Headphones className="w-4 h-4" />
            2. Helpdesk SLA Tickets ({filteredTickets.length})
          </button>
          <button
            onClick={() => setActiveTab("maintenance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "maintenance"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Wrench className="w-4 h-4" />
            3. Maintenance Jobs ({filteredJobs.length})
          </button>
          <button
            onClick={() => setActiveTab("infrastructure")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "infrastructure"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Wifi className="w-4 h-4" />
            4. Site Installations, Spares &amp; Governance
          </button>
        </div>

        {/* TAB 1: ASSETS */}
        {activeTab === "assets" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Asset Code &amp; SN</th>
                    <th className="py-3.5 px-4">Equipment &amp; Brand</th>
                    <th className="py-3.5 px-4">Location &amp; Custodian</th>
                    <th className="py-3.5 px-4">IP / MAC</th>
                    <th className="py-3.5 px-4 text-right">Cost (ETB)</th>
                    <th className="py-3.5 px-4">Condition</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredAssets.map((a) => (
                    <tr
                      key={a.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold">{a.assetCode}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          SN: {a.serialNumber}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold">{a.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {a.category} &bull; {a.brand} {a.model}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div>
                          [{a.projectCode}] {a.currentLocation}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {a.assignedTo}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        {a.ipAddress || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold">
                        {a.purchaseCost.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-bold">
                        {a.condition} ({a.status})
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectAsset(a)}
                            title="Inspect Asset"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPrintAsset(a)}
                            title="Print ICT Asset Card"
                            className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: TICKETS */}
        {activeTab === "tickets" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Ticket #</th>
                    <th className="py-3 px-4">Issue &amp; Category</th>
                    <th className="py-3 px-4">Requester &amp; Location</th>
                    <th className="py-3 px-4">Technician</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTickets.map((t) => (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-mono font-bold">
                        {t.ticketNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold">{t.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {t.category}{" "}
                          {t.assetCode ? `• Asset: ${t.assetCode}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {t.requesterName} ({t.location})
                      </td>
                      <td className="py-3 px-4">{t.assignedToName}</td>
                      <td className="py-3 px-4 font-bold">{t.priority}</td>
                      <td className="py-3 px-4 font-bold">{t.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: MAINTENANCE */}
        {activeTab === "maintenance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Job #</th>
                    <th className="py-3 px-4">Type &amp; Title</th>
                    <th className="py-3 px-4">Target Asset</th>
                    <th className="py-3 px-4 text-center">Downtime</th>
                    <th className="py-3 px-4 text-right">Total Cost (ETB)</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredJobs.map((j) => (
                    <tr
                      key={j.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-mono font-bold">
                        {j.jobNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold">{j.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {j.type} &bull; {j.assignedTechnicianName}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {j.assetCode} ({j.assetName})
                      </td>
                      <td className="py-3 px-4 text-center font-mono">
                        {j.downtimeHours.toFixed(1)}h
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        {j.totalCost.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 font-bold">{j.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: INFRASTRUCTURE & GOVERNANCE */}
        {activeTab === "infrastructure" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h3 className="text-sm font-bold">
                Site Camp Network &amp; CCTV Installations ({installations.length})
              </h3>
              <div className="space-y-2 text-xs">
                {installations.map((ins) => (
                  <div
                    key={ins.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono font-bold">
                        {ins.installationNumber} &bull; {ins.type}
                      </div>
                      <div className="font-semibold">{ins.title}</div>
                      <div className="text-slate-500">
                        {ins.projectName} ({ins.location}) &bull; Lead:{" "}
                        {ins.leadTechnician}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 font-bold text-[10px]">
                      {ins.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h3 className="text-sm font-bold">
                ICT Spares Store Valuation ({inventory.length} SKUs)
              </h3>
              <div className="space-y-2 text-xs max-h-80 overflow-y-auto">
                {inventory.map((it) => (
                  <div
                    key={it.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono font-bold">
                        {it.itemCode} &bull; {it.name}
                      </div>
                      <div className="text-slate-500">
                        {it.quantityOnHand} {it.unit} @{" "}
                        {it.unitCost.toLocaleString()} ETB
                      </div>
                    </div>
                    <div className="font-mono font-bold text-emerald-600">
                      {it.totalValue.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectAsset && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono font-bold text-sky-600">
                  OF/AGA/ICT/001 &bull; {inspectAsset.category}
                </span>
                <h3 className="text-lg font-black">
                  {inspectAsset.assetCode} — {inspectAsset.name}
                </h3>
              </div>
              <button
                onClick={() => setInspectAsset(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div>
                  <div className="text-slate-500">Brand / Model</div>
                  <div className="font-bold">
                    {inspectAsset.brand} {inspectAsset.model}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Serial Number</div>
                  <div className="font-mono font-bold">
                    {inspectAsset.serialNumber}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">IP / MAC</div>
                  <div className="font-mono">
                    {inspectAsset.ipAddress || "—"} /{" "}
                    {inspectAsset.macAddress || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Custodian</div>
                  <div className="font-bold">{inspectAsset.assignedTo}</div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setPrintAsset(inspectAsset);
                    setInspectAsset(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official ICT Asset Card
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printAsset && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Certificate
              </button>
              <button
                onClick={() => setPrintAsset(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-2 border-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: OF/AGA/ICT/001</div>
                  <div>Model: MODEL ICT-01</div>
                  <div>Asset: {printAsset.assetCode}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  ICT ASSET CUSTODY, TECHNICAL SPECS &amp; MAINTENANCE DOSSIER
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የአይሲቲ ዕቃዎች ርክክብ፣ ቴክኒካል መለያ እና የጥገና ማረጋገጫ ሰነድ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Equipment Name:</b> {printAsset.name} (
                  {printAsset.category})
                </div>
                <div>
                  <b>Brand / Model / SN:</b> {printAsset.brand}{" "}
                  {printAsset.model} / {printAsset.serialNumber}
                </div>
                <div>
                  <b>Location / Project:</b> {printAsset.currentLocation} (
                  {printAsset.projectName})
                </div>
                <div>
                  <b>Assigned Custodian:</b> {printAsset.assignedTo}
                </div>
                <div>
                  <b>Acquisition Cost:</b>{" "}
                  {printAsset.purchaseCost.toLocaleString()} ETB
                </div>
                <div>
                  <b>Cumulative Maintenance:</b>{" "}
                  {printAsset.maintenanceCost.toLocaleString()} ETB (
                  {printAsset.ticketsCount} tickets)
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  { role: "1. ICT Admin", am: "ያዘጋጀው" },
                  { role: "2. ICT Head", am: "ያረጋገጠው" },
                  { role: "3. Property / Fin.", am: "ንብረት ክፍል" },
                  { role: "4. Internal Audit", am: "ኦዲት" },
                  { role: "5. Custodian / GM", am: "ተረካቢ / ዋና ሥራ አስኪያጅ" },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-6 border-t border-slate-400 pt-1 text-slate-500">
                      Sign / Date
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
