"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
} from "lucide-react";

interface EquipmentData {
  id: string;
  equipmentCode: string;
  name: string;
  category: string;
  plateNumber: string | null;
  purchaseDate: Date | string | null;
  status: string;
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
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Register Heavy Machinery Asset
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    TNT Plant, Heavy Equipment & Construction Fleet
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
                    Equipment Code *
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
                    <option value="Heavy Earthmoving">Heavy Earthmoving (Excavator, Dozer)</option>
                    <option value="Compaction & Roadwork">Compaction & Roadwork (Roller, Grader)</option>
                    <option value="Lifting & Cranes">Lifting & Cranes (Mobile Crane, Tower Crane)</option>
                    <option value="Haulage & Transport">Haulage & Transport (Heavy Tipper, Lowbed)</option>
                    <option value="Concrete & Batching">Concrete & Batching (Mixer, Concrete Pump)</option>
                    <option value="Light & Surveying">Light & Surveying (Total Station, Generator)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Equipment Make & Model Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Komatsu PC210-10M0 Hydraulic Excavator"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Plate / Serial Chassis No.
                  </label>
                  <input
                    type="text"
                    name="plateNumber"
                    placeholder="e.g. 3-84192 ET / SN-4891"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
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
                    <option value="MAINTENANCE">In Workshop / Maintenance</option>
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

export function EditEquipmentModal({ equipment }: { equipment: EquipmentData }) {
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
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title="Edit Equipment"
      >
        <Edit className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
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
                    Update machinery specifications and registration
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
                  Machinery Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={equipment.name}
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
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
                    <option value="Light & Surveying">Light & Surveying</option>
                    <option value="Heavy">Heavy (General)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Plate / Serial No.
                  </label>
                  <input
                    type="text"
                    name="plateNumber"
                    defaultValue={equipment.plateNumber || ""}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    <option value="MAINTENANCE">In Workshop / Maintenance</option>
                    <option value="DISPOSED">Decommissioned / Disposed</option>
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
}: {
  equipmentId: string;
  equipmentCode: string;
  disabled: boolean;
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

  return (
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
  );
}
