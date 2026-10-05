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
} from "lucide-react";
import {
  createDispatchRequest,
  completeTrip,
  registerVehicle,
  registerDriver,
} from "./actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";

interface VehicleItem {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
  status: string;
}

interface DriverItem {
  id: string;
  name: string;
  license: string;
  status: string;
}

interface ProjectItem {
  id: string;
  name: string;
  code: string;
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
