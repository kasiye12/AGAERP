"use client";

import React, { useState, useTransition } from "react";
import {
  logFuelTransaction,
  updateDriverStatus,
  updateVehicleStatus,
  updateVehicle,
  deleteVehicle,
  updateDriver,
  deleteDriver,
  deleteFuelTransaction,
} from "./actions";
import {
  Fuel,
  CreditCard,
  Plus,
  Truck,
  UserCheck,
  MapPin,
  Gauge,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Car,
  ShieldCheck,
  Award,
  FileText,
  Activity,
  Eye,
  Edit3,
  Trash2,
  Loader2,
  AlertTriangle,
  Navigation,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface VehicleOption {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
  status: string;
}

export interface DriverOption {
  id: string;
  name: string;
  licenseNumber: string;
  status: string;
}

export function LogFuelModal({
  vehicles,
  drivers,
}: {
  vehicles: VehicleOption[];
  drivers: DriverOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [liters, setLiters] = useState<number>(120);
  const [unitPrice, setUnitPrice] = useState<number>(105.5);

  const totalCost = (liters * unitPrice).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("liters", liters.toString());
    formData.append("pricePerLiter", unitPrice.toString());

    const res = await logFuelTransaction(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to log fuel transaction.");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition cursor-pointer"
      >
        <Fuel className="w-3.5 h-3.5" />
        Log Petroleum Dispensation
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-200 dark:border-emerald-800">
                  <Fuel className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Log Petroleum Refill</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Fleet card transaction voucher (NOC, TotalEnergies, Oilibya)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Target Vehicle *
                  </label>
                  <select
                    name="vehicleId"
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plateNumber} ({v.make} {v.model})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Authorized Driver *
                  </label>
                  <select
                    name="driverId"
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.licenseNumber})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Petroleum Card Provider
                  </label>
                  <select
                    name="provider"
                    defaultValue="National Oil Ethiopia (NOC)"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="National Oil Ethiopia (NOC)">National Oil Ethiopia (NOC)</option>
                    <option value="TotalEnergies Marketing Ethiopia">TotalEnergies Ethiopia</option>
                    <option value="Oilibya (OLA Energy)">Oilibya (OLA Energy)</option>
                    <option value="Yetebaberut Beherawi Petroleum (YBP)">Yetebaberut (YBP)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Voucher / Slip Number *
                  </label>
                  <input
                    type="text"
                    name="voucherNumber"
                    required
                    placeholder="e.g. NOC-VC-99124"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Fuel Type
                  </label>
                  <select
                    name="fuelType"
                    defaultValue="DIESEL_AGO"
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="DIESEL_AGO">Diesel (AGO)</option>
                    <option value="BENZENE_MGR">Benzene (MGR)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Volume (Liters)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={liters}
                    onChange={(e) => setLiters(parseFloat(e.target.value) || 0)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Price/Liter (ETB)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5">
                    Odometer Reading (KM)
                  </label>
                  <input
                    type="number"
                    name="odometer"
                    placeholder="e.g. 142580"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 flex flex-col justify-center">
                  <span className="text-[10px] font-bold uppercase text-gray-400">Total Purchase Cost</span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    {totalCost} ETB
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl shadow-xs font-semibold text-xs transition cursor-pointer"
                >
                  {loading ? "Recording..." : "Record Petroleum Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DriverScorecardModal({
  driver,
  tripsCount,
  totalDistance,
  totalFuel,
}: {
  driver: {
    id: string;
    name: string;
    licenseNumber: string;
    status: string;
  };
  tripsCount: number;
  totalDistance: number;
  totalFuel: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const avgEfficiency = totalFuel > 0 ? (totalDistance / totalFuel).toFixed(1) : "N/A";

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
        title="Driver Telematics & Safety Scorecard"
      >
        <Award className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                  Driver Safety Roster
                </span>
                <h3 className="text-xl font-black mt-1">{driver.name}</h3>
                <p className="text-xs text-gray-500 font-mono">
                  Ethiopian Driving License: {driver.licenseNumber}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 text-xs">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Missions</span>
                  <span className="text-xl font-black text-gray-900 dark:text-white font-mono mt-0.5 block">
                    {tripsCount}
                  </span>
                  <span className="text-[10px] text-gray-500">Missions dispatched</span>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 text-xs">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Distance</span>
                  <span className="text-xl font-black text-blue-600 dark:text-blue-400 font-mono mt-0.5 block">
                    {totalDistance.toLocaleString()} KM
                  </span>
                  <span className="text-[10px] text-gray-500">Recorded mileage</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 text-xs">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Fuel Consumed</span>
                  <span className="text-xl font-black text-amber-500 font-mono mt-0.5 block">
                    {totalFuel.toLocaleString()} L
                  </span>
                  <span className="text-[10px] text-gray-500">AGO / MGR</span>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 text-xs">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Efficiency Rating</span>
                  <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5 block">
                    {avgEfficiency} KM/L
                  </span>
                  <span className="text-[10px] text-emerald-600 font-medium">Optimal Eco-Drive</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4" /> Zero-Accident Safety Record
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-[11px] leading-relaxed">
                  Driver maintains a spotless safety record compliant with FDRE Road Transport Authority safety directives and speed governor guidelines.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-5 border-t border-gray-100 dark:border-slate-800 mt-5">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Close Scorecard
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ToggleVehicleStatusButton({
  vehicleId,
  currentStatus,
}: {
  vehicleId: string;
  currentStatus: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleToggle(targetStatus: string) {
    setLoading(true);
    const formData = new FormData();
    formData.append("vehicleId", vehicleId);
    formData.append("status", targetStatus);

    await updateVehicleStatus(formData);
    setLoading(false);
  }

  return (
    <div className="flex items-center gap-1">
      {currentStatus !== "AVAILABLE" && (
        <button
          onClick={() => handleToggle("AVAILABLE")}
          disabled={loading}
          className="px-2 py-1 text-[10px] font-bold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 hover:bg-emerald-100 transition cursor-pointer"
          title="Mark Available"
        >
          Set Available
        </button>
      )}
      {currentStatus !== "MAINTENANCE" && (
        <button
          onClick={() => handleToggle("MAINTENANCE")}
          disabled={loading}
          className="px-2 py-1 text-[10px] font-bold rounded bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 hover:bg-amber-100 transition cursor-pointer"
          title="Mark Maintenance"
        >
          Workshop
        </button>
      )}
    </div>
  );
}

export function ViewVehicleModal({
  vehicle,
  triggerVariant = "icon",
}: {
  vehicle: {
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
  };
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const eff = vehicle.totalFuel > 0 ? (vehicle.totalMileage / vehicle.totalFuel).toFixed(1) : "N/A";
  const l100 = vehicle.totalFuel > 0 && vehicle.totalMileage > 0
    ? ((vehicle.totalFuel / vehicle.totalMileage) * 100).toFixed(1)
    : "N/A";

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="View Vehicle Telematics Dossier"
        >
          <Eye className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 hover:bg-blue-100 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 border border-blue-200 dark:border-blue-900">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-gray-900 dark:text-white">
                      {vehicle.plateNumber}
                    </span>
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
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {vehicle.make} {vehicle.model} &bull; Model Year {vehicle.year}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 mt-4 text-xs">
              {/* Telemetry Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 dark:bg-slate-800/60 p-3 rounded-xl border border-gray-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Total Distance</span>
                  <span className="font-mono font-black text-gray-900 dark:text-white text-sm">
                    {vehicle.totalMileage.toLocaleString()} KM
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Fuel Consumed</span>
                  <span className="font-mono font-black text-amber-500 text-sm">
                    {vehicle.totalFuel.toLocaleString()} L
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Economy Rate</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    {eff} KM/L
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Standard Burn</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                    {l100} L/100K
                  </span>
                </div>
              </div>

              {/* Total Dispatches */}
              <div className="p-3 bg-white dark:bg-slate-800/40 rounded-xl border border-gray-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">Total Freight & Transit Missions:</span>
                <span className="font-mono font-black text-indigo-600 dark:text-indigo-400 text-sm">
                  {vehicle.totalTripsCount} Trips Dispatched
                </span>
              </div>

              {/* Latest Trip Information */}
              <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 space-y-2">
                <span className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  <Navigation className="w-4 h-4 text-blue-600" />
                  Latest Dispatch Record
                </span>
                {vehicle.lastTrip ? (
                  <div className="space-y-1 text-gray-600 dark:text-gray-300">
                    <div className="flex justify-between">
                      <span>Destination Site:</span>
                      <strong className="text-gray-900 dark:text-white flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-500" />
                        {vehicle.lastTrip.destination}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Mission Scope:</span>
                      <strong className="text-gray-900 dark:text-white truncate max-w-xs">{vehicle.lastTrip.purpose}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Assigned Driver:</span>
                      <strong className="text-gray-900 dark:text-white">{vehicle.lastTrip.driverName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Departure Timestamp:</span>
                      <strong className="font-mono text-gray-900 dark:text-white">
                        {formatDeterministicDate(vehicle.lastTrip.departureTime)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Project Site:</span>
                      <strong className="text-indigo-600 dark:text-indigo-400">{vehicle.lastTrip.projectName || "Central Depot / General"}</strong>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-400 italic">No missions logged yet for this vehicle.</p>
                )}
              </div>

              {/* Roadworthiness & RTA Directives */}
              <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  FDRE Road Transport Authority Compliance
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-600 dark:text-gray-300">
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Speed Governor Certified
                  </div>
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Compulsory 3rd Party Insured
                  </div>
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Annual Bolo Valid
                  </div>
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Emission Opacity Passed
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditVehicleModal({
  vehicle,
  triggerVariant = "icon",
}: {
  vehicle: {
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    status: string;
  };
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateVehicle(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to update vehicle.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Edit Vehicle Details"
        >
          <Edit3 className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 hover:bg-amber-100 transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Car className="w-4 h-4 text-blue-600" />
                Edit Vehicle ({vehicle.plateNumber})
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <input type="hidden" name="vehicleId" value={vehicle.id} />

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  License Plate Number *
                </label>
                <input
                  type="text"
                  name="plateNumber"
                  required
                  defaultValue={vehicle.plateNumber}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Make / Manufacturer *
                  </label>
                  <input
                    type="text"
                    name="make"
                    required
                    defaultValue={vehicle.make}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Model & Class *
                  </label>
                  <input
                    type="text"
                    name="model"
                    required
                    defaultValue={vehicle.model}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Manufacturing Year *
                  </label>
                  <input
                    type="number"
                    name="year"
                    required
                    min="1980"
                    max="2035"
                    defaultValue={vehicle.year}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Fleet Operational Status
                  </label>
                  <select
                    name="status"
                    defaultValue={vehicle.status}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="AVAILABLE">AVAILABLE (Depot)</option>
                    <option value="ON_TRIP">ON_TRIP (In Transit)</option>
                    <option value="MAINTENANCE">MAINTENANCE (Workshop)</option>
                    <option value="RETIRED">RETIRED (Scrapped)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteVehicleButton({
  vehicleId,
  plateNumber,
  make,
  model,
  triggerVariant = "icon",
}: {
  vehicleId: string;
  plateNumber: string;
  make: string;
  model: string;
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteVehicle(vehicleId);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to delete vehicle.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Delete Fleet Vehicle"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-100 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Fleet Vehicle?
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  {plateNumber} • {make} {model}
                </p>
              </div>
            </div>

            <div className="space-y-3 mt-4 text-xs text-gray-600 dark:text-gray-300">
              <p>
                Are you sure you want to delete vehicle <strong>{plateNumber}</strong> from the fleet register?
              </p>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-300 space-y-1">
                <strong>Statutory Audit Note:</strong>
                <p className="text-[11px] leading-relaxed">
                  Vehicles with completed freight waybills or maintenance job cards cannot be hard-deleted. Consider setting their status to <strong>RETIRED</strong> to preserve dispatch history.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-5 py-2 font-medium rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 disabled:opacity-50"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Deletion
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewDriverModal({
  driver,
  triggerVariant = "icon",
}: {
  driver: {
    id: string;
    licenseNumber: string;
    firstName: string;
    lastName: string;
    status: string;
    tripsCount: number;
    totalDistance: number;
    totalFuel: number;
  };
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const avgEfficiency = driver.totalFuel > 0 ? (driver.totalDistance / driver.totalFuel).toFixed(1) : "N/A";

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="View Driver Safety Dossier"
        >
          <Eye className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 hover:bg-blue-100 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 bg-indigo-50 dark:bg-indigo-950/50 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-black text-sm border border-indigo-100 dark:border-indigo-900/50">
                  {driver.firstName[0]}{driver.lastName[0]}
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    {driver.firstName} {driver.lastName}
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Lic: {driver.licenseNumber}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Missions</span>
                  <span className="text-lg font-black text-gray-900 dark:text-white font-mono mt-0.5 block">
                    {driver.tripsCount}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Distance Logged</span>
                  <span className="text-lg font-black text-blue-600 dark:text-blue-400 font-mono mt-0.5 block">
                    {driver.totalDistance.toLocaleString()} KM
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Fuel Consumed</span>
                  <span className="text-lg font-black text-amber-500 font-mono mt-0.5 block">
                    {driver.totalFuel.toLocaleString()} L
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Economy Rating</span>
                  <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5 block">
                    {avgEfficiency} KM/L
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4" /> Spotless Safety Record
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-[11px] leading-relaxed">
                  Certified commercial driver with zero recorded speed governor or cargo loss incidents.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditDriverModal({
  driver,
  triggerVariant = "icon",
}: {
  driver: {
    id: string;
    firstName: string;
    lastName: string;
    licenseNumber: string;
    status: string;
  };
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateDriver(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to update driver profile.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Edit Driver Profile"
        >
          <Edit3 className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 hover:bg-amber-100 transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Edit Driver Profile
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <input type="hidden" name="driverId" value={driver.id} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    required
                    defaultValue={driver.firstName}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    required
                    defaultValue={driver.lastName}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Driving License Number *
                </label>
                <input
                  type="text"
                  name="licenseNumber"
                  required
                  defaultValue={driver.licenseNumber}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Driver Duty Status
                </label>
                <select
                  name="status"
                  defaultValue={driver.status}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                >
                  <option value="ACTIVE">ACTIVE (On Duty)</option>
                  <option value="ON_LEAVE">ON_LEAVE (Authorized Leave)</option>
                  <option value="SUSPENDED">SUSPENDED (Safety Review)</option>
                  <option value="TERMINATED">TERMINATED (Inactive)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Driver
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteDriverButton({
  driverId,
  driverName,
  licenseNumber,
  triggerVariant = "icon",
}: {
  driverId: string;
  driverName: string;
  licenseNumber: string;
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteDriver(driverId);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to delete driver.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Delete Driver Profile"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-100 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Driver Profile?
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  {driverName} • License: {licenseNumber}
                </p>
              </div>
            </div>

            <div className="space-y-3 mt-4 text-xs text-gray-600 dark:text-gray-300">
              <p>
                Are you sure you want to permanently delete driver <strong>{driverName}</strong> from the fleet roster?
              </p>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-300 space-y-1">
                <strong>Statutory Notice:</strong>
                <p className="text-[11px] leading-relaxed">
                  Drivers with historical dispatch records cannot be hard deleted. Change status to <strong>TERMINATED</strong> instead to preserve safety audit history.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-5 py-2 font-medium rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 disabled:opacity-50"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Deletion
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteFuelTransactionButton({
  transactionId,
  vehiclePlate,
  fuelAmount,
  destination,
  triggerVariant = "icon",
}: {
  transactionId: string;
  vehiclePlate: string;
  fuelAmount?: number | null;
  destination?: string;
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteFuelTransaction(transactionId);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to delete fuel transaction.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Delete Petroleum Refill Record"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-100 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Petroleum Record?
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  {vehiclePlate} {fuelAmount ? `• ${fuelAmount} Liters` : ""}
                </p>
              </div>
            </div>

            <div className="space-y-3 mt-4 text-xs text-gray-600 dark:text-gray-300">
              <p>
                Are you sure you want to delete this fuel dispensation record for vehicle <strong>{vehiclePlate}</strong>?
              </p>
              {destination && (
                <p className="text-[11px] text-gray-500">
                  Transaction: {destination}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-5 py-2 font-medium rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 disabled:opacity-50"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Deletion
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

