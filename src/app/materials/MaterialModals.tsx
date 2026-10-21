"use client";

import { useState } from "react";
import {
  createMaterialItem,
  updateMaterialItem,
  deleteMaterialItem,
} from "./actions";
import {
  Plus,
  Package,
  Edit2,
  Trash2,
  AlertTriangle,
  Warehouse,
  Coins,
  Scale,
  Building2,
  Layers,
  Eye,
  CheckCircle2,
  MapPin,
  ShieldCheck,
} from "lucide-react";

const CATEGORIES = [
  "Construction",
  "Consumable",
  "Tools",
  "Electrical",
  "Plumbing",
  "Safety/PPE",
  "Finishing",
];

const UOM_OPTIONS = [
  "Piece",
  "Quintal",
  "m³",
  "m²",
  "Meter",
  "Liter",
  "Kg",
  "Ton",
  "Roll",
  "Set",
  "Bag",
];

export interface MaterialData {
  id: string;
  code: string;
  name: string;
  category: string;
  uom: string;
  unitCost: any;
  inventory?: {
    id: string;
    quantityOnHand: any;
    reorderLevel: any;
    store: {
      id: string;
      name: string;
      location: string | null;
    };
  }[];
}

export interface StoreOption {
  id: string;
  name: string;
  location: string | null;
}

export function AddMaterialModal({
  stores,
  onCreated,
}: {
  stores: StoreOption[];
  onCreated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createMaterialItem(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onCreated) onCreated();
    } else {
      setError(res.message || "Failed to create material");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add Material SKU
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Register New Material Item
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Catalog item specification adhering to Ethiopian Standards Agency (ESA).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Material Item Code *
                  </label>
                  <input
                    type="text"
                    name="code"
                    required
                    placeholder="e.g. MAT-AGG-02 or MAT-BIT-60"
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Commodity Category *
                  </label>
                  <select
                    name="category"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Description & Technical Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Basalt Crushed Rock Aggregate 02 (10-20mm) ERA Spec"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit of Measure (UoM) *
                  </label>
                  <select
                    name="uom"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {UOM_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Standard Cost / Unit (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="unitCost"
                    defaultValue="0"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Initial Inventory Section */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                  <Warehouse className="w-3.5 h-3.5 text-indigo-500" />
                  Initial Warehouse Stock & Buffer (Optional)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Depot Store
                    </label>
                    <select
                      name="storeId"
                      defaultValue={stores[0]?.id || ""}
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="">None (Catalog only)</option>
                      {stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Opening Quantity
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="initialQuantity"
                      defaultValue="0"
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Reorder Threshold
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="reorderLevel"
                      defaultValue="50"
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Creating..." : "Save Material SKU"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewMaterialModal({
  material,
  variant = "icon",
}: {
  material: MaterialData;
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);

  const totalOnHand = (material.inventory || []).reduce(
    (sum, inv) => sum + Number(inv.quantityOnHand || 0),
    0
  );
  const minReorder = (material.inventory || []).reduce(
    (max, inv) => Math.max(max, Number(inv.reorderLevel || 0)),
    0
  );
  const unitCost = Number(material.unitCost || 0);
  const totalValuation = totalOnHand > 0 ? totalOnHand * unitCost : 0;

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View SKU</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
          title="View Material SKU Details"
        >
          <Eye className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in text-left">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start bg-slate-50 dark:bg-slate-800/50">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 px-2 py-0.5 rounded">
                    {material.code}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    {material.category}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {material.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Standard UoM: <strong className="text-slate-700 dark:text-slate-300">{material.uom}</strong> &bull; Cataloged Master SKU
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Key Valuation & Stock KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Standard Cost</span>
                  <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                    {unitCost.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-slate-500 block">per {material.uom}</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Physical Stock</span>
                  <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                    {totalOnHand.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500 block">{material.uom} in storage</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Valuation</span>
                  <span className="text-sm font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {totalValuation.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                  </span>
                  <span className="text-[10px] text-slate-500 block">at standard cost</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Stock Health</span>
                  <span className={`inline-block mt-0.5 text-xs font-bold px-2 py-0.5 rounded-full ${
                    totalOnHand <= 0
                      ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                      : totalOnHand <= minReorder
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  }`}>
                    {totalOnHand <= 0 ? "DEPLETED" : totalOnHand <= minReorder ? "LOW BUFFER" : "ADEQUATE"}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Buffer: {minReorder} {material.uom}</span>
                </div>
              </div>

              {/* Warehouse Depot Distribution */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                  <Warehouse className="w-4 h-4 text-blue-600" />
                  Warehouse Depot Stock Breakdown ({material.inventory?.length || 0} Stores)
                </h4>

                {(!material.inventory || material.inventory.length === 0) ? (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                    No physical warehouse balances allocated. Item is active in catalog.
                  </div>
                ) : (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3">Depot Store</th>
                          <th className="py-2.5 px-3">Location</th>
                          <th className="py-2.5 px-3 text-right">Available Qty</th>
                          <th className="py-2.5 px-3 text-right">Buffer Level</th>
                          <th className="py-2.5 px-3 text-right">Store Valuation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {material.inventory.map((inv) => {
                          const qty = Number(inv.quantityOnHand || 0);
                          const storeVal = qty * unitCost;
                          return (
                            <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                              <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                                {inv.store.name}
                              </td>
                              <td className="py-2 px-3 text-slate-500">
                                {inv.store.location || "Central Yard"}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                                {qty.toLocaleString()} {material.uom}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-slate-500">
                                {Number(inv.reorderLevel || 0)} {material.uom}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                {storeVal.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Quality & Statutory Standard Reference */}
              <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 rounded-xl space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Quality Assurance &amp; ESA/ERA Standard Specification</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Receipt and issuance of this commodity must conform to Ethiopian Standards Agency (ESA) benchmarks and Ethiopian Roads Administration (ERA) Technical Specifications. Periodic sieve analysis, batch certificates, and compressive strength reports are mandated.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditMaterialModal({
  material,
  variant = "icon",
  onUpdated,
}: {
  material: MaterialData;
  variant?: "icon" | "button";
  onUpdated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("id", material.id);
    const res = await updateMaterialItem(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onUpdated) onUpdated();
    } else {
      setError(res.message || "Failed to update material");
    }
  }

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
        >
          <Edit2 className="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
          title="Edit Material"
        >
          <Edit2 className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Edit Material SKU
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  SKU Code: <strong className="font-mono">{material.code}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Material Code *
                  </label>
                  <input
                    type="text"
                    name="code"
                    defaultValue={material.code}
                    required
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Category *
                  </label>
                  <select
                    name="category"
                    defaultValue={material.category}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Description / Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    defaultValue={material.name}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit of Measure (UoM) *
                  </label>
                  <select
                    name="uom"
                    defaultValue={material.uom}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {UOM_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit Cost (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="unitCost"
                    defaultValue={Number(material.unitCost || 0)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteMaterialButton({
  id,
  name,
  code,
  variant = "icon",
  onDeleted,
}: {
  id: string;
  name: string;
  code: string;
  variant?: "icon" | "button";
  onDeleted?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (
      !confirm(
        `Are you sure you want to delete material "${name}" (${code})? This will also remove associated inventory records if no purchase orders or site requests exist.`
      )
    ) {
      return;
    }

    setLoading(true);
    const res = await deleteMaterialItem(id);
    setLoading(false);
    if (res.success) {
      if (onDeleted) onDeleted();
    } else {
      alert(res.message || "Failed to delete material");
    }
  }

  return variant === "button" ? (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-300 transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>Delete</span>
    </button>
  ) : (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1.5 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors disabled:opacity-50"
      title="Delete Material"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
