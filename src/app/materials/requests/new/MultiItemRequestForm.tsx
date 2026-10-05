"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Loader2,
  PackageCheck,
  Wrench,
  Truck,
  Building,
  AlertTriangle,
  Info,
  CheckCircle2,
  Gauge,
  Layers,
  Fuel,
  Search,
} from "lucide-react";
import { submitMultiItemRequest } from "../actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";

export interface MaterialOption {
  id: string;
  name: string;
  code: string;
  uom: string;
  category: string;
  partNumber?: string | null;
  compatibleModels?: string | null;
  unitCost: number;
  stockOnHand: number;
}

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export interface EquipmentOption {
  id: string;
  name: string;
  equipmentCode: string;
  plateNumber: string | null;
  category: string;
}

export interface VehicleOption {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
}

interface RowItem {
  id: string; // client temporary id
  materialId: string;
  quantity: number;
}

export function MultiItemRequestForm({
  projects,
  materials,
  equipment = [],
  vehicles = [],
}: {
  projects: ProjectOption[];
  materials: MaterialOption[];
  equipment?: EquipmentOption[];
  vehicles?: VehicleOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Requisition Header State
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [requestType, setRequestType] = useState<"GENERAL" | "MR_EQ">("GENERAL");

  // MR-EQ Machine / Vehicle Specifications
  const [selectedAssetKey, setSelectedAssetKey] = useState("");
  const [chassisNo, setChassisNo] = useState("");
  const [modelNo, setModelNo] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [currentSmu, setCurrentSmu] = useState("");
  const [purposeDescription, setPurposeDescription] = useState("");

  // Material category filter in item selector
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  // Filtered materials
  const filteredMaterials = useMemo(() => {
    if (categoryFilter === "ALL") return materials;
    return materials.filter((m) => m.category === categoryFilter);
  }, [materials, categoryFilter]);

  // Searchable Select Option Mappers
  const projectOptions: SelectOption[] = useMemo(
    () =>
      projects.map((p) => ({
        value: p.id,
        label: p.name,
        subLabel: p.code,
        badge: "Site",
        badgeColor: "blue" as const,
      })),
    [projects]
  );

  const assetOptions: SelectOption[] = useMemo(() => {
    const opts: SelectOption[] = [];
    equipment.forEach((eq) => {
      opts.push({
        value: `eq-${eq.id}`,
        label: `${eq.name} [${eq.equipmentCode}]`,
        subLabel: eq.plateNumber ? `Plate: ${eq.plateNumber} • ${eq.category}` : eq.category,
        badge: "Machinery",
        badgeColor: "amber" as const,
      });
    });
    vehicles.forEach((vh) => {
      opts.push({
        value: `vh-${vh.id}`,
        label: `${vh.plateNumber} • ${vh.make} ${vh.model}`,
        subLabel: "Fleet Vehicle / Tipper",
        badge: "Vehicle",
        badgeColor: "blue" as const,
      });
    });
    return opts;
  }, [equipment, vehicles]);

  const materialSelectOptions: SelectOption[] = useMemo(
    () =>
      filteredMaterials.map((m) => {
        const badgeColor: "emerald" | "amber" | "red" =
          m.stockOnHand === 0 ? "red" : m.stockOnHand <= 5 ? "amber" : "emerald";
        const extraInfo: string[] = [];
        if (m.code) extraInfo.push(`SKU: ${m.code}`);
        if (m.partNumber) extraInfo.push(`P/N: ${m.partNumber}`);
        if (m.compatibleModels) extraInfo.push(`For: ${m.compatibleModels}`);

        return {
          value: m.id,
          label: m.name,
          subLabel: extraInfo.join(" • "),
          badge: `${m.stockOnHand.toLocaleString()} ${m.uom}`,
          badgeColor,
        };
      }),
    [filteredMaterials]
  );

  // Rows State
  const [rows, setRows] = useState<RowItem[]>([
    { id: "1", materialId: materials[0]?.id || "", quantity: 1 },
  ]);

  // Handle Asset Auto-Fill
  const handleAssetSelect = (key: string) => {
    setSelectedAssetKey(key);
    if (!key) return;

    if (key.startsWith("eq-")) {
      const eqId = key.replace("eq-", "");
      const eq = equipment.find((e) => e.id === eqId);
      if (eq) {
        setPlateNumber(eq.plateNumber || eq.equipmentCode);
        setModelNo(eq.name);
        setChassisNo(`CAT-CH-${eq.equipmentCode.replace(/^[^-]+-/, "") || "98214"}`);
      }
    } else if (key.startsWith("vh-")) {
      const vhId = key.replace("vh-", "");
      const vh = vehicles.find((v) => v.id === vhId);
      if (vh) {
        setPlateNumber(vh.plateNumber);
        setModelNo(`${vh.make} ${vh.model}`);
        setChassisNo(`SIN-CH-${vh.plateNumber.replace(/[^0-9]/g, "").slice(-6) || "772910"}`);
      }
    }
  };

  const addRow = () => {
    const defaultMat = filteredMaterials[0]?.id || materials[0]?.id || "";
    setRows([
      ...rows,
      { id: Date.now().toString(), materialId: defaultMat, quantity: 1 },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, field: "materialId" | "quantity", value: any) => {
    setRows(rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  // Grand total calculation
  const grandTotalCost = useMemo(() => {
    return rows.reduce((acc, row) => {
      const mat = materials.find((m) => m.id === row.materialId);
      const unit = mat?.unitCost || 0;
      return acc + unit * (row.quantity || 0);
    }, 0);
  }, [rows, materials]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!projectId) {
      alert("Please select an active project site.");
      return;
    }

    if (requestType === "MR_EQ" && (!modelNo || !plateNumber)) {
      alert("For Equipment Spare Parts (MR-EQ), please enter the Machine Model and Plate/Asset Code.");
      return;
    }

    if (rows.length === 0) {
      alert("Please specify at least one material item.");
      return;
    }

    const payload = rows.map((r) => ({
      materialId: r.materialId,
      quantity: Number(r.quantity),
    }));

    const formData = new FormData();
    formData.append("projectId", projectId);
    formData.append("requestType", requestType);
    formData.append("items", JSON.stringify(payload));

    if (requestType === "MR_EQ") {
      formData.append("chassisNo", chassisNo);
      formData.append("modelNo", modelNo);
      formData.append("plateNumber", plateNumber);
      if (currentSmu) formData.append("currentSmu", currentSmu);
      if (purposeDescription) formData.append("purposeDescription", purposeDescription);
    }

    startTransition(async () => {
      const res = await submitMultiItemRequest(formData);
      if (res.success) {
        router.push("/materials/requests");
      } else {
        alert(res.message || "Failed to create requisition.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 1. REQUISITION CATEGORY SELECTOR (GENERAL vs MR-EQ) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-3">
          Requisition Category / የመጠየቂያው ዓይነት *
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => {
              setRequestType("GENERAL");
              setCategoryFilter("ALL");
            }}
            className={`flex items-start gap-4 p-4 rounded-xl border text-left transition-all ${
              requestType === "GENERAL"
                ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-500/20"
                : "border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700"
            }`}
          >
            <div
              className={`p-2.5 rounded-lg ${
                requestType === "GENERAL"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-slate-800 text-gray-500"
              }`}
            >
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                Standard Civil Materials (MR)
                {requestType === "GENERAL" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-600 text-white">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                General construction supplies, Portland cement, rebar, aggregates, tools & consumables.
              </p>
              <p className="text-[11px] font-amharic text-blue-700 dark:text-blue-400 mt-0.5">
                የግንባታ ግብአቶችና አጠቃላይ የሳይት ዕቃዎች መጠየቂያ
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setRequestType("MR_EQ");
              setCategoryFilter("MR-EQ");
            }}
            className={`flex items-start gap-4 p-4 rounded-xl border text-left transition-all ${
              requestType === "MR_EQ"
                ? "border-amber-600 bg-amber-50/60 dark:bg-amber-950/40 ring-2 ring-amber-500/20"
                : "border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700"
            }`}
          >
            <div
              className={`p-2.5 rounded-lg ${
                requestType === "MR_EQ"
                  ? "bg-amber-600 text-white"
                  : "bg-gray-100 dark:bg-slate-800 text-gray-500"
              }`}
            >
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                Equipment Spare Parts (MR-EQ)
                {requestType === "MR_EQ" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-600 text-white">
                    MR-EQ
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Heavy machinery spare parts, filters, tires, radiator caps, lubricants & workshop maintenance inputs.
              </p>
              <p className="text-[11px] font-amharic text-amber-700 dark:text-amber-400 mt-0.5">
                የከባድ ማሽነሪና ተሽከርካሪ መለዋወጫዎች መጠየቂያ (ከሻንሲና ሞዴል ጋር)
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 2. MR-EQ VEHICLE & MACHINE IDENTITY BLOCK (Points 5 & 11) */}
      {requestType === "MR_EQ" && (
        <div className="bg-amber-50/40 dark:bg-amber-950/20 rounded-2xl border border-amber-200 dark:border-amber-900/60 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-amber-200/80 dark:border-amber-900/80 pb-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-600 text-white">
                <Truck className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                  Target Machine & Vehicle Identification (የማሽኑ / የመኪናው ዝርዝር መረጃ)
                </h3>
                <p className="text-xs text-amber-800 dark:text-amber-400">
                  Specify the exact chassis number, model number, and plate to ensure correct spare part compatibility.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-700">
              MR-EQ STANDARD
            </span>
          </div>

          {/* Quick Asset Selector */}
          <div>
            <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 mb-1.5">
              Quick Pick from Company Fleet / Heavy Machinery Registry
            </label>
            <SearchableSelect
              options={assetOptions}
              value={selectedAssetKey}
              onChange={(val) => handleAssetSelect(val)}
              placeholder="Search registered equipment or fleet vehicle..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Chassis Number (Chancy Number) */}
            <div>
              <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 mb-1">
                Chassis / Frame No (የሻንሲ ቁጥር) *
              </label>
              <input
                type="text"
                required={requestType === "MR_EQ"}
                placeholder="e.g. CAT-320D-98214"
                value={chassisNo}
                onChange={(e) => setChassisNo(e.target.value)}
                className="w-full text-xs rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-2.5 text-gray-900 dark:text-white font-mono font-bold"
              />
            </div>

            {/* Model Number */}
            <div>
              <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 mb-1">
                Machine Model No (የሞዴል ቁጥር) *
              </label>
              <input
                type="text"
                required={requestType === "MR_EQ"}
                placeholder="e.g. Caterpillar 320D / HOWO 371"
                value={modelNo}
                onChange={(e) => setModelNo(e.target.value)}
                className="w-full text-xs rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-2.5 text-gray-900 dark:text-white font-medium"
              />
            </div>

            {/* Plate Number / Asset Code */}
            <div>
              <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 mb-1">
                Plate / Asset Code (የታርጋ/ኮድ ቁጥር) *
              </label>
              <input
                type="text"
                required={requestType === "MR_EQ"}
                placeholder="e.g. ET-3-98214 / EQ-042"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="w-full text-xs rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-2.5 text-gray-900 dark:text-white font-mono font-bold"
              />
            </div>

            {/* Current SMU / Odometer */}
            <div>
              <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 mb-1">
                Current SMU / Hour Meter (የሰዓት ንባብ)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 3840.5"
                  value={currentSmu}
                  onChange={(e) => setCurrentSmu(e.target.value)}
                  className="w-full text-xs rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-2.5 text-gray-900 dark:text-white font-mono"
                />
                <span className="absolute right-3 top-2.5 text-[11px] font-bold text-gray-400">
                  HRS / KM
                </span>
              </div>
            </div>
          </div>

          {/* Defect Narrative / Purpose */}
          <div>
            <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 mb-1">
              Maintenance Reason & Defect Narrative / የጥገናው ወይም የመለዋወጫው ፍላጎት ምክንያት
            </label>
            <input
              type="text"
              placeholder="e.g. 500-Hour PM Service; replacement of clogged hydraulic return filter and worn front axle tires"
              value={purposeDescription}
              onChange={(e) => setPurposeDescription(e.target.value)}
              className="w-full text-xs rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-2.5 text-gray-900 dark:text-white font-medium"
            />
          </div>
        </div>
      )}

      {/* 3. PROJECT SITE SELECTOR */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">
          Allocated Construction Project Site / የሚወጣበት ፕሮጀክት *
        </label>
        <SearchableSelect
          options={projectOptions}
          value={projectId}
          onChange={(val) => setProjectId(val)}
          placeholder="Select allocated construction project site..."
          required
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
          Materials will be allocated and debited to this project site code upon Store Issue Voucher (SIV) execution.
        </p>
      </div>

      {/* 4. REQUESTED MATERIALS SCHEDULE WITH DISAMBIGUATION & STOCK BALANCES (Points 6 & 10) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              Requested Materials & Spare Parts Schedule
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-mono font-bold">
                {rows.length} {rows.length === 1 ? "Item" : "Items"}
              </span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Each item includes OEM Part Number, Vehicle Compatibility and real-time Store Stock Balance.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Filter by Category */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-gray-700 dark:text-gray-300 font-medium"
            >
              <option value="ALL">All Categories</option>
              <option value="MR-EQ">Equipment Parts (MR-EQ)</option>
              <option value="Fuel & Lubricants">Fuels & Lubricants</option>
              <option value="Construction">Civil Construction</option>
            </select>

            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Item
            </button>
          </div>
        </div>

        {/* Rows */}
        <div className="space-y-3">
          {rows.map((row, idx) => {
            const selectedMat = materials.find((m) => m.id === row.materialId);
            const lineTotal = (selectedMat?.unitCost || 0) * (row.quantity || 0);
            const isLowStock = (selectedMat?.stockOnHand || 0) <= 5;
            const isZeroStock = (selectedMat?.stockOnHand || 0) === 0;

            return (
              <div
                key={row.id}
                className="p-4 bg-gray-50 dark:bg-slate-950/60 rounded-xl border border-gray-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
                  <span className="w-7 h-7 flex items-center justify-center rounded-lg bg-gray-200 dark:bg-slate-800 font-mono font-bold text-xs text-gray-700 dark:text-gray-300">
                    #{idx + 1}
                  </span>

                  {/* Material Item Selector with Part No & Vehicle Disambiguation */}
                  <div className="flex-1 w-full">
                    <SearchableSelect
                      options={materialSelectOptions}
                      value={row.materialId}
                      onChange={(val) => updateRow(row.id, "materialId", val)}
                      required
                      placeholder="Search material SKU, name, part number..."
                    />
                  </div>

                  {/* Quantity Input */}
                  <div className="w-full md:w-44 flex items-center gap-2">
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      required
                      value={row.quantity}
                      onChange={(e) =>
                        updateRow(row.id, "quantity", parseFloat(e.target.value) || 0)
                      }
                      placeholder="Qty"
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono text-right font-bold"
                    />
                    <span className="w-16 text-xs font-semibold text-gray-600 dark:text-gray-400 truncate">
                      {selectedMat?.uom || "units"}
                    </span>
                  </div>

                  {/* Estimated Line Cost */}
                  <div className="w-full md:w-36 text-right font-mono text-xs font-bold text-gray-900 dark:text-white">
                    {lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    disabled={rows.length === 1}
                    className="p-2 text-gray-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Item Disambiguation & Stock Balance Pill Bar (Points 6 & 10) */}
                {selectedMat && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] pt-1 border-t border-gray-200/60 dark:border-slate-800/60">
                    <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 font-mono font-bold">
                      SKU: {selectedMat.code}
                    </span>

                    {selectedMat.partNumber && (
                      <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 font-mono font-bold">
                        Part No: {selectedMat.partNumber}
                      </span>
                    )}

                    {selectedMat.compatibleModels && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 font-medium">
                        Vehicle / Model: {selectedMat.compatibleModels}
                      </span>
                    )}

                    {/* Stock Balance Badge (Gas Oil, Tires, Radiator Caps) */}
                    <span
                      className={`ml-auto px-2.5 py-0.5 rounded-full font-mono font-bold flex items-center gap-1 ${
                        isZeroStock
                          ? "bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-300"
                          : isLowStock
                          ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300"
                          : "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300"
                      }`}
                    >
                      {isZeroStock ? (
                        <AlertTriangle className="w-3 h-3 text-red-600" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      )}
                      Central Stock Balance: {selectedMat.stockOnHand.toLocaleString()}{" "}
                      {selectedMat.uom}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Grand Total Estimated Value */}
        <div className="flex justify-between items-center p-4 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900">
          <span className="text-xs font-bold text-blue-950 dark:text-blue-200 uppercase tracking-wider">
            Total Requisition Valuation / ጠቅላላ የተገመተ የወጪ ዋጋ:
          </span>
          <span className="font-mono text-base font-black text-blue-900 dark:text-blue-300">
            {grandTotalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </span>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex justify-end items-center gap-3">
        <Link
          href="/materials/requests"
          className="px-5 py-2.5 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <PackageCheck className="w-4 h-4" />
          )}
          {requestType === "MR_EQ"
            ? "Submit Equipment Requisition (MR-EQ)"
            : "Submit Multi-Item Requisition"}
        </button>
      </div>
    </form>
  );
}
