"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
  Wrench,
  Search,
  Plus,
  ArrowRight,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Gauge,
  MapPin,
  Calendar,
  Layers,
  LayoutGrid,
  List,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Building,
  FileText,
} from "lucide-react";
import {
  AddEquipmentModal,
  EditEquipmentModal,
  EquipmentStatusButton,
  DeleteEquipmentButton,
} from "./EquipmentModals";

export interface SerializedEquipment {
  id: string;
  equipmentCode: string;
  name: string;
  category: string;
  plateNumber: string | null;
  purchaseDate: string | null;
  status: string;
  latestDeployment: {
    id: string;
    deployDate: string;
    returnDate: string | null;
    status: string;
    meterReading: number | null;
    rentalRate: number | null;
    projectName: string;
    projectCode: string;
    projectLocation: string | null;
  } | null;
  latestJobCard: {
    id: string;
    jobNumber: string;
    issueDate: string;
    complaint: string;
    serviceType: string;
    mechanicName: string | null;
    status: string;
  } | null;
  ownershipRole: "OWNED" | "HIRED_IN" | "HIRED_OUT";
  activeRentalAgreement?: {
    id: string;
    agreementNo: string;
    agreementType: "HIRED_IN" | "HIRED_OUT";
    vendorOrCustomerName: string;
    vendorOrCustomerTin?: string | null;
    agreedHourlyRate: number;
    agreedDailyRate?: number | null;
    minMonthlyHours?: number | null;
    advancePaymentAmount: number;
    advanceRecoveredAmount: number;
    advanceRecoveryRatePercent: number;
    fuelMode: string;
    status: string;
    startDate: string;
    endDate?: string | null;
    projectName?: string | null;
    projectCode?: string | null;
  } | null;
  deploymentsCount: number;
  jobCardsCount: number;
}

interface EquipmentDirectoryClientProps {
  equipmentList: SerializedEquipment[];
}

export default function EquipmentDirectoryClient({
  equipmentList,
}: EquipmentDirectoryClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [ownershipFilter, setOwnershipFilter] = useState<"ALL" | "OWNED" | "HIRED_IN" | "HIRED_OUT">("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // KPI Calculations
  const stats = useMemo(() => {
    const total = equipmentList.length;
    const deployed = equipmentList.filter((e) => e.status === "DEPLOYED").length;
    const available = equipmentList.filter((e) => e.status === "AVAILABLE").length;
    const maintenance = equipmentList.filter((e) => e.status === "MAINTENANCE").length;
    const mobilizationRate = total > 0 ? Math.round((deployed / total) * 100) : 0;

    const ownedCount = equipmentList.filter((e) => e.ownershipRole === "OWNED").length;
    const hiredInCount = equipmentList.filter((e) => e.ownershipRole === "HIRED_IN").length;
    const hiredOutCount = equipmentList.filter((e) => e.ownershipRole === "HIRED_OUT").length;

    return { total, deployed, available, maintenance, mobilizationRate, ownedCount, hiredInCount, hiredOutCount };
  }, [equipmentList]);

  // Extract distinct categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    equipmentList.forEach((e) => {
      if (e.category) set.add(e.category);
    });
    return Array.from(set).sort();
  }, [equipmentList]);

  // Filtering: Universal Multi-Field Search across all properties
  const filteredEquipment = useMemo(() => {
    return equipmentList.filter((eq) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        eq.equipmentCode.toLowerCase().includes(q) ||
        eq.name.toLowerCase().includes(q) ||
        (eq.plateNumber && eq.plateNumber.toLowerCase().includes(q)) ||
        eq.category.toLowerCase().includes(q) ||
        eq.status.toLowerCase().includes(q) ||
        eq.ownershipRole.toLowerCase().includes(q) ||
        (eq.ownershipRole === "HIRED_IN" && ("hired-in rent leased lessor vendor commercial".includes(q))) ||
        (eq.ownershipRole === "HIRED_OUT" && ("hired-out rent client subcontractor customer".includes(q))) ||
        (eq.activeRentalAgreement?.agreementNo && eq.activeRentalAgreement.agreementNo.toLowerCase().includes(q)) ||
        (eq.activeRentalAgreement?.vendorOrCustomerName && eq.activeRentalAgreement.vendorOrCustomerName.toLowerCase().includes(q)) ||
        (eq.activeRentalAgreement?.vendorOrCustomerTin && eq.activeRentalAgreement.vendorOrCustomerTin.toLowerCase().includes(q)) ||
        (eq.activeRentalAgreement?.fuelMode && eq.activeRentalAgreement.fuelMode.toLowerCase().includes(q)) ||
        (eq.latestDeployment?.projectName && eq.latestDeployment.projectName.toLowerCase().includes(q)) ||
        (eq.latestDeployment?.projectCode && eq.latestDeployment.projectCode.toLowerCase().includes(q)) ||
        (eq.latestDeployment?.projectLocation && eq.latestDeployment.projectLocation.toLowerCase().includes(q)) ||
        (eq.latestJobCard?.jobNumber && eq.latestJobCard.jobNumber.toLowerCase().includes(q)) ||
        (eq.latestJobCard?.complaint && eq.latestJobCard.complaint.toLowerCase().includes(q)) ||
        (eq.latestJobCard?.mechanicName && eq.latestJobCard.mechanicName.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === "ALL" || eq.status === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" || eq.category === categoryFilter;

      const matchesOwnership =
        ownershipFilter === "ALL" || eq.ownershipRole === ownershipFilter;

      return matchesSearch && matchesStatus && matchesCategory && matchesOwnership;
    });
  }, [equipmentList, searchQuery, statusFilter, categoryFilter, ownershipFilter]);

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "Heavy Earthmoving":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      case "Compaction & Roadwork":
        return "bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300 border-orange-300 dark:border-orange-800";
      case "Lifting & Cranes":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      case "Haulage & Transport":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "Concrete & Batching":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "Light & Surveying":
        return "bg-teal-100 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300 border-teal-300 dark:border-teal-800";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border-gray-300 dark:border-slate-700";
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive KPI Metric Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Total Fleet Units */}
        <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Total Plant Fleet
              </p>
              <h3 className="mt-1 text-2xl font-black text-gray-900 dark:text-white">
                {stats.total}{" "}
                <span className="text-xs font-normal text-gray-500">Units</span>
              </h3>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
              <Truck className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {categories.length} Categories
            </span>
            <span>managed across company</span>
          </div>
        </div>

        {/* KPI 2: Mobilization Rate */}
        <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Site Deployment Rate
              </p>
              <h3 className="mt-1 text-2xl font-black text-gray-900 dark:text-white">
                {stats.mobilizationRate}%
              </h3>
            </div>
            <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Gauge className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {stats.deployed} Active Units
            </span>
            <span>dispatched to projects</span>
          </div>
        </div>

        {/* KPI 3: Depot Operational Reserves */}
        <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Depot Reserves
              </p>
              <h3 className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {stats.available}
              </h3>
            </div>
            <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              Ready for Mobilization
            </span>
            <span>in yard</span>
          </div>
        </div>

        {/* KPI 4: Workshop Maintenance Bays */}
        <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Maintenance & Workshop
              </p>
              <h3 className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">
                {stats.maintenance}
              </h3>
            </div>
            <div className="p-3 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-xl">
              <Wrench className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              Active Job Cards
            </span>
            <span>under service</span>
          </div>
        </div>
      </div>

      {/* Action Toolbar & Sub-Module Shortcuts */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/equipment/rentals"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Rental Agreements (ERA-01) & EPCs
            <ArrowRight className="w-3 h-3 ml-0.5" />
          </Link>
          <Link
            href="/equipment/deployment"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" />
            Dispatch & Transfer Register
            <ArrowRight className="w-3 h-3 ml-0.5" />
          </Link>
          <Link
            href="/equipment/maintenance"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
          >
            <Wrench className="w-3.5 h-3.5" />
            Workshop Job Cards
            <ArrowRight className="w-3 h-3 ml-0.5" />
          </Link>
          <Link
            href="/assets"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-slate-700 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Fixed Asset Capitalization
          </Link>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          <AddEquipmentModal />
        </div>
      </div>

      {/* Search, Status & Ownership Role Filter Tabs, Category Selector & View Toggle */}
      <div className="space-y-3">
        {/* Status and Ownership Filter Dual-Track Bar */}
        <div className="flex flex-col gap-2.5 border-b border-gray-200 dark:border-slate-800 pb-3">
          {/* Row 1: Operational Status Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mr-1">
                Fleet Status:
              </span>
              {[
                { id: "ALL", label: "All Fleet", count: stats.total },
                { id: "AVAILABLE", label: "Available in Depot", count: stats.available },
                { id: "DEPLOYED", label: "Deployed on Site", count: stats.deployed },
                { id: "MAINTENANCE", label: "In Maintenance", count: stats.maintenance },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === tab.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      statusFilter === tab.id
                        ? "bg-blue-700 text-white"
                        : "bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200 dark:border-slate-700 flex items-center">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 rounded-md text-xs transition-colors ${
                    viewMode === "grid"
                      ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                      : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                  }`}
                  title="Grid Cards View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-md text-xs transition-colors ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                      : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                  }`}
                  title="Detailed Table View"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Ownership & Agreement Role Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-gray-100 dark:border-slate-800/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mr-1">
              Agreement Role:
            </span>
            {[
              { id: "ALL", label: "All Ownership Roles", count: stats.total },
              { id: "OWNED", label: "Company Owned Assets", count: stats.ownedCount },
              { id: "HIRED_IN", label: "Hired-In Leased (Vendor)", count: stats.hiredInCount },
              { id: "HIRED_OUT", label: "Hired-Out Commercial (Client)", count: stats.hiredOutCount },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setOwnershipFilter(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  ownershipFilter === tab.id
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    ownershipFilter === tab.id
                      ? "bg-slate-700 dark:bg-slate-200 text-white dark:text-slate-900"
                      : "bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Search & Category Filter Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by code, make/model, plate, category, agreement no, lessor/partner, project, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600"
              >
                Clear
              </button>
            )}
          </div>

          <div className="sm:w-64">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main View: Grid Mode or Table Mode */}
      {filteredEquipment.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-gray-300 dark:border-slate-800">
          <Truck className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-3 text-sm font-bold text-gray-900 dark:text-white">
            No equipment assets match your search
          </h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Try adjusting your search keywords, category filter, or status criteria.
          </p>
          <div className="mt-4">
            <button
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
                setCategoryFilter("ALL");
              }}
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg text-blue-600 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : viewMode === "grid" ? (
        /* Machinery Grid Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEquipment.map((eq) => (
            <div
              key={eq.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md transition-all p-5"
            >
              <div>
                {/* Header: Code, Category, Ownership Role, Status & Action Icons */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-black font-mono text-gray-900 dark:text-white">
                        {eq.equipmentCode}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${getCategoryColor(
                          eq.category
                        )}`}
                      >
                        {eq.category}
                      </span>
                      {/* Ownership Role Badge */}
                      {eq.ownershipRole === "OWNED" ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                          <Building className="w-3 h-3 text-emerald-600" /> Owned Asset
                        </span>
                      ) : eq.ownershipRole === "HIRED_IN" ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800">
                          <Truck className="w-3 h-3 text-purple-600" /> Hired-In Lease
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                          <Layers className="w-3 h-3 text-amber-600" /> Hired-Out
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 text-xs font-bold text-gray-800 dark:text-slate-100 line-clamp-2">
                      {eq.name}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <EditEquipmentModal equipment={eq} />
                    <DeleteEquipmentButton
                      equipmentId={eq.id}
                      equipmentCode={eq.equipmentCode}
                      disabled={eq.deploymentsCount > 0 || eq.jobCardsCount > 0}
                    />
                  </div>
                </div>

                {/* Plate and Commissioning Details */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] pb-3 border-b border-gray-100 dark:border-slate-800">
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                      Plate / Serial No.
                    </span>
                    <span className="font-mono font-bold text-gray-700 dark:text-slate-200">
                      {eq.plateNumber || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                      Commissioned
                    </span>
                    <span className="text-gray-700 dark:text-slate-200">
                      {eq.purchaseDate ? eq.purchaseDate.split("T")[0] : "In Fleet"}
                    </span>
                  </div>
                </div>

                {/* Active Deployment Context / Depot Status */}
                <div className="mt-3">
                  {eq.status === "DEPLOYED" && eq.latestDeployment ? (
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-600" />
                          {eq.latestDeployment.projectName}
                        </span>
                        <span className="font-mono text-[10px] bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-100 px-1.5 py-0.5 rounded font-bold">
                          {eq.latestDeployment.projectCode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-blue-700 dark:text-blue-300">
                        <span>
                          Since: {eq.latestDeployment.deployDate.split("T")[0]}
                        </span>
                        {eq.latestDeployment.meterReading !== null && (
                          <span className="font-mono font-semibold">
                            SMU: {eq.latestDeployment.meterReading} Hrs
                          </span>
                        )}
                      </div>
                    </div>
                  ) : eq.status === "MAINTENANCE" && eq.latestJobCard ? (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-rose-900 dark:text-rose-200 flex items-center gap-1">
                          <Wrench className="w-3.5 h-3.5 text-rose-600" />
                          Job #{eq.latestJobCard.jobNumber}
                        </span>
                        <span className="text-[10px] font-bold uppercase bg-rose-200 dark:bg-rose-800 text-rose-800 dark:text-rose-100 px-1.5 py-0.5 rounded">
                          {eq.latestJobCard.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-rose-700 dark:text-rose-300 line-clamp-1 italic">
                        &ldquo;{eq.latestJobCard.complaint}&rdquo;
                      </p>
                      {eq.latestJobCard.mechanicName && (
                        <p className="text-[10px] text-rose-600 dark:text-rose-400">
                          Mechanic: <span className="font-medium">{eq.latestJobCard.mechanicName}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[11px] text-emerald-800 dark:text-emerald-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Ready in TNT Central Yard</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        Standby
                      </span>
                    </div>
                  )}
                </div>

                {/* Active Commercial Rental Agreement Dossier */}
                {eq.activeRentalAgreement && (
                  <div className="mt-3 p-3 bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-purple-600" />
                        {eq.activeRentalAgreement.agreementNo}
                      </span>
                      <span className="font-mono text-[10px] bg-purple-200 dark:bg-purple-800 text-purple-900 dark:text-purple-100 px-1.5 py-0.5 rounded font-extrabold">
                        {eq.activeRentalAgreement.agreedHourlyRate.toLocaleString()} ETB/hr (Locked)
                      </span>
                    </div>
                    <div className="text-[11px] text-purple-800 dark:text-purple-300">
                      <span className="font-semibold">
                        {eq.activeRentalAgreement.agreementType === "HIRED_IN" ? "Lessor:" : "Client:"}
                      </span>{" "}
                      <span className="font-medium">{eq.activeRentalAgreement.vendorOrCustomerName}</span>
                      {eq.activeRentalAgreement.vendorOrCustomerTin && (
                        <span className="text-[10px] text-purple-600 dark:text-purple-400 font-mono ml-1">
                          (TIN: {eq.activeRentalAgreement.vendorOrCustomerTin})
                        </span>
                      )}
                    </div>
                    {eq.activeRentalAgreement.advancePaymentAmount > 0 && (
                      <div className="pt-1.5 border-t border-purple-200/60 dark:border-purple-900/60 space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-purple-700 dark:text-purple-300">
                          <span>Advance Amortization ({eq.activeRentalAgreement.advanceRecoveryRatePercent}%)</span>
                          <span className="font-mono font-bold">
                            {(
                              eq.activeRentalAgreement.advancePaymentAmount -
                              eq.activeRentalAgreement.advanceRecoveredAmount
                            ).toLocaleString()}{" "}
                            ETB Rem.
                          </span>
                        </div>
                        <div className="w-full bg-purple-200 dark:bg-purple-900/80 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-purple-600 h-1.5 rounded-full transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (eq.activeRentalAgreement.advanceRecoveredAmount /
                                    eq.activeRentalAgreement.advancePaymentAmount) *
                                    100
                                )
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-purple-200/60 dark:border-purple-900/60">
                      <Link
                        href={`/equipment/rentals?q=${encodeURIComponent(eq.activeRentalAgreement.agreementNo)}`}
                        className="text-[10px] font-bold text-purple-700 hover:text-purple-900 dark:text-purple-300 inline-flex items-center gap-1"
                      >
                        View Agreement (ERA-01)
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <Link
                        href={`/equipment/rentals?action=new-cert&agreementId=${eq.activeRentalAgreement.id}`}
                        className="px-2 py-0.5 text-[10px] font-bold bg-purple-600 hover:bg-purple-700 text-white rounded shadow-2xs inline-flex items-center gap-1"
                      >
                        Issue EPC
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Card Footer: Interactive Status Toggle & Quick Dispatch Links */}
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <EquipmentStatusButton
                  equipmentId={eq.id}
                  currentStatus={eq.status}
                />

                <div className="flex items-center gap-2">
                  {eq.status === "AVAILABLE" && (
                    <Link
                      href={`/equipment/deployment?equipmentId=${eq.id}`}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 inline-flex items-center gap-0.5"
                    >
                      Dispatch
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  )}
                  {eq.status !== "MAINTENANCE" && (
                    <Link
                      href={`/equipment/maintenance?equipmentId=${eq.id}`}
                      className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 inline-flex items-center gap-0.5"
                    >
                      Service
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Detailed Fleet Table View */
        <div className="overflow-hidden shadow-xs ring-1 ring-black/5 dark:ring-white/10 rounded-xl bg-white dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
              <thead className="bg-gray-50 dark:bg-slate-950 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3.5 pl-4 pr-3 text-left sm:pl-6">
                    Asset Code & Name
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Category
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Plate / Serial
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Agreement Role & Rate
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Active Deployment / Location
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Latest Service
                  </th>
                  <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {filteredEquipment.map((eq) => (
                  <tr
                    key={eq.id}
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="whitespace-nowrap py-3 pl-4 pr-3 sm:pl-6">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400">
                          <Truck className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-mono font-bold text-gray-900 dark:text-white">
                            {eq.equipmentCode}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 max-w-xs truncate">
                            {eq.name}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${getCategoryColor(
                          eq.category
                        )}`}
                      >
                        {eq.category}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 font-mono font-medium text-gray-700 dark:text-slate-300">
                      {eq.plateNumber || "-"}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      {eq.ownershipRole === "OWNED" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                          <Building className="w-3 h-3 text-emerald-600" /> Owned Asset
                        </span>
                      ) : eq.activeRentalAgreement ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                eq.ownershipRole === "HIRED_IN"
                                  ? "bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
                              }`}
                            >
                              {eq.ownershipRole === "HIRED_IN" ? "Hired-In" : "Hired-Out"}
                            </span>
                            <Link
                              href={`/equipment/rentals?q=${encodeURIComponent(eq.activeRentalAgreement.agreementNo)}`}
                              className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline text-[11px]"
                            >
                              {eq.activeRentalAgreement.agreementNo}
                            </Link>
                          </div>
                          <div className="text-[10px] text-gray-600 dark:text-gray-300 font-medium max-w-[180px] truncate">
                            {eq.activeRentalAgreement.vendorOrCustomerName}
                          </div>
                          <div className="text-[10px] font-mono font-bold text-purple-700 dark:text-purple-300">
                            {eq.activeRentalAgreement.agreedHourlyRate.toLocaleString()} ETB/hr (Locked)
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-[10px]">-</span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      <EquipmentStatusButton
                        equipmentId={eq.id}
                        currentStatus={eq.status}
                      />
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      {eq.status === "DEPLOYED" && eq.latestDeployment ? (
                        <div>
                          <div className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {eq.latestDeployment.projectName}
                          </div>
                          <div className="text-[10px] text-gray-400 font-mono">
                            {eq.latestDeployment.projectCode} • SMU:{" "}
                            {eq.latestDeployment.meterReading ?? "N/A"} Hrs
                          </div>
                        </div>
                      ) : eq.status === "MAINTENANCE" ? (
                        <div className="text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                          <Wrench className="w-3 h-3" />
                          Central Workshop Bay
                        </div>
                      ) : (
                        <div className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Central Storage Yard
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      {eq.latestJobCard ? (
                        <div>
                          <div className="font-mono font-medium text-gray-800 dark:text-slate-200">
                            #{eq.latestJobCard.jobNumber}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            {eq.latestJobCard.status} •{" "}
                            {eq.latestJobCard.issueDate.split("T")[0]}
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-[11px]">No repairs</span>
                      )}
                    </td>

                    <td className="whitespace-nowrap py-3 pl-3 pr-4 sm:pr-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {eq.activeRentalAgreement && (
                          <Link
                            href={`/equipment/rentals?action=new-cert&agreementId=${eq.activeRentalAgreement.id}`}
                            className="p-1.5 rounded-lg text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
                            title="Issue Equipment Payment Certificate (EPC-01)"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </Link>
                        )}
                        <EditEquipmentModal equipment={eq} />
                        <DeleteEquipmentButton
                          equipmentId={eq.id}
                          equipmentCode={eq.equipmentCode}
                          disabled={eq.deploymentsCount > 0 || eq.jobCardsCount > 0}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Statutory & Technical Compliance Reference */}
      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">
            Heavy Plant Operational Standards & Compliance Matrix
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              ERA Standard Equipment Specifications
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Machinery mobilization conforms to Ethiopian Roads Administration (ERA) Standard Technical Specifications for Road & Bridge Works, with rigorous Service Meter Unit (SMU) tracking.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              MoUI Machinery Inspection Code
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Ministry of Urban Development & Infrastructure (MoUI) Grade 1 Contractor fleet maintenance regulations require preventive servicing every 250 SMU operating hours.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              AABE / IAS 16 Plant Capitalization
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Heavy plant assets are depreciated under IAS 16 Property, Plant and Equipment straight-line method with salvage value tracking and integration to General Ledger Fixed Assets.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
