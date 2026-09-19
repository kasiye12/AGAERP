"use client";

import { useState, useTransition } from "react";
import {
  Building,
  Plus,
  X,
  Loader2,
  Calendar,
  Settings,
  Calculator,
  ShieldCheck,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  Truck,
  Monitor,
  Layers,
} from "lucide-react";
import { createFixedAsset, updateAssetStatus } from "./actions";

const CATEGORY_DEFAULTS: Record<string, { rate: number; life: number; sub: string }> = {
  IMMOVABLE: { rate: 5.0, life: 50, sub: "Commercial Real Estate" },
  MOVABLE: { rate: 20.0, life: 10, sub: "Heavy Earthmoving Plant" },
  PLANT: { rate: 12.5, life: 15, sub: "Industrial Plant & Machinery" },
  VEHICLE: { rate: 20.0, life: 8, sub: "Commercial Fleet Vehicle" },
  "IT Equipment": { rate: 25.0, life: 4, sub: "Tech Infrastructure" },
  "QA Equipment": { rate: 10.0, life: 12, sub: "Laboratory & Metrology" },
  "Office Furniture": { rate: 10.0, life: 10, sub: "Fixtures & Fittings" },
};

export function RegisterAssetModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [category, setCategory] = useState("MOVABLE");
  const [deprRate, setDeprRate] = useState(20.0);
  const [usefulLife, setUsefulLife] = useState(10);
  const [subCategory, setSubCategory] = useState("Heavy Earthmoving Plant");

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    const defaults = CATEGORY_DEFAULTS[newCat];
    if (defaults) {
      setDeprRate(defaults.rate);
      setUsefulLife(defaults.life);
      setSubCategory(defaults.sub);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createFixedAsset(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to register fixed asset.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
      >
        <Plus className="w-4 h-4" />
        Register Fixed Asset
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Capital Asset Registration (FA-AA)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    IFRS & Ethiopian Statutory Capitalization Protocol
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

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              {/* Asset Code & Name */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Asset Tag / Code *
                  </label>
                  <input
                    type="text"
                    name="assetCode"
                    required
                    placeholder="e.g. TNT-EQ-008"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Asset Description / Item Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Komatsu D85 Crawler Bulldozer, 100kVA Generator"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Category & Subcategory */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Asset Category *
                  </label>
                  <select
                    name="category"
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="MOVABLE">Heavy Machinery & Plant (Movable)</option>
                    <option value="IMMOVABLE">Land & Buildings (Immovable)</option>
                    <option value="PLANT">Industrial Plant & Batching Facility</option>
                    <option value="VEHICLE">Fleet Commercial Vehicles</option>
                    <option value="IT Equipment">IT Hardware & Tech Infrastructure</option>
                    <option value="QA Equipment">Laboratory & QC Testing Equipment</option>
                    <option value="Office Furniture">Office Furniture & Fixtures</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Sub-Classification
                  </label>
                  <input
                    type="text"
                    name="subCategory"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Purchase Value, Salvage Value & Useful Life */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Capital Cost (ETB) *
                  </label>
                  <input
                    type="number"
                    name="purchaseValue"
                    required
                    min="1"
                    step="1"
                    placeholder="e.g. 15000000"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Salvage Value (ETB)
                  </label>
                  <input
                    type="number"
                    name="salvageValue"
                    min="0"
                    step="1"
                    placeholder="e.g. 1500000"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Useful Life (Years)
                  </label>
                  <input
                    type="number"
                    name="usefulLifeYears"
                    min="1"
                    max="100"
                    value={usefulLife}
                    onChange={(e) => setUsefulLife(parseInt(e.target.value, 10) || 1)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Depreciation Rate & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Depreciation Rate (%) *
                  </label>
                  <input
                    type="number"
                    name="depreciationRate"
                    required
                    step="0.1"
                    min="0"
                    max="100"
                    value={deprRate}
                    onChange={(e) => setDeprRate(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Purchase Date *
                  </label>
                  <input
                    type="date"
                    name="purchaseDate"
                    required
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    In-Service Date
                  </label>
                  <input
                    type="date"
                    name="serviceStart"
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Location, Custodian & Ownership */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Physical Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    placeholder="e.g. Central Yard, Megenagna Site"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Designated Custodian
                  </label>
                  <input
                    type="text"
                    name="custodian"
                    placeholder="e.g. Workshop Super, Site Eng"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Ownership Type
                  </label>
                  <select
                    name="ownershipType"
                    defaultValue="TNT"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="TNT">TNT Owned</option>
                    <option value="LEASED">Capital Leased</option>
                    <option value="CONTRACT">Contract Specific</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800">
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
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Capitalize Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ManageLifecycleModal({
  assetId,
  assetCode,
  name,
  currentStatus,
  currentLocation,
  currentCustodian,
}: {
  assetId: string;
  assetCode: string;
  name: string;
  currentStatus: string;
  currentLocation?: string | null;
  currentCustodian?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateAssetStatus(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to update asset.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
      >
        <Settings className="w-3.5 h-3.5" />
        Lifecycle
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Settings className="w-4 h-4 text-blue-600" />
                  Asset Lifecycle Control
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {assetCode} • {name}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <input type="hidden" name="assetId" value={assetId} />

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Asset Status *
                </label>
                <select
                  name="status"
                  defaultValue={currentStatus}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                >
                  <option value="IN_USE">IN USE (Operational / Active)</option>
                  <option value="MAINTENANCE">MAINTENANCE (Under Repair / Overhaul)</option>
                  <option value="IDLE">IDLE (Standby / Depreciating)</option>
                  <option value="RETIRED">RETIRED (Fully Depreciated / Scrapped)</option>
                  <option value="SOLD">SOLD (Disposed / Transferred)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Physical Location
                </label>
                <input
                  type="text"
                  name="location"
                  defaultValue={currentLocation || ""}
                  placeholder="e.g. Megenagna Bus Terminal Site"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Assigned Custodian
                </label>
                <input
                  type="text"
                  name="custodian"
                  defaultValue={currentCustodian || ""}
                  placeholder="e.g. Project Manager, Workshop Lead"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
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
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Update Lifecycle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DepreciationScheduleModal({
  assetCode,
  name,
  purchaseValue,
  salvageValue,
  depreciationRate,
  usefulLifeYears,
  purchaseDate,
  serviceStart,
}: {
  assetCode: string;
  name: string;
  purchaseValue: number;
  salvageValue: number;
  depreciationRate: number;
  usefulLifeYears: number;
  purchaseDate: string;
  serviceStart: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  // Compute straight-line schedule
  const life = usefulLifeYears || (depreciationRate > 0 ? Math.round(100 / depreciationRate) : 10);
  const depreciableBase = Math.max(purchaseValue - salvageValue, 0);
  const annualDepr = depreciableBase / life;

  const startYear = new Date(serviceStart || purchaseDate).getFullYear();
  const currentYear = new Date().getFullYear();

  const rows = [];
  let currentAccum = 0;
  for (let i = 1; i <= Math.min(life, 20); i++) {
    const yr = startYear + i - 1;
    const openingNBV = purchaseValue - currentAccum;
    const depr = Math.min(annualDepr, openingNBV - salvageValue);
    currentAccum += depr;
    const closingNBV = purchaseValue - currentAccum;

    rows.push({
      yearNum: i,
      calendarYear: yr,
      openingNBV,
      depreciation: depr,
      accumulated: currentAccum,
      closingNBV,
      isCurrent: yr === currentYear,
    });
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
      >
        <Calculator className="w-3.5 h-3.5" />
        Schedule
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-2xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-emerald-600" />
                  Straight-Line Depreciation Amortization Schedule
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {assetCode} • {name}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-gray-50 dark:bg-slate-950/60 p-3 rounded-xl border border-gray-100 dark:border-slate-800">
              <div>
                <span className="block text-[10px] text-gray-400 uppercase font-semibold">Cost Base</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {purchaseValue.toLocaleString()} ETB
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-gray-400 uppercase font-semibold">Residual Value</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {salvageValue.toLocaleString()} ETB
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-gray-400 uppercase font-semibold">Annual Charge</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {Math.round(annualDepr).toLocaleString()} ETB/yr
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-gray-400 uppercase font-semibold">Useful Life</span>
                <span className="font-bold text-gray-900 dark:text-white">{life} Years ({depreciationRate}%)</span>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-100 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Period</th>
                    <th className="py-2.5 px-3 text-right">Opening NBV</th>
                    <th className="py-2.5 px-3 text-right">Depreciation</th>
                    <th className="py-2.5 px-3 text-right">Accumulated</th>
                    <th className="py-2.5 px-3 text-right">Closing NBV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                  {rows.map((r) => (
                    <tr
                      key={r.yearNum}
                      className={`hover:bg-gray-50/80 dark:hover:bg-slate-800/50 ${
                        r.isCurrent
                          ? "bg-blue-50/60 dark:bg-blue-950/40 font-bold border-l-4 border-blue-600"
                          : ""
                      }`}
                    >
                      <td className="py-2 px-3 font-mono">
                        Year {r.yearNum} ({r.calendarYear})
                        {r.isCurrent && (
                          <span className="ml-1.5 px-1.5 py-0.2 rounded bg-blue-600 text-white text-[9px] uppercase font-bold">
                            Current
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-mono">
                        {Math.round(r.openingNBV).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {Math.round(r.depreciation).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-amber-600 dark:text-amber-400">
                        {Math.round(r.accumulated).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {Math.round(r.closingNBV).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300"
              >
                Close Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
