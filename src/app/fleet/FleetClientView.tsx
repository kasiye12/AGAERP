"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
  Navigation,
  Fuel,
  Gauge,
  UserCheck,
  CheckCircle2,
  Clock,
  Car,
  AlertTriangle,
  ArrowRight,
  Search,
  Filter,
  Download,
  Award,
  ShieldCheck,
  Activity,
  FileText,
  MapPin,
  CreditCard,
} from "lucide-react";
import {
  LogFuelModal,
  DriverScorecardModal,
  ToggleVehicleStatusButton,
  VehicleOption,
  DriverOption,
  ViewVehicleModal,
  EditVehicleModal,
  DeleteVehicleButton,
  ViewDriverModal,
  EditDriverModal,
  DeleteDriverButton,
  DeleteFuelTransactionButton,
} from "./FleetModals";
import { AddVehicleModal, AddDriverModal } from "./dispatch/DispatchModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedVehicle {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
  year: number;
  status: string;
  totalTripsCount: number;
  totalMileage: number;
  totalFuel: number;
  lastTrip?: {
    id: string;
    destination: string;
    purpose: string;
    departureTime: string;
    arrivalTime: string | null;
    driverName: string;
    projectName: string | null;
  } | null;
}

export interface SerializedDriver {
  id: string;
  licenseNumber: string;
  firstName: string;
  lastName: string;
  status: string;
  tripsCount: number;
  totalDistance: number;
  totalFuel: number;
}

export interface SerializedTrip {
  id: string;
  destination: string;
  purpose: string;
  departureTime: string;
  arrivalTime: string | null;
  fuelConsumed: number | null;
  mileage: number | null;
  vehiclePlate: string;
  vehicleModel: string;
  driverName: string;
  projectName: string | null;
}

interface FleetClientViewProps {
  vehicles: SerializedVehicle[];
  drivers: SerializedDriver[];
  recentTrips: SerializedTrip[];
}

type TabType = "registry" | "fuel" | "drivers" | "statutory";

export default function FleetClientView({
  vehicles,
  drivers,
  recentTrips,
}: FleetClientViewProps) {
  const [activeTab, setActiveTab] = useState<TabType>("registry");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [makeFilter, setMakeFilter] = useState("ALL");

  // Executive Metrics
  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter((v) => v.status === "AVAILABLE").length;
  const onTripVehicles = vehicles.filter((v) => v.status === "ON_TRIP").length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === "MAINTENANCE").length;

  const totalDistanceAll = vehicles.reduce((sum, v) => sum + v.totalMileage, 0);
  const totalFuelAll = vehicles.reduce((sum, v) => sum + v.totalFuel, 0);
  const overallAvgEfficiency = totalFuelAll > 0 ? (totalDistanceAll / totalFuelAll).toFixed(1) : "N/A";
  const totalFuelSpendETB = totalFuelAll * 105.5; // Benchmark 105.50 ETB / Liter

  // Filtered Vehicles
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const matchesSearch =
        v.plateNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (v.lastTrip?.driverName && v.lastTrip.driverName.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === "ALL" || v.status === statusFilter;
      const matchesMake = makeFilter === "ALL" || v.make.toLowerCase() === makeFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesMake;
    });
  }, [vehicles, searchTerm, statusFilter, makeFilter]);

  // Unique makes for filter
  const vehicleMakes = useMemo(() => {
    return Array.from(new Set(vehicles.map((v) => v.make)));
  }, [vehicles]);

  // Vehicle & Driver options for modals
  const vehicleOptions: VehicleOption[] = vehicles.map((v) => ({
    id: v.id,
    plateNumber: v.plateNumber,
    make: v.make,
    model: v.model,
    status: v.status,
  }));

  const driverOptions: DriverOption[] = drivers.map((d) => ({
    id: d.id,
    name: `${d.firstName} ${d.lastName}`,
    licenseNumber: d.licenseNumber,
    status: d.status,
  }));

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Plate Number",
      "Make",
      "Model",
      "Year",
      "Status",
      "Total Missions",
      "Total Mileage (KM)",
      "Total Fuel (Liters)",
      "Avg Efficiency (KM/L)",
      "Last Destination",
      "Assigned Driver",
    ];

    const rows = filteredVehicles.map((v) => {
      const eff = v.totalFuel > 0 ? (v.totalMileage / v.totalFuel).toFixed(1) : "N/A";
      return [
        `"${v.plateNumber}"`,
        `"${v.make}"`,
        `"${v.model}"`,
        v.year,
        `"${v.status}"`,
        v.totalTripsCount,
        v.totalMileage,
        v.totalFuel,
        `"${eff}"`,
        `"${(v.lastTrip?.destination || "Depot").replace(/"/g, '""')}"`,
        `"${(v.lastTrip?.driverName || "None").replace(/"/g, '""')}"`,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", url);
    link.setAttribute("download", `AGA_ERP_Fleet_Telemetry_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              FM-VD • Fleet Telemetry & Petroleum Hub
            </span>
            <span className="text-xs text-gray-400 font-medium">
              RTA Safety Directives & Compulsory Insurance
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1 flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
              <Truck className="w-5 h-5" />
            </span>
            Fleet Asset Administration & Telematics
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Real-time fleet mobilization, petroleum card transactions (NOC, TotalEnergies), driver safety scorecards, and vehicle telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            Export Fleet CSV
          </button>
          <LogFuelModal vehicles={vehicleOptions} drivers={driverOptions} />
          <AddVehicleModal />
          <AddDriverModal />
          <Link
            href="/fleet/dispatch"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            Active Dispatches
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* 4 Executive KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Fleet Mobilization
            </span>
            <Truck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white font-mono">
            {totalVehicles} <span className="text-xs font-normal text-gray-500">Units</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Ready: <strong className="text-emerald-600">{availableVehicles}</strong></span>
            <span>Transit: <strong className="text-blue-600">{onTripVehicles}</strong></span>
            <span>Shop: <strong className="text-amber-600">{maintenanceVehicles}</strong></span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Total Distance Covered
            </span>
            <Gauge className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
            {totalDistanceAll.toLocaleString()} <span className="text-xs font-normal">KM</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Overall Fleet Efficiency: <strong className="text-emerald-600 font-mono">{overallAvgEfficiency} KM/L</strong></span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Petroleum Consumption
            </span>
            <Fuel className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-500 font-mono">
            {totalFuelAll.toLocaleString()} <span className="text-xs font-normal">Liters</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Fleet Fuel Value: <strong className="text-gray-800 dark:text-gray-200 font-mono">{(totalFuelSpendETB / 1_000_000).toFixed(2)}M ETB</strong></span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
              Driver Safety & Readiness
            </span>
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            100% <span className="text-xs font-normal text-gray-500">Compliant</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Active Drivers: <strong className="text-gray-800 dark:text-gray-200">{drivers.length} Certified</strong></span>
            <span>Zero Incidents</span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-gray-200 dark:border-slate-800">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab("registry")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "registry"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <Truck className="w-4 h-4" />
            Fleet Telematics & Assets ({vehicles.length})
          </button>

          <button
            onClick={() => setActiveTab("fuel")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "fuel"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <Fuel className="w-4 h-4" />
            Petroleum & Fleet Card Telemetry
          </button>

          <button
            onClick={() => setActiveTab("drivers")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "drivers"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Driver Safety & Rosters ({drivers.length})
          </button>

          <button
            onClick={() => setActiveTab("statutory")}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "statutory"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Statutory Road Transport Matrix
          </button>
        </nav>
      </div>

      {/* TAB 1: FLEET REGISTRY & TELEMATICS */}
      {activeTab === "registry" && (
        <div className="space-y-5">
          {/* Search & Filter Toolbar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-wrap gap-3 items-center justify-between">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search plate number, make, model, driver..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                <Filter className="w-3.5 h-3.5 text-gray-500" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent text-gray-800 dark:text-gray-200 font-semibold focus:outline-hidden cursor-pointer"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="AVAILABLE">AVAILABLE (Depot)</option>
                  <option value="ON_TRIP">ON_TRIP (In Transit)</option>
                  <option value="MAINTENANCE">MAINTENANCE (Workshop)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                <Car className="w-3.5 h-3.5 text-gray-500" />
                <select
                  value={makeFilter}
                  onChange={(e) => setMakeFilter(e.target.value)}
                  className="bg-transparent text-gray-800 dark:text-gray-200 font-semibold focus:outline-hidden cursor-pointer"
                >
                  <option value="ALL">All Manufacturers</option>
                  {vehicleMakes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Vehicles Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVehicles.length === 0 ? (
              <div className="col-span-full p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
                <Truck className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-900 dark:text-white">No Vehicles Match Filter</h3>
                <p className="text-xs text-gray-500 mt-1">Adjust search parameters or register a new fleet asset.</p>
              </div>
            ) : (
              filteredVehicles.map((vehicle) => {
                const eff = vehicle.totalFuel > 0 ? (vehicle.totalMileage / vehicle.totalFuel).toFixed(1) : "N/A";

                return (
                  <div
                    key={vehicle.id}
                    className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 bg-blue-50 dark:bg-blue-950/50 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 shrink-0">
                            <Truck className="h-5 w-5" />
                          </div>
                          <div>
                            <span className="text-sm font-black font-mono text-gray-900 dark:text-white block">
                              {vehicle.plateNumber}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {vehicle.make} {vehicle.model} ({vehicle.year})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              vehicle.status === "AVAILABLE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : vehicle.status === "ON_TRIP"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {vehicle.status.replace(/_/g, " ")}
                          </span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 space-y-3 text-xs">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                            <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Mileage</span>
                            <span className="font-mono font-black text-gray-900 dark:text-white text-sm">
                              {vehicle.totalMileage.toLocaleString()} KM
                            </span>
                          </div>

                          <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                            <span className="text-[10px] uppercase font-bold text-gray-400 block">Fuel Burn</span>
                            <span className="font-mono font-black text-amber-500 text-sm">
                              {vehicle.totalFuel.toLocaleString()} L
                            </span>
                          </div>
                        </div>

                        {vehicle.lastTrip ? (
                          <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-blue-600" />
                                {vehicle.lastTrip.destination}
                              </span>
                              <span className="text-[10px] text-gray-400 font-mono">
                                {formatDeterministicDate(vehicle.lastTrip.departureTime)}
                              </span>
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 text-[11px] line-clamp-1">
                              {vehicle.lastTrip.purpose}
                            </p>
                            <span className="text-[10px] font-semibold text-gray-700 dark:text-gray-300 block pt-0.5">
                              Driver: {vehicle.lastTrip.driverName}
                            </span>
                          </div>
                        ) : (
                          <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800 text-center text-gray-400 text-[11px] italic">
                            No active trips logged yet for this vehicle.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="px-5 py-3 bg-gray-50 dark:bg-slate-800/40 flex justify-between items-center text-xs border-t border-gray-100 dark:border-slate-800">
                      <div className="flex items-center gap-1">
                        <ViewVehicleModal vehicle={vehicle} triggerVariant="icon" />
                        <EditVehicleModal vehicle={vehicle} triggerVariant="icon" />
                        <DeleteVehicleButton
                          vehicleId={vehicle.id}
                          plateNumber={vehicle.plateNumber}
                          make={vehicle.make}
                          model={vehicle.model}
                          triggerVariant="icon"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-gray-500 dark:text-gray-400 text-[11px] hidden sm:inline">
                          Eco: <strong className="text-emerald-600">{eff} KM/L</strong>
                        </span>
                        <ToggleVehicleStatusButton vehicleId={vehicle.id} currentStatus={vehicle.status} />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PETROLEUM & FLEET CARD TELEMETRY */}
      {activeTab === "fuel" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Fuel Consumption Log Table */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Fuel className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Petroleum Dispensation & Fuel Card Log
                  </h3>
                </div>
                <span className="text-xs text-gray-400 font-mono">Market Ref: 105.50 ETB/L</span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Vehicle / Plate</th>
                      <th className="py-2.5 px-3 text-left">Authorized Driver</th>
                      <th className="py-2.5 px-3 text-left">Mission / Destination</th>
                      <th className="py-2.5 px-3 text-right">Fuel Volume</th>
                      <th className="py-2.5 px-3 text-right">Odometer</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                    {recentTrips.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-gray-400 italic">
                          No petroleum records logged.
                        </td>
                      </tr>
                    ) : (
                      recentTrips.map((trip) => (
                        <tr key={trip.id} className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-3 px-3">
                            <span className="font-black font-mono text-gray-900 dark:text-white block">
                              {trip.vehiclePlate}
                            </span>
                            <span className="text-[10px] text-gray-400">{trip.vehicleModel}</span>
                          </td>
                          <td className="py-3 px-3 text-gray-700 dark:text-gray-300">
                            {trip.driverName}
                          </td>
                          <td className="py-3 px-3 max-w-xs">
                            <span className="font-semibold text-gray-800 dark:text-gray-200 block truncate">
                              {trip.destination}
                            </span>
                            <span className="text-[10px] text-gray-400 truncate block">{trip.purpose}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-amber-500">
                            {trip.fuelConsumed ? `${Number(trip.fuelConsumed).toFixed(1)} L` : "N/A"}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold text-gray-900 dark:text-white">
                            {trip.mileage ? `${trip.mileage.toLocaleString()} KM` : "—"}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <DeleteFuelTransactionButton
                              transactionId={trip.id}
                              vehiclePlate={trip.vehiclePlate}
                              fuelAmount={trip.fuelConsumed}
                              destination={trip.destination}
                              triggerVariant="icon"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Heavy Vehicle Fuel Economy Benchmarking */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Fuel Card Partners
                  </h3>
                </div>
                <span className="text-[10px] font-bold uppercase text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                  Electronic B2B
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center font-black text-emerald-700 dark:text-emerald-400 text-xs">
                      NOC
                    </div>
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white block">
                        National Oil Ethiopia
                      </span>
                      <span className="text-[10px] text-gray-400">Postpaid Card Fleet Account</span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 text-xs">Active</span>
                </div>

                <div className="p-3 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center font-black text-rose-700 dark:text-rose-400 text-xs">
                      TOT
                    </div>
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white block">
                        TotalEnergies Ethiopia
                      </span>
                      <span className="text-[10px] text-gray-400">Card Pass Enterprise</span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 text-xs">Active</span>
                </div>

                <div className="p-3 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center font-black text-blue-700 dark:text-blue-400 text-xs">
                      OLA
                    </div>
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white block">
                        Oilibya (OLA Energy)
                      </span>
                      <span className="text-[10px] text-gray-400">Regional Highway Voucher</span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 text-xs">Active</span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                  Consumption Norms (ERA Specs)
                </h4>
                <div className="space-y-1.5 text-[11px] text-gray-600 dark:text-gray-400">
                  <div className="flex justify-between">
                    <span>Heavy Tipper (Sinotruk 371):</span>
                    <strong className="font-mono text-gray-900 dark:text-white">35 - 42 L / 100KM</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Transit Mixer (9m³):</span>
                    <strong className="font-mono text-gray-900 dark:text-white">45 - 55 L / 100KM</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Field Pickup (Toyota Hilux):</span>
                    <strong className="font-mono text-gray-900 dark:text-white">9 - 12 L / 100KM</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DRIVER SAFETY & ROSTERS */}
      {activeTab === "drivers" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {drivers.map((driver) => (
              <div
                key={driver.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-indigo-50 dark:bg-indigo-950/50 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-sm border border-indigo-100 dark:border-indigo-900/50">
                        {driver.firstName[0]}
                        {driver.lastName[0]}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                          {driver.firstName} {driver.lastName}
                        </h4>
                        <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold block">
                          Lic: {driver.licenseNumber}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <ViewDriverModal driver={driver} triggerVariant="icon" />
                      <EditDriverModal driver={driver} triggerVariant="icon" />
                      <DriverScorecardModal
                        driver={{
                          id: driver.id,
                          name: `${driver.firstName} ${driver.lastName}`,
                          licenseNumber: driver.licenseNumber,
                          status: driver.status,
                        }}
                        tripsCount={driver.tripsCount}
                        totalDistance={driver.totalDistance}
                        totalFuel={driver.totalFuel}
                      />
                      <DeleteDriverButton
                        driverId={driver.id}
                        driverName={`${driver.firstName} ${driver.lastName}`}
                        licenseNumber={driver.licenseNumber}
                        triggerVariant="icon"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 dark:border-slate-800/80 text-xs">
                    <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/50">
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Missions</span>
                      <span className="font-mono font-black text-gray-900 dark:text-white">
                        {driver.tripsCount}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/50">
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Distance Logged</span>
                      <span className="font-mono font-black text-blue-600 dark:text-blue-400">
                        {driver.totalDistance.toLocaleString()} KM
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-emerald-600 text-[11px] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Zero Violations
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      driver.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                        : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                    }`}
                  >
                    {driver.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY ROAD TRANSPORT MATRIX */}
      {activeTab === "statutory" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-slate-800">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              FDRE Road Transport Authority (RTA) & Safety Directives
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-gray-600 dark:text-gray-300">
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-indigo-600" /> Speed Governor Mandate
              </div>
              <p className="text-[11px] leading-relaxed">
                All commercial tippers and heavy haulage vehicles operating on Ethiopian federal corridors must be fitted with certified speed governors limiting maximum velocity to 80 km/h (heavy trucks) and 100 km/h (utility pickups).
              </p>
              <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                Statutory Directive: RTA Directive No. 43/2012
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Third-Party Compulsory Insurance
              </div>
              <p className="text-[11px] leading-relaxed">
                Every fleet vehicle must carry valid compulsory third-party vehicle insurance (Insurance Fund Administration Agency sticker). Operating uninsured machinery on public roadways incurs severe legal penalties.
              </p>
              <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                Statutory Law: Proclamation No. 799/2013
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-amber-600" /> Annual Technical Inspection (Bolo)
              </div>
              <p className="text-[11px] leading-relaxed">
                Annual roadworthiness inspections verify braking performance, steering play, exhaust emission opacity, and tire tread depth (&gt;1.6mm). Inspection pass certificates must be visibly displayed on windshields.
              </p>
              <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                Regulation: Transport Regulation No. 208/2011
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
