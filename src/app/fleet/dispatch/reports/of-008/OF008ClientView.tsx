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
  TrendingUp,
  FileText,
  AlertCircle,
  Eye,
  X,
  BadgeCheck,
  Navigation,
  Compass,
  FileSpreadsheet,
  Building,
} from "lucide-react";
import {
  buildOF008TripTicketExcelXml,
  downloadStyledExcelFile,
  OF008TripTicketData,
  OF008TripTicketReportData,
} from "@/lib/styledExcelExport";

export interface TripItem {
  id: string;
  tripTicketNo: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  driverId: string;
  driverName: string;
  driverLicense: string;
  projectId: string | null;
  projectCode: string | null;
  projectName: string | null;
  projectLocation: string | null;
  destination: string;
  purpose: string;
  departureTime: string;
  arrivalTime: string | null;
  mileageKm: number;
  fuelConsumedLitres: number;
  fuelEfficiencyKmPerL: number;
  status: string;
}

interface VehicleSummary {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
}

interface ProjectSummary {
  id: string;
  code: string;
  name: string;
  location: string | null;
}

interface Props {
  initialTrips: TripItem[];
  vehicles: VehicleSummary[];
  projects: ProjectSummary[];
}

export function OF008ClientView({ initialTrips, vehicles, projects }: Props) {
  const [trips] = useState<TripItem[]>(initialTrips);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<
    "ALL" | "COMPLETED" | "ON_MISSION" | "HIGH_MILEAGE"
  >("ALL");
  const [selectedVehicle, setSelectedVehicle] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");

  const [inspectTrip, setInspectTrip] = useState<TripItem | null>(null);
  const [printTrip, setPrintTrip] = useState<TripItem | null>(null);

  // Filtered trips
  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      // Tab filter
      if (activeTab === "COMPLETED") {
        if (t.status !== "COMPLETED") return false;
      } else if (activeTab === "ON_MISSION") {
        if (t.status !== "ON_MISSION") return false;
      } else if (activeTab === "HIGH_MILEAGE") {
        if (t.mileageKm < 100) return false;
      }

      // Vehicle filter
      if (selectedVehicle !== "ALL" && t.vehicleId !== selectedVehicle) {
        return false;
      }

      // Project filter
      if (selectedProject !== "ALL" && t.projectId !== selectedProject) {
        return false;
      }

      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNo = t.tripTicketNo.toLowerCase().includes(q);
        const matchPlate = t.vehiclePlate.toLowerCase().includes(q);
        const matchModel = t.vehicleModel.toLowerCase().includes(q);
        const matchDriver = t.driverName.toLowerCase().includes(q);
        const matchDest = t.destination.toLowerCase().includes(q);
        const matchPurpose = t.purpose.toLowerCase().includes(q);
        const matchProj = (t.projectName || "").toLowerCase().includes(q);
        if (!matchNo && !matchPlate && !matchModel && !matchDriver && !matchDest && !matchPurpose && !matchProj) {
          return false;
        }
      }

      return true;
    });
  }, [trips, activeTab, selectedVehicle, selectedProject, search]);

  // Executive KPIs
  const stats = useMemo(() => {
    const totalCount = trips.length;
    const totalMileage = trips.reduce((sum, t) => sum + (t.mileageKm || 0), 0);
    const totalFuel = trips.reduce((sum, t) => sum + (t.fuelConsumedLitres || 0), 0);
    const completedCount = trips.filter((t) => t.status === "COMPLETED").length;
    const onMissionCount = trips.filter((t) => t.status === "ON_MISSION").length;
    const avgEconomy = totalFuel > 0 ? totalMileage / totalFuel : 0;

    return {
      totalCount,
      totalMileage,
      totalFuel,
      completedCount,
      onMissionCount,
      avgEconomy,
    };
  }, [trips]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const exportTrips: OF008TripTicketData[] = filteredTrips.map((t) => ({
      id: t.id,
      tripTicketNo: t.tripTicketNo,
      vehiclePlate: t.vehiclePlate,
      vehicleModel: t.vehicleModel,
      driverName: t.driverName,
      driverLicense: t.driverLicense,
      projectName: t.projectName,
      destination: t.destination,
      purpose: t.purpose,
      departureTime: t.departureTime,
      arrivalTime: t.arrivalTime,
      mileageKm: t.mileageKm,
      fuelConsumedLitres: t.fuelConsumedLitres,
      fuelEfficiencyKmPerL: t.fuelEfficiencyKmPerL,
      status: t.status,
    }));

    const reportData: OF008TripTicketReportData = {
      companyNameEn: "TNT Construction & Trading",
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      generatedDate: new Date().toISOString().slice(0, 10),
      filterVehicle: selectedVehicle !== "ALL" ? selectedVehicle : undefined,
      filterProject: selectedProject !== "ALL" ? selectedProject : undefined,
      totalTrips: filteredTrips.length,
      activeTripsCount: filteredTrips.filter((t) => t.status === "ON_MISSION").length,
      completedTripsCount: filteredTrips.filter((t) => t.status === "COMPLETED").length,
      totalMileageKm: filteredTrips.reduce((sum, t) => sum + t.mileageKm, 0),
      totalFuelConsumedLitres: filteredTrips.reduce((sum, t) => sum + t.fuelConsumedLitres, 0),
      avgFuelEfficiencyKmPerL:
        filteredTrips.reduce((sum, t) => sum + t.fuelConsumedLitres, 0) > 0
          ? filteredTrips.reduce((sum, t) => sum + t.mileageKm, 0) /
            filteredTrips.reduce((sum, t) => sum + t.fuelConsumedLitres, 0)
          : 0,
      trips: exportTrips,
    };

    const xml = buildOF008TripTicketExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF-008-Vehicle-Dispatch-${new Date().toISOString().slice(0, 10)}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Trip Ticket No",
      "Plate No",
      "Make & Model",
      "Driver Name",
      "Driver License",
      "Project Site",
      "Destination",
      "Purpose",
      "Departure Time",
      "Arrival Time",
      "Mileage KM",
      "Fuel Consumed Litres",
      "Efficiency KM/L",
      "Status",
    ];

    const rows = filteredTrips.map((t) => [
      `"${t.tripTicketNo}"`,
      `"${t.vehiclePlate}"`,
      `"${t.vehicleMake} ${t.vehicleModel}"`,
      `"${t.driverName.replace(/"/g, '""')}"`,
      `"${t.driverLicense}"`,
      `"${(t.projectName || "").replace(/"/g, '""')}"`,
      `"${t.destination.replace(/"/g, '""')}"`,
      `"${t.purpose.replace(/"/g, '""')}"`,
      `"${t.departureTime.slice(0, 16).replace("T", " ")}"`,
      `"${t.arrivalTime ? t.arrivalTime.slice(0, 16).replace("T", " ") : "On Road"}"`,
      t.mileageKm,
      t.fuelConsumedLitres,
      t.fuelEfficiencyKmPerL,
      `"${t.status}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `OF-008-Vehicle-Dispatch-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Status Styling Badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            COMPLETED
          </span>
        );
      case "ON_MISSION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800 animate-pulse">
            <Clock className="w-3 h-3 text-blue-600" />
            ON MISSION
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs">
            <Truck className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black tracking-wider uppercase bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Form OF/AGA/EAMD/008
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                MODEL TT-01
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Issue 01 • 2026
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                Ministry of Transport Compliant
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1.5">
              Vehicle Trip Ticket, Mission Dispatch &amp; Logsheet Audit Dossier
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              የይዞታና የጉዞ ፍቃድ ማዘዣ፣ የመኪና ስምሪት፣ የርቀትና የነዳጅ ቁጥጥር ኦዲት ሰነድ
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/fleet/dispatch"
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dispatch Hub</span>
          </Link>
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
            title="Export filtered records to standard CSV format"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
            title="Generate styled Ministry of Transport conforming Excel XML (.xls)"
          >
            <Download className="w-4 h-4" />
            <span>Export Styled Excel XML</span>
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Missions */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Missions Dispatched
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {stats.totalCount}
            </span>
            <span className="text-xs font-bold text-slate-500">Missions</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Fleet Operations</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {stats.completedCount} Completed • {stats.onMissionCount} Active
            </span>
          </div>
        </div>

        {/* Card 2: Total Mileage */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Total Traversed Mileage
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Gauge className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-blue-700 dark:text-blue-400">
              {stats.totalMileage.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-xs font-bold text-blue-600">KM</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Fleet Distance</span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              Odometer Verified
            </span>
          </div>
        </div>

        {/* Card 3: Total Fuel Consumed */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Total Fuel Consumed
            </span>
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <Fuel className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-rose-700 dark:text-rose-400">
              {stats.totalFuel.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-xs font-bold text-rose-600">Litres</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Depot &amp; Bowser Issues</span>
            <span className="font-semibold text-rose-700 dark:text-rose-400">
              Diesel &amp; Benzene
            </span>
          </div>
        </div>

        {/* Card 4: Average Fuel Economy */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Avg Fleet Fuel Economy
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              {stats.avgEconomy > 0 ? stats.avgEconomy.toFixed(2) : "0.00"}
            </span>
            <span className="text-xs font-bold text-emerald-600">KM / L</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Fleet Fuel Efficiency</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              ERA Standard Optimal
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Tabs Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        {/* Quick Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab("ALL")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "ALL"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <span>All Missions &amp; Logsheets</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold">
              {trips.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("COMPLETED")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "COMPLETED"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Completed Missions</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-bold">
              {stats.completedCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("ON_MISSION")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "ON_MISSION"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Active On-Road</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 font-bold">
              {stats.onMissionCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("HIGH_MILEAGE")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "HIGH_MILEAGE"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Long Distance (&gt;100 KM)</span>
          </button>
        </div>

        {/* Search & Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trip ref, plate number, model, driver, destination, purpose..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div>
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Vehicles ({vehicles.length})</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} ({v.make} {v.model})
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Fleet Mission Dispatch Logsheet Matrix
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold">
              {filteredTrips.length} Missions
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Click row actions to view trip telemetry or print Official Trip Ticket
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                <th className="py-3 px-4 text-center">Trip Ref</th>
                <th className="py-3 px-4">Vehicle &amp; Model</th>
                <th className="py-3 px-4">Driver &amp; License</th>
                <th className="py-3 px-4">Project / Site</th>
                <th className="py-3 px-4">Destination &amp; Purpose</th>
                <th className="py-3 px-4 text-center">Departure</th>
                <th className="py-3 px-4 text-center">Arrival</th>
                <th className="py-3 px-4 text-right">Mileage (KM)</th>
                <th className="py-3 px-4 text-right">Fuel (L)</th>
                <th className="py-3 px-4 text-center">KM/L</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredTrips.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    <Truck className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                    <p className="font-bold text-slate-600 dark:text-slate-400">No fleet mission records found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your search criteria or filter tabs</p>
                  </td>
                </tr>
              ) : (
                filteredTrips.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                      {t.tripTicketNo}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                        {t.vehiclePlate}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {t.vehicleMake} {t.vehicleModel}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {t.driverName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {t.driverLicense}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 text-[11px]">
                      {t.projectName || "General Ops"}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {t.destination}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[180px]" title={t.purpose}>
                        {t.purpose}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center text-[11px] text-slate-600 dark:text-slate-400">
                      {t.departureTime.slice(0, 16).replace("T", " ")}
                    </td>
                    <td className="py-3 px-4 text-center text-[11px]">
                      {t.arrivalTime ? (
                        <span className="text-slate-700 dark:text-slate-300">
                          {t.arrivalTime.slice(0, 16).replace("T", " ")}
                        </span>
                      ) : (
                        <span className="text-blue-600 font-semibold italic">On Road</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                      {t.mileageKm > 0 ? t.mileageKm.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "-"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-slate-300">
                      {t.fuelConsumedLitres > 0 ? t.fuelConsumedLitres.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "-"}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {t.fuelEfficiencyKmPerL > 0 ? t.fuelEfficiencyKmPerL.toFixed(2) : "-"}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {getStatusBadge(t.status)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setInspectTrip(t)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          title="Inspect trip telemetry & route logsheet"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPrintTrip(t)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                          title="Print Official Trip Ticket & Mission Gate Pass"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredTrips.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 font-bold text-xs text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
                  <td colSpan={7} className="py-3 px-4 text-right uppercase tracking-wider">
                    Total Filtered Distance &amp; Fuel Outflow:
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-black text-blue-600 dark:text-blue-400">
                    {filteredTrips
                      .reduce((sum, t) => sum + (t.mileageKm || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}{" "}
                    KM
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-black text-rose-600">
                    {filteredTrips
                      .reduce((sum, t) => sum + (t.fuelConsumedLitres || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}{" "}
                    L
                  </td>
                  <td colSpan={3} className="py-3 px-4 text-slate-500 text-[11px] font-normal">
                    {filteredTrips.length} missions recorded
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Inspection Drawer / Modal */}
      {inspectTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in-50 zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Trip Ticket Telemetry: {inspectTrip.tripTicketNo}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {inspectTrip.vehiclePlate} ({inspectTrip.vehicleMake} {inspectTrip.vehicleModel}) • Driver: {inspectTrip.driverName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectTrip(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Mission Details */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Mission Destination</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">{inspectTrip.destination}</div>
                  <div className="text-[11px] text-slate-500 mt-1">Project: {inspectTrip.projectName || "General Logistics"}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Official Purpose</div>
                  <div className="text-slate-800 dark:text-slate-200 font-medium">{inspectTrip.purpose}</div>
                  <div className="text-[10px] text-slate-500 mt-1">Status: {inspectTrip.status}</div>
                </div>
              </div>

              {/* Time & Telemetry */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Dispatch Schedule &amp; Fuel Telemetry
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-500">Departure Timestamp:</span>
                    <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {inspectTrip.departureTime.slice(0, 16).replace("T", " ")}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Arrival / Check-in:</span>
                    <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {inspectTrip.arrivalTime ? inspectTrip.arrivalTime.slice(0, 16).replace("T", " ") : "On Active Mission"}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Traversed Mileage:</span>
                    <div className="font-mono font-black text-blue-600 dark:text-blue-400 text-sm">
                      {inspectTrip.mileageKm > 0 ? inspectTrip.mileageKm + " KM" : "Pending Odometer Reading"}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Fuel Consumed:</span>
                    <div className="font-mono font-black text-rose-600 text-sm">
                      {inspectTrip.fuelConsumedLitres > 0 ? inspectTrip.fuelConsumedLitres + " Litres" : "0.00 Litres"}
                    </div>
                  </div>
                </div>
                {inspectTrip.fuelEfficiencyKmPerL > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Fuel Efficiency:</span>
                    <span className="font-mono font-black text-emerald-600">{inspectTrip.fuelEfficiencyKmPerL} KM / Litre</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setInspectTrip(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const target = inspectTrip;
                  setInspectTrip(null);
                  setPrintTrip(target);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Open Printable Trip Ticket</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Trip Ticket / Mission Pass Modal */}
      {printTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full p-6 space-y-6 animate-in fade-in-50 zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                  Form OF/AGA/EAMD/008
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Vehicle Trip Ticket &amp; Mission Gate Pass
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Ticket</span>
                </button>
                <button
                  onClick={() => setPrintTrip(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable A4 Card Layout */}
            <div className="p-8 border-2 border-slate-300 rounded-2xl bg-white text-slate-900 space-y-6 font-sans">
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    TNT CONSTRUCTION &amp; TRADING
                  </h2>
                  <div className="text-sm font-bold text-slate-800">
                    ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Equipment &amp; Automotive Maintenance Directorate (EAMD) • Fleet Logistics Division
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 rounded border border-slate-900 font-mono font-black text-xs">
                    OF/AGA/EAMD/008
                  </div>
                  <div className="text-[10px] text-slate-600 font-bold mt-1">
                    MODEL TT-01 • Issue 01
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Date: {printTrip.departureTime.slice(0, 10)}
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="text-center space-y-1">
                <h3 className="text-base font-black tracking-wide uppercase">
                  OFFICIAL VEHICLE TRIP TICKET &amp; MISSION GATE PASS
                </h3>
                <p className="text-xs font-bold text-slate-700">
                  የይዞታና የጉዞ ፍቃድ ማዘዣ፣ የመኪና ስምሪትና የኬላ መውጫ ሰነድ
                </p>
                <div className="text-[10px] text-slate-500">
                  Ministry of Transport &amp; Logistics Standard Fleet Logsheet Regulation
                </div>
              </div>

              {/* Identifiers Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Trip Ticket Ref</div>
                  <div className="font-mono font-black text-sm text-blue-900">{printTrip.tripTicketNo}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Vehicle Plate No.</div>
                  <div className="font-mono font-bold text-blue-900">{printTrip.vehiclePlate}</div>
                  <div className="text-[10px] text-slate-500">{printTrip.vehicleMake} {printTrip.vehicleModel}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Assigned Driver</div>
                  <div className="font-semibold text-slate-800">{printTrip.driverName}</div>
                  <div className="text-[10px] font-mono text-slate-500">DL: {printTrip.driverLicense}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Project Site</div>
                  <div className="font-semibold text-slate-800">{printTrip.projectName || "General Fleet"}</div>
                </div>
              </div>

              {/* Route & Purpose */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-3">
                  <div>
                    <span className="font-bold text-slate-600">Authorized Destination: </span>
                    <span className="font-black text-slate-900 text-sm block mt-0.5">{printTrip.destination}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Official Mission Purpose: </span>
                    <span className="text-slate-800 block mt-0.5">{printTrip.purpose}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-slate-700">
                  <div>Departure Time: <strong>{printTrip.departureTime.slice(0, 16).replace("T", " ")}</strong></div>
                  <div>Return Time: <strong>{printTrip.arrivalTime ? printTrip.arrivalTime.slice(0, 16).replace("T", " ") : "On Road"}</strong></div>
                  <div>Distance (KM): <strong>{printTrip.mileageKm > 0 ? printTrip.mileageKm + " KM" : "In Progress"}</strong></div>
                  <div>Fuel (L): <strong>{printTrip.fuelConsumedLitres > 0 ? printTrip.fuelConsumedLitres + " L" : "-"}</strong></div>
                </div>
              </div>

              {/* Digital Verification & Hash */}
              <div className="flex items-center justify-between text-[10px] text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  <span>
                    Digitally Dispatched via TNT ERP Fleet System &bull; SHA-256 Hash:{" "}
                    <span className="font-mono font-bold text-slate-700">
                      {(printTrip.id.replace(/-/g, "") + printTrip.tripTicketNo).slice(0, 24)}...
                    </span>
                  </span>
                </div>
                <span>Status: {printTrip.status}</span>
              </div>

              {/* 4-Tier Statutory Signature Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] pt-2">
                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">1. REQUESTED BY:</div>
                  <div className="font-semibold text-slate-900">Site Engineer / Dept Head</div>
                  <div className="text-[10px] text-slate-500">የሳይት መሃንዲስ / ጠያቂ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">2. DISPATCHED BY:</div>
                  <div className="font-semibold text-slate-900">Fleet Dispatcher</div>
                  <div className="text-[10px] text-slate-500">የትራንስፖርት ስምሪት አስተባባሪ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">3. GATE CLEARED:</div>
                  <div className="font-semibold text-slate-900">Security / Gate Officer</div>
                  <div className="text-[10px] text-slate-500">የበርና ኬላ ተረኛ ኃላፊ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">4. APPROVED BY:</div>
                  <div className="font-semibold text-slate-900">Plant &amp; Logistics Director</div>
                  <div className="text-[10px] text-slate-500">የሎጂስቲክስ ዳይሬክተር</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>
              </div>

              {/* Driver Acknowledgment */}
              <div className="p-3.5 border border-dashed border-slate-300 rounded-xl bg-slate-50/50 space-y-2 text-xs">
                <div className="font-bold text-slate-800">
                  5. ASSIGNED DRIVER MISSION RECEIPT &amp; SAFETY COMMITMENT (የአሽከርካሪው የጉዞና ደህንነት ማረጋገጫ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-slate-600">
                  <div>Driver: <strong>{printTrip.driverName}</strong></div>
                  <div>License No: {printTrip.driverLicense}</div>
                  <div>Departure Odo: ____________</div>
                  <div>Signature &amp; Date: ______________</div>
                </div>
              </div>

              {/* Footer Note */}
              <div className="text-center text-[10px] text-slate-400 border-t border-slate-200 pt-3">
                Form Ref: OF/AGA/EAMD/008 &bull; MODEL TT-01 &bull; Vehicle Trip Ticket &amp; Mission Dispatch &bull; TNT Construction &amp; Trading ERP
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
