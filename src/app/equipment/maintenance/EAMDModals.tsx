"use client";

import { useState, useTransition, useMemo } from "react";
import {
  Plus,
  X,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Wrench,
  Truck,
  Layers,
  Printer,
  ShieldAlert,
  ArrowRight,
  Package,
} from "lucide-react";
import {
  logBreakdownReport,
  resolveBreakdownStatus,
  logSparePartExpense,
  createMaintenanceRequisition,
  createExternalRepairOrder,
  checkoutWorkshopTool,
  returnWorkshopTool,
  createCannibalizationRequest,
  createPMScheduleEntry,
} from "./eamd-actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";

export interface EquipmentOption {
  id: string;
  name: string;
  code: string;
  plateNumber?: string | null;
  category?: string;
  status?: string;
  ownershipRole?: "OWNED" | "HIRED_IN" | "HIRED_OUT";
  activeAgreementNo?: string | null;
  vendorOrCustomerName?: string | null;
}

export interface VehicleOption {
  id: string;
  plateNumber: string;
  model: string;
  make?: string;
  status?: string;
}

export interface MaterialOption {
  id: string;
  code?: string;
  name: string;
  category?: string;
  unit: string;
  unitCost?: number;
  partNumber?: string | null;
  quantityOnHand: number;
}

// Helper: Build Fleet Options for Combobox
export function buildFleetSelectOptions(
  equipmentList: EquipmentOption[] = [],
  vehicleList: VehicleOption[] = []
): SelectOption[] {
  const eqOpts: SelectOption[] = equipmentList.map((eq) => {
    const plate = eq.plateNumber || eq.code;
    return {
      value: plate,
      label: `${eq.name} (${plate})`,
      subLabel: `Code: ${eq.code} • Category: ${eq.category || "Heavy Plant"} • Status: ${eq.status || "ACTIVE"}`,
      badge: eq.category || "HEAVY_EQUIPMENT",
      badgeColor: "blue" as const,
      data: {
        type: "EQUIPMENT",
        id: eq.id,
        name: eq.name,
        code: eq.code,
        plate: plate,
        category: eq.category || "EARTH_MOVING",
      },
    };
  });

  const vehOpts: SelectOption[] = vehicleList.map((v) => {
    return {
      value: v.plateNumber,
      label: `${v.model} (${v.plateNumber})`,
      subLabel: `Make: ${v.make || "Fleet"} • Status: ${v.status || "ACTIVE"}`,
      badge: "FLEET_VEHICLE",
      badgeColor: "emerald" as const,
      data: {
        type: "VEHICLE",
        id: v.id,
        name: v.model,
        code: v.plateNumber,
        plate: v.plateNumber,
        category: "DUMP_TRUCK",
      },
    };
  });

  return [...eqOpts, ...vehOpts];
}

// Helper: Build Product / Material Options for Combobox
export function buildProductSelectOptions(
  materialList: MaterialOption[] = []
): SelectOption[] {
  return materialList.map((m) => {
    return {
      value: m.name,
      label: m.name,
      subLabel: `Item Code: ${m.code || "N/A"} • Category: ${m.category || "Spare Parts"} • Stock: ${m.quantityOnHand} ${m.unit}`,
      badge: m.unitCost ? `ETB ${Number(m.unitCost).toLocaleString()}` : `${m.quantityOnHand} ${m.unit}`,
      badgeColor: (m.quantityOnHand > 0 ? "emerald" : "amber") as "emerald" | "amber",
      data: {
        id: m.id,
        code: m.code,
        name: m.name,
        category: m.category,
        unit: m.unit,
        unitCost: m.unitCost || 0,
        quantityOnHand: m.quantityOnHand,
        partNumber: m.partNumber,
      },
    };
  });
}

// -------------------------------------------------------------
// 1. Log Breakdown Modal (OF/TNT/EAMD/030)
// -------------------------------------------------------------
export function LogBreakdownButton({
  equipmentList = [],
  vehicleList = [],
}: {
  equipmentList?: EquipmentOption[];
  vehicleList?: VehicleOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form Field State for Select Search linkage
  const [selectedPlate, setSelectedPlate] = useState("");
  const [equipmentType, setEquipmentType] = useState("");
  const [category, setCategory] = useState("EARTH_MOVING");
  const [equipmentId, setEquipmentId] = useState("");

  const fleetOptions = useMemo(
    () => buildFleetSelectOptions(equipmentList, vehicleList),
    [equipmentList, vehicleList]
  );

  const handleFleetChange = (val: string, opt?: SelectOption) => {
    setSelectedPlate(val);
    if (opt?.data) {
      setEquipmentId(opt.data.id || "");
      // Infer category & equipmentType
      const nameUpper = (opt.data.name || "").toUpperCase();
      if (opt.data.type === "VEHICLE" || nameUpper.includes("TRUCK") || nameUpper.includes("HOWO") || nameUpper.includes("SINO")) {
        setCategory("DUMP_TRUCK");
        setEquipmentType("DUMP TRUCK");
      } else if (nameUpper.includes("PICKUP") || nameUpper.includes("HILUX") || nameUpper.includes("PLATZ") || nameUpper.includes("MITSUBISHI")) {
        setCategory("LIGHT_VEHICLE");
        setEquipmentType("LIGHT VEHICLE");
      } else {
        setCategory("EARTH_MOVING");
        setEquipmentType(opt.data.name || "EXCAVATOR");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);
    if (equipmentId) {
      formData.set("equipmentId", equipmentId);
    }

    startTransition(async () => {
      const res = await logBreakdownReport(formData);
      if (res.success) {
        setIsOpen(false);
        setSelectedPlate("");
        setEquipmentType("");
        setEquipmentId("");
      } else {
        setErrorMsg(res.message || "Failed to record breakdown.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-sm text-xs font-semibold uppercase tracking-wider transition-colors"
      >
        <AlertTriangle className="w-3.5 h-3.5" />
        Log Breakdown (OF/030)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-red-50/50 dark:bg-red-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400 rounded-lg">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Log Equipment Breakdown
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Document №: OF/TNT/EAMD/030 • Issue №: 1
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              {/* Equipment Searchable Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Select Machine or Vehicle (Live Search) *
                </label>
                <SearchableSelect
                  options={fleetOptions}
                  value={selectedPlate}
                  onChange={handleFleetChange}
                  placeholder="Search machinery or vehicle by plate, code, model..."
                  name="plateNo"
                  required
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Search by plate number (e.g. EX-0889, 3-85965, 3-32675) or type custom plate.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Equipment Category *
                  </label>
                  <select
                    name="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="EARTH_MOVING">EARTH MOVING MACHINE & PLANT</option>
                    <option value="DUMP_TRUCK">DUMP TRUCK & HEAVY TRANSPORT</option>
                    <option value="LIGHT_VEHICLE">LIGHT VEHICLE & PICKUP</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Equipment Type *
                  </label>
                  <input
                    type="text"
                    name="equipmentType"
                    value={equipmentType}
                    onChange={(e) => setEquipmentType(e.target.value)}
                    required
                    placeholder="e.g. EXCAVATOR, DUMP TRUCK, CARMIX"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Down Date *
                  </label>
                  <input
                    type="date"
                    name="downDate"
                    required
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Location / Project *
                  </label>
                  <input
                    type="text"
                    name="location"
                    required
                    placeholder="e.g. CENTRAL, AMBO RIFFERAL, MEGA, BISHOFTU"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Reason for Breakdown (Reason of Down) *
                </label>
                <input
                  type="text"
                  name="reasonOfDown"
                  required
                  placeholder="e.g. ENGINE OVERHAUL, HYDRAULIC PUMP, DIFFERENTIAL, GEAR BOX"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Action Taken
                  </label>
                  <input
                    type="text"
                    name="actionTaken"
                    defaultValue="DOWN"
                    placeholder="DOWN / under maintenance"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Repair Status
                  </label>
                  <select
                    name="repairStatus"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                  >
                    <option value="DOWN">DOWN</option>
                    <option value="PROFORMA">PROFORMA</option>
                    <option value="PURCHASE">PURCHASE</option>
                    <option value="UNDER_MAINTENANCE">UNDER MAINTENANCE</option>
                    <option value="REPAIRED">REPAIRED (Ready)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Technical Remarks / Spare Parts Needed
                </label>
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="Detail scope of mechanical failure, required spare part numbers or purchase status..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Record Breakdown
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------
// 2. Resolve Breakdown Status Modal
// -------------------------------------------------------------
export function ResolveBreakdownModal({
  report,
  isOpen,
  onClose,
}: {
  report: {
    id: string;
    plateNo: string;
    equipmentType: string;
    repairStatus: string;
    actionTaken: string;
    location: string;
  } | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !report) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await resolveBreakdownStatus(formData);
      if (res.success) {
        onClose();
      } else {
        setErrorMsg(res.message || "Failed to update breakdown status.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-blue-50/50 dark:bg-blue-950/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 rounded-lg">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Update Repair Status
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {report.plateNo} &bull; {report.equipmentType}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
              {errorMsg}
            </div>
          )}

          <input type="hidden" name="id" value={report.id} />

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
              New Repair Status *
            </label>
            <select
              name="repairStatus"
              defaultValue={report.repairStatus}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
            >
              <option value="DOWN">DOWN</option>
              <option value="PROFORMA">PROFORMA (Quotation Pending)</option>
              <option value="PURCHASE">PURCHASE (Procurement In Progress)</option>
              <option value="UNDER_MAINTENANCE">UNDER MAINTENANCE (Being Worked On)</option>
              <option value="REPAIRED">REPAIRED (Ready for Operation)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Updated Action Taken
            </label>
            <input
              type="text"
              name="actionTaken"
              defaultValue={report.actionTaken}
              placeholder="e.g. Under maintenance in Central Workshop"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Finished Date (If Complete)
            </label>
            <input
              type="date"
              name="finishedDate"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Resolution Remarks
            </label>
            <textarea
              name="remarks"
              rows={2}
              placeholder="Describe work completed, test run result, or procurement delay reason..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Status Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. Record Spare Part Expense Modal (Daily Report 2016)
// -------------------------------------------------------------
export function LogSparePartExpenseButton({
  equipmentList = [],
  vehicleList = [],
  materialList = [],
}: {
  equipmentList?: EquipmentOption[];
  vehicleList?: VehicleOption[];
  materialList?: MaterialOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form Field State for Select Search linkage
  const [selectedPlate, setSelectedPlate] = useState("");
  const [equipmentType, setEquipmentType] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [unit, setUnit] = useState("PCS");
  const [qty, setQty] = useState(1);
  const [unitCost, setUnitCost] = useState(0);
  const [stockInfo, setStockInfo] = useState<string | null>(null);

  const fleetOptions = useMemo(
    () => buildFleetSelectOptions(equipmentList, vehicleList),
    [equipmentList, vehicleList]
  );

  const productOptions = useMemo(
    () => buildProductSelectOptions(materialList),
    [materialList]
  );

  const totalWithVat = Math.round(qty * unitCost * 1.15 * 100) / 100;

  const handleFleetChange = (val: string, opt?: SelectOption) => {
    setSelectedPlate(val);
    if (opt?.data) {
      setEquipmentType(opt.data.name || opt.data.type || "");
    }
  };

  const handleProductChange = (val: string, opt?: SelectOption) => {
    setSelectedProduct(val);
    if (opt?.data) {
      setSelectedMaterialId(opt.data.id || "");
      if (opt.data.unit) setUnit(opt.data.unit.toUpperCase());
      if (opt.data.unitCost) setUnitCost(Number(opt.data.unitCost));
      setStockInfo(`Available Stock: ${opt.data.quantityOnHand} ${opt.data.unit}`);
    } else {
      setSelectedMaterialId("");
      setStockInfo(null);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);
    formData.set("totalCostWithVat", String(totalWithVat));
    if (selectedMaterialId) {
      formData.set("materialId", selectedMaterialId);
    }

    startTransition(async () => {
      const res = await logSparePartExpense(formData);
      if (res.success) {
        setIsOpen(false);
        setSelectedPlate("");
        setEquipmentType("");
        setSelectedProduct("");
        setSelectedMaterialId("");
        setQty(1);
        setUnitCost(0);
      } else {
        setErrorMsg(res.message || "Failed to record spare part expense.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm text-xs font-semibold uppercase tracking-wider transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        Log Spare Part Expense
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/50 dark:bg-emerald-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Record Spare Part / Maintenance Purchase
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Daily Maintenance Expenditure Log (VAT 15% Inclusive)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              {/* Equipment Searchable Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Target Equipment / Vehicle (Live Search) *
                </label>
                <SearchableSelect
                  options={fleetOptions}
                  value={selectedPlate}
                  onChange={handleFleetChange}
                  placeholder="Search fleet by plate number or model..."
                  name="equipmentPlate"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Equipment Type *
                  </label>
                  <input
                    type="text"
                    name="equipmentType"
                    value={equipmentType}
                    onChange={(e) => setEquipmentType(e.target.value)}
                    required
                    placeholder="e.g. SINO TRUCK, EXCAVATOR, PICK UP"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    PO Number (Optional)
                  </label>
                  <input
                    type="text"
                    name="poNo"
                    placeholder="e.g. EQ-MPR000035, POEQ/16/00008"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono uppercase"
                  />
                </div>
              </div>

              {/* Product / Spare Part Searchable Select */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">
                    Select Spare Part / Product (Live Search) *
                  </label>
                  {stockInfo && (
                    <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {stockInfo}
                    </span>
                  )}
                </div>
                <SearchableSelect
                  options={productOptions}
                  value={selectedProduct}
                  onChange={handleProductChange}
                  placeholder="Search spare parts catalog by name, code or category..."
                  name="sparePartName"
                  required
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Select from catalog or type custom part / repair service name.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Unit *
                  </label>
                  <input
                    type="text"
                    name="unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    required
                    placeholder="pcs, LIT, SET, ASSY"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    step="1"
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value) || 1)}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Unit Cost (ETB) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="unitCost"
                    value={unitCost}
                    onChange={(e) => setUnitCost(Number(e.target.value) || 0)}
                    required
                    placeholder="e.g. 1956.52"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono font-bold"
                  />
                </div>
              </div>

              {/* VAT & Total Auto-Calculation Display */}
              <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-lg border border-emerald-200 dark:border-emerald-800 flex justify-between items-center text-xs">
                <div>
                  <span className="text-slate-600 dark:text-slate-400 block font-medium">
                    Base Subtotal: ETB {(qty * unitCost).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                    Standard VAT (15%): ETB {(qty * unitCost * 0.15).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-bold block">
                    Total with VAT
                  </span>
                  <span className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-300">
                    ETB {totalWithVat.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Supplier / Workshop *
                  </label>
                  <input
                    type="text"
                    name="supplier"
                    required
                    placeholder="e.g. Kasma Engineering, Abiye Eshetu, Paulo"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Expense Date *
                  </label>
                  <input
                    type="date"
                    name="expenseDate"
                    required
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------
// 4. Create Maintenance Requisition Modal (OF/TNT/EAMD/018)
// -------------------------------------------------------------
export function CreateMaintenanceRequisitionButton({
  equipmentList = [],
  vehicleList = [],
  materialList = [],
}: {
  equipmentList?: EquipmentOption[];
  vehicleList?: VehicleOption[];
  materialList?: MaterialOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedPlate, setSelectedPlate] = useState("");
  const [equipmentType, setEquipmentType] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");

  const fleetOptions = useMemo(
    () => buildFleetSelectOptions(equipmentList, vehicleList),
    [equipmentList, vehicleList]
  );

  const productOptions = useMemo(
    () => buildProductSelectOptions(materialList),
    [materialList]
  );

  const handleFleetChange = (val: string, opt?: SelectOption) => {
    setSelectedPlate(val);
    if (opt?.data) {
      setEquipmentId(opt.data.id || "");
      setEquipmentType(opt.data.name || opt.data.type || "");
    }
  };

  const handleProductChange = (val: string) => {
    setSelectedProduct(val);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);
    if (equipmentId) {
      formData.set("equipmentId", equipmentId);
    }

    startTransition(async () => {
      const res = await createMaintenanceRequisition(formData);
      if (res.success) {
        setIsOpen(false);
        setSelectedPlate("");
        setEquipmentType("");
        setEquipmentId("");
        setSelectedProduct("");
      } else {
        setErrorMsg(res.message || "Failed to create maintenance requisition.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm text-xs font-semibold uppercase tracking-wider transition-colors"
      >
        <Wrench className="w-3.5 h-3.5" />
        New Requisition (OF/018)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-indigo-50/50 dark:bg-indigo-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400 rounded-lg">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    የጥገና መጠየቂያ ፎርም / Maintenance Requisition
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Document №: OF/TNT/EAMD/018 • Issue №: 1
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              {/* Equipment Searchable Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Machinery / Vehicle Plate (Live Search) *
                </label>
                <SearchableSelect
                  options={fleetOptions}
                  value={selectedPlate}
                  onChange={handleFleetChange}
                  placeholder="Search fleet by plate or machine code..."
                  name="plateOrCode"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    To / ለ (Addressed To)
                  </label>
                  <input
                    type="text"
                    name="recipient"
                    placeholder="e.g. Head of Central Workshop"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Equipment Type (የመሣሪያው ዓይነት) *
                  </label>
                  <input
                    type="text"
                    name="equipmentType"
                    value={equipmentType}
                    onChange={(e) => setEquipmentType(e.target.value)}
                    required
                    placeholder="e.g. EXCAVATOR, LOADER, DUMP TRUCK"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Odometer / SMU (የመሣሪያው ኪ.ሜ/ሠዓት)
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="meterReading"
                  placeholder="e.g. 6420.5"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                />
              </div>

              {/* Spare Part / Assembly Hint Searchable Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Suspected Defective Part / Subassembly (Product Catalog)
                </label>
                <SearchableSelect
                  options={productOptions}
                  value={selectedProduct}
                  onChange={handleProductChange}
                  placeholder="Select part from catalog to reference in scope..."
                  allowCustom={true}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Required Maintenance Scope (እንዲጠገን የተፈለገው የብልሽት ዓይነት) *
                </label>
                <textarea
                  name="requiredMaintenance"
                  required
                  rows={3}
                  defaultValue={selectedProduct ? `Inspection, diagnosis and replacement for ${selectedProduct}.` : ""}
                  key={selectedProduct}
                  placeholder="Detail operator failure observation, engine knocking, hydraulic fluid leakage, or brake loss..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Operator / Driver (የሾፌር/ኦፕሬተር ስም)
                  </label>
                  <input
                    type="text"
                    name="driverOrOperatorName"
                    placeholder="e.g. Kebede Alemu"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Mechanic / Technician
                  </label>
                  <input
                    type="text"
                    name="mechanicName"
                    placeholder="e.g. Lead Mechanic Tadesse"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Issue Requisition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------
// 5. Checkout Workshop Tool Modal (OF/TNT/EAMD/025)
// -------------------------------------------------------------
export function CheckoutToolButton({
  materialList = [],
}: {
  materialList?: MaterialOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedToolName, setSelectedToolName] = useState("");
  const [toolCode, setToolCode] = useState("");

  const toolOptions = useMemo(() => {
    // Show tools, hardware and all materials
    return buildProductSelectOptions(materialList);
  }, [materialList]);

  const handleToolChange = (val: string, opt?: SelectOption) => {
    setSelectedToolName(val);
    if (opt?.data) {
      setToolCode(opt.data.code || "");
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await checkoutWorkshopTool(formData);
      if (res.success) {
        setIsOpen(false);
        setSelectedToolName("");
        setToolCode("");
      } else {
        setErrorMsg(res.message || "Failed to checkout tool.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-sm text-xs font-semibold uppercase tracking-wider transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        Checkout Tool (OF/025)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-amber-50/50 dark:bg-amber-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 rounded-lg">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    የመፍቻ መቆጣጠሪያ ፎርም / Tool Checkout
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Document №: OF/TNT/EAMD/025 • Issue №: 1
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Assigned Workstation / የተመደበበት *
                </label>
                <input
                  type="text"
                  name="assignedWorkstation"
                  required
                  placeholder="e.g. Bay 1 Heavy Diesel, Track Repair Shop, Mobile Field Service"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              {/* Tool Searchable Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Select Workshop Tool or Equipment (Live Search) *
                </label>
                <SearchableSelect
                  options={toolOptions}
                  value={selectedToolName}
                  onChange={handleToolChange}
                  placeholder="Search tool by name or code..."
                  name="toolType"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Tool Asset Code (Optional)
                  </label>
                  <input
                    type="text"
                    name="toolCode"
                    value={toolCode}
                    onChange={(e) => setToolCode(e.target.value)}
                    placeholder="e.g. TL-IMP-001, TOOL-TRQ-001"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Borrower / Mechanic (የወሰደው ሠራተኛ) *
                  </label>
                  <input
                    type="text"
                    name="recipientEmployee"
                    required
                    placeholder="e.g. Tadesse Bekele"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Inspection / Checkout Condition Remarks
                </label>
                <input
                  type="text"
                  name="inspectionRemarks"
                  defaultValue="Issued in good working condition."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirm Checkout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------
// 6. Return Workshop Tool Modal
// -------------------------------------------------------------
export function ReturnToolButton({ toolId }: { toolId: string }) {
  const [isPending, startTransition] = useTransition();

  const handleReturn = () => {
    if (!confirm("Confirm return of this tool to workshop custody?")) return;
    const formData = new FormData();
    formData.set("id", toolId);
    formData.set("inspectionRemarks", "Returned and inspected in good condition.");

    startTransition(async () => {
      const res = await returnWorkshopTool(formData);
      if (!res.success) {
        alert(res.message || "Failed to process tool return.");
      }
    });
  };

  return (
    <button
      onClick={handleReturn}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition disabled:opacity-50"
    >
      {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
      Return
    </button>
  );
}

// -------------------------------------------------------------
// 7. Create External Repair Order Modal (OF/TNT/EAMD/022)
// -------------------------------------------------------------
export function CreateExternalRepairOrderButton({
  equipmentList = [],
  vehicleList = [],
}: {
  equipmentList?: EquipmentOption[];
  vehicleList?: VehicleOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedPlate, setSelectedPlate] = useState("");
  const [equipmentType, setEquipmentType] = useState("");
  const [equipmentId, setEquipmentId] = useState("");

  const fleetOptions = useMemo(
    () => buildFleetSelectOptions(equipmentList, vehicleList),
    [equipmentList, vehicleList]
  );

  const handleFleetChange = (val: string, opt?: SelectOption) => {
    setSelectedPlate(val);
    if (opt?.data) {
      setEquipmentId(opt.data.id || "");
      setEquipmentType(opt.data.name || opt.data.type || "");
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);
    if (equipmentId) {
      formData.set("equipmentId", equipmentId);
    }

    startTransition(async () => {
      const res = await createExternalRepairOrder(formData);
      if (res.success) {
        setIsOpen(false);
        setSelectedPlate("");
        setEquipmentType("");
        setEquipmentId("");
      } else {
        setErrorMsg(res.message || "Failed to create external repair order.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg shadow-sm text-xs font-semibold uppercase tracking-wider transition-colors"
      >
        <FileText className="w-3.5 h-3.5" />
        New External Order (OF/022)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-purple-50/50 dark:bg-purple-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-400 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    የውጪ ጥገና ማዘዣ ፎርም / External Repair Order
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Document №: OF/TNT/EAMD/022 • Issue №: 1
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              {/* Equipment Searchable Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Machine or Vehicle for External Repair (Live Search) *
                </label>
                <SearchableSelect
                  options={fleetOptions}
                  value={selectedPlate}
                  onChange={handleFleetChange}
                  placeholder="Search fleet by plate number or code..."
                  name="plateOrSn"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Outsource Garage / Specialist Workshop *
                  </label>
                  <input
                    type="text"
                    name="outsourceGarage"
                    required
                    placeholder="e.g. MOENCO Workshop, Kasma Engineering, Paulo Diesel"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Equipment Type *
                  </label>
                  <input
                    type="text"
                    name="equipmentType"
                    value={equipmentType}
                    onChange={(e) => setEquipmentType(e.target.value)}
                    required
                    placeholder="e.g. EXCAVATOR, DUMP TRUCK"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Specialized External Repair Work Description *
                </label>
                <textarea
                  name="workDescription"
                  required
                  rows={2}
                  placeholder="e.g. Cylinder block line boring, hydraulic pump bench test and recalibration, injector testing..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Estimated Cost (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="estimatedCost"
                    defaultValue="0"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Order Date
                  </label>
                  <input
                    type="date"
                    name="orderDate"
                    required
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Issue External Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------
// 8. Create Cannibalization Request Modal (OF/TNT/EAMD/027)
// -------------------------------------------------------------
export function CreateCannibalizationRequestButton({
  equipmentList = [],
  vehicleList = [],
  materialList = [],
}: {
  equipmentList?: EquipmentOption[];
  vehicleList?: VehicleOption[];
  materialList?: MaterialOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Donor & Recipient state
  const [donorPlate, setDonorPlate] = useState("");
  const [donorType, setDonorType] = useState("");
  const [recipientPlate, setRecipientPlate] = useState("");
  const [recipientType, setRecipientType] = useState("");

  // Spare Part state
  const [partName, setPartName] = useState("");
  const [partNo, setPartNo] = useState("");
  const [unit, setUnit] = useState("PCS");
  const [estimatedPrice, setEstimatedPrice] = useState(0);

  const fleetOptions = useMemo(
    () => buildFleetSelectOptions(equipmentList, vehicleList),
    [equipmentList, vehicleList]
  );

  const productOptions = useMemo(
    () => buildProductSelectOptions(materialList),
    [materialList]
  );

  const handleDonorChange = (val: string, opt?: SelectOption) => {
    setDonorPlate(val);
    if (opt?.data) {
      setDonorType(opt.data.name || opt.data.type || "");
    }
  };

  const handleRecipientChange = (val: string, opt?: SelectOption) => {
    setRecipientPlate(val);
    if (opt?.data) {
      setRecipientType(opt.data.name || opt.data.type || "");
    }
  };

  const handleProductChange = (val: string, opt?: SelectOption) => {
    setPartName(val);
    if (opt?.data) {
      setPartNo(opt.data.partNumber || opt.data.code || "");
      if (opt.data.unit) setUnit(opt.data.unit.toUpperCase());
      if (opt.data.unitCost) setEstimatedPrice(Number(opt.data.unitCost));
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createCannibalizationRequest(formData);
      if (res.success) {
        setIsOpen(false);
        setDonorPlate("");
        setDonorType("");
        setRecipientPlate("");
        setRecipientType("");
        setPartName("");
        setPartNo("");
      } else {
        setErrorMsg(res.message || "Failed to record cannibalization request.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-sm text-xs font-semibold uppercase tracking-wider transition-colors"
      >
        <Layers className="w-3.5 h-3.5" />
        New Cannibalization (OF/027)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-rose-50/50 dark:bg-rose-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-400 rounded-lg">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    የዕቃ መለዋወጫ ማዘዋወሪያ / Cannibalization Request
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Document №: OF/TNT/EAMD/027 • Issue №: 1
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              {/* Donor Equipment (From) */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="text-xs font-bold uppercase text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> From Donor Machine (ዕቃው የሚወሰድበት ማሽን)
                </h4>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Select Donor Machine (Live Search) *
                  </label>
                  <SearchableSelect
                    options={fleetOptions}
                    value={donorPlate}
                    onChange={handleDonorChange}
                    placeholder="Search donor equipment by plate or model..."
                    name="fromPlateNo"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Type *
                    </label>
                    <input
                      type="text"
                      name="fromEquipmentType"
                      value={donorType}
                      onChange={(e) => setDonorType(e.target.value)}
                      required
                      placeholder="e.g. EXCAVATOR"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Current Site
                    </label>
                    <input
                      type="text"
                      name="fromAssignedSite"
                      placeholder="e.g. Central Yard"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Target Equipment (To) */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <ArrowRight className="w-3.5 h-3.5" /> To Recipient Machine (ዕቃው የሚገጠምበት ማሽን)
                </h4>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Select Recipient Machine (Live Search) *
                  </label>
                  <SearchableSelect
                    options={fleetOptions}
                    value={recipientPlate}
                    onChange={handleRecipientChange}
                    placeholder="Search recipient equipment by plate or model..."
                    name="toPlateNo"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Type *
                    </label>
                    <input
                      type="text"
                      name="toEquipmentType"
                      value={recipientType}
                      onChange={(e) => setRecipientType(e.target.value)}
                      required
                      placeholder="e.g. DUMP TRUCK"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Operational Site
                    </label>
                    <input
                      type="text"
                      name="toAssignedSite"
                      placeholder="e.g. Ambo Project"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Transferred Part / Assembly Searchable Select */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="text-xs font-bold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" /> Transferred Spare Part / Subassembly
                </h4>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Select Part from Catalog (Live Search) *
                  </label>
                  <SearchableSelect
                    options={productOptions}
                    value={partName}
                    onChange={handleProductChange}
                    placeholder="Search part name or part number..."
                    name="partName"
                    required
                  />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Part No
                    </label>
                    <input
                      type="text"
                      name="partNo"
                      value={partNo}
                      onChange={(e) => setPartNo(e.target.value)}
                      placeholder="e.g. 1R-0716"
                      className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Qty *
                    </label>
                    <input
                      type="number"
                      name="quantity"
                      min="1"
                      defaultValue="1"
                      required
                      className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Unit
                    </label>
                    <input
                      type="text"
                      name="unit"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Est. Price (ETB)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="estimatedPrice"
                      value={estimatedPrice}
                      onChange={(e) => setEstimatedPrice(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Technical Justification (ምክንያት) *
                </label>
                <textarea
                  name="reasonOfCannibalization"
                  required
                  rows={2}
                  placeholder="Explain why part transfer is urgently required (e.g. concrete pour deadline, road section stoppage)..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------
// 9. Create Preventive Maintenance Schedule Modal (OF/TNT/EAMD/074)
// -------------------------------------------------------------
export function CreatePMScheduleEntryButton({
  equipmentList = [],
  vehicleList = [],
}: {
  equipmentList?: EquipmentOption[];
  vehicleList?: VehicleOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedPlate, setSelectedPlate] = useState("");
  const [equipmentType, setEquipmentType] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [scheduleCategory, setScheduleCategory] = useState("EARTH_MOVING_MACHINE");

  const fleetOptions = useMemo(
    () => buildFleetSelectOptions(equipmentList, vehicleList),
    [equipmentList, vehicleList]
  );

  const handleFleetChange = (val: string, opt?: SelectOption) => {
    setSelectedPlate(val);
    if (opt?.data) {
      setEquipmentType(opt.data.name || opt.data.type || "");
      const nameUpper = (opt.data.name || "").toUpperCase();
      if (opt.data.type === "VEHICLE" || nameUpper.includes("TRUCK")) {
        setScheduleCategory("TRUCKS");
        setMake("Sinotruk");
        setModel(opt.data.name || "Howo 371");
      } else if (nameUpper.includes("PICKUP") || nameUpper.includes("PLATZ")) {
        setScheduleCategory("LIGHT_VEHICLES");
        setMake("Toyota");
        setModel(opt.data.name || "Hilux");
      } else {
        setScheduleCategory("EARTH_MOVING_MACHINE");
        setMake("Caterpillar");
        setModel(opt.data.name || "320D");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createPMScheduleEntry(formData);
      if (res.success) {
        setIsOpen(false);
        setSelectedPlate("");
        setEquipmentType("");
        setMake("");
        setModel("");
      } else {
        setErrorMsg(res.message || "Failed to create PM schedule entry.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg shadow-sm text-xs font-semibold uppercase tracking-wider transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        New PM Interval (OF/074)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-teal-50/50 dark:bg-teal-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-400 rounded-lg">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Preventive Maintenance Schedule Entry
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Document №: OF/TNT/EAMD/074 • 250h / 500h / 1000h Cycles
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs rounded-lg">
                  {errorMsg}
                </div>
              )}

              {/* Machine Searchable Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Select Machine or Vehicle (Live Search) *
                </label>
                <SearchableSelect
                  options={fleetOptions}
                  value={selectedPlate}
                  onChange={handleFleetChange}
                  placeholder="Search machinery or vehicle by plate, code, model..."
                  name="plateOrSerialNo"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    PM Category *
                  </label>
                  <select
                    name="scheduleCategory"
                    value={scheduleCategory}
                    onChange={(e) => setScheduleCategory(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="EARTH_MOVING_MACHINE">EARTH MOVING MACHINE</option>
                    <option value="TRUCKS">DUMP TRUCKS & HEAVY VEHICLES</option>
                    <option value="LIGHT_VEHICLES">LIGHT VEHICLES & PICKUPS</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Equipment Type *
                  </label>
                  <input
                    type="text"
                    name="equipmentType"
                    value={equipmentType}
                    onChange={(e) => setEquipmentType(e.target.value)}
                    required
                    placeholder="e.g. EXCAVATOR, DUMP TRUCK, LOADER"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Make
                  </label>
                  <input
                    type="text"
                    name="make"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    placeholder="e.g. CAT, KOMATSU, HOWO"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Model
                  </label>
                  <input
                    type="text"
                    name="model"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. 320D, PC200-8"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Project / Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    placeholder="e.g. Central Yard, Ambo"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Last Service Reading (Hours/KM)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="lastServiceReading"
                    defaultValue="0"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Last Service Type
                  </label>
                  <select
                    name="lastServiceType"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="A">Cycle A (250h / Engine Oil & Filters)</option>
                    <option value="B">Cycle B (500h / Fuel & Hydraulic Filters)</option>
                    <option value="C">Cycle C (1000h / Full Transmission & Drivetrain)</option>
                    <option value="D">Cycle D (2000h / Major Comprehensive Overhaul)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Next Due Reading (Hours/KM) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="nextServiceReading"
                    required
                    placeholder="e.g. 250"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Next Service Type *
                  </label>
                  <select
                    name="nextServiceType"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
                  >
                    <option value="A">Cycle A (250h - Engine Oil & Filter)</option>
                    <option value="B">Cycle B (500h - Fuel & Hyd. Filters)</option>
                    <option value="C">Cycle C (1000h - Transmission & Final Drive)</option>
                    <option value="D">Cycle D (2000h - Major System Overhaul)</option>
                    <option value="A2">Cycle A2 (2250h Service)</option>
                    <option value="B2">Cycle B2 (2500h Service)</option>
                    <option value="C2">Cycle C2 (3000h Service)</option>
                    <option value="D2">Cycle D2 (4000h Major Service)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Current Engine Meter Reading (Hours/KM)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="currentReading"
                    defaultValue="0"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Current Reading Date
                  </label>
                  <input
                    type="date"
                    name="currentReadingDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Schedule Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
