"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  HardHat,
  Package,
  Wrench,
  Calculator,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  FolderPlus,
} from "lucide-react";
import {
  saveBoqItem,
  SaveBoqItemInput,
  LaborResourceInput,
  MaterialResourceInput,
  EquipmentResourceInput,
} from "./actions";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
  calculateProfitLoss,
} from "@/lib/engineering";
import { CostCategoryModal, CostCategoryItem } from "./CostCategoryModal";

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export type CostCategoryOption = CostCategoryItem;

interface BoqItemFormProps {
  initialData?: {
    id: string;
    projectId: string;
    costCategoryId?: string | null;
    itemNumber: string;
    description: string;
    unit: string;
    quantity: number;
    unitRate: number;
    durationDays?: number | null;
    isParent?: boolean;
    status: string;
    laborResources?: Array<{
      tradeName: string;
      numberOfWorkers: number;
      totalHours: number;
      wagePerDay: number;
    }>;
    materialResources?: Array<{
      description: string;
      unit: string;
      quantity: number;
      unitRate: number;
    }>;
    equipmentResources?: Array<{
      description: string;
      durationDays: number;
      numberOfUnits: number;
      totalHours: number;
      ratePerHour: number;
    }>;
  } | null;
  defaultProjectId?: string;
  projects: ProjectOption[];
  costCategories: CostCategoryOption[];
}

const COMMON_UNITS = [
  "LS",
  "m2",
  "m3",
  "kg",
  "pcs",
  "m",
  "liter",
  "roll",
  "ton",
  "bag",
  "box",
  "sheet",
  "pack",
  "set",
  "pair",
  "lot",
];

export function BoqItemForm({
  initialData,
  defaultProjectId,
  projects,
  costCategories,
}: BoqItemFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  // Form State
  const [projectId, setProjectId] = useState<string>(
    initialData?.projectId || defaultProjectId || projects[0]?.id || ""
  );
  const [costCategoryId, setCostCategoryId] = useState<string>(
    initialData?.costCategoryId || ""
  );
  const [status, setStatus] = useState<string>(
    initialData?.status || "in_progress"
  );
  const [itemNumber, setItemNumber] = useState<string>(
    initialData?.itemNumber || "1"
  );
  const [description, setDescription] = useState<string>(
    initialData?.description || ""
  );
  const [unit, setUnit] = useState<string>(initialData?.unit || "LS");
  const [quantity, setQuantity] = useState<number>(
    initialData ? Number(initialData.quantity) : 1
  );
  const [unitRate, setUnitRate] = useState<number>(
    initialData ? Number(initialData.unitRate) : 0
  );
  const [durationDays, setDurationDays] = useState<number>(
    initialData?.durationDays ? Number(initialData.durationDays) : 0
  );
  const [isParent, setIsParent] = useState<boolean>(
    Boolean(initialData?.isParent)
  );

  // Resource rows
  const [laborRows, setLaborRows] = useState<LaborResourceInput[]>(
    initialData?.laborResources?.map((l) => ({
      tradeName: l.tradeName,
      numberOfWorkers: Number(l.numberOfWorkers),
      totalHours: Number(l.totalHours),
      wagePerDay: Number(l.wagePerDay),
    })) || []
  );

  const [materialRows, setMaterialRows] = useState<MaterialResourceInput[]>(
    initialData?.materialResources?.map((m) => ({
      description: m.description,
      unit: m.unit,
      quantity: Number(m.quantity),
      unitRate: Number(m.unitRate),
    })) || []
  );

  const [equipmentRows, setEquipmentRows] = useState<EquipmentResourceInput[]>(
    initialData?.equipmentResources?.map((e) => ({
      description: e.description,
      durationDays: Number(e.durationDays),
      numberOfUnits: Number(e.numberOfUnits),
      totalHours: Number(e.totalHours),
      ratePerHour: Number(e.ratePerHour),
    })) || []
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [categories, setCategories] = useState<CostCategoryItem[]>(costCategories);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  // Filter cost categories by selected project
  const filteredCategories = useMemo(() => {
    return categories.filter(
      (c) => !c.projectId || c.projectId === projectId
    );
  }, [categories, projectId]);

  // -------------------------------------------------------------
  // Live Real-Time Financial Calculations (using engineering.ts)
  // -------------------------------------------------------------
  const revenue = useMemo(() => {
    const q = Math.max(0, Number(quantity) || 0);
    const r = Math.max(0, Number(unitRate) || 0);
    return Math.round(q * r * 100) / 100;
  }, [quantity, unitRate]);

  const totalLaborCost = useMemo(() => {
    return laborRows.reduce((sum, l) => {
      return sum + calculateLaborAmount(l.numberOfWorkers, l.totalHours, l.wagePerDay);
    }, 0);
  }, [laborRows]);

  const totalMaterialCost = useMemo(() => {
    return materialRows.reduce((sum, m) => {
      return sum + calculateMaterialAmount(m.quantity, m.unitRate);
    }, 0);
  }, [materialRows]);

  const totalEquipmentCost = useMemo(() => {
    return equipmentRows.reduce((sum, e) => {
      return sum + calculateEquipmentAmount(e.totalHours, e.ratePerHour);
    }, 0);
  }, [equipmentRows]);

  const totalBudgetCost = useMemo(() => {
    return Math.round((totalLaborCost + totalMaterialCost + totalEquipmentCost) * 100) / 100;
  }, [totalLaborCost, totalMaterialCost, totalEquipmentCost]);

  const plSummary = useMemo(() => {
    return calculateProfitLoss(revenue, totalBudgetCost);
  }, [revenue, totalBudgetCost]);

  // Row Management Helpers
  const addLaborRow = () => {
    setLaborRows((prev) => [
      ...prev,
      { tradeName: "", numberOfWorkers: 1, totalHours: 8, wagePerDay: 500 },
    ]);
  };

  const removeLaborRow = (index: number) => {
    setLaborRows((prev) => prev.filter((_, i) => i !== index));
  };

  const updateLaborRow = (
    index: number,
    field: keyof LaborResourceInput,
    value: any
  ) => {
    setLaborRows((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const addMaterialRow = () => {
    setMaterialRows((prev) => [
      ...prev,
      { description: "", unit: "pcs", quantity: 1, unitRate: 0 },
    ]);
  };

  const removeMaterialRow = (index: number) => {
    setMaterialRows((prev) => prev.filter((_, i) => i !== index));
  };

  const updateMaterialRow = (
    index: number,
    field: keyof MaterialResourceInput,
    value: any
  ) => {
    setMaterialRows((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const addEquipmentRow = () => {
    setEquipmentRows((prev) => [
      ...prev,
      {
        description: "",
        durationDays: 1,
        numberOfUnits: 1,
        totalHours: 8,
        ratePerHour: 0,
      },
    ]);
  };

  const removeEquipmentRow = (index: number) => {
    setEquipmentRows((prev) => prev.filter((_, i) => i !== index));
  };

  const updateEquipmentRow = (
    index: number,
    field: keyof EquipmentResourceInput,
    value: any
  ) => {
    setEquipmentRows((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!itemNumber.trim()) {
      setErrorMessage("Item Number is required.");
      return;
    }

    if (!description.trim()) {
      setErrorMessage("Description is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: SaveBoqItemInput = {
        id: initialData?.id,
        projectId,
        costCategoryId: costCategoryId || null,
        itemNumber: itemNumber.trim(),
        description: description.trim(),
        unit,
        quantity: Number(quantity) || 0,
        unitRate: Number(unitRate) || 0,
        durationDays: Number(durationDays) || 0,
        isParent,
        status,
        labor: laborRows,
        materials: materialRows,
        equipment: equipmentRows,
      };

      const res = await saveBoqItem(payload);
      if (res.success) {
        setSuccessMessage(
          isEditing
            ? `BOQ item ${itemNumber} updated successfully!`
            : `BOQ item ${itemNumber} created successfully!`
        );
        router.push(`/boq-items`);
        router.refresh();
      } else {
        setErrorMessage(res.error || "Failed to save BOQ item");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Breadcrumbs matching screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200 dark:border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
            <span>{isEditing ? "✏️ Edit BOQ Item:" : "➕ New BOQ Item"}</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-mono">
              {itemNumber}
            </span>
          </h2>
          <nav aria-label="breadcrumb" className="mt-1">
            <ol className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <li>
                <Link href="/" className="hover:text-indigo-600 transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>/</li>
              <li>
                <Link
                  href="/boq-items"
                  className="hover:text-indigo-600 transition-colors"
                >
                  BOQ Items
                </Link>
              </li>
              {isEditing && (
                <>
                  <li>/</li>
                  <li className="font-semibold text-gray-800 dark:text-gray-200 font-mono">
                    {itemNumber}
                  </li>
                </>
              )}
              <li>/</li>
              <li className="text-gray-400 font-medium">
                {isEditing ? "Edit" : "Create"}
              </li>
            </ol>
          </nav>
        </div>

        <Link
          href="/boq-items"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to BOQ Register</span>
        </Link>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Main 2-Column Grid matching Screenshot */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Main Form Cards) - spans 8 columns on large screens */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Basic Information Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>📋</span>
                <span>Basic Information</span>
              </h3>
            </div>

            <div className="p-5 space-y-4">
              {/* Row 1: Project, Cost Category, Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Cost Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(true)}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Category</span>
                    </button>
                  </div>
                  <select
                    value={costCategoryId}
                    onChange={(e) => setCostCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">-- Select Category --</option>
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Item Number, Description */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Item Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={itemNumber}
                    onChange={(e) => setItemNumber(e.target.value)}
                    placeholder="e.g. 1 or 1.1"
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>

                <div className="md:col-span-8">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Excavation & Earthwork"
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              {/* Row 3: Unit, Quantity, Unit Rate, Days, Parent Item */}
              <div className="grid grid-cols-2 md:grid-cols-12 gap-4 items-center">
                <div className="col-span-1 md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Unit <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  >
                    {COMMON_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-1 md:col-span-3">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>

                <div className="col-span-1 md:col-span-3">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Unit Rate (ETB) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={unitRate}
                    onChange={(e) => setUnitRate(parseFloat(e.target.value) || 0)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Days
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={durationDays}
                    onChange={(e) => setDurationDays(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>

                <div className="col-span-2 md:col-span-2 flex items-center md:pt-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-300 select-none">
                    <input
                      type="checkbox"
                      checked={isParent}
                      onChange={(e) => setIsParent(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300 dark:border-slate-700"
                    />
                    <span>Parent Item</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Labor Resources Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>👷</span>
                <span>Labor Resources</span>
              </h3>
              <button
                type="button"
                onClick={addLaborRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-600 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Labor</span>
              </button>
            </div>

            <div className="p-5 space-y-3">
              {laborRows.length === 0 ? (
                <p className="text-xs text-gray-400 dark:text-gray-500 italic py-2">
                  No labor resources. Click &ldquo;+ Add Labor&rdquo; to add.
                </p>
              ) : (
                laborRows.map((labor, idx) => {
                  const lineAmount = calculateLaborAmount(
                    labor.numberOfWorkers,
                    labor.totalHours,
                    labor.wagePerDay
                  );
                  return (
                    <div
                      key={idx}
                      className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Trade Name
                        </label>
                        <input
                          type="text"
                          placeholder="Trade name (e.g. Mason, Welder)"
                          value={labor.tradeName}
                          onChange={(e) =>
                            updateLaborRow(idx, "tradeName", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Workers
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={labor.numberOfWorkers}
                          onChange={(e) =>
                            updateLaborRow(
                              idx,
                              "numberOfWorkers",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Total Hours
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={labor.totalHours}
                          onChange={(e) =>
                            updateLaborRow(
                              idx,
                              "totalHours",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Wage/Day
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={labor.wagePerDay}
                          onChange={(e) =>
                            updateLaborRow(
                              idx,
                              "wagePerDay",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-4">
                        <span className="text-[11px] font-mono font-bold text-gray-700 dark:text-gray-300">
                          {lineAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLaborRow(idx)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                          title="Remove labor row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 3. Material Resources Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>🧱</span>
                <span>Material Resources</span>
              </h3>
              <button
                type="button"
                onClick={addMaterialRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-600 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs font-bold transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Material</span>
              </button>
            </div>

            <div className="p-5 space-y-3">
              {materialRows.length === 0 ? (
                <p className="text-xs text-gray-400 dark:text-gray-500 italic py-2">
                  No material resources.
                </p>
              ) : (
                materialRows.map((material, idx) => {
                  const lineAmount = calculateMaterialAmount(
                    material.quantity,
                    material.unitRate
                  );
                  return (
                    <div
                      key={idx}
                      className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Material Name
                        </label>
                        <input
                          type="text"
                          placeholder="Material name"
                          value={material.description}
                          onChange={(e) =>
                            updateMaterialRow(idx, "description", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Unit
                        </label>
                        <select
                          value={material.unit}
                          onChange={(e) =>
                            updateMaterialRow(idx, "unit", e.target.value)
                          }
                          className="w-full px-2 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        >
                          <option value="">Select</option>
                          {COMMON_UNITS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Quantity
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={material.quantity}
                          onChange={(e) =>
                            updateMaterialRow(
                              idx,
                              "quantity",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Unit Rate
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={material.unitRate}
                          onChange={(e) =>
                            updateMaterialRow(
                              idx,
                              "unitRate",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-4">
                        <span className="text-[11px] font-mono font-bold text-gray-700 dark:text-gray-300">
                          {lineAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeMaterialRow(idx)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                          title="Remove material row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 4. Equipment Resources Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>🚜</span>
                <span>Equipment Resources</span>
              </h3>
              <button
                type="button"
                onClick={addEquipmentRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-600 text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-xs font-bold transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Equipment</span>
              </button>
            </div>

            <div className="p-5 space-y-3">
              {equipmentRows.length === 0 ? (
                <p className="text-xs text-gray-400 dark:text-gray-500 italic py-2">
                  No equipment resources.
                </p>
              ) : (
                equipmentRows.map((equipment, idx) => {
                  const lineAmount = calculateEquipmentAmount(
                    equipment.totalHours,
                    equipment.ratePerHour
                  );
                  return (
                    <div
                      key={idx}
                      className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Equipment Name
                        </label>
                        <input
                          type="text"
                          placeholder="Equipment name"
                          value={equipment.description}
                          onChange={(e) =>
                            updateEquipmentRow(idx, "description", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Duration (Days)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={equipment.durationDays}
                          onChange={(e) =>
                            updateEquipmentRow(
                              idx,
                              "durationDays",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Units
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={equipment.numberOfUnits}
                          onChange={(e) =>
                            updateEquipmentRow(
                              idx,
                              "numberOfUnits",
                              parseFloat(e.target.value) || 1
                            )
                          }
                          className="w-full px-2 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Total Hours
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={equipment.totalHours}
                          onChange={(e) =>
                            updateEquipmentRow(
                              idx,
                              "totalHours",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Rate/Hour
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={equipment.ratePerHour}
                          onChange={(e) =>
                            updateEquipmentRow(
                              idx,
                              "ratePerHour",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-4">
                        <span className="text-[11px] font-mono font-bold text-gray-700 dark:text-gray-300">
                          {lineAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeEquipmentRow(idx)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                          title="Remove equipment row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? "Saving..."
                  : isEditing
                  ? "Update BOQ Item"
                  : "Save BOQ Item"}
              </span>
            </button>
            <Link
              href="/boq-items"
              className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </Link>
          </div>
        </div>

        {/* Right Sticky Column (Financial Summary) - spans 4 columns on large screens */}
        <div className="lg:col-span-4 sticky top-6 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>💰</span>
                <span>Financial Summary</span>
              </h3>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-600 dark:text-gray-400">
                  Revenue:
                </span>
                <span className="font-mono font-bold text-gray-900 dark:text-white text-sm">
                  {revenue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  ETB
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-600 dark:text-gray-400">
                  Budget Cost:
                </span>
                <span className="font-mono font-bold text-gray-900 dark:text-white text-sm">
                  {totalBudgetCost.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  ETB
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-gray-700 dark:text-gray-300">
                  P/L:
                </span>
                <span
                  className={`font-mono font-black text-sm ${
                    plSummary.status === "PROFIT"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {plSummary.profitLoss.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  ETB
                </span>
              </div>

              {revenue > 0 && (
                <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono">
                  <span>Margin:</span>
                  <span
                    className={
                      plSummary.marginPercent >= 0
                        ? "text-emerald-600 font-bold"
                        : "text-red-600 font-bold"
                    }
                  >
                    {plSummary.marginPercent}% ({plSummary.status})
                  </span>
                </div>
              )}

              <hr className="border-gray-200 dark:border-slate-800 my-2" />

              <div className="space-y-2 pt-1 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Labor:
                  </span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                    {totalLaborCost.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Material:
                  </span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                    {totalMaterialCost.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    Equipment:
                  </span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                    {totalEquipmentCost.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      <CostCategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        projects={projects}
        defaultProjectId={projectId}
        onCategoryCreated={(newCat) => {
          setCategories((prev) => [...prev, newCat]);
          setCostCategoryId(newCat.id);
        }}
        onCategoryDeleted={(catId) => {
          setCategories((prev) => prev.filter((c) => c.id !== catId));
          if (costCategoryId === catId) {
            setCostCategoryId("");
          }
        }}
      />
    </div>
  );
}

export default BoqItemForm;
