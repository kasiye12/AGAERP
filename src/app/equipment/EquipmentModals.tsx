"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  registerEquipment,
  updateEquipment,
  updateEquipmentStatus,
  deleteEquipment,
} from "./actions";
import {
  Plus,
  Wrench,
  X,
  AlertTriangle,
  Truck,
  Edit,
  Trash2,
  Calendar,
  CheckCircle2,
  Eye,
  Building,
  MapPin,
  Gauge,
  ShieldCheck,
  ExternalLink,
  Clock,
  Layers,
  FileText,
  Activity,
  Fuel,
  ChevronRight,
} from "lucide-react";

interface EquipmentData {
  id: string;
  equipmentCode: string;
  name: string;
  category: string;
  plateNumber: string | null;
  purchaseDate: Date | string | null;
  status: string;
  model?: string | null;
  serialNumber?: string | null;
  engineNumber?: string | null;
  chassisNumber?: string | null;
  manufacturingYear?: number | null;
  brand?: string | null;
  capacity?: string | null;
  fuelType?: string | null;
  ownership?: string | null;
}

export function AddEquipmentModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await registerEquipment(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to register equipment.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors cursor-pointer"
      >
        <Plus className="-ml-0.5 mr-1.5 h-3.5 w-3.5" />
        Add Equipment
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Register Heavy Machinery & Equipment Asset
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Comprehensive Technical Registration (OF/TNT/EAMD/REG)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Equipment Asset Code *
                  </label>
                  <input
                    type="text"
                    name="equipmentCode"
                    required
                    placeholder="e.g. EQ-EXC-002"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Machinery Category *
                  </label>
                  <select
                    name="category"
                    required
                    defaultValue="Heavy Earthmoving"
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="Heavy Earthmoving">Heavy Earthmoving (Excavator, Dozer, Loader)</option>
                    <option value="Compaction & Roadwork">Compaction & Roadwork (Roller, Grader)</option>
                    <option value="Lifting & Cranes">Lifting & Cranes (Mobile Crane, Tower Crane)</option>
                    <option value="Haulage & Transport">Haulage & Transport (Heavy Tipper, Lowbed)</option>
                    <option value="Concrete & Batching">Concrete & Batching (Mixer, Concrete Pump)</option>
                    <option value="Light & Auxiliary">Light & Auxiliary (Generator, Compressor, Pump)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Equipment Description / Title *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Komatsu PC210-10M0 Hydraulic Excavator"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Technical Specifications Block */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  Technical Specifications & Nameplate Data
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Brand / Make
                    </label>
                    <input
                      type="text"
                      name="brand"
                      placeholder="e.g. Caterpillar, Komatsu, Sinotruk"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Model
                    </label>
                    <input
                      type="text"
                      name="model"
                      placeholder="e.g. 336D2L, PC210, HOWO 371"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Serial Number (S/No.)
                    </label>
                    <input
                      type="text"
                      name="serialNumber"
                      placeholder="e.g. CAT0336DKMP0192"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Engine Number
                    </label>
                    <input
                      type="text"
                      name="engineNumber"
                      placeholder="e.g. C9-8491290"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Chassis / Frame Number
                    </label>
                    <input
                      type="text"
                      name="chassisNumber"
                      placeholder="e.g. LZZ5CGNC2FB09..."
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Manufacturing Year
                    </label>
                    <input
                      type="number"
                      name="manufacturingYear"
                      min="1980"
                      max="2030"
                      placeholder="e.g. 2021"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Rated Capacity / Power
                    </label>
                    <input
                      type="text"
                      name="capacity"
                      placeholder="e.g. 1.8 m³ / 20 Ton / 250 kVA"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Fuel Type
                    </label>
                    <select
                      name="fuelType"
                      defaultValue="DIESEL"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                    >
                      <option value="DIESEL">Diesel (Gas Oil)</option>
                      <option value="BENZENE">Benzene / Gasoline</option>
                      <option value="ELECTRIC">Electric / Battery</option>
                      <option value="HYBRID">Hybrid</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Plate Number
                  </label>
                  <input
                    type="text"
                    name="plateNumber"
                    placeholder="e.g. 3-84192 ET"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Ownership
                  </label>
                  <select
                    name="ownership"
                    defaultValue="OWNED"
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="OWNED">TNT Owned Asset</option>
                    <option value="RENTED">Hired-In / Rented</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Initial Status
                  </label>
                  <select
                    name="status"
                    defaultValue="AVAILABLE"
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="AVAILABLE">Available in Depot</option>
                    <option value="DEPLOYED">Deployed on Site</option>
                    <option value="MAINTENANCE">In Workshop</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Commissioning / Acquisition Date
                </label>
                <input
                  type="date"
                  name="purchaseDate"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Registering..." : "Save Equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditEquipmentModal({
  equipment,
  variant = "icon",
}: {
  equipment: EquipmentData;
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateEquipment(equipment.id, formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update equipment.");
      }
    });
  };

  const purchaseDateFormatted = equipment.purchaseDate
    ? new Date(equipment.purchaseDate).toISOString().split("T")[0]
    : "";

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Edit Equipment"
        >
          <Edit className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          title="Edit Equipment"
        >
          <Edit className="w-3.5 h-3.5 text-blue-500" />
          <span>Edit</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Equipment: {equipment.equipmentCode}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Update machinery specifications, serials and registration
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Machinery Name / Description *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={equipment.name}
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Category *
                  </label>
                  <select
                    name="category"
                    defaultValue={equipment.category}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="Heavy Earthmoving">Heavy Earthmoving</option>
                    <option value="Compaction & Roadwork">Compaction & Roadwork</option>
                    <option value="Lifting & Cranes">Lifting & Cranes</option>
                    <option value="Haulage & Transport">Haulage & Transport</option>
                    <option value="Concrete & Batching">Concrete & Batching</option>
                    <option value="Light & Auxiliary">Light & Auxiliary</option>
                    <option value="Heavy">Heavy (General)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Ownership
                  </label>
                  <select
                    name="ownership"
                    defaultValue={equipment.ownership || "OWNED"}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="OWNED">TNT Owned Asset</option>
                    <option value="RENTED">Hired-In / Rented</option>
                  </select>
                </div>
              </div>

              {/* Technical Specifications Block */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  Technical Specifications & Nameplate Data
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Brand / Make
                    </label>
                    <input
                      type="text"
                      name="brand"
                      defaultValue={equipment.brand || ""}
                      placeholder="e.g. Caterpillar"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Model
                    </label>
                    <input
                      type="text"
                      name="model"
                      defaultValue={equipment.model || ""}
                      placeholder="e.g. 336D2L"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Serial Number (S/No.)
                    </label>
                    <input
                      type="text"
                      name="serialNumber"
                      defaultValue={equipment.serialNumber || ""}
                      placeholder="e.g. CAT0336DKMP0192"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Engine Number
                    </label>
                    <input
                      type="text"
                      name="engineNumber"
                      defaultValue={equipment.engineNumber || ""}
                      placeholder="e.g. C9-8491290"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Chassis / Frame Number
                    </label>
                    <input
                      type="text"
                      name="chassisNumber"
                      defaultValue={equipment.chassisNumber || ""}
                      placeholder="e.g. LZZ5CGNC2FB09..."
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Manufacturing Year
                    </label>
                    <input
                      type="number"
                      name="manufacturingYear"
                      min="1980"
                      max="2030"
                      defaultValue={equipment.manufacturingYear || ""}
                      placeholder="e.g. 2021"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Rated Capacity / Power
                    </label>
                    <input
                      type="text"
                      name="capacity"
                      defaultValue={equipment.capacity || ""}
                      placeholder="e.g. 1.8 m³ / 20 Ton"
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">
                      Fuel Type
                    </label>
                    <select
                      name="fuelType"
                      defaultValue={equipment.fuelType || "DIESEL"}
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                    >
                      <option value="DIESEL">Diesel (Gas Oil)</option>
                      <option value="BENZENE">Benzene / Gasoline</option>
                      <option value="ELECTRIC">Electric / Battery</option>
                      <option value="HYBRID">Hybrid</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Plate / Tag No.
                  </label>
                  <input
                    type="text"
                    name="plateNumber"
                    defaultValue={equipment.plateNumber || ""}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Operating Status
                  </label>
                  <select
                    name="status"
                    defaultValue={equipment.status}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="AVAILABLE">Available in Depot</option>
                    <option value="DEPLOYED">Deployed on Site</option>
                    <option value="MAINTENANCE">In Workshop</option>
                    <option value="DISPOSED">Decommissioned</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Acquisition Date
                  </label>
                  <input
                    type="date"
                    name="purchaseDate"
                    defaultValue={purchaseDateFormatted}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Updating..." : "Update Equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EquipmentStatusButton({
  equipmentId,
  currentStatus,
}: {
  equipmentId: string;
  currentStatus: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === currentStatus) return;
    startTransition(async () => {
      await updateEquipmentStatus(equipmentId, newStatus);
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
      case "DEPLOYED":
        return "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800";
      case "MAINTENANCE":
        return "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800";
      default:
        return "bg-gray-100 text-gray-700 border-gray-300 dark:bg-slate-800 dark:text-gray-300";
    }
  };

  return (
    <div className="inline-flex items-center">
      <select
        value={currentStatus}
        disabled={isPending}
        onChange={(e) => handleStatusChange(e.target.value)}
        className={`px-2.5 py-1 text-xs font-semibold rounded-full border cursor-pointer focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-all ${getStatusColor(
          currentStatus
        )}`}
      >
        <option value="AVAILABLE">Available</option>
        <option value="DEPLOYED">Deployed</option>
        <option value="MAINTENANCE">Maintenance</option>
        <option value="DISPOSED">Disposed</option>
      </select>
    </div>
  );
}

export function DeleteEquipmentButton({
  equipmentId,
  equipmentCode,
  disabled,
  variant = "icon",
}: {
  equipmentId: string;
  equipmentCode: string;
  disabled: boolean;
  variant?: "button" | "icon";
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    if (
      !confirm(
        `Are you sure you want to delete equipment ${equipmentCode}? This action cannot be undone.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteEquipment(equipmentId);
      if (res.success) {
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return variant === "icon" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || isPending}
      title={
        disabled
          ? "Cannot delete equipment with deployment or maintenance history"
          : "Delete Equipment"
      }
      className="p-1.5 text-gray-400 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || isPending}
      title={
        disabled
          ? "Cannot delete equipment with deployment or maintenance history"
          : "Delete Equipment"
      }
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-colors"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>Delete</span>
    </button>
  );
}

export function ViewEquipmentModal({
  equipment,
  variant = "icon",
}: {
  equipment: any;
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);

  const purchaseDateFormatted = equipment.purchaseDate
    ? new Date(equipment.purchaseDate).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "In Active Fleet";

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
          label: "Available in Depot",
        };
      case "DEPLOYED":
        return {
          bg: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
          label: "Active Site Deployment",
        };
      case "MAINTENANCE":
        return {
          bg: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
          label: "In Workshop / Breakdown",
        };
      case "DISPOSED":
        return {
          bg: "bg-gray-100 text-gray-700 border-gray-300 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700",
          label: "Decommissioned",
        };
      default:
        return {
          bg: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300",
          label: status || "Unknown",
        };
    }
  };

  const statusBadge = getStatusBadge(equipment.status);

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="View 360° Equipment Dossier"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          title="View 360° Equipment Dossier"
        >
          <Eye className="w-3.5 h-3.5 text-blue-500" />
          <span>View</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs p-6 border-b border-gray-100 dark:border-slate-800 flex items-start justify-between">
              <div className="flex items-start space-x-3.5">
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                      {equipment.equipmentCode}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge.bg}`}
                    >
                      {statusBadge.label}
                    </span>
                    {equipment.ownershipRole === "OWNED" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                        <Building className="w-3 h-3 text-emerald-600" /> Owned Asset
                      </span>
                    ) : equipment.ownershipRole === "HIRED_IN" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800">
                        <Truck className="w-3 h-3 text-purple-600" /> Hired-In Lease
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                        <Layers className="w-3 h-3 text-amber-600" /> Hired-Out Commercial
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    {equipment.name}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Category: <strong className="text-gray-700 dark:text-gray-300">{equipment.category}</strong> &bull; Plate / Chassis: <span className="font-mono font-semibold">{equipment.plateNumber || "N/A"}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-6">
              {/* 4 KPI Hero Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Status</span>
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block truncate">
                    {equipment.status}
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Fleet Readiness</span>
                </div>

                <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Plate / Chassis</span>
                  <span className="text-xs font-mono font-bold text-gray-800 dark:text-gray-200 block truncate">
                    {equipment.plateNumber || "N/A"}
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Statutory Registration</span>
                </div>

                <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Commissioned</span>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block truncate">
                    {purchaseDateFormatted}
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Acquisition Date</span>
                </div>

                <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Category</span>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block truncate">
                    {equipment.category}
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Heavy Plant Class</span>
                </div>
              </div>

              {/* Machinery Master Registration & Technical Specifications */}
              <div className="rounded-xl border border-gray-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/40">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Technical Registration & Nameplate Specifications
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                    OF/TNT/EAMD/REG
                  </span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Brand / Make</span>
                    <span className="font-bold text-gray-900 dark:text-white">{equipment.brand || "—"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Model</span>
                    <span className="font-bold text-gray-900 dark:text-white">{equipment.model || "—"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Serial No. (S/No.)</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white truncate block">{equipment.serialNumber || "—"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Engine Number</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white truncate block">{equipment.engineNumber || "—"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Chassis / Frame</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white truncate block">{equipment.chassisNumber || "—"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Manufacturing Year</span>
                    <span className="font-bold text-gray-900 dark:text-white">{equipment.manufacturingYear || "—"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Rated Capacity / Power</span>
                    <span className="font-bold text-gray-900 dark:text-white">{equipment.capacity || "—"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Fuel Type</span>
                    <span className="font-bold text-gray-900 dark:text-white">{equipment.fuelType || "DIESEL"}</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">Ownership Status</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{equipment.ownership || "OWNED"}</span>
                  </div>
                </div>
              </div>

              {/* Deployment Context */}
              <div className="rounded-xl border border-gray-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900 shadow-xs">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  Active Project Deployment & Site Allocation
                </h4>

                {equipment.status === "DEPLOYED" && equipment.latestDeployment ? (
                  <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <span className="text-xs font-bold text-blue-900 dark:text-blue-200 block">
                          {equipment.latestDeployment.projectName}
                        </span>
                        <span className="text-[11px] font-mono text-blue-700 dark:text-blue-300">
                          Project Code: {equipment.latestDeployment.projectCode} &bull; {equipment.latestDeployment.projectLocation || "Site Yard"}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-200 dark:bg-blue-800 text-blue-900 dark:text-blue-100">
                        ACTIVE SITE
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-blue-200/60 dark:border-blue-900/60 text-xs">
                      <div>
                        <span className="text-[10px] text-blue-700 dark:text-blue-400 block">Deploy Date</span>
                        <span className="font-semibold text-blue-950 dark:text-blue-100">
                          {equipment.latestDeployment.deployDate ? equipment.latestDeployment.deployDate.split("T")[0] : "Active"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-blue-700 dark:text-blue-400 block">SMU Meter Reading</span>
                        <span className="font-mono font-bold text-blue-950 dark:text-blue-100">
                          {equipment.latestDeployment.meterReading != null ? `${equipment.latestDeployment.meterReading.toLocaleString()} Hrs` : "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-blue-700 dark:text-blue-400 block">Internal Rental Rate</span>
                        <span className="font-mono font-bold text-blue-950 dark:text-blue-100">
                          {equipment.latestDeployment.rentalRate != null ? `${equipment.latestDeployment.rentalRate.toLocaleString()} ETB/hr` : "Standard Tariff"}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-800 rounded-xl flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-2">
                      <Building className="w-4 h-4 text-gray-400" />
                      <span>Currently stationed in Central Depot Reserves (Not deployed to any active site project).</span>
                    </div>
                    <Link
                      href="/equipment/deployment"
                      className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                    >
                      <span>Dispatch</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>

              {/* Commercial Rental / Lease Context */}
              {equipment.activeRentalAgreement && (
                <div className="rounded-xl border border-purple-200 dark:border-purple-900/60 p-4 bg-purple-50/40 dark:bg-purple-950/20 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-purple-600" />
                      Active Commercial Rental Agreement ({equipment.activeRentalAgreement.agreementNo})
                    </h4>
                    <Link
                      href={`/equipment/rentals?action=new-cert&agreementId=${equipment.activeRentalAgreement.id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:underline"
                    >
                      <span>Issue Payment Cert (EPC)</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 block font-medium">Partner Entity</span>
                      <span className="font-bold text-purple-950 dark:text-purple-100 block truncate">
                        {equipment.activeRentalAgreement.vendorOrCustomerName}
                      </span>
                      <span className="text-[10px] font-mono text-purple-700 dark:text-purple-300">
                        TIN: {equipment.activeRentalAgreement.vendorOrCustomerTin || "N/A"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 block font-medium">Hourly Rate</span>
                      <span className="font-mono font-bold text-purple-950 dark:text-purple-100">
                        {equipment.activeRentalAgreement.agreedHourlyRate.toLocaleString()} ETB/hr
                      </span>
                      <span className="text-[10px] text-purple-700 dark:text-purple-300 block">
                        Fuel: {equipment.activeRentalAgreement.fuelMode}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 block font-medium">Advance Payment</span>
                      <span className="font-mono font-bold text-purple-950 dark:text-purple-100">
                        {equipment.activeRentalAgreement.advancePaymentAmount.toLocaleString()} ETB
                      </span>
                      <span className="text-[10px] text-purple-700 dark:text-purple-300 block">
                        Rec. Rate: {equipment.activeRentalAgreement.advanceRecoveryRatePercent}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 block font-medium">Agreement Scope</span>
                      <span className="font-semibold text-purple-950 dark:text-purple-100 block">
                        {equipment.activeRentalAgreement.agreementType === "HIRED_IN" ? "Hired-In (Supplier)" : "Hired-Out (Client)"}
                      </span>
                      <span className="text-[10px] text-purple-700 dark:text-purple-300 block">
                        Status: {equipment.activeRentalAgreement.status}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Maintenance & EAMD OF-030 Breakdown / PM Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Breakdown & Job Card Status */}
                <div className="rounded-xl border border-gray-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900 shadow-xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-amber-600" />
                    Workshop & EAMD OF-030 Status
                  </h4>

                  {equipment.activeBreakdown ? (
                    <div className="p-3 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-900 dark:text-amber-200">
                          Active Breakdown Alert
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100">
                          {equipment.activeBreakdown.repairStatus}
                        </span>
                      </div>
                      <p className="text-amber-800 dark:text-amber-300">
                        <strong>Reason:</strong> {equipment.activeBreakdown.reasonOfDown}
                      </p>
                      <p className="text-amber-700 dark:text-amber-400 text-[11px]">
                        <strong>Action:</strong> {equipment.activeBreakdown.actionTaken || "Pending technician inspection"}
                      </p>
                    </div>
                  ) : equipment.latestJobCard ? (
                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-800 rounded-lg space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-800 dark:text-gray-200">
                          Job Card: {equipment.latestJobCard.jobNumber}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200">
                          {equipment.latestJobCard.status}
                        </span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-300">
                        Type: {equipment.latestJobCard.serviceType} &bull; Mechanic: {equipment.latestJobCard.mechanicName || "Workshop"}
                      </p>
                      <p className="text-gray-500 dark:text-gray-400 text-[11px] truncate">
                        {equipment.latestJobCard.complaint}
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/60 rounded-lg text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Asset is healthy. No active breakdown or open job cards recorded.</span>
                    </div>
                  )}
                </div>

                {/* EAMD OF-074 PM Schedule Matrix */}
                <div className="rounded-xl border border-gray-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900 shadow-xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-indigo-600" />
                    OF-074 Preventive Maintenance (PM)
                  </h4>

                  {equipment.pmSchedule ? (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          Current: {equipment.pmSchedule.currentReading.toLocaleString()} SMU Hrs
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md ${
                            equipment.pmSchedule.serviceStatus === "OVERDUE"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                              : equipment.pmSchedule.serviceStatus === "DUE_SOON"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          }`}
                        >
                          {equipment.pmSchedule.serviceStatus}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                        <div>
                          <span>Next PM Target:</span>{" "}
                          <strong className="text-slate-800 dark:text-slate-200">
                            {equipment.pmSchedule.nextServiceReading.toLocaleString()} Hrs
                          </strong>
                        </div>
                        <div>
                          <span>Hours Remaining:</span>{" "}
                          <strong className="text-slate-800 dark:text-slate-200">
                            {equipment.pmSchedule.remainingReading.toLocaleString()} Hrs
                          </strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-800 rounded-lg text-xs text-gray-500 dark:text-gray-400">
                      Standard OEM PM Interval: 250h / 500h / 1000h service schedule managed by Central Workshop.
                    </div>
                  )}
                </div>
              </div>

              {/* Asset Dossier Historical Counters */}
              <div className="rounded-xl border border-gray-200 dark:border-slate-800 p-4 bg-gray-50/50 dark:bg-slate-800/30">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-2.5 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-blue-500" />
                  Asset Operational Dossier & Log Counters
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                    <span className="text-lg font-bold font-mono text-gray-900 dark:text-white">
                      {equipment.deploymentsCount ?? 0}
                    </span>
                    <span className="text-[10px] text-gray-500 block">Site Deployments</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                    <span className="text-lg font-bold font-mono text-gray-900 dark:text-white">
                      {equipment.jobCardsCount ?? 0}
                    </span>
                    <span className="text-[10px] text-gray-500 block">Maintenance Jobs</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                    <span className="text-lg font-bold font-mono text-gray-900 dark:text-white">
                      {equipment.breakdownReportsCount ?? 0}
                    </span>
                    <span className="text-[10px] text-gray-500 block">OF-030 Downtimes</span>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                    <span className="text-lg font-bold font-mono text-gray-900 dark:text-white">
                      {equipment.externalOrdersCount ?? 0}
                    </span>
                    <span className="text-[10px] text-gray-500 block">Outsource Orders</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs p-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link
                  href="/equipment/deployment"
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  Deployment Desk
                </Link>
                <Link
                  href="/equipment/maintenance"
                  className="px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 rounded-lg transition-colors"
                >
                  Workshop Job Cards
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

