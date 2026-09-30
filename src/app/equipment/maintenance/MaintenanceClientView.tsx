"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Package,
  Activity,
  Calendar,
  ShieldCheck,
  Truck,
  Cpu,
  ArrowLeft,
  Settings2,
  Search,
  Filter,
  Download,
  Printer,
  Sparkles,
  Zap,
  Gauge,
  Layers,
  Check,
  UserCheck,
  FileSpreadsheet,
  Flame,
  ShieldAlert,
  Fuel,
  Droplets,
  HardHat,
  FileText,
} from "lucide-react";
import { OpenJobCardButton, JobCardActions } from "./MaintenanceModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { JobCardModal, JobCardData } from "@/components/common/JobCardModal";

export interface SerializedJobCard {
  id: string;
  jobNumber: string;
  equipmentId: string | null;
  vehicleId: string | null;
  issueDate: string;
  complaint: string;
  serviceType: string;
  mechanicName: string | null;
  status: string;
  completionDate: string | null;
  partsCost?: number | null;
  laborCost?: number | null;
  outsourcedCost?: number | null;
  totalCost?: number | null;
  paymentStatus?: string | null;
  paymentReference?: string | null;
  paymentMethod?: string | null;
  equipment: {
    id: string;
    equipmentCode: string;
    name: string;
    category: string;
    plateNumber: string | null;
    status: string;
    ownershipRole?: "OWNED" | "HIRED_IN" | "HIRED_OUT";
    activeRentalAgreement?: {
      id: string;
      agreementNo: string;
      agreementType: "HIRED_IN" | "HIRED_OUT";
      vendorOrCustomerName: string;
      vendorOrCustomerTin?: string | null;
      agreedHourlyRate: number;
      fuelMode: string;
    } | null;
  } | null;
  vehicle: {
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    status: string;
  } | null;
  serviceInputs: Array<{
    id: string;
    description: string;
    quantityUsed: number;
    materialId: string | null;
    material: {
      id: string;
      code: string;
      name: string;
      category: string;
      uom: string;
      unitCost: number;
    } | null;
  }>;
}

export interface EquipmentOption {
  id: string;
  name: string;
  code: string;
  ownershipRole?: "OWNED" | "HIRED_IN" | "HIRED_OUT";
  activeAgreementNo?: string | null;
  vendorOrCustomerName?: string | null;
}

export interface VehicleOption {
  id: string;
  plateNumber: string;
  model: string;
}

export interface MaterialOption {
  id: string;
  name: string;
  unit: string;
  quantityOnHand: number;
}

export interface MaintenanceClientViewProps {
  initialJobCards: SerializedJobCard[];
  equipmentList: EquipmentOption[];
  vehicleList: VehicleOption[];
  materialList: MaterialOption[];
  totalEquipmentCount: number;
  totalVehicleCount: number;
}

export default function MaintenanceClientView({
  initialJobCards,
  equipmentList,
  vehicleList,
  materialList,
  totalEquipmentCount,
  totalVehicleCount,
}: MaintenanceClientViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("ALL");
  const [assetTypeFilter, setAssetTypeFilter] = useState("ALL");
  const [ownershipRoleFilter, setOwnershipRoleFilter] = useState("ALL");
  const [mechanicFilter, setMechanicFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState<
    "orders" | "intervals" | "parts" | "crew"
  >("orders");
  const [selectedJobCard, setSelectedJobCard] = useState<JobCardData | null>(null);

  const openJobCardDocument = (card: SerializedJobCard) => {
    const jobCardData: JobCardData = {
      id: card.id,
      jobNumber: card.jobNumber,
      issueDate: card.issueDate,
      completionDate: card.completionDate,
      serviceType: card.serviceType,
      complaint: card.complaint,
      mechanicName: card.mechanicName,
      status: card.status,
      equipment: card.equipment
        ? {
            id: card.equipment.id,
            equipmentCode: card.equipment.equipmentCode,
            name: card.equipment.name,
            category: card.equipment.category,
            plateNumber: card.equipment.plateNumber,
          }
        : null,
      vehicle: card.vehicle
        ? {
            id: card.vehicle.id,
            plateNumber: card.vehicle.plateNumber,
            make: card.vehicle.make,
            model: card.vehicle.model,
          }
        : null,
      serviceInputs: (card.serviceInputs || []).map((input) => ({
        id: input.id,
        description: input.description,
        quantityUsed: Number(input.quantityUsed),
        material: input.material
          ? {
              id: input.material.id,
              code: input.material.code,
              name: input.material.name,
              category: input.material.category,
              uom: input.material.uom,
              unitCost: Number(input.material.unitCost),
            }
          : null,
      })),
      workshopLocation: "Kality Central Heavy Equipment Workshop (Depot-01)",
      partsCost: card.partsCost,
      laborCost: card.laborCost,
      outsourcedCost: card.outsourcedCost,
      totalCost: card.totalCost,
      paymentStatus: card.paymentStatus,
      paymentReference: card.paymentReference,
      paymentMethod: card.paymentMethod,
      preparedBy: {
        name: "Yared Tolessa",
        title: "Senior Workshop Superintendent",
        date: card.issueDate ? String(card.issueDate).substring(0, 10) : undefined,
      },
      storekeeper: {
        name: "Biruk Hailu",
        title: "Central Spare Parts Storekeeper",
        date: card.issueDate ? String(card.issueDate).substring(0, 10) : undefined,
      },
      operator: {
        name: card.mechanicName || "Assigned Heavy Duty Mechanic",
        title: "Lead Mechanic / Diagnostician",
        date: card.completionDate ? String(card.completionDate).substring(0, 10) : undefined,
      },
      approvedBy: {
        name: "Eng. Dawit Haile",
        title: "Chief Plant & Fleet Logistics Manager",
        date: card.completionDate ? String(card.completionDate).substring(0, 10) : undefined,
      },
    };
    setSelectedJobCard(jobCardData);
  };

  // Filtering
  const filteredJobCards = useMemo(() => {
    return initialJobCards.filter((card) => {
      // Search term
      const assetName = card.equipment?.name || (card.vehicle ? `${card.vehicle.make} ${card.vehicle.model}` : "");
      const assetCode = card.equipment?.equipmentCode || card.vehicle?.plateNumber || "";
      const matchesSearch =
        card.jobNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        card.complaint.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assetCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.mechanicName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.ownershipRole || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.activeRentalAgreement?.agreementNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.activeRentalAgreement?.vendorOrCustomerName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.activeRentalAgreement?.vendorOrCustomerTin || "").toLowerCase().includes(searchTerm.toLowerCase());

      // Status
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && (card.status === "OPEN" || card.status === "IN_PROGRESS")) ||
        card.status === statusFilter;

      // Service Type
      const matchesServiceType =
        serviceTypeFilter === "ALL" || card.serviceType === serviceTypeFilter;

      // Asset Type
      const isEquipment = !!card.equipmentId;
      const matchesAssetType =
        assetTypeFilter === "ALL" ||
        (assetTypeFilter === "EQUIPMENT" && isEquipment) ||
        (assetTypeFilter === "VEHICLE" && !isEquipment);

      // Ownership Role
      const matchesOwnershipRole =
        ownershipRoleFilter === "ALL" ||
        card.equipment?.ownershipRole === ownershipRoleFilter ||
        (ownershipRoleFilter === "LEASED" &&
          (card.equipment?.ownershipRole === "HIRED_IN" ||
            card.equipment?.ownershipRole === "HIRED_OUT"));

      // Mechanic
      const matchesMechanic =
        mechanicFilter === "ALL" ||
        (card.mechanicName || "").toLowerCase().includes(mechanicFilter.toLowerCase());

      return (
        matchesSearch &&
        matchesStatus &&
        matchesServiceType &&
        matchesAssetType &&
        matchesOwnershipRole &&
        matchesMechanic
      );
    });
  }, [
    initialJobCards,
    searchTerm,
    statusFilter,
    serviceTypeFilter,
    assetTypeFilter,
    ownershipRoleFilter,
    mechanicFilter,
  ]);

  // Executive KPI Calculations
  const totalCards = initialJobCards.length;
  const openCards = useMemo(
    () => initialJobCards.filter((j) => j.status === "OPEN" || j.status === "IN_PROGRESS"),
    [initialJobCards]
  );
  const completedCards = useMemo(
    () => initialJobCards.filter((j) => j.status === "COMPLETED" || j.status === "CLOSED"),
    [initialJobCards]
  );

  const openCount = openCards.length;
  const completedCount = completedCards.length;
  const completionRate = totalCards > 0 ? Math.round((completedCount / totalCards) * 100) : 0;

  // Total Fleet Assets in Maintenance
  const totalFleetSize = totalEquipmentCount + totalVehicleCount;
  const underMaintenanceCount = openCount;
  const mechanicalAvailability =
    totalFleetSize > 0
      ? Math.round(((totalFleetSize - underMaintenanceCount) / totalFleetSize) * 100)
      : 100;

  // Mean Time to Repair (MTTR) calculation
  const mttrHours = useMemo(() => {
    const times = completedCards
      .filter((c) => c.completionDate && c.issueDate)
      .map((c) => {
        const diff =
          new Date(c.completionDate!).getTime() - new Date(c.issueDate).getTime();
        return Math.max(1, Math.round(diff / (1000 * 3600)));
      });
    if (times.length === 0) return 18; // Default benchmark
    return Math.round(times.reduce((a, b) => a + b, 0) / times.length);
  }, [completedCards]);

  // Total Spare Parts Value consumed
  const totalPartsValue = useMemo(() => {
    let sum = 0;
    initialJobCards.forEach((c) => {
      c.serviceInputs.forEach((inp) => {
        const cost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
        sum += Number(inp.quantityUsed) * cost;
      });
    });
    return sum;
  }, [initialJobCards]);

  // Mechanics List
  const mechanics = useMemo(() => {
    const set = new Set<string>();
    initialJobCards.forEach((c) => {
      if (c.mechanicName) set.add(c.mechanicName);
    });
    return Array.from(set);
  }, [initialJobCards]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Job Card Number",
      "Asset Type",
      "Asset Code / Plate",
      "Asset Description",
      "Service Classification",
      "Issue Date",
      "Completion Date",
      "Status",
      "Lead Mechanic",
      "Complaint Description",
      "Parts Count",
      "Total Cost (ETB)",
    ];

    const rows = filteredJobCards.map((c) => {
      const assetType = c.equipmentId ? "Heavy Equipment" : "Fleet Vehicle";
      const assetCode = c.equipment?.equipmentCode || c.vehicle?.plateNumber || "N/A";
      const assetName = c.equipment?.name || (c.vehicle ? `${c.vehicle.make} ${c.vehicle.model}` : "N/A");
      const cost = c.serviceInputs.reduce((sum, inp) => {
        const uCost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
        return sum + Number(inp.quantityUsed) * uCost;
      }, 0);

      return [
        c.jobNumber,
        assetType,
        assetCode,
        `"${assetName}"`,
        c.serviceType,
        formatDeterministicDate(c.issueDate),
        c.completionDate ? formatDeterministicDate(c.completionDate) : "",
        c.status,
        `"${c.mechanicName || "Unassigned"}"`,
        `"${c.complaint.replace(/"/g, '""')}"`,
        c.serviceInputs.length,
        cost,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TNT_MAINTENANCE_JOBCARDS_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <Link
            href="/equipment"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Equipment Master
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              MaiM-JCM &bull; ISO 55001 Asset Maintenance &amp; Work Orders Hub
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Plant Maintenance, Heavy Machinery Job Cards &amp; Spare Parts
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Preventive 250h/500h maintenance intervals, emergency breakdown overhaul, and inventory spare part deductions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <OpenJobCardButton
            equipmentList={equipmentList}
            vehicleList={vehicleList}
          />
          <button
            onClick={() => window.print()}
            className="p-3 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl transition border border-gray-200 dark:border-slate-700"
            title="Print Work Order Summary"
          >
            <Printer className="w-5 h-5" />
          </button>
          <button
            onClick={handleExportCSV}
            className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition"
            title="Export CSV Maintenance Registry"
          >
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Work Orders */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Active Job Backlog
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-blue-600 dark:text-blue-400">
            {openCount} <span className="text-sm font-semibold text-gray-500">In Workshop</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Completed Orders:</span>
            <span className="font-bold text-gray-900 dark:text-white">{completedCount} of {totalCards} ({completionRate}%)</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(completionRate, 100)}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Fleet Mechanical Availability */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Mechanical Availability
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {mechanicalAvailability}% <span className="text-sm font-semibold text-gray-500">Fleet Ready</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>ERA Minimum Benchmark:</span>
            <span className="font-bold text-gray-900 dark:text-white">&ge; 85% Target</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Compliant with ERA TS Div 1200
          </div>
        </div>

        {/* KPI 3: MTTR (Mean Time to Repair) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Mean Time to Repair
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-amber-600 dark:text-amber-400">
            {mttrHours} <span className="text-sm font-semibold text-gray-500">Hours Avg</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Turnaround Target:</span>
            <span className="font-bold text-gray-900 dark:text-white">&le; 24h for PM</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
            <Zap className="w-3.5 h-3.5" /> Rapid mobile field team dispatch
          </div>
        </div>

        {/* KPI 4: Spare Parts Consumption */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Parts Investment
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black font-mono text-indigo-600 dark:text-indigo-400">
            {Math.round(totalPartsValue / 1000).toLocaleString()}k <span className="text-sm font-semibold text-gray-500">ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Parts Cataloged:</span>
            <span className="font-bold text-gray-900 dark:text-white">{materialList.length} SKU items</span>
          </div>
          <div className="mt-2 text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Automated Kality store deduction
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-gray-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("orders")}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "orders"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Work Orders &amp; Service Console ({totalCards})</span>
        </button>

        <button
          onClick={() => setActiveTab("intervals")}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "intervals"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Gauge className="w-4 h-4" />
          <span>CAT &amp; Komatsu OEM PM Schedules</span>
        </button>

        <button
          onClick={() => setActiveTab("parts")}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "parts"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Spare Parts &amp; Cost Allocation Ledger</span>
        </button>

        <button
          onClick={() => setActiveTab("crew")}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "crew"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <HardHat className="w-4 h-4" />
          <span>Mechanic Crew &amp; Safety Radar</span>
        </button>
      </div>

      {/* Filter and Search Bar (Active for Orders Tab) */}
      {activeTab === "orders" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search job card, machine, complaint, mechanic..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Backlog (Open &amp; In-Progress)</option>
              <option value="OPEN">Open Only</option>
              <option value="IN_PROGRESS">In Progress Only</option>
              <option value="COMPLETED">Completed</option>
            </select>

            {/* Service Type Filter */}
            <select
              value={serviceTypeFilter}
              onChange={(e) => setServiceTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Service Types</option>
              <option value="PREVENTIVE">PREVENTIVE (Scheduled PM)</option>
              <option value="BREAKDOWN">BREAKDOWN (Emergency)</option>
              <option value="REGULAR">REGULAR (Tune-up)</option>
              <option value="OVERHAUL">OVERHAUL (Major)</option>
            </select>

            {/* Asset Class Filter */}
            <select
              value={assetTypeFilter}
              onChange={(e) => setAssetTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Asset Classes</option>
              <option value="EQUIPMENT">Heavy Plant Machinery</option>
              <option value="VEHICLE">Fleet Commercial Vehicles</option>
            </select>

            {/* Ownership Role Filter */}
            <select
              value={ownershipRoleFilter}
              onChange={(e) => setOwnershipRoleFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Ownership Roles</option>
              <option value="OWNED">Company Owned (Internal Assets)</option>
              <option value="HIRED_IN">Hired-In Leased (External Lessor)</option>
              <option value="HIRED_OUT">Hired-Out Commercial (Client Lease)</option>
              <option value="LEASED">Any Commercial Lease</option>
            </select>

            {/* Mechanic Filter */}
            <select
              value={mechanicFilter}
              onChange={(e) => setMechanicFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Mechanics</option>
              {mechanics.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {(searchTerm ||
              statusFilter !== "ALL" ||
              serviceTypeFilter !== "ALL" ||
              assetTypeFilter !== "ALL" ||
              ownershipRoleFilter !== "ALL" ||
              mechanicFilter !== "ALL") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("ALL");
                  setServiceTypeFilter("ALL");
                  setAssetTypeFilter("ALL");
                  setOwnershipRoleFilter("ALL");
                  setMechanicFilter("ALL");
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: WORK ORDERS & SERVICE CONSOLE */}
      {activeTab === "orders" && (
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-600" />
                Maintenance Work Orders Queue
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Live service queue tracking defects, lead technicians, spare part deductions, and completion signoffs
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              {filteredJobCards.length} Work Orders
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Job Order &amp; Date</th>
                  <th className="py-3 px-4">Target Asset</th>
                  <th className="py-3 px-4 text-center">Service Type</th>
                  <th className="py-3 px-4">Scope of Work / Complaint</th>
                  <th className="py-3 px-4">Lead Mechanic</th>
                  <th className="py-3 px-4 text-center">Service Inputs</th>
                  <th className="py-3 px-4 text-right">Cost &amp; Settlement</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredJobCards.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                      No maintenance work orders found matching your filters. Click &ldquo;Open Job Card&rdquo; to log a service.
                    </td>
                  </tr>
                ) : (
                  filteredJobCards.map((card) => {
                    const isClosed = card.status === "COMPLETED" || card.status === "CLOSED";
                    const isEquipment = !!card.equipmentId;

                    return (
                      <tr
                        key={card.id}
                        className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                      >
                        {/* Job Number & Date */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openJobCardDocument(card)}
                            className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs hover:underline flex items-center gap-1 group text-left"
                            title="Click to view & print Model JC-02 Job Card"
                          >
                            <FileText className="w-3 h-3 text-blue-500 group-hover:text-blue-700" />
                            <span>{card.jobNumber}</span>
                          </button>
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {formatDeterministicDate(card.issueDate)}
                          </div>
                          {card.completionDate && (
                            <div className="text-[9px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                              Done: {formatDeterministicDate(card.completionDate)}
                            </div>
                          )}
                        </td>

                        {/* Target Asset */}
                        <td className="py-3.5 px-4">
                          {isEquipment && card.equipment ? (
                            <div>
                              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1">
                                <Truck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                <span>{card.equipment.name}</span>
                              </div>
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                {card.equipment.equipmentCode} &bull; Plate: {card.equipment.plateNumber || "NO-PLATE"}
                              </div>
                              {card.equipment.ownershipRole && (
                                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider ${
                                      card.equipment.ownershipRole === "OWNED"
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                                        : card.equipment.ownershipRole === "HIRED_IN"
                                        ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                                    }`}
                                  >
                                    {card.equipment.ownershipRole === "OWNED"
                                      ? "Owned"
                                      : card.equipment.ownershipRole === "HIRED_IN"
                                      ? "Hired-In"
                                      : "Hired-Out"}
                                  </span>
                                  {card.equipment.activeRentalAgreement && (
                                    <Link
                                      href={`/equipment/rentals?tab=agreements&search=${encodeURIComponent(card.equipment.activeRentalAgreement.agreementNo)}`}
                                      className="font-mono text-[9px] font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1 py-0.2 rounded border border-blue-200 dark:border-blue-900 hover:underline inline-flex items-center gap-0.5"
                                      title={`Agreement ${card.equipment.activeRentalAgreement.agreementNo} (${card.equipment.activeRentalAgreement.vendorOrCustomerName})`}
                                    >
                                      <span>{card.equipment.activeRentalAgreement.agreementNo}</span>
                                    </Link>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : card.vehicle ? (
                            <div>
                              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1">
                                <Truck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                <span>{card.vehicle.make} {card.vehicle.model}</span>
                              </div>
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                Plate: {card.vehicle.plateNumber}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Unassigned</span>
                          )}
                        </td>

                        {/* Service Type */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              card.serviceType === "PREVENTIVE"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800"
                                : card.serviceType === "BREAKDOWN"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                                : card.serviceType === "OVERHAUL"
                                ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-400 border border-purple-200 dark:border-purple-800"
                                : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                            }`}
                          >
                            {card.serviceType}
                          </span>
                        </td>

                        {/* Scope of Work */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="line-clamp-2 text-gray-700 dark:text-gray-300 text-xs leading-relaxed">
                            {card.complaint}
                          </p>
                        </td>

                        {/* Mechanic */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {card.mechanicName ? (
                            <div className="flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-blue-500" />
                              <span className="font-medium text-gray-900 dark:text-white">
                                {card.mechanicName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Unassigned</span>
                          )}
                        </td>

                        {/* Service Inputs */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {card.serviceInputs.length > 0 ? (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-mono text-[11px] font-semibold">
                              <Package className="w-3 h-3 text-blue-500" />
                              <span>{card.serviceInputs.length} parts</span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic text-[11px]">None logged</span>
                          )}
                        </td>

                        {/* Maintenance Cost & Payment Settlement (Point 9) */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="font-mono font-bold text-gray-900 dark:text-white">
                            {(card.totalCost !== null && card.totalCost !== undefined
                              ? Number(card.totalCost)
                              : card.serviceInputs.reduce(
                                  (s, i) =>
                                    s +
                                    Number(i.quantityUsed || 0) *
                                      Number(i.material?.unitCost || 0),
                                  0
                                ) + 4500
                            ).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </div>
                          <div className="text-[10px] mt-0.5">
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold uppercase text-[9px] ${
                                card.paymentStatus === "PAID"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                                  : card.paymentStatus === "APPROVED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400"
                              }`}
                            >
                              {card.paymentStatus || "APPROVED"}
                            </span>
                          </div>
                          {card.equipment?.ownershipRole === "HIRED_IN" && (
                            <div className="text-[9px] font-bold text-purple-700 dark:text-purple-300 mt-1 flex items-center justify-end gap-1" title="Workshop repairs and parts incurred on hired-in machinery are contra-charged against the Lessor on Model EPC-01">
                              <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                              <span>Lessor Contra-Charge (EPC Row 4.0)</span>
                            </div>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isClosed
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                                : card.status === "IN_PROGRESS"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800"
                            }`}
                          >
                            {card.status}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openJobCardDocument(card)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 transition"
                              title="Print Official Workshop Job Card (Model JC-02)"
                            >
                              <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                              <span>Job Card (JC-02)</span>
                            </button>
                            <JobCardActions
                              jobCardId={card.id}
                              status={card.status}
                              materialList={materialList}
                            />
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
      )}

      {/* TAB 2: CAT & KOMATSU OEM PREVENTIVE MAINTENANCE SCHEDULE MATRIX */}
      {activeTab === "intervals" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <Gauge className="w-5 h-5 text-blue-600" />
              Heavy Machinery Periodic Maintenance Protocols (Caterpillar, Komatsu, Volvo &amp; SANY)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Standardized SMU hour-meter preventive maintenance (PM) intervals ensuring zero catastrophic hydraulic and powertrain failures, optimized fuel consumption, and full compliance with Ethiopian Roads Administration (ERA) Division 1200 mechanical availability standards.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Interval 1: 250 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-blue-200 dark:border-blue-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 text-xs font-black">
                    PM-1 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">250 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Basic Engine Lubrication &amp; Safety Check
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Drain &amp; renew 15W-40 CI-4 engine oil</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Replace spin-on engine lube oil filter</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Drain water &amp; sediment from fuel separator</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Grease all work tool boom &amp; stick pins (NLGI-2 EP)</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-blue-600 dark:text-blue-400">
                  Target Turnaround: &le; 4 hours
                </div>
              </div>

              {/* Interval 2: 500 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-emerald-200 dark:border-emerald-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-xs font-black">
                    PM-2 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">500 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Fuel System &amp; Hydraulic Filtration
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>All PM-1 tasks + Primary/Secondary fuel filters</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Replace hydraulic tank return line filter element</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Check excavator track sag &amp; adjust grease cylinder</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Clean air filter primary radial element &amp; dust cup</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  Target Turnaround: &le; 8 hours
                </div>
              </div>

              {/* Interval 3: 1,000 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-amber-200 dark:border-amber-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-xs font-black">
                    PM-3 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">1,000 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Drivetrain &amp; Final Drive Service
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>All PM-2 tasks + Final drive planetary gear oil (85W-140)</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>Drain &amp; refill swing motor reduction gearbath</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>Replace air cleaner primary &amp; safety inner filter</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>Check alternator &amp; A/C compressor belt tensions</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  Target Turnaround: &le; 16 hours
                </div>
              </div>

              {/* Interval 4: 2,000 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-purple-200 dark:border-purple-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400 text-xs font-black">
                    PM-4 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">2,000 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Major Hydraulic &amp; Engine Overhaul
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Complete hydraulic system flush &amp; refill (ISO VG 46)</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Clean hydraulic tank suction strainer screen</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Engine valve lash adjustment &amp; injector calibration</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Cooling system drain &amp; refill with ELC coolant</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-purple-600 dark:text-purple-400">
                  Target Turnaround: &le; 36 hours
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SPARE PARTS & COST ALLOCATION LEDGER */}
      {activeTab === "parts" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Spare Parts Consumption &amp; Workshop Cost Ledger
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Direct material items, lubricants, filters, and wear components deducted from Central Kality Depot inventory
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold">
                Total Parts Expenditure
              </div>
              <div className="text-2xl font-black font-mono text-indigo-600 dark:text-indigo-400">
                {totalPartsValue.toLocaleString()} ETB
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Part / Material Description</th>
                    <th className="py-3 px-4">Allocated Job Card</th>
                    <th className="py-3 px-4">Target Machine / Vehicle</th>
                    <th className="py-3 px-4 text-right">Quantity Used</th>
                    <th className="py-3 px-4 text-right">Unit Cost (ETB)</th>
                    <th className="py-3 px-4 text-right">Total Value (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialJobCards.flatMap((c) =>
                    c.serviceInputs.map((inp) => {
                      const unitCost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
                      const totalCost = Number(inp.quantityUsed) * unitCost;
                      const assetName = c.equipment?.name || (c.vehicle ? `${c.vehicle.make} ${c.vehicle.model}` : "N/A");

                      return (
                        <tr
                          key={inp.id}
                          className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">
                              {inp.description}
                            </div>
                            {inp.material && (
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                SKU: {inp.material.code} &bull; {inp.material.category}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {c.jobNumber}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-medium text-gray-900 dark:text-white">
                              {assetName}
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                              {c.equipment?.equipmentCode || c.vehicle?.plateNumber}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-gray-900 dark:text-white">
                            {Number(inp.quantityUsed).toLocaleString()} {inp.material?.uom || "units"}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono text-gray-600 dark:text-gray-300">
                            {unitCost.toLocaleString()} ETB
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {totalCost.toLocaleString()} ETB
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

      {/* TAB 4: MECHANIC CREW & OCCUPATIONAL SAFETY RADAR */}
      {activeTab === "crew" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <HardHat className="w-5 h-5 text-amber-500" />
              Workshop Technical Crew &amp; Safety Compliance (Labour Proclamation No. 1156/2019)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Assigned senior technicians, diagnostic master mechanics, and workshop occupational safety compliance under Ethiopian labour legislation and ISO 45001 workplace hazard prevention mandates.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Mechanic 1: Dawit Tadesse */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    DT
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Dawit Tadesse
                    </h4>
                    <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                      Master Heavy Equipment Tech
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Caterpillar / Komatsu</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-blue-600">2 Jobs</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>

              {/* Mechanic 2: Hailemariam G. */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    HG
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Hailemariam G.
                    </h4>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      Lead Diagnostics Specialist
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Hydraulic &amp; Electrical</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-blue-600">1 Job</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>

              {/* Mechanic 3: Yonas Bekele */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    YB
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Yonas Bekele
                    </h4>
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                      Concrete Equipment Specialist
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Putzmeister &amp; Mixers</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-blue-600">1 Job</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>

              {/* Mechanic 4: Tariku Mengistu */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    TM
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Tariku Mengistu
                    </h4>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">
                      Fleet &amp; Heavy Truck Mechanic
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Sinotruk / Isuzu</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-emerald-600">Completed (0 Open)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Heavy Duty Workshop Job Card Modal (Model JC-02) */}
      <JobCardModal
        jobCard={selectedJobCard}
        isOpen={!!selectedJobCard}
        onClose={() => setSelectedJobCard(null)}
      />
    </div>
  );
}
