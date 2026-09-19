"use client";

import { useState, useTransition } from "react";
import { Plus, Wrench, X, Loader2, CheckCircle2, AlertTriangle, Package, Check } from "lucide-react";
import { createJobCard, addServiceInput, completeJobCard } from "./actions";

interface EquipmentOption {
  id: string;
  name: string;
  code: string;
}

interface VehicleOption {
  id: string;
  plateNumber: string;
  model: string;
}

interface MaterialOption {
  id: string;
  name: string;
  unit: string;
  quantityOnHand: number;
}

export function OpenJobCardButton({
  equipmentList,
  vehicleList,
}: {
  equipmentList: EquipmentOption[];
  vehicleList: VehicleOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [targetType, setTargetType] = useState<"EQUIPMENT" | "VEHICLE">("EQUIPMENT");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createJobCard(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to open job card.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm font-medium text-sm transition-colors"
      >
        <Plus className="w-4 h-4" />
        Open Job Card
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-600" />
                Open Maintenance Job Card (MaiM-JCM)
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {/* Asset Type Selector */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Asset Category *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetType("EQUIPMENT")}
                    className={`py-2 text-xs font-medium rounded-lg border transition-colors ${
                      targetType === "EQUIPMENT"
                        ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 font-bold"
                        : "border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400"
                    }`}
                  >
                    Heavy Machinery / Plant
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetType("VEHICLE")}
                    className={`py-2 text-xs font-medium rounded-lg border transition-colors ${
                      targetType === "VEHICLE"
                        ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 font-bold"
                        : "border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400"
                    }`}
                  >
                    Fleet Vehicle / Truck
                  </button>
                </div>
                <input type="hidden" name="targetType" value={targetType} />
              </div>

              {/* Target Asset Dropdown */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Specific Machinery or Vehicle *
                </label>
                <select
                  name="targetId"
                  required
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                >
                  {targetType === "EQUIPMENT" ? (
                    equipmentList.length === 0 ? (
                      <option value="">No equipment available</option>
                    ) : (
                      equipmentList.map((eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.name} ({eq.code})
                        </option>
                      ))
                    )
                  ) : vehicleList.length === 0 ? (
                    <option value="">No vehicles available</option>
                  ) : (
                    vehicleList.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.model} - Plate: {v.plateNumber}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Service Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Service Classification *
                  </label>
                  <select
                    name="serviceType"
                    required
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="PREVENTIVE">PREVENTIVE (Periodic Service)</option>
                    <option value="BREAKDOWN">BREAKDOWN (Emergency Repair)</option>
                    <option value="REGULAR">REGULAR (Inspection / Tune-up)</option>
                    <option value="OVERHAUL">OVERHAUL (Major Component)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Assigned Lead Mechanic
                  </label>
                  <input
                    type="text"
                    name="mechanicName"
                    placeholder="e.g. Hailemariam G."
                    className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Complaint Description */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Defect Description / Scope of Work *
                </label>
                <textarea
                  name="complaint"
                  required
                  rows={3}
                  placeholder="Describe failure symptoms, leaking hydraulic fluid, abnormal vibration, or 500hr preventive maintenance checklist..."
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Open Job Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function JobCardActions({
  jobCardId,
  status,
  materialList,
}: {
  jobCardId: string;
  status: string;
  materialList: MaterialOption[];
}) {
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleInputSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await addServiceInput(formData);
      if (res.success) {
        setIsInputOpen(false);
      } else {
        alert(res.message || "Failed to log service input.");
      }
    });
  };

  const handleComplete = () => {
    if (!confirm("Confirm completion of this work order and return asset to active service?")) return;

    startTransition(async () => {
      const res = await completeJobCard(jobCardId);
      if (!res.success) {
        alert(res.message || "Failed to complete job card.");
      }
    });
  };

  const isClosed = status === "COMPLETED" || status === "CLOSED";

  if (isClosed) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="w-4 h-4" /> Service Completed
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setIsInputOpen(true)}
        disabled={isPending}
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition-colors"
      >
        <Package className="w-3.5 h-3.5 text-blue-600" />
        + Spare Part
      </button>

      <button
        onClick={handleComplete}
        disabled={isPending}
        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50"
      >
        {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
        Complete Work
      </button>

      {/* Spare Part Modal */}
      {isInputOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-600" />
                Deduct Spare Part / Service Input
              </h3>
              <button
                onClick={() => setIsInputOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInputSubmit} className="space-y-4 mt-4">
              <input type="hidden" name="jobCardId" value={jobCardId} />

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Inventory Material (Optional)
                </label>
                <select
                  name="materialId"
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                >
                  <option value="NONE">-- Custom / Uncataloged Part --</option>
                  {materialList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Stock: {Number(m.quantityOnHand)} {m.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Part / Service Description *
                </label>
                <input
                  type="text"
                  name="description"
                  required
                  placeholder="e.g. Hydraulic Cylinder Seal Kit, 15W-40 Engine Oil"
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Quantity Used *
                </label>
                <input
                  type="number"
                  name="quantityUsed"
                  step="0.1"
                  min="0.1"
                  defaultValue="1"
                  required
                  className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsInputOpen(false)}
                  className="px-4 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Deduct & Log Input
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
