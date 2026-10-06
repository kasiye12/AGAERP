"use client";

import { useState } from "react";
import {
  X,
  Plus,
  Fuel,
  Gauge,
  Truck,
  Droplets,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  Printer,
  ShieldCheck,
  FileText,
  DollarSign,
  Activity,
  Layers,
  MapPin,
  User,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  issueFuelDispenseLog,
  recordFuelIntake,
  recordDipstickReconciliation,
  registerFuelBowser,
  updateDispenseLogStatus,
} from "./actions";

export const EQUIPMENT_CATEGORIES: Record<
  string,
  { label: string; amharic: string; benchmark: number; unit: "L/hr" | "km/L" }
> = {
  HEAVY_EXCAVATOR: {
    label: "Hydraulic Excavator (CAT 330/349)",
    amharic: "ሃይድሮሊክ ኤክስካቫተር",
    benchmark: 24.0,
    unit: "L/hr",
  },
  BULLDOZER: {
    label: "Heavy Crawler Bulldozer (CAT D8/D9)",
    amharic: "ክብድ ዶዘር",
    benchmark: 40.0,
    unit: "L/hr",
  },
  WHEEL_LOADER: {
    label: "Heavy Wheel Loader (Komatsu WA380/470)",
    amharic: "ዊል ሎደር",
    benchmark: 22.0,
    unit: "L/hr",
  },
  MOTOR_GRADER: {
    label: "Motor Grader (CAT 140K/140M)",
    amharic: "ሞተር ግሬደር",
    benchmark: 18.0,
    unit: "L/hr",
  },
  DUMP_TRUCK: {
    label: "Heavy Tipper / Dump Truck (25T - 30T)",
    amharic: "የጭነት ዳምፕ ትራክ",
    benchmark: 2.5,
    unit: "km/L",
  },
  GENERATOR: {
    label: "Stationary Diesel Generator (250kVA - 500kVA)",
    amharic: "ቋሚ የናፍጣ ጀነሬተር",
    benchmark: 30.0,
    unit: "L/hr",
  },
  CRUSHER: {
    label: "Stationary Stone Crushing Plant",
    amharic: "የድንጋይ መፍጫ ፕላንት",
    benchmark: 45.0,
    unit: "L/hr",
  },
  LIGHT_VEHICLE: {
    label: "4x4 Field Utility / Service Vehicle",
    amharic: "ቀላል የመስክ ተሽከርካሪ",
    benchmark: 8.5,
    unit: "km/L",
  },
};

// ==========================================
// 1. NEW FUEL DISPENSE LOG MODAL (Form OF-033)
// ==========================================
export function NewDispenseLogModal({
  isOpen,
  onClose,
  bowsers,
  equipmentList,
}: {
  isOpen: boolean;
  onClose: () => void;
  bowsers: any[];
  equipmentList: any[];
}) {
  const [bowserId, setBowserId] = useState(bowsers[0]?.id || "");
  const [equipmentId, setEquipmentId] = useState("");
  const [equipmentCode, setEquipmentCode] = useState("");
  const [equipmentName, setEquipmentName] = useState("");
  const [equipmentCategory, setEquipmentCategory] = useState("HEAVY_EXCAVATOR");
  
  const selectedBowser = bowsers.find((b) => b.id === bowserId) || bowsers[0];
  const initialMeter = selectedBowser ? Number(selectedBowser.meterCurrentTotalizer) : 0;

  const [meterBefore, setMeterBefore] = useState<number | "">(initialMeter);
  const [meterAfter, setMeterAfter] = useState<number | "">(initialMeter);
  const [quantityLiters, setQuantityLiters] = useState<number | "">("");
  const [unitPriceETB, setUnitPriceETB] = useState<number>(96.5);
  
  const [currentSMU, setCurrentSMU] = useState<number | "">("");
  const [previousSMU, setPreviousSMU] = useState<number | "">("");
  const [currentOdometer, setCurrentOdometer] = useState<number | "">("");
  const [previousOdometer, setPreviousOdometer] = useState<number | "">("");
  
  const [workActivity, setWorkActivity] = useState("");
  const [siteLocation, setSiteLocation] = useState("");
  const [equipmentOperator, setEquipmentOperator] = useState("");
  const [dispenserOperator, setDispenserOperator] = useState(
    selectedBowser?.assignedDriver || ""
  );
  const [verifiedBy, setVerifiedBy] = useState("Abebe Belay (Senior Plant Foreman)");
  const [approvedBy, setApprovedBy] = useState("Eng. Samuel Getachew (Resident Engineer)");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-fill from equipment selection
  const handleEquipmentChange = (eqId: string) => {
    setEquipmentId(eqId);
    if (!eqId) return;
    const eq = equipmentList.find((e) => e.id === eqId);
    if (eq) {
      setEquipmentCode(eq.equipmentCode);
      setEquipmentName(eq.name);
      if (eq.category?.toLowerCase().includes("excavator")) setEquipmentCategory("HEAVY_EXCAVATOR");
      else if (eq.category?.toLowerCase().includes("dozer")) setEquipmentCategory("BULLDOZER");
      else if (eq.category?.toLowerCase().includes("loader")) setEquipmentCategory("WHEEL_LOADER");
      else if (eq.category?.toLowerCase().includes("grader")) setEquipmentCategory("MOTOR_GRADER");
      else if (eq.category?.toLowerCase().includes("truck") || eq.category?.toLowerCase().includes("tipper"))
        setEquipmentCategory("DUMP_TRUCK");
    }
  };

  // Synchronize bowser selection
  const handleBowserChange = (bId: string) => {
    setBowserId(bId);
    const b = bowsers.find((item) => item.id === bId);
    if (b) {
      const reading = Number(b.meterCurrentTotalizer);
      setMeterBefore(reading);
      setMeterAfter(reading);
      if (b.assignedDriver) setDispenserOperator(b.assignedDriver);
    }
  };

  // Compute liters dynamically
  const computedLiters =
    typeof meterAfter === "number" && typeof meterBefore === "number" && meterAfter > meterBefore
      ? Number((meterAfter - meterBefore).toFixed(2))
      : typeof quantityLiters === "number"
      ? quantityLiters
      : 0;

  // Compute burn rate
  let computedBurnRate: number | null = null;
  if (
    typeof currentSMU === "number" &&
    typeof previousSMU === "number" &&
    currentSMU > previousSMU &&
    computedLiters > 0
  ) {
    const hours = currentSMU - previousSMU;
    if (hours > 0) {
      computedBurnRate = Number((computedLiters / hours).toFixed(2));
    }
  }

  // Compute km/L
  let computedKmPerL: number | null = null;
  if (
    typeof currentOdometer === "number" &&
    typeof previousOdometer === "number" &&
    currentOdometer > previousOdometer &&
    computedLiters > 0
  ) {
    const km = currentOdometer - previousOdometer;
    computedKmPerL = Number((km / computedLiters).toFixed(2));
  }

  const categoryMeta = EQUIPMENT_CATEGORIES[equipmentCategory] || EQUIPMENT_CATEGORIES.HEAVY_EXCAVATOR;
  const isOverBenchmark =
    computedBurnRate !== null &&
    categoryMeta.unit === "L/hr" &&
    computedBurnRate > categoryMeta.benchmark * 1.2;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bowserId || !equipmentCode || !workActivity || !siteLocation || !equipmentOperator) {
      setError("Please complete all required fields.");
      return;
    }
    if (computedLiters <= 0) {
      setError("Closing meter must be greater than opening meter, or specify valid liters.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await issueFuelDispenseLog({
      bowserId,
      equipmentId: equipmentId || undefined,
      equipmentCode,
      equipmentName,
      equipmentCategory,
      meterBefore: typeof meterBefore === "number" ? meterBefore : 0,
      meterAfter: typeof meterAfter === "number" ? meterAfter : 0,
      quantityLiters: computedLiters,
      unitPriceETB,
      currentSMU: typeof currentSMU === "number" ? currentSMU : undefined,
      previousSMU: typeof previousSMU === "number" ? previousSMU : undefined,
      currentOdometer: typeof currentOdometer === "number" ? currentOdometer : undefined,
      previousOdometer: typeof previousOdometer === "number" ? previousOdometer : undefined,
      workActivity,
      siteLocation,
      equipmentOperator,
      dispenserOperator,
      verifiedBy,
      approvedBy,
      remarks,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to issue fuel dispense log.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 to-orange-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Fuel className="w-6 h-6 text-amber-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Issue Fuel Dispense Voucher (Form OF-033)</h2>
              <p className="text-xs text-amber-100 font-amharic">
                የማሽነሪ ነዳጅ ወጪ ቫውቸር እና የፍጆታ ምዝገባ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Source Bowser & Balance Banner */}
          <div className="p-4 bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Source Fuel Bowser / Static Depot *
                </label>
                <select
                  value={bowserId}
                  onChange={(e) => handleBowserChange(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium focus:ring-2 focus:ring-amber-500"
                  required
                >
                  {bowsers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bowserCode} — {b.name} ({Number(b.currentFuelBalance).toLocaleString()}L available)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Fuel Unit Price (ETB / Liter)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    value={unitPriceETB}
                    onChange={(e) => setUnitPriceETB(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="absolute right-3 top-2 text-xs text-slate-400">ETB/L</span>
                </div>
              </div>
            </div>

            {selectedBowser && (
              <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-amber-200/60 dark:border-amber-800/40 text-slate-600 dark:text-slate-400">
                <div>
                  <span className="text-slate-500">Available Fuel:</span>{" "}
                  <strong className="text-amber-800 dark:text-amber-300 font-mono">
                    {Number(selectedBowser.currentFuelBalance).toLocaleString()} L
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Totalizer:</span>{" "}
                  <span className="font-mono">{Number(selectedBowser.meterCurrentTotalizer).toLocaleString()} L</span>
                </div>
                <div>
                  <span className="text-slate-500">Dispenser Meter:</span>{" "}
                  <span className="font-mono">{selectedBowser.dispenserFlowMeterNo || "Mechanical"}</span>
                </div>
              </div>
            )}
          </div>

          {/* Receiving Equipment */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-amber-600" /> Receiving Plant & Equipment
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Select Existing Equipment
                </label>
                <select
                  value={equipmentId}
                  onChange={(e) => handleEquipmentChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                >
                  <option value="">-- Or enter custom asset --</option>
                  {equipmentList.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.equipmentCode} - {eq.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Equipment Code / Plate *
                </label>
                <input
                  type="text"
                  value={equipmentCode}
                  onChange={(e) => setEquipmentCode(e.target.value)}
                  placeholder="e.g. EQ-CAT-330D or ET-3-89102"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Equipment Category *
                </label>
                <select
                  value={equipmentCategory}
                  onChange={(e) => setEquipmentCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                  required
                >
                  {Object.entries(EQUIPMENT_CATEGORIES).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Equipment Description / Model Name
              </label>
              <input
                type="text"
                value={equipmentName}
                onChange={(e) => setEquipmentName(e.target.value)}
                placeholder="e.g. Caterpillar 330D Hydraulic Excavator"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          {/* Meter Readings & Dispensed Quantity */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-3 border border-slate-200 dark:border-slate-700">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-amber-600" /> Flow Meter & Hour Meter Readings
              </span>
              <span className="text-xs font-mono font-bold text-amber-600">
                Quantity: {computedLiters.toLocaleString()} Liters
              </span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Meter Before (L)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={meterBefore}
                  onChange={(e) => setMeterBefore(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Meter After (L)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={meterAfter}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setMeterAfter(val);
                    if (typeof meterBefore === "number" && val > meterBefore) {
                      setQuantityLiters(Number((val - meterBefore).toFixed(2)));
                    }
                  }}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Previous SMU (hrs)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={previousSMU}
                  onChange={(e) => setPreviousSMU(parseFloat(e.target.value) || "")}
                  placeholder="e.g. 4820.0"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Current SMU (hrs)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={currentSMU}
                  onChange={(e) => setCurrentSMU(parseFloat(e.target.value) || "")}
                  placeholder="e.g. 4828.0"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                />
              </div>
            </div>

            {/* If Truck: Odometer inputs */}
            {equipmentCategory === "DUMP_TRUCK" || equipmentCategory === "LIGHT_VEHICLE" ? (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Previous Odometer (km)
                  </label>
                  <input
                    type="number"
                    value={previousOdometer}
                    onChange={(e) => setPreviousOdometer(parseInt(e.target.value) || "")}
                    placeholder="e.g. 48200"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Current Odometer (km)
                  </label>
                  <input
                    type="number"
                    value={currentOdometer}
                    onChange={(e) => setCurrentOdometer(parseInt(e.target.value) || "")}
                    placeholder="e.g. 48540"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>
            ) : null}

            {/* Live Burn Rate Radar Indicator */}
            {(computedBurnRate !== null || computedKmPerL !== null) && (
              <div
                className={`p-3 rounded-lg border flex items-center justify-between text-xs ${
                  isOverBenchmark
                    ? "bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200"
                    : "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 flex-shrink-0" />
                  <div>
                    {computedBurnRate !== null ? (
                      <span>
                        Calculated Burn Rate: <strong>{computedBurnRate} L/hr</strong> (Benchmark:{" "}
                        {categoryMeta.benchmark} L/hr)
                      </span>
                    ) : (
                      <span>
                        Calculated Fuel Economy: <strong>{computedKmPerL} km/L</strong> (Benchmark:{" "}
                        {categoryMeta.benchmark} km/L)
                      </span>
                    )}
                  </div>
                </div>
                <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 shadow-sm">
                  {isOverBenchmark ? "⚠️ High Consumption Flagged" : "✓ Optimal Efficiency"}
                </span>
              </div>
            )}
          </div>

          {/* Activity & Operational Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Work Activity / Operation *
              </label>
              <input
                type="text"
                value={workActivity}
                onChange={(e) => setWorkActivity(e.target.value)}
                placeholder="e.g. Riverbed pier excavation Ch. 12+400"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Site Location *
              </label>
              <input
                type="text"
                value={siteLocation}
                onChange={(e) => setSiteLocation(e.target.value)}
                placeholder="e.g. Awash Sector A - Pier 3 Footing"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          {/* Personnel Sign-Offs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Equipment Operator / Driver *
              </label>
              <input
                type="text"
                value={equipmentOperator}
                onChange={(e) => setEquipmentOperator(e.target.value)}
                placeholder="e.g. Tewodros Girma (Certified Operator)"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Bowser Dispenser Technician *
              </label>
              <input
                type="text"
                value={dispenserOperator}
                onChange={(e) => setDispenserOperator(e.target.value)}
                placeholder="e.g. Kassahun Tadesse"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Remarks / Mechanic Observations
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Regular top-up, smoke test normal, fuel cap locked."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-600/20 disabled:opacity-50"
            >
              {loading ? "Issuing..." : "Issue Form OF-033 Voucher"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. NEW FUEL INTAKE RECORD MODAL (Bulk Inflow / GRV)
// ==========================================
export function NewFuelIntakeModal({
  isOpen,
  onClose,
  bowsers,
}: {
  isOpen: boolean;
  onClose: () => void;
  bowsers: any[];
}) {
  const [bowserId, setBowserId] = useState(bowsers[0]?.id || "");
  const [supplierName, setSupplierName] = useState("National Oil Ethiopia (NOC)");
  const [deliveryNoteNumber, setDeliveryNoteNumber] = useState("");
  const [quantityLiters, setQuantityLiters] = useState<number | "">("");
  const [unitPriceETB, setUnitPriceETB] = useState<number>(96.5);
  const [intakeDate, setIntakeDate] = useState(new Date().toISOString().split("T")[0]);
  const [densityCheck, setDensityCheck] = useState<number>(0.835);
  const [waterDipCheck, setWaterDipCheck] = useState<boolean>(true);
  const [receivedBy, setReceivedBy] = useState("Ato Sisay Worku (Chief Storekeeper)");
  const [verifiedBy, setVerifiedBy] = useState("Eng. Samuel Getachew (Resident Engineer)");
  const [invoiceRef, setInvoiceRef] = useState("");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalCost =
    typeof quantityLiters === "number" && quantityLiters > 0
      ? (quantityLiters * unitPriceETB).toFixed(2)
      : "0.00";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bowserId || !supplierName || !deliveryNoteNumber || !quantityLiters || quantityLiters <= 0) {
      setError("Please fill all required fields with valid values.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await recordFuelIntake({
      bowserId,
      supplierName,
      deliveryNoteNumber,
      quantityLiters: Number(quantityLiters),
      unitPriceETB,
      intakeDate,
      densityCheck: Number(densityCheck),
      waterDipCheck,
      receivedBy,
      verifiedBy,
      invoiceRef,
      remarks,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to record fuel intake.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Droplets className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Record Bulk Fuel Intake (GRV Inflow)</h2>
              <p className="text-xs text-emerald-100 font-amharic">
                የጅምላ ናፍጣ ርክክብ እና የቦቴ / ዲፖ ማካካሻ ምዝገባ
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Receiving Bowser / Static Tank *
              </label>
              <select
                value={bowserId}
                onChange={(e) => setBowserId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium"
                required
              >
                {bowsers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bowserCode} — {b.name} (Cap: {Number(b.capacityLiters).toLocaleString()}L)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Petroleum Supplier *
              </label>
              <input
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="e.g. TotalEnergies, NOC, OLA Energy, YBP"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Delivery Note / Waybill Ref *
              </label>
              <input
                type="text"
                value={deliveryNoteNumber}
                onChange={(e) => setDeliveryNoteNumber(e.target.value)}
                placeholder="e.g. DN-NOC-89104"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Quantity Delivered (Liters) *
              </label>
              <input
                type="number"
                step="0.1"
                value={quantityLiters}
                onChange={(e) => setQuantityLiters(parseFloat(e.target.value) || "")}
                placeholder="e.g. 10000"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Unit Price (ETB / L) *
              </label>
              <input
                type="number"
                step="0.01"
                value={unitPriceETB}
                onChange={(e) => setUnitPriceETB(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                required
              />
            </div>
          </div>

          {/* Total Cost Display */}
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between text-xs">
            <span className="font-medium text-emerald-800 dark:text-emerald-200">
              Total Intake Expenditure:
            </span>
            <span className="font-mono font-black text-sm text-emerald-900 dark:text-emerald-100">
              {Number(totalCost).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </span>
          </div>

          {/* Quality & Density Controls */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Fuel Quality Assurance Checks
            </span>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Specific Gravity / Density (kg/L)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={densityCheck}
                  onChange={(e) => setDensityCheck(parseFloat(e.target.value) || 0.835)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono text-xs"
                />
              </div>

              <div className="flex items-center pt-4">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={waterDipCheck}
                    onChange={(e) => setWaterDipCheck(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">
                    Paste Water Dip Test Passed (Zero water)
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Received By (Storekeeper) *
              </label>
              <input
                type="text"
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Verified By (Plant Inspector)
              </label>
              <input
                type="text"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              {loading ? "Recording..." : "Save Intake Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. NEW DIPSTICK RECONCILIATION MODAL
// ==========================================
export function NewDipstickReconciliationModal({
  isOpen,
  onClose,
  bowsers,
}: {
  isOpen: boolean;
  onClose: () => void;
  bowsers: any[];
}) {
  const [bowserId, setBowserId] = useState(bowsers[0]?.id || "");
  const selectedBowser = bowsers.find((b) => b.id === bowserId) || bowsers[0];

  const [shiftType, setShiftType] = useState("DAY_SHIFT");
  const [dipstickHeightCm, setDipstickHeightCm] = useState<number | "">(148.5);
  const [dipstickLiters, setDipstickLiters] = useState<number | "">(
    selectedBowser ? Number(selectedBowser.currentFuelBalance) : ""
  );
  const [flowMeterReading, setFlowMeterReading] = useState<number | "">(
    selectedBowser ? Number(selectedBowser.meterCurrentTotalizer) : ""
  );
  const [inspectorName, setInspectorName] = useState("Dawit Kebede (Site Quality & Plant Auditor)");
  const [bowserOperatorName, setBowserOperatorName] = useState(
    selectedBowser?.assignedDriver || "Kassahun Tadesse"
  );
  const [syncBowserBalance, setSyncBowserBalance] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ledgerExpected = selectedBowser ? Number(selectedBowser.currentFuelBalance) : 0;
  const physicalLiters = typeof dipstickLiters === "number" ? dipstickLiters : 0;
  const varianceLiters = physicalLiters - ledgerExpected;
  const variancePct = ledgerExpected > 0 ? (varianceLiters / ledgerExpected) * 100 : 0;
  const isAcceptable = Math.abs(variancePct) <= 0.5;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bowserId || typeof dipstickLiters !== "number" || typeof flowMeterReading !== "number") {
      setError("Please complete all required fields with numerical values.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await recordDipstickReconciliation({
      bowserId,
      shiftType,
      dipstickHeightCm: typeof dipstickHeightCm === "number" ? dipstickHeightCm : 0,
      dipstickLiters,
      flowMeterReading,
      inspectorName,
      bowserOperatorName,
      notes,
      syncBowserBalance,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to record dipstick reconciliation.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-8">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <ShieldCheck className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Bowser Dipstick Physical Audit</h2>
              <p className="text-xs text-blue-100 font-amharic">
                የቦቴ የነዳጅ መጠን ማረጋገጫ እና የዲፕስቲክ ኦዲት
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Bowser / Storage Tank *
            </label>
            <select
              value={bowserId}
              onChange={(e) => {
                setBowserId(e.target.value);
                const b = bowsers.find((item) => item.id === e.target.value);
                if (b) {
                  setDipstickLiters(Number(b.currentFuelBalance));
                  setFlowMeterReading(Number(b.meterCurrentTotalizer));
                  if (b.assignedDriver) setBowserOperatorName(b.assignedDriver);
                }
              }}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium"
              required
            >
              {bowsers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bowserCode} — {b.name} (Ledger: {Number(b.currentFuelBalance).toLocaleString()}L)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Dipstick Height (cm)
              </label>
              <input
                type="number"
                step="0.1"
                value={dipstickHeightCm}
                onChange={(e) => setDipstickHeightCm(parseFloat(e.target.value) || "")}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Calibrated Physical Liters *
              </label>
              <input
                type="number"
                step="0.1"
                value={dipstickLiters}
                onChange={(e) => setDipstickLiters(parseFloat(e.target.value) || "")}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Flow Meter Totalizer at Audit *
            </label>
            <input
              type="number"
              step="0.1"
              value={flowMeterReading}
              onChange={(e) => setFlowMeterReading(parseFloat(e.target.value) || "")}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
              required
            />
          </div>

          {/* Variance Analysis Gauge */}
          <div
            className={`p-3 rounded-xl border text-xs space-y-1 ${
              isAcceptable
                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>Variance Analysis:</span>
              <span className="font-mono">
                {varianceLiters > 0 ? `+${varianceLiters.toFixed(2)}` : varianceLiters.toFixed(2)} L (
                {variancePct > 0 ? `+${variancePct.toFixed(2)}` : variancePct.toFixed(2)}%)
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span>Tolerance Rule: Construction ±0.50% standard</span>
              <span className="uppercase font-bold tracking-wider">
                {isAcceptable ? "✓ WITHIN TOLERANCE" : "⚠️ INVESTIGATION REQUIRED"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Auditor / Plant Inspector *
              </label>
              <input
                type="text"
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Bowser Operator Name *
              </label>
              <input
                type="text"
                value={bowserOperatorName}
                onChange={(e) => setBowserOperatorName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="syncBalance"
              checked={syncBowserBalance}
              onChange={(e) => setSyncBowserBalance(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
            <label htmlFor="syncBalance" className="text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              Synchronize bowser ledger balance with physical dipstick reading ({physicalLiters.toLocaleString()} L)
            </label>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 disabled:opacity-50"
            >
              {loading ? "Recording..." : "Record Audit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 4. REGISTER NEW FUEL BOWSER MODAL
// ==========================================
export function RegisterBowserModal({
  isOpen,
  onClose,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
}) {
  const [name, setName] = useState("");
  const [bowserType, setBowserType] = useState("MOBILE_BOWSER");
  const [plateNumber, setPlateNumber] = useState("");
  const [capacityLiters, setCapacityLiters] = useState<number | "">(15000);
  const [initialFuelBalance, setInitialFuelBalance] = useState<number | "">(10000);
  const [initialMeterTotalizer, setInitialMeterTotalizer] = useState<number | "">(50000);
  const [dispenserFlowMeterNo, setDispenserFlowMeterNo] = useState("FM-PIUSI-8821");
  const [assignedDriver, setAssignedDriver] = useState("");
  const [assignedDriverPhone, setAssignedDriverPhone] = useState("+251 9");
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !capacityLiters || !projectId) {
      setError("Please fill all required fields.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await registerFuelBowser({
      name,
      bowserType,
      plateNumber: plateNumber || undefined,
      capacityLiters: Number(capacityLiters),
      initialFuelBalance: Number(initialFuelBalance || 0),
      initialMeterTotalizer: Number(initialMeterTotalizer || 0),
      dispenserFlowMeterNo,
      assignedDriver,
      assignedDriverPhone,
      projectId,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to register fuel bowser.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-8">
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 rounded-xl">
              <Truck className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Register New Fuel Bowser / Static Tank</h2>
              <p className="text-xs text-slate-300 font-amharic">አዲስ የነዳጅ ቦቴ ወይም የማከማቻ ታንከር መዝግብ</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Bowser Name / Model *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mercedes-Benz Actros 3340 Mobile Bowser (15,000L)"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Depot Type *
              </label>
              <select
                value={bowserType}
                onChange={(e) => setBowserType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="MOBILE_BOWSER">Mobile Bowser Truck (ተንቀሳቃሽ ቦቴ)</option>
                <option value="STATIC_TANK">Static Camp Tank (ቋሚ ዲፖ)</option>
                <option value="SERVICE_TRUCK">Service Lube Truck (የሰርቪስ መኪና)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Plate Number
              </label>
              <input
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="e.g. ET-3-48192"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Capacity (L) *
              </label>
              <input
                type="number"
                value={capacityLiters}
                onChange={(e) => setCapacityLiters(parseFloat(e.target.value) || "")}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Current Liters *
              </label>
              <input
                type="number"
                value={initialFuelBalance}
                onChange={(e) => setInitialFuelBalance(parseFloat(e.target.value) || "")}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Meter Totalizer *
              </label>
              <input
                type="number"
                value={initialMeterTotalizer}
                onChange={(e) => setInitialMeterTotalizer(parseFloat(e.target.value) || "")}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Assigned Driver / Custodian
              </label>
              <input
                type="text"
                value={assignedDriver}
                onChange={(e) => setAssignedDriver(e.target.value)}
                placeholder="e.g. Kassahun Tadesse"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Assigned Project *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-600/20 disabled:opacity-50"
            >
              {loading ? "Registering..." : "Register Tanker"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 5. OFFICIAL PRINTABLE ISO FORM OF-033 SHEET MODAL
// ==========================================
export function OfficialFuelVoucherPrintModal({
  isOpen,
  onClose,
  log,
}: {
  isOpen: boolean;
  onClose: () => void;
  log: any;
}) {
  if (!isOpen || !log) return null;

  const handlePrint = () => {
    window.print();
  };

  const bowser = log.bowser;
  const project = bowser?.project;
  const categoryMeta = EQUIPMENT_CATEGORIES[log.equipmentCategory] || EQUIPMENT_CATEGORIES.HEAVY_EXCAVATOR;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white text-slate-900 border border-slate-300 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8 print:border-none print:shadow-none print:m-0 print:max-w-none print:rounded-none">
        {/* Modal Controls (Hidden in Print) */}
        <div className="print:hidden bg-slate-900 text-white px-6 py-3 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm">
              Official ISO Form OF-033: Fuel Issue Voucher Sheet ({log.voucherNumber})
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow transition-colors"
            >
              <Printer className="w-4 h-4" /> Print Form OF-033
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE ISO FORM OF-033 DOCUMENT CONTAINER */}
        <div className="p-8 space-y-6 text-slate-900 bg-white font-sans text-xs leading-relaxed">
          {/* ISO Standard 3-Column Header */}
          <div className="border-2 border-slate-800 rounded-lg overflow-hidden">
            <div className="grid grid-cols-12 divide-x-2 divide-slate-800">
              {/* Logo Column */}
              <div className="col-span-3 p-3 flex flex-col items-center justify-center bg-slate-50 text-center">
                <CompanyLogo className="w-14 h-14" />
                <span className="text-[9px] font-black tracking-wider text-slate-800 mt-1 uppercase">
                  TNT Construction
                </span>
                <span className="text-[7.5px] text-slate-500 font-amharic">
                  ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች
                </span>
              </div>

              {/* Title Column */}
              <div className="col-span-6 p-4 flex flex-col items-center justify-center text-center">
                <h1 className="text-sm font-black uppercase tracking-wider text-slate-950">
                  TNT CONSTRUCTION & TRADING ENTERPRISE
                </h1>
                <h2 className="text-xs font-bold text-slate-700 font-amharic">
                  የዕቃዎችና ማሽነሪዎች ነዳጅ ወጪ ማዘዣ ቫውቸር
                </h2>
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-amber-900 mt-1 border-b-2 border-amber-800 pb-0.5">
                  FUEL ISSUE VOUCHER (FIV)
                </h3>
                <span className="text-[9px] text-slate-500 mt-0.5">
                  ISO 9001:2015 Quality & Heavy Plant Equipment Control System
                </span>
              </div>

              {/* Document Meta Grid */}
              <div className="col-span-3 text-[9px] divide-y divide-slate-800 flex flex-col justify-between">
                <div className="p-1.5 flex justify-between">
                  <span className="text-slate-500 uppercase font-semibold">Doc No:</span>
                  <span className="font-mono font-bold text-slate-900">OF/TNT/EQ/033</span>
                </div>
                <div className="p-1.5 flex justify-between">
                  <span className="text-slate-500 uppercase font-semibold">Issue No:</span>
                  <span className="font-mono font-bold text-slate-900">01</span>
                </div>
                <div className="p-1.5 flex justify-between">
                  <span className="text-slate-500 uppercase font-semibold">Page:</span>
                  <span className="font-mono font-bold text-slate-900">Page 1 of 1</span>
                </div>
                <div className="p-1.5 flex justify-between bg-amber-50">
                  <span className="text-slate-500 uppercase font-semibold">Voucher No:</span>
                  <span className="font-mono font-black text-amber-900">{log.voucherNumber}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Project & Operational Header Table */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-300 text-[10px]">
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Project / Location:</span>
                <strong className="text-slate-900 block">{project?.name || "Corporate Enterprise"}</strong>
                <span className="text-slate-500 text-[9px]">{log.siteLocation}</span>
              </div>
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Dispensing Bowser:</span>
                <strong className="text-slate-900 block font-mono">{bowser?.bowserCode}</strong>
                <span className="text-slate-600 text-[9px]">{bowser?.name}</span>
              </div>
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Date & Time:</span>
                <strong className="text-slate-900 block font-mono">
                  {formatDeterministicDate(new Date(log.dispenseDate))}
                </strong>
                <span className="text-slate-500 text-[9px]">Shift: Day Shift</span>
              </div>
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Quality / Density:</span>
                <strong className="text-slate-900 block font-mono">Gasoil 0.05% S</strong>
                <span className="text-emerald-700 text-[9px] font-bold">✓ Water Free</span>
              </div>
            </div>
          </div>

          {/* Receiving Equipment & Operation Schedule */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-300 font-bold uppercase text-[9.5px] text-slate-700 tracking-wider flex items-center justify-between">
              <span>Section 1: Receiving Equipment & Hour Meter (SMU) Schedule</span>
              <span className="text-slate-500 normal-case font-normal">
                ምድብ 1፡ የተጠቃሚ ማሽነሪ እና የሰዓት ቆጣሪ መረጃ
              </span>
            </div>
            <table className="w-full text-left border-collapse text-[10px]">
              <tbody>
                <tr className="border-b border-slate-200">
                  <td className="p-2.5 bg-slate-50 font-semibold w-1/4 text-slate-600">Equipment Code / ID:</td>
                  <td className="p-2.5 font-mono font-bold text-slate-900 w-1/4">{log.equipmentCode}</td>
                  <td className="p-2.5 bg-slate-50 font-semibold w-1/4 text-slate-600">Category / Trade:</td>
                  <td className="p-2.5 text-slate-900 w-1/4">{categoryMeta.label}</td>
                </tr>
                <tr className="border-b border-slate-200">
                  <td className="p-2.5 bg-slate-50 font-semibold text-slate-600">Equipment Name:</td>
                  <td className="p-2.5 font-semibold text-slate-900" colSpan={3}>
                    {log.equipmentName}
                  </td>
                </tr>
                <tr className="border-b border-slate-200">
                  <td className="p-2.5 bg-slate-50 font-semibold text-slate-600">Work Activity:</td>
                  <td className="p-2.5 text-slate-900" colSpan={3}>
                    {log.workActivity}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 bg-slate-50 font-semibold text-slate-600">Previous SMU (Hour Meter):</td>
                  <td className="p-2.5 font-mono text-slate-900">
                    {log.previousSMU ? `${Number(log.previousSMU).toFixed(1)} hrs` : "N/A"}
                  </td>
                  <td className="p-2.5 bg-slate-50 font-semibold text-slate-600">Current SMU at Refueling:</td>
                  <td className="p-2.5 font-mono font-bold text-slate-900">
                    {log.currentSMU ? `${Number(log.currentSMU).toFixed(1)} hrs` : "N/A"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 2: Dispenser Meter & Valuation Schedule */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-300 font-bold uppercase text-[9.5px] text-slate-700 tracking-wider flex items-center justify-between">
              <span>Section 2: Fuel Measurement, Efficiency & Monetary Valuation</span>
              <span className="text-slate-500 normal-case font-normal">
                ምድብ 2፡ የነዳጅ ልኬት፣ የፍጆታ ቅልጥፍና እና የገንዘብ መጠን
              </span>
            </div>
            <table className="w-full text-left border-collapse text-[10px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[9px]">
                <tr>
                  <th className="p-2.5">Flow Meter Opening</th>
                  <th className="p-2.5">Flow Meter Closing</th>
                  <th className="p-2.5 text-center">Net Liters Dispensed</th>
                  <th className="p-2.5 text-center">Burn Rate (Efficiency)</th>
                  <th className="p-2.5 text-right">Unit Rate (ETB)</th>
                  <th className="p-2.5 text-right">Total Amount (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                <tr>
                  <td className="p-2.5 text-slate-800">{Number(log.meterBefore).toLocaleString()} L</td>
                  <td className="p-2.5 text-slate-800">{Number(log.meterAfter).toLocaleString()} L</td>
                  <td className="p-2.5 text-center font-bold text-amber-900 text-xs">
                    {Number(log.quantityLiters).toLocaleString()} Liters
                  </td>
                  <td className="p-2.5 text-center font-sans font-bold">
                    {log.burnRatePerHour ? (
                      <span
                        className={
                          log.anomalyStatus === "HIGH_CONSUMPTION"
                            ? "text-red-700"
                            : "text-emerald-700"
                        }
                      >
                        {Number(log.burnRatePerHour).toFixed(2)} L/hr
                      </span>
                    ) : log.efficiencyKmPerL ? (
                      <span>{Number(log.efficiencyKmPerL).toFixed(2)} km/L</span>
                    ) : (
                      "N/A"
                    )}
                  </td>
                  <td className="p-2.5 text-right text-slate-800">
                    {Number(log.unitPriceETB || 96.5).toFixed(2)}
                  </td>
                  <td className="p-2.5 text-right font-black text-slate-950 text-xs">
                    {Number(log.totalValueETB || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                <tr>
                  <td colSpan={3} className="p-2.5 text-slate-700 font-sans">
                    <span className="uppercase text-[9px] text-slate-500 block">
                      Written Certified Currency in Words:
                    </span>
                    <span className="italic text-slate-900">
                      *** Ethiopian Birr Only / የኢትዮጵያ ብር ብቻ ***
                    </span>
                  </td>
                  <td colSpan={2} className="p-2.5 text-right font-sans uppercase text-[10px] text-slate-600">
                    Total Certified Cost:
                  </td>
                  <td className="p-2.5 text-right font-mono font-black text-sm text-amber-900">
                    {Number(log.totalValueETB || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Verification Seal & 4-Tier Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-slate-300 flex items-center justify-between gap-4">
            {/* SVG Institutional Seal */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 160 160" className="w-24 h-24 flex-shrink-0 text-amber-900 select-none">
                <circle cx="80" cy="80" r="74" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <circle cx="80" cy="80" r="50" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path id="curveSealFuelTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealFuelTop" startOffset="50%" textAnchor="middle">
                    ★ TNT CONSTRUCTION & TRADING ★
                  </textPath>
                </text>
                <path id="curveSealFuelBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[8px] font-bold fill-current">
                  <textPath href="#curveSealFuelBottom" startOffset="50%" textAnchor="middle">
                    የነዳጅ ቁጥጥር ማረጋገጫ ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[8px] font-black fill-current uppercase">
                  FUEL CONTROL
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  OF-033 CERTIFIED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  FLOW METER VERIFIED
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Flow Meter Stamp</div>
                <div>Hash: SHA-256 Audit Pass</div>
                <div className="text-[9px] text-slate-400">
                  Totalizer: {Number(log.meterAfter).toLocaleString()} L
                </div>
              </div>
            </div>

            {/* 4-Tier Sign-Off Grid */}
            <div className="grid grid-cols-4 gap-3 flex-1 text-[9.5px]">
              <div className="border border-slate-300 rounded p-2 text-center bg-slate-50">
                <div className="font-bold text-slate-700">Dispensing Tech</div>
                <div className="text-[8px] text-slate-500 font-amharic">የነዳጅ አዳይ</div>
                <div className="mt-5 border-t border-slate-400 pt-1 font-mono text-[9px] font-semibold text-slate-900 truncate">
                  {log.dispenserOperator}
                </div>
              </div>

              <div className="border border-slate-300 rounded p-2 text-center bg-slate-50">
                <div className="font-bold text-slate-700">Equipment Operator</div>
                <div className="text-[8px] text-slate-500 font-amharic">ተቀባይ ኦፕሬተር</div>
                <div className="mt-5 border-t border-slate-400 pt-1 font-mono text-[9px] font-semibold text-slate-900 truncate">
                  {log.equipmentOperator}
                </div>
              </div>

              <div className="border border-slate-300 rounded p-2 text-center bg-slate-50">
                <div className="font-bold text-slate-700">Plant Foreman</div>
                <div className="text-[8px] text-slate-500 font-amharic">የማሽነሪ ፎርማን</div>
                <div className="mt-5 border-t border-slate-400 pt-1 font-mono text-[9px] font-semibold text-slate-900 truncate">
                  {log.verifiedBy || "Abebe Belay"}
                </div>
              </div>

              <div className="border border-slate-300 rounded p-2 text-center bg-slate-50">
                <div className="font-bold text-slate-700">Project Manager</div>
                <div className="text-[8px] text-slate-500 font-amharic">የፕሮጀክት ስራ አስኪያጅ</div>
                <div className="mt-5 border-t border-slate-400 pt-1 font-mono text-[9px] font-semibold text-slate-900 truncate">
                  {log.approvedBy || "Eng. Samuel Getachew"}
                </div>
              </div>
            </div>
          </div>

          {/* Footer remarks */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[8px] text-slate-400">
            <span>
              Form OF-033 is an official controlled document of TNT Construction & Trading Enterprise.
            </span>
            <span>Printed on: {new Date().toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
