"use client";

import { useState, useTransition } from "react";
import {
  Truck,
  Plus,
  X,
  Loader2,
  Calendar,
  MapPin,
  Fuel,
  Gauge,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Car,
  Eye,
  Edit3,
  Trash2,
  Building2,
  Clock,
  ShieldCheck,
  FileText,
  AlertTriangle,
} from "lucide-react";
import {
  createDispatchRequest,
  completeTrip,
  registerVehicle,
  registerDriver,
  updateDispatchRequest,
  deleteDispatchRequest,
} from "./actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";
import { formatDeterministicDateTime } from "@/lib/dateUtils";

export interface VehicleItem {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
  status: string;
  year?: number;
}

export interface DriverItem {
  id: string;
  name: string;
  license: string;
  status: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  code: string;
}

export interface DispatchTripItem {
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

export function NewDispatchButton({
  vehicles,
  drivers,
  projects,
}: {
  vehicles: VehicleItem[];
  drivers: DriverItem[];
  projects: ProjectItem[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createDispatchRequest(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to dispatch vehicle.");
      }
    });
  };

  const availableVehicles = vehicles.filter((v) => v.status === "AVAILABLE");

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    availableVehicles[0]?.id || ""
  );
  const [selectedDriverId, setSelectedDriverId] = useState<string>(
    drivers[0]?.id || ""
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>("NONE");

  const vehicleOptions: SelectOption[] = vehicles.map((v) => {
    const isAvail = v.status === "AVAILABLE";
    return {
      value: v.id,
      label: `${v.plateNumber} • ${v.make} ${v.model}`,
      subLabel: `Status: ${v.status} ${!isAvail ? "(Unavailable)" : "(Ready for Dispatch)"}`,
      badge: v.status,
      badgeColor: isAvail ? "emerald" : "red",
    };
  });

  const driverOptions: SelectOption[] = drivers.map((d) => ({
    value: d.id,
    label: d.name,
    subLabel: `License: ${d.license} • Status: ${d.status}`,
    badge: d.status,
    badgeColor: d.status === "ACTIVE" ? "emerald" : "slate",
  }));

  const projectOptions: SelectOption[] = [
    {
      value: "NONE",
      label: "-- General / HQ / Central Workshop --",
      badge: "HQ",
      badgeColor: "slate",
    },
    ...projects.map((p) => ({
      value: p.id,
      label: `[${p.code}] ${p.name}`,
      badge: p.code,
      badgeColor: "blue" as const,
    })),
  ];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
      >
        <Plus className="w-4 h-4" />
        New Dispatch Request
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Vehicle Dispatch Authorization (FM-VD)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Assign vehicle, certified driver, destination & mission
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {/* Vehicle Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Assigned Fleet Vehicle *
                </label>
                <SearchableSelect
                  name="vehicleId"
                  value={selectedVehicleId}
                  onChange={setSelectedVehicleId}
                  options={vehicleOptions}
                  placeholder="Search vehicle by plate or make/model..."
                  required
                />
                {availableVehicles.length === 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> All vehicles currently dispatched or in maintenance.
                  </p>
                )}
              </div>

              {/* Driver Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Designated Driver *
                </label>
                <SearchableSelect
                  name="driverId"
                  value={selectedDriverId}
                  onChange={setSelectedDriverId}
                  options={driverOptions}
                  placeholder="Search driver by name or license..."
                  required
                />
              </div>

              {/* Associated Project (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Associated Project Site
                </label>
                <SearchableSelect
                  name="projectId"
                  value={selectedProjectId}
                  onChange={setSelectedProjectId}
                  options={projectOptions}
                  placeholder="Select or search project site..."
                />
              </div>

              {/* Destination & Purpose */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Destination Location *
                  </label>
                  <input
                    type="text"
                    name="destination"
                    required
                    placeholder="e.g. Megenagna Terminal, Debre Birhan Quarry"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Trip Departure Time
                  </label>
                  <input
                    type="datetime-local"
                    name="departureTime"
                    defaultValue={new Date().toISOString().slice(0, 16)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Trip Purpose / Transport Scope *
                </label>
                <textarea
                  name="purpose"
                  required
                  rows={2}
                  placeholder="e.g. Transport 10m³ ready-mix concrete for Pier P-4, or transfer spare parts to site store"
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Authorize Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function CompleteTripButton({
  tripId,
  vehiclePlate,
  departureTime,
}: {
  tripId: string;
  vehiclePlate: string;
  departureTime: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [mileage, setMileage] = useState("");
  const [fuel, setFuel] = useState("");

  const dist = parseFloat(mileage);
  const liters = parseFloat(fuel);
  let kmPerLiter = "-";
  let lPer100Km = "-";

  if (dist > 0 && liters > 0) {
    kmPerLiter = (dist / liters).toFixed(1);
    lPer100Km = ((liters / dist) * 100).toFixed(1);
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await completeTrip(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to log trip arrival.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        Complete Trip
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Trip Completion & Return Log
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Vehicle: {vehiclePlate} • Departed {departureTime}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <input type="hidden" name="tripId" value={tripId} />

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Actual Arrival Date & Time *
                </label>
                <input
                  type="datetime-local"
                  name="arrivalTime"
                  required
                  defaultValue={new Date().toISOString().slice(0, 16)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-blue-500" />
                    Distance (KM) *
                  </label>
                  <input
                    type="number"
                    name="mileage"
                    min="1"
                    step="1"
                    required
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    placeholder="e.g. 145"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
                    <Fuel className="w-3.5 h-3.5 text-amber-500" />
                    Fuel Consumed (L) *
                  </label>
                  <input
                    type="number"
                    name="fuelConsumed"
                    min="0.5"
                    step="0.5"
                    required
                    value={fuel}
                    onChange={(e) => setFuel(e.target.value)}
                    placeholder="e.g. 38.5"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Live Efficiency Indicator */}
              {dist > 0 && liters > 0 && (
                <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 p-3 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 block">
                      Fuel Economy Rate
                    </span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {kmPerLiter} KM / Liter
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 block">
                      Standard Metric
                    </span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {lPer100Km} L / 100 KM
                    </span>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Arrival & Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AddVehicleModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await registerVehicle(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to register vehicle.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-xs shadow-xs transition-colors"
      >
        <Car className="w-4 h-4 text-blue-600" />
        Add Vehicle
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Car className="w-4 h-4 text-blue-600" />
                Register New Fleet Vehicle
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  License Plate Number *
                </label>
                <input
                  type="text"
                  name="plateNumber"
                  required
                  placeholder="e.g. ET-3-58291"
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Manufacturer / Make *
                  </label>
                  <input
                    type="text"
                    name="make"
                    required
                    placeholder="e.g. Sinotruk, Toyota, Isuzu"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Model & Class *
                  </label>
                  <input
                    type="text"
                    name="model"
                    required
                    placeholder="e.g. Howo 371 Tipper, Hilux D/C"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Manufacturing Year *
                </label>
                <input
                  type="number"
                  name="year"
                  required
                  min="1990"
                  max="2030"
                  defaultValue="2022"
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Register Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AddDriverModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await registerDriver(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to register driver.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-xs shadow-xs transition-colors"
      >
        <UserCheck className="w-4 h-4 text-emerald-600" />
        Add Driver
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Register Certified Fleet Driver
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    required
                    placeholder="e.g. Dawit"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    required
                    placeholder="e.g. Kebede"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Commercial Driving License Number *
                </label>
                <input
                  type="text"
                  name="licenseNumber"
                  required
                  placeholder="e.g. DL-ETH-55104"
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Register Driver
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewDispatchTripModal({ trip }: { trip: DispatchTripItem }) {
  const [isOpen, setIsOpen] = useState(false);
  const isCompleted = !!trip.arrivalTime;

  const distanceKm = trip.mileage || 0;
  const fuelLiters = trip.fuelConsumed || 0;
  const kmPerLiter = distanceKm > 0 && fuelLiters > 0 ? (distanceKm / fuelLiters).toFixed(2) : null;
  const lPer100Km = distanceKm > 0 && fuelLiters > 0 ? ((fuelLiters / distanceKm) * 100).toFixed(2) : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 border border-gray-200 dark:border-slate-700 transition"
        title="View 360° Dispatch Dossier"
      >
        <Eye className="w-3.5 h-3.5 text-blue-500" />
        <span>View</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 rounded-xl">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      Trip Authorization & Route Dossier
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${
                        isCompleted
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400"
                          : "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-400 animate-pulse"
                      }`}
                    >
                      {isCompleted ? "Completed Mission" : "Active In-Transit"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    Gate Voucher Ref: TR-{trip.id.slice(0, 8).toUpperCase()} • Fleet Logistics Command
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Dossier */}
            <div className="space-y-4 mt-5 text-xs">
              {/* Row 1: Vehicle & Driver cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5 flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-blue-500" />
                    Assigned Fleet Unit
                  </span>
                  <div className="text-sm font-black text-gray-900 dark:text-white font-mono">
                    {trip.vehicle.plateNumber}
                  </div>
                  <div className="text-gray-600 dark:text-gray-300 font-medium">
                    {trip.vehicle.make} {trip.vehicle.model} ({trip.vehicle.year})
                  </div>
                  <div className="mt-2 text-[10px] inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold">
                    Vehicle Status: {trip.vehicle.status}
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                    Certified Commercial Driver
                  </span>
                  <div className="text-sm font-bold text-gray-900 dark:text-white">
                    {trip.driver.firstName} {trip.driver.lastName}
                  </div>
                  <div className="text-gray-600 dark:text-gray-300 font-mono">
                    License: {trip.driver.licenseNumber}
                  </div>
                  <div className="mt-2 text-[10px] inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-semibold">
                    Driver Status: {trip.driver.status}
                  </div>
                </div>
              </div>

              {/* Row 2: Destination, Project & Scope */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    Destination & Associated Project
                  </span>
                  {trip.project && (
                    <span className="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 text-[10px] font-bold font-mono">
                      [{trip.project.code}] {trip.project.name}
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {trip.destination}
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 font-medium">Mission Scope / Cargo: </span>
                  <span className="text-gray-800 dark:text-gray-200">{trip.purpose}</span>
                </div>
              </div>

              {/* Row 3: Chronology & Travel Timestamps */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    Authorized Departure
                  </span>
                  <div className="text-xs font-bold text-gray-900 dark:text-white">
                    {formatDeterministicDateTime(trip.departureTime)}
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    Actual Return / Arrival
                  </span>
                  <div className="text-xs font-bold text-gray-900 dark:text-white">
                    {trip.arrivalTime ? formatDeterministicDateTime(trip.arrivalTime) : "Active In-Transit (Open)"}
                  </div>
                </div>
              </div>

              {/* Row 4: Distance, Fuel & Efficiency Metrics */}
              <div className="p-4 bg-gradient-to-br from-blue-50/70 to-indigo-50/70 dark:from-slate-800 dark:to-slate-800/90 rounded-xl border border-blue-100 dark:border-slate-700 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-400 block flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-blue-600" />
                  Fuel & Distance Performance Telemetry
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-blue-100 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-medium">Distance Traveled</span>
                    <span className="text-sm font-black text-gray-900 dark:text-white">
                      {trip.mileage != null ? `${trip.mileage} KM` : "-"}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-blue-100 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-medium">Fuel Consumed</span>
                    <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                      {trip.fuelConsumed != null ? `${trip.fuelConsumed} L` : "-"}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-blue-100 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-medium">Economy Rate</span>
                    <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                      {kmPerLiter ? `${kmPerLiter} KM/L` : "-"}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-blue-100 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-medium">Standard Consumption</span>
                    <span className="text-sm font-black text-blue-600 dark:text-blue-400">
                      {lPer100Km ? `${lPer100Km} L/100KM` : "-"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Regulatory & Compliance Footnote */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200 dark:border-slate-700/60 flex items-start gap-2.5 text-[11px] text-gray-600 dark:text-gray-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    FDRE Road Transport Authority (Directive No. 43/2012) & Insurance (Proc. No. 799/2013)
                  </span>
                  <p className="mt-0.5">
                    Commercial trip log verified under Ethiopian road safety benchmarks, mandatory third-party liability insurance, and MoREV logistics cost deduction standards.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end pt-4 mt-5 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition"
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

export function EditDispatchTripModal({
  trip,
  vehicles,
  drivers,
  projects,
}: {
  trip: DispatchTripItem;
  vehicles: VehicleItem[];
  drivers: DriverItem[];
  projects: ProjectItem[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(trip.vehicleId);
  const [selectedDriverId, setSelectedDriverId] = useState<string>(trip.driverId);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(trip.projectId || "NONE");

  const [mileage, setMileage] = useState<string>(trip.mileage != null ? String(trip.mileage) : "");
  const [fuelConsumed, setFuelConsumed] = useState<string>(trip.fuelConsumed != null ? String(trip.fuelConsumed) : "");

  const dist = parseFloat(mileage);
  const liters = parseFloat(fuelConsumed);
  let kmPerLiter = "-";
  let lPer100Km = "-";
  if (dist > 0 && liters > 0) {
    kmPerLiter = (dist / liters).toFixed(1);
    lPer100Km = ((liters / dist) * 100).toFixed(1);
  }

  const toInputDateTime = (dateStr?: string | null) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "";
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return "";
    }
  };

  const vehicleOptions: SelectOption[] = vehicles.map((v) => {
    const isAvail = v.status === "AVAILABLE" || v.id === trip.vehicleId;
    return {
      value: v.id,
      label: `${v.plateNumber} • ${v.make} ${v.model}`,
      subLabel: `Status: ${v.status} ${v.id === trip.vehicleId ? "(Current)" : !isAvail ? "(Unavailable)" : "(Available)"}`,
      badge: v.status,
      badgeColor: isAvail ? "emerald" : "red",
    };
  });

  const driverOptions: SelectOption[] = drivers.map((d) => ({
    value: d.id,
    label: d.name,
    subLabel: `License: ${d.license} • Status: ${d.status}`,
    badge: d.status,
    badgeColor: d.status === "ACTIVE" ? "emerald" : "slate",
  }));

  const projectOptions: SelectOption[] = [
    {
      value: "NONE",
      label: "-- General / HQ / Central Workshop --",
      badge: "HQ",
      badgeColor: "slate",
    },
    ...projects.map((p) => ({
      value: p.id,
      label: `[${p.code}] ${p.name}`,
      badge: p.code,
      badgeColor: "blue" as const,
    })),
  ];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateDispatchRequest(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to update trip record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800 transition"
        title="Edit Trip Details"
      >
        <Edit3 className="w-3.5 h-3.5 text-amber-600" />
        <span>Edit</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Dispatch & Route Authorization
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    Trip Ref: TR-{trip.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <input type="hidden" name="tripId" value={trip.id} />

              {/* Vehicle Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Assigned Fleet Vehicle *
                </label>
                <SearchableSelect
                  name="vehicleId"
                  value={selectedVehicleId}
                  onChange={setSelectedVehicleId}
                  options={vehicleOptions}
                  placeholder="Select vehicle..."
                  required
                />
              </div>

              {/* Driver Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Designated Driver *
                </label>
                <SearchableSelect
                  name="driverId"
                  value={selectedDriverId}
                  onChange={setSelectedDriverId}
                  options={driverOptions}
                  placeholder="Select driver..."
                  required
                />
              </div>

              {/* Associated Project */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Associated Project Site
                </label>
                <SearchableSelect
                  name="projectId"
                  value={selectedProjectId}
                  onChange={setSelectedProjectId}
                  options={projectOptions}
                  placeholder="Select project..."
                />
              </div>

              {/* Destination & Purpose */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Destination *
                  </label>
                  <input
                    type="text"
                    name="destination"
                    required
                    defaultValue={trip.destination}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Departure Time *
                  </label>
                  <input
                    type="datetime-local"
                    name="departureTime"
                    required
                    defaultValue={toInputDateTime(trip.departureTime)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Arrival Time (Leave blank if currently In-Transit)
                </label>
                <input
                  type="datetime-local"
                  name="arrivalTime"
                  defaultValue={toInputDateTime(trip.arrivalTime)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-blue-500" />
                    Distance (KM)
                  </label>
                  <input
                    type="number"
                    name="mileage"
                    min="0"
                    step="1"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    placeholder="e.g. 145"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1">
                    <Fuel className="w-3.5 h-3.5 text-amber-500" />
                    Fuel Consumed (L)
                  </label>
                  <input
                    type="number"
                    name="fuelConsumed"
                    min="0"
                    step="0.5"
                    value={fuelConsumed}
                    onChange={(e) => setFuelConsumed(e.target.value)}
                    placeholder="e.g. 38.5"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {dist > 0 && liters > 0 && (
                <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 p-3 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 block">
                      Computed Fuel Economy
                    </span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {kmPerLiter} KM / Liter
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 block">
                      Standard Metric
                    </span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {lPer100Km} L / 100 KM
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Trip Purpose / Transport Scope *
                </label>
                <textarea
                  name="purpose"
                  required
                  rows={2}
                  defaultValue={trip.purpose}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteDispatchTripButton({
  tripId,
  tripSummary,
}: {
  tripId: string;
  tripSummary?: {
    plateNumber: string;
    driverName: string;
    destination: string;
    isCompleted: boolean;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteDispatchRequest(tripId);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to delete trip record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 transition"
        title="Delete Trip Record"
      >
        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
        <span>Delete</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 bg-rose-50 dark:bg-rose-950/60 text-rose-600 rounded-xl">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Confirm Dispatch Deletion
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Ref: TR-{tripId.slice(0, 8).toUpperCase()}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>
                Are you sure you want to permanently delete this vehicle dispatch record?
              </p>

              {tripSummary && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Vehicle:</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {tripSummary.plateNumber}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Driver:</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {tripSummary.driverName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Destination:</span>
                    <span className="text-gray-900 dark:text-white">{tripSummary.destination}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Status:</span>
                    <span
                      className={`font-semibold ${
                        tripSummary.isCompleted ? "text-emerald-600" : "text-blue-600"
                      }`}
                    >
                      {tripSummary.isCompleted ? "Completed" : "Active In-Transit"}
                    </span>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  If this trip is currently in-transit, deleting it will automatically revert the vehicle status to AVAILABLE.
                </span>
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 disabled:opacity-50"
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
