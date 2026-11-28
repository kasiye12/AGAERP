"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
  MapPin,
  Calendar,
  Fuel,
  Gauge,
  UserCheck,
  ArrowLeft,
  Activity,
  CheckCircle2,
  Clock,
  Car,
  AlertTriangle,
  Flame,
  ShieldCheck,
  Search,
  Filter,
  Download,
  Printer,
  ChevronRight,
  BarChart3,
  TrendingUp,
  FileText,
  AlertCircle,
  LayoutGrid,
  List,
  SlidersHorizontal,
  Info,
  ShieldAlert,
  Compass,
  Navigation,
  Check,
  Building2,
  Radio,
  FileSpreadsheet,
  CreditCard,
} from "lucide-react";
import {
  NewDispatchButton,
  CompleteTripButton,
  AddVehicleModal,
  AddDriverModal,
  ViewDispatchTripModal,
  EditDispatchTripModal,
  DeleteDispatchTripButton,
} from "./DispatchModals";
import { formatDeterministicDate, formatDeterministicDateTime, formatDeterministicTime } from "@/lib/dateUtils";
import {
  FleetWaybillModal,
  FleetWaybillData,
} from "@/components/common/FleetWaybillModal";

export interface SerializedTrip {
  id: string;
  departureTime: string;
  arrivalTime: string | null;
  destination: string;
  purpose: string;
  fuelConsumed: number | null;
  mileage: number | null;
  vehicleId: string;
  vehicle: {
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    status: string;
  };
  driverId: string;
  driver: {
    id: string;
    licenseNumber: string;
    firstName: string;
    lastName: string;
    status: string;
  };
  projectId: string | null;
  project: {
    id: string;
    name: string;
    code: string;
    location?: string | null;
  } | null;
}

export interface SerializedVehicle {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
  year: number;
  status: string;
}

export interface SerializedDriver {
  id: string;
  licenseNumber: string;
  firstName: string;
  lastName: string;
  status: string;
}

export interface SerializedProject {
  id: string;
  name: string;
  code: string;
}

interface Props {
  trips: SerializedTrip[];
  vehicles: SerializedVehicle[];
  drivers: SerializedDriver[];
  projects: SerializedProject[];
}

export default function FleetDispatchClientView({
  trips,
  vehicles,
  drivers,
  projects,
}: Props) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"active" | "history" | "benchmarks" | "compliance">("active");

  // Search and filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ON_TRIP" | "COMPLETED">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [driverFilter, setDriverFilter] = useState<string>("ALL");
  const [projectFilter, setProjectFilter] = useState<string>("ALL");
  const [efficiencyFilter, setEfficiencyFilter] = useState<"ALL" | "FLAGGED" | "OPTIMAL">("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Derived KPI Calculations
  const totalTrips = trips.length;
  const activeTrips = trips.filter((t) => !t.arrivalTime);
  const completedTrips = trips.filter((t) => !!t.arrivalTime);
  const totalMileage = completedTrips.reduce((acc, t) => acc + (t.mileage || 0), 0);
  const totalFuel = completedTrips.reduce((acc, t) => acc + (t.fuelConsumed || 0), 0);
  const fleetAvgKmL = totalFuel > 0 && totalMileage > 0 ? (totalMileage / totalFuel).toFixed(1) : "N/A";
  const fleetAvgL100Km = totalFuel > 0 && totalMileage > 0 ? ((totalFuel / totalMileage) * 100).toFixed(1) : "N/A";

  const activeVehiclesCount = vehicles.filter((v) => v.status === "ON_TRIP").length;
  const availableVehiclesCount = vehicles.filter((v) => v.status === "AVAILABLE").length;
  const maintenanceVehiclesCount = vehicles.filter((v) => v.status === "MAINTENANCE").length;
  const vehicleAvailabilityRate = vehicles.length > 0
    ? (((availableVehiclesCount + activeVehiclesCount) / vehicles.length) * 100).toFixed(1)
    : "100";

  // Vehicle Categories for benchmark & filtering
  const getVehicleCategory = (make: string, model: string) => {
    const text = `${make} ${model}`.toLowerCase();
    if (text.includes("tipper") || text.includes("howo 371") || text.includes("dump")) return "Heavy Tipper";
    if (text.includes("mixer")) return "Transit Mixer (10m³)";
    if (text.includes("isuzu") || text.includes("fsr") || text.includes("flatbed") || text.includes("cargo")) return "Cargo Truck";
    if (text.includes("hilux") || text.includes("prado") || text.includes("land cruiser") || text.includes("4x4")) return "Utility 4x4";
    return "Commercial General";
  };

  // Efficiency check for anomaly detection
  const getEfficiencyRating = (category: string, kmPerL: number | null) => {
    if (!kmPerL || kmPerL <= 0) return { status: "UNKNOWN", text: "In Progress", color: "text-gray-500", bg: "bg-gray-100 dark:bg-gray-800" };
    
    switch (category) {
      case "Heavy Tipper":
        if (kmPerL < 2.0) return { status: "FLAGGED", text: "High Burn / Flagged", color: "text-red-700 dark:text-red-400", bg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-900" };
        if (kmPerL >= 2.3) return { status: "OPTIMAL", text: "Optimal Economy", color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900" };
        return { status: "STANDARD", text: "Standard Range", color: "text-blue-700 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-900" };
      case "Cargo Truck":
        if (kmPerL < 4.2) return { status: "FLAGGED", text: "High Burn / Flagged", color: "text-red-700 dark:text-red-400", bg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-900" };
        if (kmPerL >= 5.0) return { status: "OPTIMAL", text: "Optimal Economy", color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900" };
        return { status: "STANDARD", text: "Standard Range", color: "text-blue-700 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-900" };
      case "Utility 4x4":
        if (kmPerL < 8.0) return { status: "FLAGGED", text: "High Burn / Flagged", color: "text-red-700 dark:text-red-400", bg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-900" };
        if (kmPerL >= 10.0) return { status: "OPTIMAL", text: "Optimal Economy", color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900" };
        return { status: "STANDARD", text: "Standard Range", color: "text-blue-700 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-900" };
      case "Transit Mixer (10m³)":
        if (kmPerL < 1.6) return { status: "FLAGGED", text: "PTO High Load", color: "text-red-700 dark:text-red-400", bg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-900" };
        return { status: "STANDARD", text: "Standard Range", color: "text-blue-700 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-900" };
      default:
        return { status: "STANDARD", text: "Standard Range", color: "text-gray-700 dark:text-gray-300", bg: "bg-gray-50 dark:bg-slate-800" };
    }
  };

  const [selectedTripForModal, setSelectedTripForModal] = useState<{
    trip: FleetWaybillData;
    mode: "waybill" | "fuel";
  } | null>(null);

  const openWaybillModal = (
    trip: SerializedTrip,
    mode: "waybill" | "fuel" = "waybill"
  ) => {
    const waybillData: FleetWaybillData = {
      id: trip.id,
      departureTime: trip.departureTime,
      arrivalTime: trip.arrivalTime,
      destination: trip.destination,
      purpose: trip.purpose,
      fuelConsumed: trip.fuelConsumed,
      mileage: trip.mileage,
      vehicle: {
        id: trip.vehicle.id,
        plateNumber: trip.vehicle.plateNumber,
        make: trip.vehicle.make,
        model: trip.vehicle.model,
        year: trip.vehicle.year,
        category: getVehicleCategory(trip.vehicle.make, trip.vehicle.model),
      },
      driver: {
        id: trip.driver.id,
        firstName: trip.driver.firstName,
        lastName: trip.driver.lastName,
        licenseNumber: trip.driver.licenseNumber,
      },
      project: trip.project
        ? {
            id: trip.project.id,
            name: trip.project.name,
            code: trip.project.code,
            location: trip.project.location,
          }
        : null,
      dispatcher: {
        name: "Tadesse Assefa",
        title: "Senior Fleet Logistics Controller",
        date: formatDeterministicDate(new Date(trip.departureTime)),
      },
      gateSecurity: {
        name: "Kebede Haile",
        title: "Yard Gate Security Clearance Guard",
        date: formatDeterministicDate(new Date(trip.departureTime)),
      },
      receiver: {
        name: "Biruk Hailu",
        title: "Project Site Storekeeper & Consignee",
        date: trip.arrivalTime
          ? formatDeterministicDate(new Date(trip.arrivalTime))
          : undefined,
      },
    };
    setSelectedTripForModal({ trip: waybillData, mode });
  };

  // Filtered trips computation
  const filteredTrips = useMemo(() => {
    return trips.filter((trip) => {
      // Free search
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        const matchesPlate = trip.vehicle.plateNumber.toLowerCase().includes(query);
        const matchesMake = `${trip.vehicle.make} ${trip.vehicle.model}`.toLowerCase().includes(query);
        const matchesDriver = `${trip.driver.firstName} ${trip.driver.lastName}`.toLowerCase().includes(query);
        const matchesLicense = trip.driver.licenseNumber.toLowerCase().includes(query);
        const matchesDest = trip.destination.toLowerCase().includes(query);
        const matchesPurpose = trip.purpose.toLowerCase().includes(query);
        const matchesProject = trip.project?.name.toLowerCase().includes(query) || false;

        if (!matchesPlate && !matchesMake && !matchesDriver && !matchesLicense && !matchesDest && !matchesPurpose && !matchesProject) {
          return false;
        }
      }

      // Status
      const isCompleted = !!trip.arrivalTime;
      if (statusFilter === "ON_TRIP" && isCompleted) return false;
      if (statusFilter === "COMPLETED" && !isCompleted) return false;

      // Category
      const cat = getVehicleCategory(trip.vehicle.make, trip.vehicle.model);
      if (categoryFilter !== "ALL" && cat !== categoryFilter) return false;

      // Driver
      if (driverFilter !== "ALL" && trip.driverId !== driverFilter) return false;

      // Project
      if (projectFilter !== "ALL" && trip.projectId !== projectFilter) return false;

      // Efficiency Anomaly Filter
      if (efficiencyFilter !== "ALL") {
        if (!isCompleted) return false;
        const km = trip.mileage || 0;
        const l = trip.fuelConsumed || 0;
        const eff = km > 0 && l > 0 ? km / l : null;
        const rating = getEfficiencyRating(cat, eff);
        if (efficiencyFilter === "FLAGGED" && rating.status !== "FLAGGED") return false;
        if (efficiencyFilter === "OPTIMAL" && rating.status !== "OPTIMAL") return false;
      }

      return true;
    });
  }, [trips, searchQuery, statusFilter, categoryFilter, driverFilter, projectFilter, efficiencyFilter]);

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      "Trip ID",
      "Status",
      "Vehicle Plate",
      "Vehicle Make/Model",
      "Vehicle Category",
      "Driver Name",
      "Driver License",
      "Project Code",
      "Project Name",
      "Destination Location",
      "Mission Purpose / Manifest",
      "Departure Timestamp",
      "Arrival Timestamp",
      "Distance (KM)",
      "Fuel Consumed (Liters)",
      "Fuel Economy (KM/L)",
      "Fuel Burn Rate (L/100KM)",
      "Efficiency Rating",
    ];

    const rows = filteredTrips.map((t) => {
      const isCompleted = !!t.arrivalTime;
      const cat = getVehicleCategory(t.vehicle.make, t.vehicle.model);
      const km = t.mileage || 0;
      const l = t.fuelConsumed || 0;
      const kmPerL = km > 0 && l > 0 ? (km / l).toFixed(2) : "";
      const lPer100 = km > 0 && l > 0 ? ((l / km) * 100).toFixed(2) : "";
      const rating = getEfficiencyRating(cat, km > 0 && l > 0 ? km / l : null).text;

      return [
        `"${t.id}"`,
        `"${isCompleted ? "COMPLETED" : "ON_TRIP"}"`,
        `"${t.vehicle.plateNumber}"`,
        `"${t.vehicle.make} ${t.vehicle.model}"`,
        `"${cat}"`,
        `"${t.driver.firstName} ${t.driver.lastName}"`,
        `"${t.driver.licenseNumber}"`,
        `"${t.project?.code || "NONE"}"`,
        `"${(t.project?.name || "HQ / General Fleet").replace(/"/g, '""')}"`,
        `"${t.destination.replace(/"/g, '""')}"`,
        `"${t.purpose.replace(/"/g, '""')}"`,
        `"${t.departureTime}"`,
        `"${t.arrivalTime || "IN_TRANSIT"}"`,
        km ? km.toString() : "",
        l ? l.toString() : "",
        kmPerL,
        lPer100,
        `"${rating}"`,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("href", url);
    link.setAttribute("download", `AGA_FLEET_DISPATCH_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print view
  const handlePrint = () => {
    window.print();
  };

  // Convert for options
  const vehicleOptions = vehicles.map((v) => ({
    id: v.id,
    plateNumber: v.plateNumber,
    make: v.make,
    model: v.model,
    status: v.status,
  }));

  const driverOptions = drivers.map((d) => ({
    id: d.id,
    name: `${d.firstName} ${d.lastName}`,
    license: d.licenseNumber,
    status: d.status,
  }));

  const projectOptions = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  return (
    <div className="space-y-8 pb-16">
      {/* Top Navigation & Executive Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div>
          <Link
            href="/fleet"
            className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline text-xs font-semibold uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Fleet Master
          </Link>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Truck className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                Fleet Dispatch & Trip Fuel Telemetry Hub
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Enterprise Logistics Command • Mission Gate Authorizations, Live Route Tracking & Fuel Telemetry Matrix
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Modals */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/fleet/dispatch/reports/of-008"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-xl text-xs font-semibold shadow-2xs transition-colors"
            title="Form OF/AGA/EAMD/008 • Vehicle Trip Ticket, Mission Dispatch & Logsheet Audit Dossier"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            OF-008 Dossier
          </Link>
          <Link
            href="/fleet/dispatch/reports/trip-ticket"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-semibold shadow-2xs transition-colors"
            title="Print Official Vehicle Trip Ticket & Gate Pass (OF/AGA/LOG/005)"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Trip Ticket (OF-005)
          </Link>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold shadow-xs transition-colors"
            title="Export filtered records to CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            Export CSV
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold shadow-xs transition-colors"
            title="Print gate pass & manifests"
          >
            <Printer className="w-3.5 h-3.5 text-indigo-600" />
            Print
          </button>
          <AddVehicleModal />
          <AddDriverModal />
          <NewDispatchButton
            vehicles={vehicleOptions}
            drivers={driverOptions}
            projects={projectOptions}
          />
          <Link
            href="/finance/non-inventory?category=TRANSPORTATION"
            className="px-3.5 py-2.5 bg-purple-600/90 hover:bg-purple-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            title="Request Transport & Freight Payment Requisition (NIP-01)"
          >
            <CreditCard className="w-4 h-4" /> Request Transport Payment (NIP)
          </Link>
        </div>
      </div>

      {/* 4 Executive Dispatch & Fuel Telemetry KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Active On-Trip */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping inline-block" />
              Active On-Trip Missions
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {activeTrips.length}
              </h3>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                of {vehicles.length} vehicles
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-gray-600 dark:text-gray-400">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
              <span>{availableVehiclesCount} ready in yard</span>
              <span className="text-gray-300 dark:text-slate-700">•</span>
              <span className="text-red-500 font-medium">{maintenanceVehiclesCount} in shop</span>
            </div>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl">
            <Navigation className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Cumulative Mileage */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Cumulative Distance Logged
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 font-mono">
                {totalMileage.toLocaleString()}
              </h3>
              <span className="text-sm font-bold text-gray-500">KM</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Across {completedTrips.length} completed missions</span>
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl">
            <Gauge className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Fuel Consumed & Economy */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Fuel Burned & Efficiency
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <h3 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                {totalFuel.toFixed(1)}
              </h3>
              <span className="text-sm font-bold text-gray-500">Liters</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Avg: <span className="font-bold text-indigo-600 dark:text-indigo-400">{fleetAvgKmL} KM/L</span> ({fleetAvgL100Km} L/100KM)
            </p>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <Fuel className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Fleet & Driver Availability */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Fleet Operational Readiness
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {vehicleAvailabilityRate}%
              </h3>
              <span className="text-xs text-gray-500 font-semibold">Available</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{drivers.length} Certified Drivers on Roster</span>
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-gray-200 dark:border-slate-800">
        <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto pb-1" aria-label="Tabs">
          <button
            onClick={() => setActiveTab("active")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "active"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span>Active Missions Queue</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeTrips.length > 0
                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400"
            }`}>
              {activeTrips.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "history"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Master Trip & Fuel Ledger</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              {filteredTrips.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("benchmarks")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "benchmarks"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <Flame className="w-4 h-4 text-amber-500" />
            <span>Fuel Benchmarking & Anomaly Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab("compliance")}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-bold text-xs whitespace-nowrap transition-colors ${
              activeTab === "compliance"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>RTA & Safety Transit Protocols</span>
          </button>
        </nav>
      </div>

      {/* Search & Multi-Criteria Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by plate number, make/model, driver, destination, or mission manifest..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/60 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Status Buttons */}
          <div className="flex items-center gap-1.5 shrink-0 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === "ALL"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
              }`}
            >
              All ({trips.length})
            </button>
            <button
              onClick={() => setStatusFilter("ON_TRIP")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === "ON_TRIP"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
              }`}
            >
              En Route ({activeTrips.length})
            </button>
            <button
              onClick={() => setStatusFilter("COMPLETED")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === "COMPLETED"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
              }`}
            >
              Returned ({completedTrips.length})
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 shrink-0 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === "cards"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
              }`}
              title="Cards Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Detailed Secondary Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-gray-100 dark:border-slate-800 text-xs">
          {/* Vehicle Category Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Vehicle Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Categories</option>
              <option value="Heavy Tipper">Heavy Tipper (Howo 371)</option>
              <option value="Transit Mixer (10m³)">Transit Mixer (10m³)</option>
              <option value="Cargo Truck">Cargo Truck (Isuzu FSR)</option>
              <option value="Utility 4x4">Utility 4x4 (Hilux / Prado)</option>
            </select>
          </div>

          {/* Project Site Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Project Destination
            </label>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Projects / General HQ</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </div>

          {/* Driver Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Certified Driver
            </label>
            <select
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Drivers</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.firstName} {d.lastName} ({d.licenseNumber})
                </option>
              ))}
            </select>
          </div>

          {/* Efficiency Anomaly Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Fuel Telemetry Status
            </label>
            <select
              value={efficiencyFilter}
              onChange={(e) => setEfficiencyFilter(e.target.value as any)}
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-gray-900 dark:text-white"
            >
              <option value="ALL">All Efficiency Ratings</option>
              <option value="OPTIMAL">Optimal Fuel Economy</option>
              <option value="FLAGGED">Flagged Fuel Anomaly (Audit Alert)</option>
            </select>
          </div>
        </div>
      </div>

      {/* TAB 1: ACTIVE TRANSIT MISSIONS QUEUE */}
      {activeTab === "active" && (
        <div className="space-y-6">
          {/* Active Priority Alert Banner */}
          <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-amber-500 animate-ping shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-amber-950 dark:text-amber-200">
                    Live Route Monitor: {activeTrips.length} Vehicle{activeTrips.length !== 1 ? "s" : ""} In Transit
                  </h3>
                  <p className="text-xs text-amber-800 dark:text-amber-300/80">
                    Active gate pass authorizations currently en route to project sites or disposal yards
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-200 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200">
                Radio Dispatch Active
              </span>
            </div>

            {activeTrips.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-xl p-8 text-center text-gray-500 dark:text-gray-400 border border-amber-100 dark:border-amber-900/40">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <h4 className="font-bold text-gray-900 dark:text-white">All Fleet Vehicles Returned to Yard</h4>
                <p className="text-xs mt-1">No active transit missions en route. Ready to authorize new dispatches.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeTrips.map((trip) => {
                  const cat = getVehicleCategory(trip.vehicle.make, trip.vehicle.model);
                  const depDate = new Date(trip.departureTime);
                  const elapsedHrs = Math.max(0.1, (new Date().getTime() - depDate.getTime()) / (1000 * 60 * 60)).toFixed(1);

                  return (
                    <div
                      key={trip.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-amber-200/90 dark:border-amber-700/60 shadow-md flex flex-col justify-between space-y-4 hover:border-amber-400 transition-colors"
                    >
                      <div>
                        {/* Header: Plate & Category */}
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openWaybillModal(trip, "waybill")}
                              className="font-mono text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/80 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition cursor-pointer"
                              title="Click to view & print Waybill (Model TR-01)"
                            >
                              {trip.vehicle.plateNumber}
                            </button>
                            <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800">
                              {cat}
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center gap-1 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            EN ROUTE
                          </span>
                        </div>

                        {/* Make / Model */}
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white mt-3">
                          {trip.vehicle.make} {trip.vehicle.model}
                        </h4>

                        {/* Project Destination */}
                        <div className="mt-2.5 p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/80 border border-gray-100 dark:border-slate-700/60 space-y-1.5">
                          <p className="text-xs font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            <span className="truncate">{trip.destination}</span>
                          </p>
                          {trip.project && (
                            <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1">
                              <Building2 className="w-3 h-3 shrink-0" />
                              <span className="truncate">{trip.project.name} ({trip.project.code})</span>
                            </p>
                          )}
                        </div>

                        {/* Mission Manifest */}
                        <div className="mt-3">
                          <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                            Cargo & Mission Scope
                          </span>
                          <p className="text-xs text-gray-700 dark:text-gray-300 italic mt-0.5 line-clamp-2">
                            &quot;{trip.purpose}&quot;
                          </p>
                        </div>
                      </div>

                      {/* Footer: Driver, Timing & Complete Button */}
                      <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1">
                              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                              {trip.driver.firstName} {trip.driver.lastName}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                              Lic: {trip.driver.licenseNumber}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-semibold text-gray-700 dark:text-gray-300 block">
                              Elapsed: ~{elapsedHrs} hrs
                            </span>
                            <span className="text-[10px] text-gray-400">
                              Departed {formatDeterministicTime(depDate)}
                            </span>
                          </div>
                        </div>

                        {/* Return Confirmation Button & Waybill Button */}
                        <div className="w-full pt-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openWaybillModal(trip, "waybill")}
                              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 transition"
                              title="Print Official Freight Waybill & Gate Pass (Model TR-01)"
                            >
                              <FileText className="w-3.5 h-3.5 text-blue-600" />
                              <span>Waybill (TR-01)</span>
                            </button>
                            <div className="flex-1">
                              <CompleteTripButton
                                tripId={trip.id}
                                vehiclePlate={trip.vehicle.plateNumber}
                                departureTime={formatDeterministicDate(trip.departureTime)}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-gray-100 dark:border-slate-800">
                            <ViewDispatchTripModal trip={trip} />
                            <EditDispatchTripModal
                              trip={trip}
                              vehicles={vehicleOptions}
                              drivers={driverOptions}
                              projects={projectOptions}
                            />
                            <DeleteDispatchTripButton
                              tripId={trip.id}
                              tripSummary={{
                                plateNumber: trip.vehicle.plateNumber,
                                driverName: `${trip.driver.firstName} ${trip.driver.lastName}`,
                                destination: trip.destination,
                                isCompleted: false,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Fleet Dispatch Operation Protocols Box */}
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Radio className="w-4 h-4 text-blue-600" />
              Live Route Telemetry & Emergency Breakdown Protocols (SOP AGA-FLT-014)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
              <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50">
                <h4 className="font-bold text-blue-900 dark:text-blue-200 mb-1">Central Dispatch Desk Hotline</h4>
                <p>Kality Central Depot VHF Channel 14 & Dedicated Dispatch Hotline +251 11 434 2200 for immediate route diversion or site congestion updates.</p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50">
                <h4 className="font-bold text-amber-900 dark:text-amber-200 mb-1">Mobile Workshop Rapid Response</h4>
                <p>Service Van SV-01 stationed at Bole Bulbula junction equipped with air compressors, hydraulic jacks, and tire mounting rigs for roadside recoveries.</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50">
                <h4 className="font-bold text-emerald-900 dark:text-emerald-200 mb-1">Electronic Fuel Dipstick Verification</h4>
                <p>All drivers must log return mileage and submit fuel coupon stubs to the Central Yard Storekeeper within 1 hour of mission completion.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MASTER HISTORICAL DISPATCH & FUEL TELEMETRY LEDGER */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Master Dispatch & Fuel Log</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing {filteredTrips.length} of {trips.length} authenticated vehicle movements
              </p>
            </div>
          </div>

          {viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3.5 text-left">Vehicle & Driver</th>
                      <th className="px-5 py-3.5 text-left">Project & Route</th>
                      <th className="px-5 py-3.5 text-left">Departure & Return</th>
                      <th className="px-5 py-3.5 text-right">Distance (KM)</th>
                      <th className="px-5 py-3.5 text-right">Fuel Consumed</th>
                      <th className="px-5 py-3.5 text-right">Economy Rate</th>
                      <th className="px-5 py-3.5 text-center">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                    {filteredTrips.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                          <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          No trips match your current filter parameters. Clear filters to view logs.
                        </td>
                      </tr>
                    ) : (
                      filteredTrips.map((trip) => {
                        const isCompleted = !!trip.arrivalTime;
                        const cat = getVehicleCategory(trip.vehicle.make, trip.vehicle.model);
                        const km = trip.mileage || 0;
                        const liters = trip.fuelConsumed || 0;
                        const kmPerLiter = km > 0 && liters > 0 ? (km / liters).toFixed(1) : null;
                        const lPer100Km = km > 0 && liters > 0 ? ((liters / km) * 100).toFixed(1) : null;
                        const effRating = getEfficiencyRating(cat, km > 0 && liters > 0 ? km / liters : null);
                        const depDate = new Date(trip.departureTime);
                        const arrDate = trip.arrivalTime ? new Date(trip.arrivalTime) : null;

                        return (
                          <tr key={trip.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors">
                            {/* Vehicle & Driver */}
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
                                  <Truck className="w-4 h-4" />
                                </div>
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => openWaybillModal(trip, "waybill")}
                                    className="font-mono font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 hover:underline text-left block"
                                    title="Click to view & print Waybill (Model TR-01)"
                                  >
                                    {trip.vehicle.plateNumber}
                                  </button>
                                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                                    {trip.vehicle.make} {trip.vehicle.model}
                                  </div>
                                  <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                                    <UserCheck className="w-3 h-3" />
                                    {trip.driver.firstName} {trip.driver.lastName}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Project & Destination */}
                            <td className="px-5 py-4 max-w-xs">
                              <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1 truncate">
                                <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                <span>{trip.destination}</span>
                              </div>
                              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                                {trip.purpose}
                              </p>
                              {trip.project ? (
                                <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60">
                                  {trip.project.name}
                                </span>
                              ) : (
                                <span className="inline-block mt-1 text-[10px] font-medium text-gray-400">
                                  HQ / Central Yard
                                </span>
                              )}
                            </td>

                            {/* Departure & Arrival */}
                            <td className="px-5 py-4 space-y-1">
                              <div className="flex items-center gap-1 text-gray-700 dark:text-gray-300 text-[11px]">
                                <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                <span>Out: {formatDeterministicDateTime(depDate)}</span>
                              </div>
                              {arrDate ? (
                                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-[11px]">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>In: {formatDeterministicDateTime(arrDate)}</span>
                                </div>
                              ) : (
                                <div className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 text-[11px]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                                  In Transit
                                </div>
                              )}
                            </td>

                            {/* Distance */}
                            <td className="px-5 py-4 text-right">
                              <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                                {km > 0 ? `${km.toLocaleString()} km` : "—"}
                              </span>
                            </td>

                            {/* Fuel Consumed */}
                            <td className="px-5 py-4 text-right">
                              <div className="font-mono font-bold text-gray-900 dark:text-white">
                                {liters > 0 ? `${liters} L` : "—"}
                              </div>
                              {lPer100Km && (
                                <div className="text-[10px] text-gray-400">
                                  {lPer100Km} L/100km
                                </div>
                              )}
                            </td>

                            {/* Fuel Economy & Rating */}
                            <td className="px-5 py-4 text-right">
                              {kmPerLiter ? (
                                <div>
                                  <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                                    {kmPerLiter} km/L
                                  </div>
                                  <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold border ${effRating.bg} ${effRating.color}`}>
                                    {effRating.text}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[11px] text-gray-400">En Route</span>
                              )}
                            </td>

                            {/* Status */}
                            <td className="px-5 py-4 text-center">
                              {isCompleted ? (
                                <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  COMPLETED
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 animate-pulse">
                                  ON TRIP
                                </span>
                              )}
                            </td>

                            {/* Action */}
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openWaybillModal(trip, "waybill")}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 transition"
                                  title="Print Freight Waybill (Model TR-01)"
                                >
                                  <FileText className="w-3 h-3 text-blue-600" />
                                  <span>Waybill</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openWaybillModal(trip, "fuel")}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60 border border-amber-200 dark:border-amber-800 transition"
                                  title="Print Fuel Voucher (Model FL-01)"
                                >
                                  <Fuel className="w-3 h-3 text-amber-600" />
                                  <span>Fuel</span>
                                </button>
                                {!isCompleted && (
                                  <CompleteTripButton
                                    tripId={trip.id}
                                    vehiclePlate={trip.vehicle.plateNumber}
                                    departureTime={formatDeterministicDate(trip.departureTime)}
                                  />
                                )}
                                <ViewDispatchTripModal trip={trip} />
                                <EditDispatchTripModal
                                  trip={trip}
                                  vehicles={vehicleOptions}
                                  drivers={driverOptions}
                                  projects={projectOptions}
                                />
                                <DeleteDispatchTripButton
                                  tripId={trip.id}
                                  tripSummary={{
                                    plateNumber: trip.vehicle.plateNumber,
                                    driverName: `${trip.driver.firstName} ${trip.driver.lastName}`,
                                    destination: trip.destination,
                                    isCompleted,
                                  }}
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
          ) : (
            /* Cards Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTrips.map((trip) => {
                const isCompleted = !!trip.arrivalTime;
                const cat = getVehicleCategory(trip.vehicle.make, trip.vehicle.model);
                const km = trip.mileage || 0;
                const liters = trip.fuelConsumed || 0;
                const kmPerLiter = km > 0 && liters > 0 ? (km / liters).toFixed(1) : null;
                const effRating = getEfficiencyRating(cat, km > 0 && liters > 0 ? km / liters : null);
                const depDate = new Date(trip.departureTime);

                return (
                  <div
                    key={trip.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <button
                            type="button"
                            onClick={() => openWaybillModal(trip, "waybill")}
                            className="font-mono text-xs font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 hover:underline text-left block"
                            title="Click to view & print Waybill (Model TR-01)"
                          >
                            {trip.vehicle.plateNumber}
                          </button>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            {trip.vehicle.make} {trip.vehicle.model}
                          </p>
                        </div>
                        {isCompleted ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            COMPLETED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            ON TRIP
                          </span>
                        )}
                      </div>

                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                          <span className="truncate">{trip.destination}</span>
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 italic line-clamp-2">
                          &quot;{trip.purpose}&quot;
                        </p>
                      </div>

                      {/* Mileage & Fuel summary */}
                      <div className="mt-3 grid grid-cols-2 gap-2 p-2.5 bg-gray-50 dark:bg-slate-800 rounded-xl text-xs">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-gray-400 block">Distance</span>
                          <span className="font-mono font-bold text-gray-900 dark:text-white">
                            {km > 0 ? `${km} KM` : "En Route"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-gray-400 block">Economy</span>
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {kmPerLiter ? `${kmPerLiter} KM/L` : "—"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1 text-[11px]">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          {trip.driver.firstName} {trip.driver.lastName}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {formatDeterministicDate(depDate)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openWaybillModal(trip, "waybill")}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition"
                          title="Print Freight Waybill (Model TR-01)"
                        >
                          <FileText className="w-3 h-3 text-blue-600" />
                          <span>Waybill</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openWaybillModal(trip, "fuel")}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition"
                          title="Print Fuel Voucher (Model FL-01)"
                        >
                          <Fuel className="w-3 h-3 text-amber-600" />
                          <span>Fuel</span>
                        </button>
                        {!isCompleted ? (
                          <CompleteTripButton
                            tripId={trip.id}
                            vehiclePlate={trip.vehicle.plateNumber}
                            departureTime={formatDeterministicDate(trip.departureTime)}
                          />
                        ) : (
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${effRating.bg} ${effRating.color}`}>
                            {effRating.text}
                          </span>
                        )}
                        <ViewDispatchTripModal trip={trip} />
                        <EditDispatchTripModal
                          trip={trip}
                          vehicles={vehicleOptions}
                          drivers={driverOptions}
                          projects={projectOptions}
                        />
                        <DeleteDispatchTripButton
                          tripId={trip.id}
                          tripSummary={{
                            plateNumber: trip.vehicle.plateNumber,
                            driverName: `${trip.driver.firstName} ${trip.driver.lastName}`,
                            destination: trip.destination,
                            isCompleted,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VEHICLE CATEGORY FUEL BENCHMARKS & ANOMALY DETECTION MATRIX */}
      {activeTab === "benchmarks" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Fleet Fuel Standards & Benchmark Efficiency Matrix
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Engineering Benchmarks for Commercial Heavy Haulage, Ready-Mix Transport & Utility Vehicles
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                ERA Div 1200 Calibrated
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold">
                  <tr>
                    <th className="py-3.5 px-5">Vehicle Category</th>
                    <th className="py-3.5 px-5">Enterprise Fleet Models</th>
                    <th className="py-3.5 px-5 text-right">Standard Fuel Economy</th>
                    <th className="py-3.5 px-5 text-right">Standard L / 100 KM</th>
                    <th className="py-3.5 px-5">Audit Anomaly Alert Trigger</th>
                    <th className="py-3.5 px-5 text-center">Active Fleet Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                  <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                    <td className="py-4 px-5 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                      Heavy Tipper / Dump Truck
                    </td>
                    <td className="py-4 px-5">Sinotruk Howo 371 (6x4 / 8x4)</td>
                    <td className="py-4 px-5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                      2.2 – 2.8 KM / L
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-semibold text-gray-900 dark:text-white">
                      35 – 45 L / 100 KM
                    </td>
                    <td className="py-4 px-5 text-amber-600 dark:text-amber-400 text-[11px]">
                      Trigger audit if economy drops below 2.0 KM/L or if engine idling exceeds 35% of trip route duration.
                    </td>
                    <td className="py-4 px-5 text-center font-bold text-gray-900 dark:text-white">
                      2 Units
                    </td>
                  </tr>

                  <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                    <td className="py-4 px-5 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Flame className="w-4 h-4 text-amber-600 shrink-0" />
                      Transit Concrete Mixer (10m³)
                    </td>
                    <td className="py-4 px-5">Sinotruk Howo 8x4 Concrete Mixer</td>
                    <td className="py-4 px-5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                      1.8 – 2.4 KM / L
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-semibold text-gray-900 dark:text-white">
                      42 – 55 L / 100 KM
                    </td>
                    <td className="py-4 px-5 text-amber-600 dark:text-amber-400 text-[11px]">
                      Includes 15% fuel surcharge for hydraulic PTO drum rotation. Drum timer reconciled against delivery batch tickets.
                    </td>
                    <td className="py-4 px-5 text-center font-bold text-gray-900 dark:text-white">
                      1 Unit (In Shop)
                    </td>
                  </tr>

                  <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                    <td className="py-4 px-5 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
                      Flatbed & Cargo Trucks
                    </td>
                    <td className="py-4 px-5">Isuzu FSR 33 Flatbed Cargo Truck</td>
                    <td className="py-4 px-5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                      4.5 – 6.0 KM / L
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-semibold text-gray-900 dark:text-white">
                      17 – 22 L / 100 KM
                    </td>
                    <td className="py-4 px-5 text-amber-600 dark:text-amber-400 text-[11px]">
                      Audit diesel fuel coupon allocation against verified odometer mileage and weighbridge cargo tare weights.
                    </td>
                    <td className="py-4 px-5 text-center font-bold text-gray-900 dark:text-white">
                      1 Unit
                    </td>
                  </tr>

                  <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                    <td className="py-4 px-5 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Car className="w-4 h-4 text-emerald-600 shrink-0" />
                      Light Utility & Site Inspection 4x4
                    </td>
                    <td className="py-4 px-5">Toyota Hilux D/C & Land Cruiser Prado</td>
                    <td className="py-4 px-5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                      9.0 – 12.5 KM / L
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-semibold text-gray-900 dark:text-white">
                      8 – 11 L / 100 KM
                    </td>
                    <td className="py-4 px-5 text-emerald-600 dark:text-emerald-400 text-[11px]">
                      Standard highway & urban site inspection baseline. Flag if mileage deviates by &gt;20% from Google Maps route distance.
                    </td>
                    <td className="py-4 px-5 text-center font-bold text-gray-900 dark:text-white">
                      3 Units
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Anomaly Detection Radar Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              Automated Fuel Shrinkage & Fuel Siphoning Prevention Controls
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700">
                <h4 className="font-bold text-gray-900 dark:text-white mb-1">Fuel Tank Anti-Siphon Inlets</h4>
                <p>All heavy dump trucks and tippers are retrofitted with tamper-evident mechanical anti-siphon mesh baffles inside fuel tank filler necks.</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700">
                <h4 className="font-bold text-gray-900 dark:text-white mb-1">Kality Depot Bowser Dispensing Logs</h4>
                <p>Digital flow-meter calibration certified monthly by the Ethiopian Standards Agency (ESA). Zero fuel dispensed without authorized FM-VD gate pass.</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700">
                <h4 className="font-bold text-gray-900 dark:text-white mb-1">Odometer vs Route Triangulation</h4>
                <p>Automated variance calculation comparing driver reported trip mileage with standard road corridor distance matrices (Addis-Awash: 225km).</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY ROAD TRANSPORT TRANSIT PROTOCOLS & DRIVER SAFETY */}
      {activeTab === "compliance" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Statutory Road Transport Compliance & Driver Safety Matrix
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Grounding in Ethiopian Federal Transport Authority (RTA) Directives & Labour Proclamation No. 1156/2019
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Protocol 1: RTA Speed Governor Directive */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <Gauge className="w-5 h-5 text-blue-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    RTA Directive No. 43/2012: Speed Governor Calibration
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  All commercial freight trucks, tippers, and mixers operating within Ethiopia must be fitted with certified speed limiting devices (Speed Governors).
                </p>
                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-gray-200 dark:border-slate-700 text-xs space-y-1.5 font-mono">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Heavy Tipper Speed Limit:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">Max 80 km/h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Commercial Cargo Trucks:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">Max 80 km/h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Light Utility / 4x4:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Max 100 km/h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Urban Corridor Transit:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">Max 50 km/h</span>
                  </div>
                </div>
              </div>

              {/* Protocol 2: Labour Proclamation Driver Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    Labour Proclamation No. 1156/2019: Driver Working Hours (Arts 61–68)
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Strict adherence to statutory driver fatigue limits to prevent highway accidents across the Addis Ababa – Awash transport corridor.
                </p>
                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-gray-200 dark:border-slate-700 text-xs space-y-1.5 font-mono">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Max Regular Working Day:</span>
                    <span className="font-bold text-gray-900 dark:text-white">8.0 Hours / Day</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Max Weekly Steering Hours:</span>
                    <span className="font-bold text-gray-900 dark:text-white">48.0 Hours / Week</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Mandatory Steering Rest Break:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">30 Min per 4h Drive</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Consecutive Weekly Rest:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">24 Continuous Hours</span>
                  </div>
                </div>
              </div>

              {/* Protocol 3: Pre-Trip Circle Check SOP */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    Pre-Trip Vehicle Circle Check SOP (AGA-SOP-FLT-008)
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Before gate security releases any commercial fleet vehicle, the driver and yard supervisor must execute the mandatory 12-point circle check.
                </p>
                <ul className="text-xs space-y-1 text-gray-600 dark:text-gray-300 list-disc list-inside">
                  <li>Tire tread depth &ge; 4.0mm and dual wheel torque verification</li>
                  <li>Dual-circuit pneumatic air brake reservoir pressure &ge; 8.0 bar</li>
                  <li>Emergency breakdown equipment: 2 reflective warning triangles & 6kg ABC powder fire extinguisher</li>
                  <li>High-visibility retroreflective rear markings and side hazard tape</li>
                </ul>
              </div>

              {/* Protocol 4: Dangerous Goods & Fuel Bowsers */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    Hazardous Materials & Bulk Fuel Bowser Transport
                  </h4>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Standard operating procedures for mobile diesel refueling bowsers transporting diesel to site excavators and generators.
                </p>
                <ul className="text-xs space-y-1 text-gray-600 dark:text-gray-300 list-disc list-inside">
                  <li>Grounding static discharge copper cable clamped before transfer</li>
                  <li>Emergency shut-off shear valves tested weekly</li>
                  <li>Spill response kit (hydrocarbon absorbent pads and granular peat) on board</li>
                  <li>Federal Fire and Emergency Prevention and Rescue Authority transit permit</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Commercial Fleet Waybill & Fuel Voucher Modal (Models TR-01 & FL-01) */}
      <FleetWaybillModal
        trip={selectedTripForModal?.trip || null}
        isOpen={!!selectedTripForModal}
        onClose={() => setSelectedTripForModal(null)}
        defaultMode={selectedTripForModal?.mode || "waybill"}
      />
    </div>
  );
}
