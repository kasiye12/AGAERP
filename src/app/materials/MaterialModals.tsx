"use client";

import { useState, useEffect } from "react";
import {
  createMaterialItem,
  updateMaterialItem,
  deleteMaterialItem,
  createMaterialCategory,
  updateMaterialCategory,
  deleteMaterialCategory,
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
  Tag,
  FolderPlus,
  X,
  Check,
} from "lucide-react";

const DEFAULT_CATEGORIES = [
  "Construction",
  "Consumable",
  "Tools",
  "Electrical",
  "Plumbing",
  "Safety/PPE",
  "Finishing",
];

export interface MaterialCategoryOption {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  itemCount?: number;
}

/**
 * Shared Category select + inline creator reused across Add and Edit Material modals.
 */
function CategorySelectorField({
  categories = [],
  defaultValue,
  onCategoryCreated,
}: {
  categories?: MaterialCategoryOption[];
  defaultValue?: string;
  onCategoryCreated?: (category: MaterialCategoryOption) => void;
}) {
  const mergedNames = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...categories.map((c) => c.name),
      ...(defaultValue ? [defaultValue] : []),
    ])
  ).sort((a, b) => a.localeCompare(b));

  const [options, setOptions] = useState<string[]>(mergedNames);
  const [selected, setSelected] = useState<string>(defaultValue || mergedNames[0] || "Construction");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  useEffect(() => {
    const next = Array.from(
      new Set([
        ...DEFAULT_CATEGORIES,
        ...categories.map((c) => c.name),
        ...(defaultValue ? [defaultValue] : []),
        ...(selected ? [selected] : []),
      ])
    ).sort((a, b) => a.localeCompare(b));
    setOptions(next);
  }, [categories, defaultValue, selected]);

  async function handleQuickCreateCategory() {
    if (!newName.trim()) {
      setCatError("Enter a category name.");
      return;
    }
    setSaving(true);
    setCatError(null);
    const res = await createMaterialCategory({
      name: newName.trim(),
      code: newCode.trim() || undefined,
    });
    setSaving(false);

    if (res.success && res.category) {
      const created = res.category;
      setOptions((prev) =>
        Array.from(new Set([...prev, created.name])).sort((a, b) => a.localeCompare(b))
      );
      setSelected(created.name);
      setNewName("");
      setNewCode("");
      setCreating(false);
      if (onCategoryCreated) onCategoryCreated(created);
    } else {
      setCatError(res.message || "Failed to create category.");
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Commodity Category *
        </label>
        <button
          type="button"
          onClick={() => {
            setCreating((prev) => !prev);
            setCatError(null);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          <FolderPlus className="w-3 h-3" />
          <span>{creating ? "Close" : "+ New Category"}</span>
        </button>
      </div>

      <select
        name="category"
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        required
        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
      >
        {options.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      {creating && (
        <div className="mt-2 p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
          <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
            <Tag className="w-3 h-3" />
            Create &amp; Auto-Select Category
          </div>
          {catError && (
            <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              {catError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Category Name (e.g. Bitumen)"
              className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="Code (optional)"
              className="sm:col-span-2 px-2.5 py-1.5 text-xs font-mono uppercase bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setCatError(null);
              }}
              className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleQuickCreateCategory}
              className="px-3 py-1 text-[11px] font-bold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : "Save & Select"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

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
  categories = [],
  onCreated,
  onCategoryCreated,
}: {
  stores: StoreOption[];
  categories?: MaterialCategoryOption[];
  onCreated?: () => void;
  onCategoryCreated?: (category: MaterialCategoryOption) => void;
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
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Add Material SKU</span>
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

                <CategorySelectorField
                  categories={categories}
                  onCategoryCreated={onCategoryCreated}
                />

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
  categories = [],
  variant = "icon",
  onUpdated,
  onCategoryCreated,
}: {
  material: MaterialData;
  categories?: MaterialCategoryOption[];
  variant?: "icon" | "button";
  onUpdated?: () => void;
  onCategoryCreated?: (category: MaterialCategoryOption) => void;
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

                <CategorySelectorField
                  categories={categories}
                  defaultValue={material.category}
                  onCategoryCreated={onCategoryCreated}
                />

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

/**
 * Full Item Category Master modal: Create, Rename (with automatic SKU update), and Delete unused categories.
 */
export function ManageCategoriesModal({
  categories: initialCategories,
  onChanged,
}: {
  categories: MaterialCategoryOption[];
  onChanged?: (nextCategories: MaterialCategoryOption[]) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<MaterialCategoryOption[]>(initialCategories);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  function notify(next: MaterialCategoryOption[]) {
    setCategories(next);
    if (onChanged) onChanged(next);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    const res = await createMaterialCategory({
      name: name.trim(),
      code: code.trim() || undefined,
      description: description.trim() || undefined,
    });
    setSaving(false);

    if (res.success && res.category) {
      const next = [...categories, res.category].sort((a, b) => a.name.localeCompare(b.name));
      notify(next);
      setName("");
      setCode("");
      setDescription("");
    } else {
      setError(res.message || "Failed to create category.");
    }
  }

  async function handleSaveEdit(id: string) {
    setSaving(true);
    setError(null);
    const res = await updateMaterialCategory({
      id,
      code: editCode.trim(),
      name: editName.trim(),
      description: editDescription.trim() || undefined,
    });
    setSaving(false);

    if (res.success && res.category) {
      const updatedCat = res.category;
      const next = categories
        .map((c) =>
          c.id === id
            ? {
                ...c,
                code: updatedCat.code,
                name: updatedCat.name,
                description: updatedCat.description,
              }
            : c
        )
        .sort((a, b) => a.name.localeCompare(b.name));
      notify(next);
      setEditingId(null);
    } else {
      setError(res.message || "Failed to update category.");
    }
  }

  async function handleDelete(cat: MaterialCategoryOption) {
    if (!confirm(`Delete item category "${cat.name}" (${cat.code})?`)) return;
    setSaving(true);
    setError(null);
    const res = await deleteMaterialCategory(cat.id);
    setSaving(false);

    if (res.success) {
      notify(categories.filter((c) => c.id !== cat.id));
    } else {
      setError(res.message || "Failed to delete category.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs transition-colors cursor-pointer"
      >
        <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Item Categories ({categories.length})</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col text-left">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/50">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Tag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Material &amp; Item Category Master
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Create, rename, or remove commodity categories used when registering inventory SKUs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Create New Category Form */}
              <form
                onSubmit={handleCreate}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3"
              >
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FolderPlus className="w-3.5 h-3.5 text-emerald-600" />
                  Create New Item Category
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Category Name * (e.g. Asphalt & Bitumen)"
                    required
                    className="sm:col-span-4 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Code (auto if blank)"
                    className="sm:col-span-3 px-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description / Ethiopian Spec (optional)"
                    className="sm:col-span-3 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Adding..." : "+ Add"}
                  </button>
                </div>
              </form>

              {/* Category Master Table */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Category Name</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 text-center">SKUs</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {categories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        {editingId === cat.id ? (
                          <>
                            <td className="py-2 px-3">
                              <input
                                type="text"
                                value={editCode}
                                onChange={(e) => setEditCode(e.target.value)}
                                className="w-full px-2 py-1 text-xs font-mono uppercase rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="text"
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                            <td className="py-2 px-3 text-center font-mono">
                              {cat.itemCount || 0}
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap space-x-1">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSaveEdit(cat.id)}
                                className="p-1.5 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                title="Save Category"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1.5 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                              {cat.code}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                              {cat.name}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                              {cat.description || "—"}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                {cat.itemCount || 0}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(cat.id);
                                  setEditCode(cat.code);
                                  setEditName(cat.name);
                                  setEditDescription(cat.description || "");
                                  setError(null);
                                }}
                                className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                                title="Edit Category"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={saving || (cat.itemCount || 0) > 0}
                                onClick={() => handleDelete(cat)}
                                className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                title={
                                  (cat.itemCount || 0) > 0
                                    ? "Reassign SKUs before deleting"
                                    : "Delete Category"
                                }
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
