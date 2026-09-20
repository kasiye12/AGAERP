"use client";

import React, { useState } from "react";
import {
  logFuelTransaction,
  updateDriverStatus,
  updateVehicleStatus,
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
} from "lucide-react";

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
