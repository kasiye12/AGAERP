"use client";

import React, { useState } from "react";
import {
  X,
  Plus,
  Trash2,
  HardHat,
  Package,
  Wrench,
  Calculator,
  Save,
  Layers,
} from "lucide-react";
import {
  CostBreakdownLineItem,
  LabourBreakdownItem,
  MaterialBreakdownItem,
  EquipmentBreakdownItem,
} from "./types";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
  calculateProfitLoss,
} from "@/lib/engineering";

interface CostBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: CostBreakdownLineItem) => void;
  initialItem?: CostBreakdownLineItem | null;
}

export function CostBreakdownModal({
  isOpen,
  onClose,
  onSave,
  initialItem,
}: CostBreakdownModalProps) {
  if (!isOpen) return null;

  const [category, setCategory] = useState<string>(initialItem?.category || "A");
  const [itemNo, setItemNo] = useState<string>(initialItem?.itemNo || "1.03");
  const [description, setDescription] = useState<string>(
    initialItem?.description || ""
  );
  const [unit, setUnit] = useState<string>(initialItem?.unit || "m3");
  const [rate, setRate] = useState<number>(initialItem?.rate || 0);
  const [qty, setQty] = useState<number>(initialItem?.qty || 0);
  const [duration, setDuration] = useState<number | null>(
    initialItem?.duration || 10
  );
  const [startDate, setStartDate] = useState<string>(
    initialItem?.startDate || ""
  );
  const [endDate, setEndDate] = useState<string>(initialItem?.endDate || "");

  // Resources (Canonical Engineering software logic)
  const [labour, setLabour] = useState<LabourBreakdownItem[]>(
    initialItem?.labour.length
      ? initialItem.labour
      : [{ trade: "Assistant Foreman", no: 1, hours: 8, wage: 600, amount: 600 }]
  );
  const [material, setMaterial] = useState<MaterialBreakdownItem[]>(
    initialItem?.material.length
      ? initialItem.material
      : [{ desc: "Portland Cement", unit: "bag", qty: 50, rate: 1150, amount: 57500 }]
  );
  const [equipment, setEquipment] = useState<EquipmentBreakdownItem[]>(
    initialItem?.equipment.length
      ? initialItem.equipment
      : [{ desc: "Concrete Mixer", days: 3, no: 1, hours: 24, rate: 900, amount: 21600 }]
  );

  // Live calculations
  const revenue = Math.round(rate * qty * 100) / 100;

  const totalLabour = labour.reduce((sum, l) => sum + (l.amount || 0), 0);
  const totalMaterial = material.reduce(
    (sum, m) => sum + (m.amount ?? (m.qty && m.rate ? calculateMaterialAmount(m.qty, m.rate) : 0)),
    0
  );
  const totalEquipment = equipment.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalBudget = totalLabour + totalMaterial + totalEquipment;
  const { profitLoss: pl, marginPercent, status } = calculateProfitLoss(revenue, totalBudget);

  // Labour Handlers (Formula: workers * hours * (wage / 8))
  const handleAddLabour = () => {
    setLabour([...labour, { trade: "", no: 1, hours: 8, wage: 600, amount: 600 }]);
  };
  const handleUpdateLabour = (
    index: number,
    field: keyof LabourBreakdownItem,
    val: any
  ) => {
    const next = [...labour];
    next[index] = { ...next[index], [field]: val };
    if (field === "hours" || field === "wage" || field === "no") {
      const n = Number(next[index].no || 1);
      const h = Number(next[index].hours || 0);
      const w = Number(next[index].wage || 0);
      next[index].amount = calculateLaborAmount(n, h, w);
    }
    setLabour(next);
  };
  const handleRemoveLabour = (index: number) => {
    setLabour(labour.filter((_, i) => i !== index));
  };

  // Material Handlers (Formula: qty * rate)
  const handleAddMaterial = () => {
    setMaterial([...material, { desc: "", unit: "m3", qty: 10, rate: 500, amount: 5000 }]);
  };
  const handleUpdateMaterial = (
    index: number,
    field: keyof MaterialBreakdownItem,
    val: any
  ) => {
    const next = [...material];
    next[index] = { ...next[index], [field]: val };
    if (field === "qty" || field === "rate") {
      const q = Number(next[index].qty || 0);
      const r = Number(next[index].rate || 0);
      next[index].amount = calculateMaterialAmount(q, r);
    }
    setMaterial(next);
  };
  const handleRemoveMaterial = (index: number) => {
    setMaterial(material.filter((_, i) => i !== index));
  };

  // Equipment Handlers (Formula: hours * rate)
  const handleAddEquipment = () => {
    setEquipment([
      ...equipment,
      { desc: "", days: 2, no: 1, hours: 16, rate: 1000, amount: 16000 },
    ]);
  };
  const handleUpdateEquipment = (
    index: number,
    field: keyof EquipmentBreakdownItem,
    val: any
  ) => {
    const next = [...equipment];
    next[index] = { ...next[index], [field]: val };
    if (field === "hours" || field === "rate" || field === "days") {
      const h = Number(next[index].hours || 0);
      const r = Number(next[index].rate || 0);
      next[index].amount = calculateEquipmentAmount(h, r);
    }
    setEquipment(next);
  };
  const handleRemoveEquipment = (index: number) => {
    setEquipment(equipment.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !itemNo.trim()) {
      alert("Please provide an item number and description.");
      return;
    }

    const newItem: CostBreakdownLineItem = {
      id: initialItem?.id || `item-${Date.now()}`,
      category,
      itemNo,
      description,
      unit,
      rate,
      qty,
      revenue,
      duration,
      startDate: startDate || null,
      endDate: endDate || null,
      labour,
      material,
      equipment,
      totalBudget,
      pl,
      marginPercent,
      status,
    };

    onSave(newItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* MODAL HEADER */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 text-white rounded-xl shadow-xs">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {initialItem ? "Edit Cost Breakdown BOQ Item" : "New 30-Column Cost Breakdown BOQ Item"}
              </h3>
              <p className="text-xs text-slate-500">
                Define BOQ contract rates and itemize Labour, Material, and Equipment resources.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY (SCROLLABLE) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* SECTION 1: BASE BOQ METADATA */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              1. Base BOQ Specification & Contract Revenue
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="A">A. SUB-STRUCTURE</option>
                  <option value="B">B. SUPER-STRUCTURE</option>
                  <option value="">Uncategorized</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Item Number
                </label>
                <input
                  type="text"
                  value={itemNo}
                  onChange={(e) => setItemNo(e.target.value)}
                  placeholder="e.g. 1.03"
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Item Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Work specification / task description"
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Unit of Measure
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="m2">m2</option>
                  <option value="m3">m3</option>
                  <option value="ml">ml (linear m)</option>
                  <option value="m">m</option>
                  <option value="kg">kg</option>
                  <option value="bag">bag</option>
                  <option value="roll">roll</option>
                  <option value="liter">liter</option>
                  <option value="pcs">pcs</option>
                  <option value="LS">Lump Sum</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Contract Rate (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={rate}
                  onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  BOQ Quantity
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={qty}
                  onChange={(e) => setQty(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Computed Revenue (ETB)
                </label>
                <div className="w-full bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl px-3 py-2 font-mono font-bold text-blue-900 dark:text-blue-200">
                  {revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Duration (Days)
                </label>
                <input
                  type="number"
                  value={duration ?? ""}
                  onChange={(e) => setDuration(parseInt(e.target.value) || null)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: LABOUR BREAKDOWN */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-sky-700 dark:text-sky-400 uppercase tracking-wider">
                  <HardHat className="w-4 h-4" />
                  <span>2. Labour Resource Allocation (Subtotal: ETB {totalLabour.toLocaleString()})</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Formula: Amount = Workers (No.) × Total Hours × (Wage per Day ÷ 8 hrs)
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddLabour}
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 dark:text-sky-400"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Trade</span>
              </button>
            </div>

            {/* Column Headers */}
            <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-slate-500 px-2">
              <div className="col-span-4">Trade / Role</div>
              <div className="col-span-2 text-right">Workers (No.)</div>
              <div className="col-span-2 text-right">Total Hours</div>
              <div className="col-span-2 text-right">Wage/Day (8h)</div>
              <div className="col-span-1 text-right">Amount</div>
              <div className="col-span-1 text-center">Action</div>
            </div>

            <div className="space-y-2">
              {labour.map((l, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center text-xs bg-sky-50/50 dark:bg-sky-950/20 p-2 rounded-xl border border-sky-200/60 dark:border-sky-900/40">
                  <div className="col-span-4">
                    <input
                      type="text"
                      placeholder="Trade / Role"
                      value={l.trade}
                      onChange={(e) => handleUpdateLabour(i, "trade", e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      step="0.5"
                      placeholder="No."
                      value={l.no ?? ""}
                      onChange={(e) => handleUpdateLabour(i, "no", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      step="1"
                      placeholder="Hours"
                      value={l.hours ?? ""}
                      onChange={(e) => handleUpdateLabour(i, "hours", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      step="10"
                      placeholder="Wage/Day"
                      value={l.wage ?? ""}
                      onChange={(e) => handleUpdateLabour(i, "wage", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-1 text-right font-mono font-bold text-sky-900 dark:text-sky-200 text-[11px]">
                    {l.amount?.toLocaleString()}
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveLabour(i)}
                      className="p-1 text-rose-500 hover:text-rose-700 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 3: MATERIAL BREAKDOWN */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  <Package className="w-4 h-4" />
                  <span>3. Material Inputs Bill (Subtotal: ETB {totalMaterial.toLocaleString()})</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Formula: Amount = Quantity × Unit Rate
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddMaterial}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Material</span>
              </button>
            </div>

            {/* Column Headers */}
            <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-slate-500 px-2">
              <div className="col-span-5">Material Description</div>
              <div className="col-span-2 text-center">Unit</div>
              <div className="col-span-2 text-right">Quantity</div>
              <div className="col-span-2 text-right">Unit Rate</div>
              <div className="col-span-1 text-center">Action</div>
            </div>

            <div className="space-y-2">
              {material.map((m, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center text-xs bg-amber-50/50 dark:bg-amber-950/20 p-2 rounded-xl border border-amber-200/60 dark:border-amber-900/40">
                  <div className="col-span-5">
                    <input
                      type="text"
                      placeholder="Material Description"
                      value={m.desc}
                      onChange={(e) => handleUpdateMaterial(i, "desc", e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      placeholder="Unit"
                      value={m.unit ?? ""}
                      onChange={(e) => handleUpdateMaterial(i, "unit", e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      placeholder="Qty"
                      value={m.qty ?? ""}
                      onChange={(e) => handleUpdateMaterial(i, "qty", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      placeholder="Rate"
                      value={m.rate ?? ""}
                      onChange={(e) => handleUpdateMaterial(i, "rate", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveMaterial(i)}
                      className="p-1 text-rose-500 hover:text-rose-700 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 4: EQUIPMENT BREAKDOWN */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  <Wrench className="w-4 h-4" />
                  <span>4. Equipment Fleet Machinery (Subtotal: ETB {totalEquipment.toLocaleString()})</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Formula: Amount = Total Hours × Rate per Hour
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddEquipment}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-700 dark:text-slate-300"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Equipment</span>
              </button>
            </div>

            {/* Column Headers */}
            <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-slate-500 px-2">
              <div className="col-span-4">Equipment Name</div>
              <div className="col-span-2 text-right">Days</div>
              <div className="col-span-1 text-center">No.</div>
              <div className="col-span-2 text-right">Total Hours</div>
              <div className="col-span-2 text-right">Rate/Hour</div>
              <div className="col-span-1 text-center">Action</div>
            </div>

            <div className="space-y-2">
              {equipment.map((eq, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center text-xs bg-slate-100/70 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="col-span-4">
                    <input
                      type="text"
                      placeholder="Equipment Name"
                      value={eq.desc}
                      onChange={(e) => handleUpdateEquipment(i, "desc", e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      placeholder="Days"
                      value={eq.days ?? ""}
                      onChange={(e) => handleUpdateEquipment(i, "days", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                      type="number"
                      placeholder="No."
                      value={eq.no ?? ""}
                      onChange={(e) => handleUpdateEquipment(i, "no", parseInt(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      placeholder="Hours"
                      value={eq.hours ?? ""}
                      onChange={(e) => handleUpdateEquipment(i, "hours", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      placeholder="Rate"
                      value={eq.rate ?? ""}
                      onChange={(e) => handleUpdateEquipment(i, "rate", parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-right font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveEquipment(i)}
                      className="p-1 text-rose-500 hover:text-rose-700 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FINANCIAL SUMMARY RECAP BOX */}
          <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
            <div>
              <div className="text-slate-400">Total Budget (Est. Cost)</div>
              <div className="text-base font-bold text-slate-100">
                {totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
              </div>
            </div>
            <div>
              <div className="text-slate-400">Net Profit / Loss</div>
              <div className={`text-base font-bold ${pl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {pl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
              </div>
            </div>
            <div>
              <div className="text-slate-400">Profit Margin</div>
              <div className={`text-base font-bold ${pl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {marginPercent}%
              </div>
            </div>
            <div>
              <span
                className={`inline-block px-3 py-1 text-xs font-black rounded-lg uppercase ${
                  status === "PROFIT" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                }`}
              >
                {status}
              </span>
            </div>
          </div>

          {/* MODAL FOOTER */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20"
            >
              <Save className="w-4 h-4" />
              <span>Save Line Item</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
