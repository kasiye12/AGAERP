"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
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
  Eye,
  Edit3,
  Trash2,
  MapPin,
  UserCheck,
  DollarSign,
  Check,
  FileText,
  AlertTriangle,
  ArrowRightLeft,
  Wrench,
  Archive,
  Printer,
  Sparkles,
} from "lucide-react";
import {
  createFixedAsset,
  updateAssetStatus,
  updateFixedAsset,
  deleteFixedAsset,
  transferFixedAsset,
  recordFixedAssetMaintenance,
  recordFixedAssetDisposal,
} from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";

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

  const generateCode = (cat: string) => {
    const prefixes: Record<string, string> = {
      MOVABLE: "EQP",
      IMMOVABLE: "BLD",
      PLANT: "PLT",
      VEHICLE: "VEH",
      "IT Equipment": "IT",
      "QA Equipment": "LAB",
      "Office Furniture": "FUR",
    };
    const prefix = prefixes[cat] || "AST";
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `FA-${prefix}-${year}-${rand}`;
  };

  const [category, setCategory] = useState("MOVABLE");
  const [assetCode, setAssetCode] = useState(() => generateCode("MOVABLE"));
  const [deprRate, setDeprRate] = useState(20.0);
  const [usefulLife, setUsefulLife] = useState(10);
  const [subCategory, setSubCategory] = useState("Heavy Earthmoving Plant");
  const [paymentMethod, setPaymentMethod] = useState<"BANK_TRANSFER" | "CHEQUE" | "CASH">("BANK_TRANSFER");

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    setAssetCode(generateCode(newCat));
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-gray-700 dark:text-gray-300">
                      Asset Code / Tag *
                    </label>
                    <button
                      type="button"
                      onClick={() => setAssetCode(generateCode(category))}
                      className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                    >
                      <Sparkles className="w-3 h-3" /> Auto
                    </button>
                  </div>
                  <input
                    type="text"
                    name="assetCode"
                    required
                    value={assetCode}
                    onChange={(e) => setAssetCode(e.target.value.toUpperCase())}
                    placeholder="e.g. FA-EQP-2026-001"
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
                    <option value="TNT">Company Owned</option>
                    <option value="LEASED">Capital Leased</option>
                    <option value="CONTRACT">Contract Specific</option>
                  </select>
                </div>
              </div>

              {/* Technical Identification & Department */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Serial / VIN Number
                  </label>
                  <input
                    type="text"
                    name="serialNumber"
                    placeholder="e.g. CAT0330D009281"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Model / Machine Spec
                  </label>
                  <input
                    type="text"
                    name="modelNumber"
                    placeholder="e.g. 330D L Excavator"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Operating Department
                  </label>
                  <input
                    type="text"
                    name="department"
                    placeholder="e.g. Plant & Equipment Fleet"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Centralized Payment Method & GL Capitalization */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Acquisition Settlement &amp; Payment Method *
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Ethiopian Banking &amp; GL Integration
                  </span>
                </div>

                <input type="hidden" name="paymentMethod" value={paymentMethod} />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CHEQUE")}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CHEQUE"
                        ? "bg-amber-50/80 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Cheque Payment</span>
                      <Printer className={`w-3.5 h-3.5 ${paymentMethod === "CHEQUE" ? "text-amber-600" : "text-slate-400"}`} />
                    </div>
                    <span className="text-[10px] text-slate-500">Commercial bank cheque leaf</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CASH")}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CASH"
                        ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Cash Payment</span>
                      <DollarSign className={`w-3.5 h-3.5 ${paymentMethod === "CASH" ? "text-emerald-600" : "text-slate-400"}`} />
                    </div>
                    <span className="text-[10px] text-slate-500">Cash office / petty float (GL 1010)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("BANK_TRANSFER")}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Bank Transfer</span>
                      <FileText className={`w-3.5 h-3.5 ${paymentMethod === "BANK_TRANSFER" ? "text-blue-600" : "text-slate-400"}`} />
                    </div>
                    <span className="text-[10px] text-slate-500">Direct wire advice (GL 1000)</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Vendor / Supplier Name
                    </label>
                    <input
                      type="text"
                      name="vendorSupplier"
                      placeholder="e.g. MOENCO, Ries Engineering, Nyala Motors"
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {paymentMethod === "CHEQUE"
                        ? "Cheque Number (Optional)"
                        : paymentMethod === "CASH"
                        ? "Cash Receipt Voucher Ref"
                        : "Bank Transfer Reference (FT)"}
                    </label>
                    <input
                      type="text"
                      name="referenceNo"
                      placeholder={paymentMethod === "CHEQUE" ? "e.g. 00482910" : "e.g. FT260481920"}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    id="postGlJournal"
                    name="postGlJournal"
                    defaultChecked
                    value="true"
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <label htmlFor="postGlJournal" className="font-medium cursor-pointer">
                    Automatically book balanced General Ledger capitalization entry (DR 1700 Fixed Assets / CR 1000 Bank or 1010 Cash)
                  </label>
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

export function ViewFixedAssetModal({
  asset,
  triggerVariant = "icon",
}: {
  asset: {
    id: string;
    assetCode: string;
    name: string;
    category: string;
    subCategory?: string | null;
    purchaseValue: number;
    salvageValue?: number | null;
    usefulLifeYears?: number | null;
    purchaseDate: string;
    serviceStart?: string | null;
    depreciationRate: number;
    location?: string | null;
    custodian?: string | null;
    ownershipType: string;
    status: string;
    serialNumber?: string | null;
    modelNumber?: string | null;
    department?: string | null;
    cost?: number;
    salvage?: number;
    rate?: number;
    life?: number;
    elapsedYears?: number;
    annualDepreciation?: number;
    accumulatedDepreciation?: number;
    netBookValue?: number;
    depreciatedPercent?: number;
    remainingLife?: number;
  };
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const cost = asset.cost ?? Number(asset.purchaseValue);
  const salvage = asset.salvage ?? Number(asset.salvageValue || 0);
  const rate = asset.rate ?? Number(asset.depreciationRate);
  const life = asset.life ?? (asset.usefulLifeYears || (rate > 0 ? Math.round(100 / rate) : 10));
  const startDate = asset.serviceStart || asset.purchaseDate;
  const elapsedMs = Math.max(Date.now() - new Date(startDate).getTime(), 0);
  const elapsedYears = asset.elapsedYears ?? elapsedMs / (1000 * 60 * 60 * 24 * 365.25);
  const depreciableBase = Math.max(cost - salvage, 0);
  const annualDepr = asset.annualDepreciation ?? (life > 0 ? depreciableBase / life : 0);
  const accumulatedDepr = asset.accumulatedDepreciation ?? Math.min(annualDepr * elapsedYears, depreciableBase);
  const nbv = asset.netBookValue ?? Math.max(cost - accumulatedDepr, salvage);
  const deprPercent = asset.depreciatedPercent ?? (depreciableBase > 0 ? Math.min((accumulatedDepr / depreciableBase) * 100, 100) : 0);
  const remainingLife = asset.remainingLife ?? Math.max(life - elapsedYears, 0);

  let taxClass = "Class 2 (20% Pooling)";
  if (asset.category === "IMMOVABLE") taxClass = "Class 1 (5% Straight-Line)";
  else if (asset.category === "IT Equipment") taxClass = "Class 2 (20% Pooling)";
  else if (asset.category === "QA Equipment" || asset.category === "Office Furniture") taxClass = "Class 3 (10% Straight-Line)";
  else if (asset.category === "PLANT") taxClass = "Class 2 / 3 (Industrial Machinery)";

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="View 360° Asset Dossier"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left printable-modal">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-2xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto print-isolate-target">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 border border-blue-200 dark:border-blue-900">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                      {asset.assetCode}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      asset.status === "IN_USE" || asset.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                        : asset.status === "MAINTENANCE"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400"
                        : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                    }`}>
                      {asset.status}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                      {asset.ownershipType}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                    {asset.name}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {asset.subCategory || asset.category} &bull; Capital Asset Dossier
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/fixed-assets/reports/asset-card?id=${asset.id}`}
                  target="_blank"
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Asset Card (FAC-01)</span>
                </Link>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4 mt-4 text-xs">
              {/* Financial Carrying Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-gray-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Historical Cost</span>
                  <span className="font-bold font-mono text-gray-900 dark:text-white text-sm">
                    {cost.toLocaleString()} ETB
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Residual Salvage</span>
                  <span className="font-bold font-mono text-gray-900 dark:text-white text-sm">
                    {salvage.toLocaleString()} ETB
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Net Book Value</span>
                  <span className="font-black font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                    {Math.round(nbv).toLocaleString()} ETB
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Amortized</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400 text-sm">
                    {deprPercent.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="p-3 bg-white dark:bg-slate-800/40 rounded-xl border border-gray-200 dark:border-slate-800">
                <div className="flex justify-between items-center text-[11px] mb-1.5">
                  <span className="text-gray-500 dark:text-gray-400">Carrying Value Depletion (IAS 16):</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {(100 - deprPercent).toFixed(1)}% Remaining Carrying
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all"
                    style={{ width: `${Math.max(100 - deprPercent, 0)}%` }}
                  />
                </div>
              </div>

              {/* Amortization & Lifecycle Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-blue-600" />
                    Straight-Line Amortization Schedule
                  </span>
                  <div className="space-y-1 text-gray-600 dark:text-gray-300">
                    <div className="flex justify-between">
                      <span>Annual Depreciation Charge:</span>
                      <strong className="font-mono text-gray-900 dark:text-white">
                        {Math.round(annualDepr).toLocaleString()} ETB/yr
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Depreciation Rate:</span>
                      <strong className="font-mono text-blue-600 dark:text-blue-400">{rate}% p.a.</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Statutory Useful Life:</span>
                      <strong className="text-gray-900 dark:text-white">{life} Years</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Remaining Life:</span>
                      <strong className="text-emerald-600 dark:text-emerald-400">{remainingLife.toFixed(1)} Years</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Accumulated to Date:</span>
                      <strong className="font-mono text-amber-600 dark:text-amber-400">
                        {Math.round(accumulatedDepr).toLocaleString()} ETB
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-500" />
                    Location & Custodianship
                  </span>
                  <div className="space-y-1 text-gray-600 dark:text-gray-300">
                    <div className="flex justify-between">
                      <span>Operational Location:</span>
                      <strong className="text-gray-900 dark:text-white">{asset.location || "Central Yard"}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Designated Custodian:</span>
                      <strong className="text-gray-900 dark:text-white">{asset.custodian || "Unassigned"}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Acquisition Date:</span>
                      <strong className="font-mono text-gray-900 dark:text-white">
                        {formatDeterministicDate(asset.purchaseDate)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>In-Service Date:</span>
                      <strong className="font-mono text-gray-900 dark:text-white">
                        {asset.serviceStart ? formatDeterministicDate(asset.serviceStart) : formatDeterministicDate(asset.purchaseDate)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Ownership Tenure:</span>
                      <strong className="text-indigo-600 dark:text-indigo-400">{asset.ownershipType}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Technical Specifications */}
              {(asset.serialNumber || asset.modelNumber || asset.department) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200 dark:border-slate-800 text-[11px]">
                  <div>
                    <span className="text-gray-400 block font-semibold">Serial / VIN:</span>
                    <strong className="font-mono text-gray-900 dark:text-white">{asset.serialNumber || "N/A"}</strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block font-semibold">Model / Specification:</span>
                    <strong className="text-gray-900 dark:text-white">{asset.modelNumber || "N/A"}</strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block font-semibold">Department:</span>
                    <strong className="text-gray-900 dark:text-white">{asset.department || "General"}</strong>
                  </div>
                </div>
              )}

              {/* Statutory MoR Proclamation Note */}
              <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-blue-900 dark:text-blue-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  FDRE Proclamation No. 979/2016 Article 25 & IFRS IAS 16
                </div>
                <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
                  Classified under <strong>{taxClass}</strong>. Depreciated using straight-line accounting with capital cost base {cost.toLocaleString()} ETB and salvage floor {salvage.toLocaleString()} ETB.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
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

export function EditFixedAssetModal({
  asset,
  triggerVariant = "icon",
}: {
  asset: {
    id: string;
    assetCode: string;
    name: string;
    category: string;
    subCategory?: string | null;
    purchaseValue: number;
    salvageValue?: number | null;
    usefulLifeYears?: number | null;
    purchaseDate: string;
    serviceStart?: string | null;
    depreciationRate: number;
    location?: string | null;
    custodian?: string | null;
    ownershipType: string;
    status: string;
    serialNumber?: string | null;
    modelNumber?: string | null;
    department?: string | null;
  };
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [category, setCategory] = useState(asset.category);
  const [subCategory, setSubCategory] = useState(asset.subCategory || "");
  const [deprRate, setDeprRate] = useState(Number(asset.depreciationRate));
  const [usefulLife, setUsefulLife] = useState(asset.usefulLifeYears || 10);

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    const defaults = CATEGORY_DEFAULTS[newCat];
    if (defaults) {
      setDeprRate(defaults.rate);
      setUsefulLife(defaults.life);
      if (!subCategory) {
        setSubCategory(defaults.sub);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await updateFixedAsset(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to update fixed asset.");
      }
    });
  };

  const purchaseDateDefault = asset.purchaseDate ? new Date(asset.purchaseDate).toISOString().slice(0, 10) : "";
  const serviceStartDefault = asset.serviceStart ? new Date(asset.serviceStart).toISOString().slice(0, 10) : purchaseDateDefault;

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Edit Fixed Asset Details"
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
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Fixed Asset ({asset.assetCode})
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Modify asset specs, capital base, useful life & custody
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
              <input type="hidden" name="assetId" value={asset.id} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Asset Code
                  </label>
                  <input
                    type="text"
                    disabled
                    value={asset.assetCode}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800/50 p-2.5 text-gray-500 font-mono"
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
                    defaultValue={asset.name}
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
                    defaultValue={Number(asset.purchaseValue)}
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
                    defaultValue={asset.salvageValue ? Number(asset.salvageValue) : 0}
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
                    defaultValue={purchaseDateDefault}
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
                    defaultValue={serviceStartDefault}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Location, Custodian, Ownership, Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Physical Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    defaultValue={asset.location || ""}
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
                    defaultValue={asset.custodian || ""}
                    placeholder="e.g. Workshop Super, Site Eng"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Ownership Type
                  </label>
                  <select
                    name="ownershipType"
                    defaultValue={asset.ownershipType || "TNT"}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="TNT">Company Owned</option>
                    <option value="LEASED">Capital Leased</option>
                    <option value="CONTRACT">Contract Specific</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Asset Status
                  </label>
                  <select
                    name="status"
                    defaultValue={asset.status || "IN_USE"}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="IN_USE">IN_USE (Operational)</option>
                    <option value="MAINTENANCE">MAINTENANCE (Workshop)</option>
                    <option value="IDLE">IDLE (Standby)</option>
                    <option value="RETIRED">RETIRED (Scrapped)</option>
                    <option value="SOLD">SOLD (Disposed)</option>
                  </select>
                </div>
              </div>

              {/* Technical Identification & Department */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Serial / VIN Number
                  </label>
                  <input
                    type="text"
                    name="serialNumber"
                    defaultValue={asset.serialNumber || ""}
                    placeholder="e.g. CAT0330D009281"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Model / Machine Spec
                  </label>
                  <input
                    type="text"
                    name="modelNumber"
                    defaultValue={asset.modelNumber || ""}
                    placeholder="e.g. 330D L Excavator"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Operating Department
                  </label>
                  <input
                    type="text"
                    name="department"
                    defaultValue={asset.department || ""}
                    placeholder="e.g. Plant & Equipment Fleet"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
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
                  className="px-5 py-2 font-medium rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Asset Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteFixedAssetButton({
  assetId,
  assetCode,
  name,
  triggerVariant = "icon",
}: {
  assetId: string;
  assetCode: string;
  name: string;
  triggerVariant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteFixedAsset(assetId);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to delete fixed asset.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Delete Capital Asset"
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
                  Delete Capital Asset?
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  {assetCode} • {name}
                </p>
              </div>
            </div>

            <div className="space-y-3 mt-4 text-xs text-gray-600 dark:text-gray-300">
              <p>
                Are you sure you want to permanently delete this fixed asset from the capital register?
              </p>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-300 space-y-1">
                <strong>Statutory Notice (IFRS IAS 16 &amp; MoREV):</strong>
                <p className="text-[11px] leading-relaxed">
                  Assets with historical depreciation schedules or linked equipment cannot be deleted if active transactions exist. For retired or fully depreciated machinery, consider changing status to <strong>RETIRED</strong> instead.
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

export function TransferAssetModal({
  asset,
  allAssets = [],
  triggerVariant = "button",
}: {
  asset?: { id: string; assetCode: string; name: string; location: string | null; custodian: string | null };
  allAssets?: { id: string; assetCode: string; name: string; location: string | null; custodian: string | null }[];
  triggerVariant?: "button" | "icon" | "menu";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedAssetId, setSelectedAssetId] = useState(asset?.id || (allAssets[0]?.id || ""));

  const targetAsset = asset || allAssets.find((a) => a.id === selectedAssetId) || allAssets[0];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    if (!formData.get("assetId") && targetAsset) {
      formData.set("assetId", targetAsset.id);
    }

    startTransition(async () => {
      const res = await transferFixedAsset(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to execute transfer.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Transfer Asset"
        >
          <ArrowRightLeft className="w-4 h-4" />
        </button>
      ) : triggerVariant === "menu" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 flex items-center gap-2"
        >
          <ArrowRightLeft className="w-3.5 h-3.5 text-blue-500" />
          <span>Transfer Custody / Project</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs font-semibold text-xs transition-all"
        >
          <ArrowRightLeft className="w-4 h-4" />
          <span>Transfer Asset</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Fixed Asset Transfer Authorization
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Inter-Departmental &amp; Project Site Re-allocation (Model FAT-01)
                  </p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              {!asset && allAssets.length > 0 && (
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Select Capital Asset to Transfer *
                  </label>
                  <select
                    name="assetId"
                    value={selectedAssetId}
                    onChange={(e) => setSelectedAssetId(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                    required
                  >
                    {allAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.assetCode} • {a.name} (Current: {a.location || "Unallocated"} / {a.custodian || "No custodian"})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {asset && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">Selected Asset</span>
                    <span className="font-bold text-gray-900 dark:text-white text-sm font-mono">{asset.assetCode}</span>
                    <span className="text-gray-600 dark:text-gray-300 ml-2">{asset.name}</span>
                  </div>
                  <div className="text-right text-[11px] text-gray-500">
                    <div>Location: <strong className="text-gray-700 dark:text-gray-300">{asset.location || "N/A"}</strong></div>
                    <div>Custodian: <strong className="text-gray-700 dark:text-gray-300">{asset.custodian || "N/A"}</strong></div>
                  </div>
                  <input type="hidden" name="assetId" value={asset.id} />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Destination Project / Site *
                  </label>
                  <input
                    type="text"
                    name="toProject"
                    required
                    placeholder="e.g. Modjo-Hawassa Lot 3 Expressway"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Destination Department
                  </label>
                  <input
                    type="text"
                    name="toDepartment"
                    placeholder="e.g. Earthworks & Pavement Section"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Physical Location / Yard
                  </label>
                  <input
                    type="text"
                    name="toLocation"
                    placeholder="e.g. Section 2 Main Yard, Ch. 45+200"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Receiving Custodian Name *
                  </label>
                  <input
                    type="text"
                    name="toCustodian"
                    required
                    placeholder="e.g. Eng. Yohannes Haile (Site Chief)"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Transfer Date *
                  </label>
                  <input
                    type="date"
                    name="transferDate"
                    required
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Authorized Official / Approved By *
                  </label>
                  <input
                    type="text"
                    name="authorizedBy"
                    required
                    defaultValue="Project Director"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Reason for Transfer
                </label>
                <input
                  type="text"
                  name="transferReason"
                  placeholder="e.g. Critical earthmoving phase deployment, project completion reallocation"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Handover Condition &amp; Technical Notes
                </label>
                <textarea
                  name="handoverNotes"
                  rows={2}
                  placeholder="e.g. Unit inspected with logbook, tools, fire extinguisher, spare tyre in good condition."
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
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
                  className="px-5 py-2 font-medium rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Execute Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function LogMaintenanceModal({
  asset,
  allAssets = [],
  triggerVariant = "button",
}: {
  asset?: { id: string; assetCode: string; name: string };
  allAssets?: { id: string; assetCode: string; name: string }[];
  triggerVariant?: "button" | "icon" | "menu";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedAssetId, setSelectedAssetId] = useState(asset?.id || (allAssets[0]?.id || ""));

  const targetAsset = asset || allAssets.find((a) => a.id === selectedAssetId) || allAssets[0];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    if (!formData.get("assetId") && targetAsset) {
      formData.set("assetId", targetAsset.id);
    }

    startTransition(async () => {
      const res = await recordFixedAssetMaintenance(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to record maintenance.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Log Maintenance"
        >
          <Wrench className="w-4 h-4" />
        </button>
      ) : triggerVariant === "menu" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 flex items-center gap-2"
        >
          <Wrench className="w-3.5 h-3.5 text-amber-500" />
          <span>Log Service &amp; Maintenance</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-xs font-semibold text-xs transition-all"
        >
          <Wrench className="w-4 h-4" />
          <span>Log Maintenance</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Record Asset Maintenance &amp; Service
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Track servicing costs, repairs, workshop logs, and meter intervals
                  </p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              {!asset && allAssets.length > 0 && (
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Select Capital Asset *
                  </label>
                  <select
                    name="assetId"
                    value={selectedAssetId}
                    onChange={(e) => setSelectedAssetId(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                    required
                  >
                    {allAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.assetCode} • {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {asset && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">Asset Under Service</span>
                    <span className="font-bold text-gray-900 dark:text-white text-sm font-mono">{asset.assetCode}</span>
                    <span className="text-gray-600 dark:text-gray-300 ml-2">{asset.name}</span>
                  </div>
                  <input type="hidden" name="assetId" value={asset.id} />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Service / Maintenance Type *
                  </label>
                  <select
                    name="serviceType"
                    defaultValue="ROUTINE_SERVICE"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                    required
                  >
                    <option value="ROUTINE_SERVICE">Routine Periodic Service (250h / 500h / 5,000 km)</option>
                    <option value="PREVENTIVE">Preventive Maintenance Inspection (PMI)</option>
                    <option value="MAJOR_OVERHAUL">Major Engine / Hydraulic Overhaul</option>
                    <option value="BREAKDOWN_REPAIR">Breakdown &amp; Unscheduled Repair</option>
                    <option value="CALIBRATION">Calibration &amp; Metrology Certification</option>
                    <option value="INSPECTION">Statutory Safety Inspection</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Service Date *
                  </label>
                  <input
                    type="date"
                    name="serviceDate"
                    required
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Total Cost (ETB) *
                  </label>
                  <input
                    type="number"
                    name="cost"
                    required
                    min="0"
                    step="1"
                    placeholder="e.g. 45000"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Service Provider / Workshop *
                  </label>
                  <input
                    type="text"
                    name="provider"
                    required
                    placeholder="e.g. MOENCO / TNT Central Workshop"
                    defaultValue="TNT Central Mechanical Workshop"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Meter Reading (km / hrs)
                  </label>
                  <input
                    type="text"
                    name="meterReading"
                    placeholder="e.g. 4,250 hrs or 85,200 km"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Next Service Due Date
                  </label>
                  <input
                    type="date"
                    name="nextServiceDue"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Performed By / Mechanic
                  </label>
                  <input
                    type="text"
                    name="performedBy"
                    placeholder="e.g. Chief Mechanic Tsegaye"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Work Order / Invoice Ref
                  </label>
                  <input
                    type="text"
                    name="workOrderRef"
                    placeholder="e.g. WO-2026-081"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Maintenance Description &amp; Scope of Work *
                </label>
                <textarea
                  name="description"
                  required
                  rows={2}
                  placeholder="e.g. Engine oil and filters replaced, hydraulic system flushed, valve clearance calibrated."
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Parts &amp; Consumables Replaced
                </label>
                <input
                  type="text"
                  name="partsReplaced"
                  placeholder="e.g. 2x Oil Filter (Cat P/N 1R-0716), 40L 15W-40 Lubricant, O-rings"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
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
                  className="px-5 py-2 font-medium rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Maintenance Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AssetDisposalModal({
  asset,
  allAssets = [],
  triggerVariant = "button",
}: {
  asset?: { id: string; assetCode: string; name: string; purchaseValue: number; salvageValue: number | null; depreciationRate: number; purchaseDate: string };
  allAssets?: { id: string; assetCode: string; name: string; purchaseValue: number; salvageValue: number | null; depreciationRate: number; purchaseDate: string }[];
  triggerVariant?: "button" | "icon" | "menu";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedAssetId, setSelectedAssetId] = useState(asset?.id || (allAssets[0]?.id || ""));
  const [salePrice, setSalePrice] = useState<number>(0);

  const targetAsset = asset || allAssets.find((a) => a.id === selectedAssetId) || allAssets[0];

  const estimatedNBV = targetAsset ? Math.max(
    Number(targetAsset.salvageValue || 0),
    Number(targetAsset.purchaseValue) - (Number(targetAsset.purchaseValue) * (Number(targetAsset.depreciationRate) / 100) * 2)
  ) : 0;

  const gainLoss = salePrice - estimatedNBV;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    if (!formData.get("assetId") && targetAsset) {
      formData.set("assetId", targetAsset.id);
    }

    startTransition(async () => {
      const res = await recordFixedAssetDisposal(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to record disposal.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Dispose / Condemn Asset"
        >
          <Archive className="w-4 h-4" />
        </button>
      ) : triggerVariant === "menu" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full text-left px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2"
        >
          <Archive className="w-3.5 h-3.5" />
          <span>Statutory Asset Disposal (MD-01)</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs font-semibold text-xs transition-all"
        >
          <Archive className="w-4 h-4" />
          <span>Statutory Disposal</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                  <Archive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Capital Asset Condemnation &amp; Disposal
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    FDRE Income Tax Proclamation No. 979/2016 Art. 25 &amp; Model MD-01
                  </p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              {!asset && allAssets.length > 0 && (
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Select Capital Asset to Condemn / Dispose *
                  </label>
                  <select
                    name="assetId"
                    value={selectedAssetId}
                    onChange={(e) => setSelectedAssetId(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                    required
                  >
                    {allAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.assetCode} • {a.name} (Cost: {Number(a.purchaseValue).toLocaleString()} ETB)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetAsset && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">Historical Cost</span>
                    <span className="font-bold text-gray-900 dark:text-white text-xs font-mono">
                      {Number(targetAsset.purchaseValue).toLocaleString()} ETB
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">Estimated NBV</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400 text-xs font-mono">
                      {Math.round(estimatedNBV).toLocaleString()} ETB
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">Statutory Gain / Loss</span>
                    <span className={`font-bold text-xs font-mono ${gainLoss >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {gainLoss >= 0 ? "+" : ""}{Math.round(gainLoss).toLocaleString()} ETB
                    </span>
                  </div>
                  <input type="hidden" name="assetId" value={targetAsset.id} />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Disposal Method *
                  </label>
                  <select
                    name="disposalMethod"
                    defaultValue="PUBLIC_AUCTION_SALE"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                    required
                  >
                    <option value="PUBLIC_AUCTION_SALE">Public Auction &amp; Tender Sale (ጨረታ ሽያጭ)</option>
                    <option value="DISCARD_SCRAP_DESTRUCTION">Discard, Scrap &amp; Demolition (ስክራፕ/ማስወገድ)</option>
                    <option value="PROJECT_TRANSFER">Transferred to Government / Client</option>
                    <option value="DONATION">Statutory Donation to Public Entity</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Condemnation Reason *
                  </label>
                  <select
                    name="conditionReason"
                    defaultValue="OBSOLETE_SURPLUS"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                    required
                  >
                    <option value="OBSOLETE_SURPLUS">Obsolete / Surplus Beyond Economic Life</option>
                    <option value="DAMAGED_BEYOND_REPAIR">Total Structural Damage Beyond Economical Repair</option>
                    <option value="UNECONOMICAL_OPERATION">Uneconomical Operating &amp; Fuel Consumption</option>
                    <option value="FAILED_INSPECTION">Failed Statutory Roadworthiness / Quality Inspection</option>
                    <option value="STOLEN_LOST">Total Loss / Force Majeure</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Realized Sale / Scrap Price (ETB)
                  </label>
                  <input
                    type="number"
                    name="realizedSalePrice"
                    min="0"
                    step="1"
                    value={salePrice}
                    onChange={(e) => setSalePrice(Number(e.target.value) || 0)}
                    placeholder="0"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Buyer / Winning Bidder Name
                  </label>
                  <input
                    type="text"
                    name="buyerName"
                    placeholder="e.g. Al-Habesha Metal Scrap Trading"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Buyer TIN Number
                  </label>
                  <input
                    type="text"
                    name="buyerTin"
                    placeholder="0012345678"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Disposal Board / Committee Recommendation *
                </label>
                <textarea
                  name="committeeRecommendation"
                  required
                  rows={2}
                  defaultValue="Asset surveyed by technical inspection board. Certified unserviceable; approved for public disposal under FDRE Income Tax Proclamation No. 979/2016."
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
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
                  className="px-5 py-2 font-medium rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Execute Statutory Disposal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
